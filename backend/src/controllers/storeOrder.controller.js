import prisma from "../config/prisma.js";

import {
  calculateOrderTotals,
  isInterState,
  lineAmount,
  roundMoney,
} from "../utils/orderTotals.js";

import {
  TRANSACTION_OPTIONS,
  lockProducts,
  lockStoreOrder,
  getStockByProduct,
  takeStockFIFO,
} from "../utils/stock.js";
import { createSalesInvoice } from "../utils/invoices.js";


// ========================================
// Constants
// ========================================

// A store order still needs products while it is Pending or Partially Delivered.
const OPEN_STATUSES = ["Pending", "Partially_Delivered"];

// A purchase order can still bring stock while it is Pending or Partially Received.
const OPEN_PO_STATUSES = ["Pending", "Partially_Received"];

const STATUS_LABELS = {
  Partially_Delivered: "Partially Delivered",
  Partially_Received: "Partially Received",
  Partially_Closed: "Partially Closed",
};

const STORE_SELECT = {
  id: true,
  store_name: true,
  owner_name: true,
  phone: true,
  email: true,
  billing_address: true,
  delivery_address: true,
  gst_number: true,
};

const ORDER_INCLUDE = {
  store: { select: STORE_SELECT },
  items: {
    orderBy: { id: "asc" },
    include: {
      product: {
        select: { id: true, name: true, sku: true, unit: true, min_stock: true, gst_rate: true },
      },
    },
  },
  purchase_orders: {
    orderBy: { id: "asc" },
    select: { id: true, po_number: true, status: true, vendor_id: true },
  },
  invoices: {
    orderBy: { id: "asc" },
    select: { id: true, invoice_number: true, invoice_date: true },
  },
};

// Shortage purchase orders are expected a week after they are raised.
const SHORTAGE_LEAD_DAYS = 7;


// ========================================
// Helpers
// ========================================

const createError = (status, message, errors) => {
  const error = new Error(message);
  error.status = status;
  error.errors = errors;
  return error;
};

const getId = (value) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw createError(400, "Invalid store order ID");
  }

  return id;
};

const handleError = (res, error, label, fallback) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      ...(error.errors ? { errors: error.errors } : {}),
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "Another order was saved at the same moment. Please try again.",
    });
  }

  console.error(`${label}:`, error);

  return res.status(500).json({
    success: false,
    message: fallback,
  });
};

const formatStatus = (status) => STATUS_LABELS[status] || status;

const remainingQty = (item) =>
  item.quantity - item.delivered_qty - item.cancelled_qty;

const sumBy = (list, pick) =>
  list.reduce((total, entry) => total + pick(entry), 0);

// Pending -> Partially Delivered -> Delivered; cancelling the rest closes the order.
const getOrderStatus = (items) => {
  const delivered = sumBy(items, (i) => i.delivered_qty);
  const open = sumBy(items, remainingQty);
  const cancelled = sumBy(items, (i) => i.cancelled_qty);

  if (open > 0) return delivered > 0 ? "Partially_Delivered" : "Pending";
  if (cancelled === 0) return "Delivered";
  return delivered > 0 ? "Partially_Closed" : "Cancelled";
};

const toLine = (item) => ({
  quantity: item.quantity,
  unit_price: Number(item.unit_price),
  discount_percent: Number(item.discount_percent),
  gst_rate: Number(item.gst_rate),
  mrp: Number(item.mrp),
});

const getWholesalerGst = async (db, wholesalerId) => {
  const wholesaler = await db.wholesaler.findUnique({
    where: { id: wholesalerId },
    select: { gst_number: true },
  });

  return wholesaler?.gst_number || "";
};


// ========================================
// Order Lines from the Product Master
// ========================================

// Selling price, GST rate and MRP come from the product master.
// When an order is edited, products already on it keep their price.
const buildLines = async (db, wholesalerId, items, existingItems = []) => {
  const products = await db.product.findMany({
    where: {
      wholesaler_id: wholesalerId,
      id: { in: items.map((item) => item.product_id) },
    },
    select: {
      id: true,
      name: true,
      status: true,
      selling_price: true,
      gst_rate: true,
      mrp: true,
    },
  });

  const productMap = new Map(products.map((p) => [p.id, p]));
  const errors = [];

  const lines = items.map((item, index) => {
    const product = productMap.get(item.product_id);
    const existing = existingItems.find((i) => i.product_id === item.product_id);

    if (!product || (!existing && product.status !== "Active")) {
      errors.push({
        field: `items.${index}.product_id`,
        message: product ? `${product.name} is inactive` : "Product not found",
      });
      return null;
    }

    const source = existing || product;

    return {
      product_id: product.id,
      quantity: item.quantity,
      discount_percent: item.discount_percent,
      unit_price: Number(existing ? existing.unit_price : product.selling_price),
      gst_rate: Number(source.gst_rate),
      mrp: Number(source.mrp),
    };
  });

  if (errors.length) {
    throw createError(400, "Validation failed", errors);
  }

  return lines;
};

const checkDiscount = (lines, discount) => {
  const subtotal = roundMoney(sumBy(lines, lineAmount));

  if (discount > subtotal) {
    throw createError(400, "Validation failed", [
      { field: "discount", message: "Discount cannot exceed subtotal" },
    ]);
  }
};

const findStore = async (db, wholesalerId, storeId) => {
  const store = await db.store.findFirst({
    where: { id: storeId, wholesaler_id: wholesalerId },
    select: STORE_SELECT,
  });

  if (!store) {
    throw createError(404, "Store not found");
  }

  return store;
};


// ========================================
// Order Details Response
// ========================================

const loadOrderDetails = async (wholesalerId, id) => {
  const order = await prisma.storeOrder.findFirst({
    where: { id, wholesaler_id: wholesalerId },
    include: ORDER_INCLUDE,
  });

  if (!order) {
    throw createError(404, "Store order not found");
  }

  const [stock, ourGst, vendors] = await Promise.all([
    getStockByProduct(prisma, wholesalerId, order.items.map((i) => i.product_id)),
    getWholesalerGst(prisma, wholesalerId),
    prisma.vendor.findMany({
      where: {
        wholesaler_id: wholesalerId,
        id: { in: order.purchase_orders.map((po) => po.vendor_id) },
      },
      select: { id: true, vendor_name: true },
    }),
  ]);

  const vendorNames = new Map(vendors.map((v) => [v.id, v.vendor_name]));

  const items = order.items.map((item) => ({
    ...item,
    ...toLine(item),
    product: {
      id: item.product.id,
      name: item.product.name,
      sku: item.product.sku,
      unit: item.product.unit,
    },
    remaining_qty: remainingQty(item),
    available_stock: stock.get(item.product_id) || 0,
    line_total: lineAmount(toLine(item)),
  }));

  return {
    ...order,
    status: formatStatus(order.status),
    discount: Number(order.discount),
    total_amount: Number(order.total_amount),
    items,
    total_items: items.length,
    total_quantity: sumBy(items, (i) => i.quantity),
    delivered_quantity: sumBy(items, (i) => i.delivered_qty),
    purchase_orders: order.purchase_orders.map((po) => ({
      id: po.id,
      po_number: po.po_number,
      status: formatStatus(po.status),
      vendor_name: vendorNames.get(po.vendor_id) || "",
    })),
    totals: calculateOrderTotals(
      order.items.map(toLine),
      Number(order.discount),
      isInterState(ourGst, order.store.gst_number)
    ),
  };
};


// ========================================
// Delivery Plan
// ========================================

/**
 * What delivering the order would do now, line by line:
 *   deliver = min(remaining, stock)
 *   short   = remaining - deliver
 *   order   = the part of the shortage that open store orders still need
 *             after stock and open purchase orders (min stock is left to Purchase Planning),
 *             bought from the cheapest active vendor that supplies the product
 */
const buildDeliveryPlan = async (db, wholesalerId, order) => {
  const openItems = order.items.filter((item) => remainingQty(item) > 0);
  const productIds = [...new Set(openItems.map((item) => item.product_id))];

  const stock = await getStockByProduct(db, wholesalerId, productIds);

  const neededItems = await db.storeOrderItem.findMany({
    where: {
      product_id: { in: productIds },
      store_order: { wholesaler_id: wholesalerId, status: { in: OPEN_STATUSES } },
    },
    select: { product_id: true, quantity: true, delivered_qty: true, cancelled_qty: true },
  });

  const incomingItems = await db.purchaseOrderItem.findMany({
    where: {
      product_id: { in: productIds },
      purchase_order: { wholesaler_id: wholesalerId, status: { in: OPEN_PO_STATUSES } },
    },
    select: {
      product_id: true,
      ordered_qty: true,
      received_qty: true,
      purchase_order: { select: { id: true, po_number: true } },
    },
  });

  const offers = await db.vendorProduct.findMany({
    where: {
      product_id: { in: productIds },
      is_active: true,
      vendor: { wholesaler_id: wholesalerId, status: "Active" },
    },
    orderBy: [{ purchase_price: "asc" }, { vendor_id: "asc" }],
    select: {
      product_id: true,
      purchase_price: true,
      vendor: { select: { id: true, vendor_name: true, gst_number: true } },
    },
  });

  const needed = new Map();
  neededItems.forEach((item) => {
    needed.set(item.product_id, (needed.get(item.product_id) || 0) + remainingQty(item));
  });

  const onOrder = new Map();
  const incomingOrders = new Map();
  incomingItems.forEach((item) => {
    const left = item.ordered_qty - item.received_qty;
    if (left <= 0) return;

    onOrder.set(item.product_id, (onOrder.get(item.product_id) || 0) + left);

    const list = incomingOrders.get(item.product_id) || [];
    if (!list.some((po) => po.id === item.purchase_order.id)) list.push(item.purchase_order);
    incomingOrders.set(item.product_id, list);
  });

  const cheapest = new Map();
  offers.forEach((offer) => {
    if (!cheapest.has(offer.product_id)) cheapest.set(offer.product_id, offer);
  });

  const budget = new Map(
    productIds.map((id) => [
      id,
      Math.max(0, (needed.get(id) || 0) - (stock.get(id) || 0) - (onOrder.get(id) || 0)),
    ])
  );

  const lines = openItems.map((item) => {
    const remaining = remainingQty(item);
    const available = stock.get(item.product_id) || 0;
    const deliver = Math.min(remaining, available);
    const short = remaining - deliver;
    const wanted = Math.min(short, budget.get(item.product_id) || 0);
    const offer = wanted > 0 ? cheapest.get(item.product_id) : null;

    budget.set(item.product_id, (budget.get(item.product_id) || 0) - wanted);

    return {
      item,
      offer,
      item_id: item.id,
      product_id: item.product_id,
      product_name: item.product.name,
      remaining_qty: remaining,
      available_qty: available,
      deliver_qty: deliver,
      short_qty: short,
      order_qty: offer ? wanted : 0,
      vendor: offer ? { id: offer.vendor.id, vendor_name: offer.vendor.vendor_name } : null,
      no_vendor: wanted > 0 && !offer,
      on_order: short > 0 && wanted === 0,
      purchase_orders: incomingOrders.get(item.product_id) || [],
    };
  });

  return {
    lines,
    remaining_qty: sumBy(lines, (l) => l.remaining_qty),
    deliver_qty: sumBy(lines, (l) => l.deliver_qty),
    short_qty: sumBy(lines, (l) => l.short_qty),
    order_qty: sumBy(lines, (l) => l.order_qty),
    deliver_amount: roundMoney(
      sumBy(lines, (l) => lineAmount({ ...toLine(l.item), quantity: l.deliver_qty }))
    ),
    vendor_count: new Set(lines.filter((l) => l.order_qty > 0).map((l) => l.vendor.id)).size,
    full: lines.every((l) => l.short_qty === 0),
  };
};

// The plan without the internal rows.
const publicPlan = (plan) => ({
  ...plan,
  lines: plan.lines.map(({ item, offer, ...line }) => line),
});


// ========================================
// Get All Store Orders
// ========================================

export const getStoreOrders = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const orders = await prisma.storeOrder.findMany({
      where: { wholesaler_id: wholesalerId },
      orderBy: { created_at: "desc" },
      include: {
        store: { select: { id: true, store_name: true } },
        items: { select: { quantity: true, delivered_qty: true } },
      },
    });

    return res.status(200).json({
      success: true,
      orders: orders.map(({ items, ...order }) => ({
        ...order,
        status: formatStatus(order.status),
        discount: Number(order.discount),
        total_amount: Number(order.total_amount),
        total_items: items.length,
        total_quantity: sumBy(items, (i) => i.quantity),
        delivered_quantity: sumBy(items, (i) => i.delivered_qty),
      })),
    });
  } catch (error) {
    return handleError(res, error, "Get store orders error", "Failed to fetch store orders");
  }
};


// ========================================
// Get Store Order Details
// ========================================

export const getStoreOrderById = async (req, res) => {
  try {
    const order = await loadOrderDetails(req.user.userId, getId(req.params.id));

    return res.status(200).json({
      success: true,
      store_order: order,
    });
  } catch (error) {
    return handleError(res, error, "Get store order error", "Failed to fetch store order");
  }
};


// ========================================
// Create Store Order
// ========================================

// Saving an order does not touch stock; stock goes down only on delivery.
export const createStoreOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const { store_id, order_date, delivery_address, notes, discount, items } = req.body;

    const store = await findStore(prisma, wholesalerId, store_id);
    const lines = await buildLines(prisma, wholesalerId, items);

    checkDiscount(lines, discount);

    const totals = calculateOrderTotals(
      lines,
      discount,
      isInterState(await getWholesalerGst(prisma, wholesalerId), store.gst_number)
    );

    const created = await prisma.storeOrder.create({
      data: {
        wholesaler_id: wholesalerId,
        store_id: store.id,
        so_number: `SO-${Date.now()}`,
        order_date: new Date(order_date),
        delivery_address,
        notes,
        discount: totals.discount,
        total_amount: totals.grand_total,
        items: { create: lines },
      },
      select: { id: true },
    });

    return res.status(201).json({
      success: true,
      message: "Store order created successfully",
      store_order: await loadOrderDetails(wholesalerId, created.id),
    });
  } catch (error) {
    return handleError(res, error, "Create store order error", "Failed to create store order");
  }
};


// ========================================
// Update Store Order (Pending only)
// ========================================

export const updateStoreOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);
    const { store_id, order_date, delivery_address, notes, discount, items } = req.body;

    await prisma.$transaction(async (tx) => {
      await lockStoreOrder(tx, id);

      const order = await tx.storeOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: { items: true },
      });

      if (!order) {
        throw createError(404, "Store order not found");
      }

      if (order.status !== "Pending") {
        throw createError(400, "Only Pending store orders can be edited");
      }

      const store = await findStore(tx, wholesalerId, store_id);
      const lines = await buildLines(tx, wholesalerId, items, order.items);

      checkDiscount(lines, discount);

      const totals = calculateOrderTotals(
        lines,
        discount,
        isInterState(await getWholesalerGst(tx, wholesalerId), store.gst_number)
      );

      await tx.storeOrderItem.deleteMany({ where: { store_order_id: order.id } });

      await tx.storeOrder.update({
        where: { id: order.id },
        data: {
          store_id: store.id,
          order_date: new Date(order_date),
          delivery_address,
          notes,
          discount: totals.discount,
          total_amount: totals.grand_total,
          items: { create: lines },
        },
      });
    }, TRANSACTION_OPTIONS);

    return res.status(200).json({
      success: true,
      message: "Store order updated successfully",
      store_order: await loadOrderDetails(wholesalerId, id),
    });
  } catch (error) {
    return handleError(res, error, "Update store order error", "Failed to update store order");
  }
};


// ========================================
// Get Delivery Plan
// ========================================

export const getDeliveryPlan = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);

    const order = await prisma.storeOrder.findFirst({
      where: { id, wholesaler_id: wholesalerId },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw createError(404, "Store order not found");
    }

    if (!OPEN_STATUSES.includes(order.status)) {
      throw createError(400, "This order is already closed");
    }

    const plan = await buildDeliveryPlan(prisma, wholesalerId, order);

    return res.status(200).json({
      success: true,
      plan: publicPlan(plan),
    });
  } catch (error) {
    return handleError(res, error, "Delivery plan error", "Failed to check stock for delivery");
  }
};


// ========================================
// Deliver Store Order
// ========================================

/**
 * Hands over everything in stock now (oldest batches first) and orders
 * the shortage from vendors: one purchase order per vendor.
 */
export const deliverStoreOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);

    const result = await prisma.$transaction(async (tx) => {
      await lockStoreOrder(tx, id);

      const order = await tx.storeOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: ORDER_INCLUDE,
      });

      if (!order) {
        throw createError(404, "Store order not found");
      }

      if (!OPEN_STATUSES.includes(order.status)) {
        throw createError(400, "This order is already closed");
      }

      await lockProducts(
        tx,
        order.items.filter((item) => remainingQty(item) > 0).map((item) => item.product_id)
      );

      const plan = await buildDeliveryPlan(tx, wholesalerId, order);

      if (plan.deliver_qty === 0 && plan.order_qty === 0) {
        const missing = plan.lines.filter((l) => l.no_vendor).map((l) => l.product_name);

        throw createError(
          409,
          missing.length
            ? `No vendor supplies ${missing.join(", ")}. Add it to a vendor first, then deliver again.`
            : "Nothing can be delivered yet: no remaining product is in stock, and the shortage is already on order."
        );
      }

      // 1. Deliver what is in stock.
      for (const line of plan.lines) {
        if (line.deliver_qty === 0) continue;

        await takeStockFIFO(tx, {
          wholesalerId,
          productId: line.product_id,
          quantity: line.deliver_qty,
          previousStock: line.available_qty,
          reason: `Delivered for ${order.so_number}`,
          referenceType: "STORE_ORDER",
          referenceId: order.id,
        });

        await tx.storeOrderItem.update({
          where: { id: line.item_id },
          data: { delivered_qty: { increment: line.deliver_qty } },
        });

        line.item.delivered_qty += line.deliver_qty;
      }

      const ourGst = await getWholesalerGst(tx, wholesalerId);
      const today = new Date();
      const status = getOrderStatus(order.items);

      // 2. A sales invoice for what was delivered.
      let salesInvoice = null;

      if (plan.deliver_qty > 0) {
        salesInvoice = await createSalesInvoice(tx, {
          wholesalerId,
          order,
          lines: plan.lines
            .filter((line) => line.deliver_qty > 0)
            .map((line) => ({
              product_id: line.product_id,
              quantity: line.deliver_qty,
              unit_price: line.item.unit_price,
              discount_percent: line.item.discount_percent,
              gst_rate: line.item.gst_rate,
              mrp: line.item.mrp,
            })),
          interState: isInterState(ourGst, order.store.gst_number),
          last: status === "Delivered",
          date: today,
        });
      }

      // 3. Order the shortage: one purchase order per vendor.
      const byVendor = new Map();
      plan.lines
        .filter((line) => line.order_qty > 0)
        .forEach((line) => {
          const group = byVendor.get(line.offer.vendor.id) || [];
          group.push(line);
          byVendor.set(line.offer.vendor.id, group);
        });

      const expected = new Date(today.getTime() + SHORTAGE_LEAD_DAYS * 24 * 60 * 60 * 1000);
      const numberBase = Date.now();
      const purchaseOrders = [];

      for (const group of byVendor.values()) {
        const vendor = group[0].offer.vendor;

        const poLines = group.map((line) => ({
          product_id: line.product_id,
          ordered_qty: line.order_qty,
          unit_price: Number(line.offer.purchase_price),
          gst_rate: Number(line.item.product.gst_rate),
        }));

        const totals = calculateOrderTotals(
          poLines.map((l) => ({ ...l, quantity: l.ordered_qty })),
          0,
          isInterState(ourGst, vendor.gst_number)
        );

        const po = await tx.purchaseOrder.create({
          data: {
            wholesaler_id: wholesalerId,
            vendor_id: vendor.id,
            po_number: `PO-${numberBase + purchaseOrders.length}`,
            order_date: today,
            expected_date: expected,
            notes: `Shortage for store order ${order.so_number}`,
            total_amount: totals.grand_total,
            store_order_id: order.id,
            items: { create: poLines },
          },
          select: { id: true, po_number: true },
        });

        purchaseOrders.push({ ...po, vendor_name: vendor.vendor_name });
      }

      // 4. New status.
      await tx.storeOrder.update({
        where: { id: order.id },
        data: {
          status,
          ...(plan.deliver_qty > 0 ? { delivered_at: today } : {}),
        },
      });

      return {
        delivered_qty: plan.deliver_qty,
        sales_invoice: salesInvoice,
        purchase_orders: purchaseOrders,
        delivered_products: plan.lines
          .filter((line) => line.deliver_qty > 0)
          .map((line) => line.item.product),
      };
    }, TRANSACTION_OPTIONS);

    // Products that fell below their min stock.
    const stock = await getStockByProduct(
      prisma,
      wholesalerId,
      result.delivered_products.map((p) => p.id)
    );

    const lowStock = result.delivered_products
      .filter((p) => (stock.get(p.id) || 0) < p.min_stock)
      .map((p) => ({
        product_id: p.id,
        name: p.name,
        stock: stock.get(p.id) || 0,
        min_stock: p.min_stock,
      }));

    return res.status(200).json({
      success: true,
      message: "Store order delivered",
      delivered_qty: result.delivered_qty,
      sales_invoice: result.sales_invoice,
      purchase_orders: result.purchase_orders,
      low_stock: lowStock,
      store_order: await loadOrderDetails(wholesalerId, id),
    });
  } catch (error) {
    return handleError(res, error, "Deliver store order error", "Failed to deliver store order");
  }
};


// ========================================
// Cancel Store Order
// ========================================

// Cancels whatever has not been delivered yet: the whole order when nothing
// was delivered (Cancelled), otherwise the rest (Partially Closed).
export const cancelStoreOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);

    await prisma.$transaction(async (tx) => {
      await lockStoreOrder(tx, id);

      const order = await tx.storeOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: { items: true },
      });

      if (!order) {
        throw createError(404, "Store order not found");
      }

      if (!OPEN_STATUSES.includes(order.status)) {
        throw createError(400, "This order is already closed");
      }

      for (const item of order.items) {
        const remaining = remainingQty(item);
        if (remaining <= 0) continue;

        await tx.storeOrderItem.update({
          where: { id: item.id },
          data: { cancelled_qty: { increment: remaining } },
        });

        item.cancelled_qty += remaining;
      }

      await tx.storeOrder.update({
        where: { id: order.id },
        data: { status: getOrderStatus(order.items) },
      });
    }, TRANSACTION_OPTIONS);

    return res.status(200).json({
      success: true,
      message: "Store order cancelled",
      store_order: await loadOrderDetails(wholesalerId, id),
    });
  } catch (error) {
    return handleError(res, error, "Cancel store order error", "Failed to cancel store order");
  }
};
