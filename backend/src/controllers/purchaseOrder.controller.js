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
  lockPurchaseOrder,
  getStockByProduct,
} from "../utils/stock.js";
import { createPurchaseInvoice } from "../utils/invoices.js";


const VENDOR_SELECT = {
  id: true,
  vendor_name: true,
  contact_person: true,
  phone: true,
  email: true,
  gst_number: true,
  address: true,
};

const ITEMS_INCLUDE = {
  items: {
    orderBy: { id: "asc" },
    include: {
      product: {
        select: { id: true, name: true, sku: true, unit: true, purchase_price: true },
      },
    },
  },
};

// POs that can still bring stock
const OPEN_STATUSES = ["Pending", "Partially_Received"];


const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const getId = (value) => {
  const id = Number(value);

  if (!Number.isSafeInteger(id) || id <= 0 || id > 2147483647) {
    throw createError(400, "Invalid purchase order ID");
  }

  return id;
};

const handleError = (res, error, label, fallback) => {
  if (error.status) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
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


const formatStatus = (status) =>
  status === "Partially_Received"
    ? "Partially Received"
    : status === "Partially_Closed"
      ? "Partially Closed"
      : status;

const formatPO = (po, vendorMap = {}) => {
  const items = (po.items || []).map((item) => ({
    ...item,
    ...(item.product?.purchase_price !== undefined && {
      product: { ...item.product, purchase_price: Number(item.product.purchase_price) },
    }),
    unit_price: Number(item.unit_price),
    gst_rate: Number(item.gst_rate),
    remaining_qty: Math.max(0, item.ordered_qty - item.received_qty),
  }));

  return {
    ...po,
    status: formatStatus(po.status),
    discount: Number(po.discount),
    total_amount: Number(po.total_amount),
    vendor: vendorMap[po.vendor_id] || null,
    vendor_name: vendorMap[po.vendor_id]?.vendor_name || "",
    total_items: items.length,
    total_quantity: items.reduce((total, item) => total + item.ordered_qty, 0),
    received_quantity: items.reduce((total, item) => total + item.received_qty, 0),
    items,
  };
};

// no vendorIds -> every vendor
const getVendorMap = async (wholesalerId, vendorIds) => {
  const vendors = await prisma.vendor.findMany({
    where: {
      wholesaler_id: wholesalerId,
      ...(vendorIds && { id: { in: [...new Set(vendorIds)] } }),
    },
    select: VENDOR_SELECT,
  });

  return Object.fromEntries(vendors.map((v) => [v.id, v]));
};

const getWholesalerGst = async (wholesalerId, db = prisma) => {
  const wholesaler = await db.wholesaler.findUnique({
    where: { id: wholesalerId },
    select: { gst_number: true },
  });

  return wholesaler?.gst_number || "";
};

// Pending -> Partially Received -> Received
const getReceiveStatus = (items, closeRemaining) => {
  const allReceived = items.every((i) => i.received_qty >= i.ordered_qty);
  const anyReceived = items.some((i) => i.received_qty > 0);

  if (allReceived) return "Received";
  if (closeRemaining) return anyReceived ? "Partially_Closed" : "Cancelled";
  return anyReceived ? "Partially_Received" : "Pending";
};


export const getPurchaseOrders = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const [orders, vendors] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: { created_at: "desc" },
        include: ITEMS_INCLUDE,
      }),
      prisma.vendor.findMany({
        where: { wholesaler_id: wholesalerId },
        select: VENDOR_SELECT,
      }),
    ]);

    const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));

    return res.status(200).json({
      success: true,
      orders: orders.map((po) => formatPO(po, vendorMap)),
    });
  } catch (error) {
    return handleError(res, error, "Get purchase orders error", "Failed to fetch purchase orders");
  }
};

export const getPurchaseOrderById = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);

    // one round trip, vendors and stock are read for the whole business
    const [po, vendorMap, ourGst, stock] = await Promise.all([
      prisma.purchaseOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: {
          ...ITEMS_INCLUDE,
          store_order: { select: { id: true, so_number: true } },
          invoices: {
            orderBy: { id: "asc" },
            select: { id: true, invoice_number: true, invoice_date: true },
          },
        },
      }),
      getVendorMap(wholesalerId),
      getWholesalerGst(wholesalerId),
      getStockByProduct(prisma, wholesalerId),
    ]);

    if (!po) {
      throw createError(404, "Purchase order not found");
    }

    const formatted = formatPO(po, vendorMap);

    formatted.items = formatted.items.map((item) => ({
      ...item,
      available_stock: stock.get(item.product_id) || 0,
    }));

    // vendor in another state -> IGST (receive form uses it too)
    formatted.is_inter_state = isInterState(ourGst, formatted.vendor?.gst_number);

    formatted.totals = calculateOrderTotals(
      formatted.items.map((item) => ({
        quantity: item.ordered_qty,
        unit_price: item.unit_price,
        gst_rate: item.gst_rate,
      })),
      formatted.discount,
      formatted.is_inter_state
    );

    return res.status(200).json({
      success: true,
      purchase_order: formatted,
    });
  } catch (error) {
    return handleError(res, error, "Get purchase order error", "Failed to fetch purchase order");
  }
};

// today's date in India for a DATE column
const todayInIndia = () =>
  new Date(`${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())}T00:00:00Z`);

// price is only an estimate here, the real one is entered at receiving
export const createPurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const { vendor_id, items } = req.body;

    const vendor = await prisma.vendor.findFirst({
      where: { id: vendor_id, wholesaler_id: wholesalerId },
      select: { ...VENDOR_SELECT, status: true },
    });

    if (!vendor) {
      throw createError(404, "Vendor not found");
    }

    if (vendor.status !== "Active") {
      throw createError(400, "Purchase orders can only be created for active vendors");
    }

    // any vendor can supply any active product
    const products = await prisma.product.findMany({
      where: {
        id: { in: items.map((item) => item.product_id) },
        wholesaler_id: wholesalerId,
        status: "Active",
      },
      select: { id: true, gst_rate: true, purchase_price: true },
    });

    const productMap = new Map(products.map((product) => [product.id, product]));

    if (items.some((item) => !productMap.has(item.product_id))) {
      throw createError(400, "One or more products are not active products");
    }

    const lines = items.map((item) => ({
      product_id: item.product_id,
      ordered_qty: item.quantity,
      unit_price: Number(productMap.get(item.product_id).purchase_price),
      gst_rate: Number(productMap.get(item.product_id).gst_rate),
    }));

    const totals = calculateOrderTotals(
      lines.map((line) => ({ ...line, quantity: line.ordered_qty })),
      0,
      isInterState(await getWholesalerGst(wholesalerId), vendor.gst_number)
    );

    const created = await prisma.purchaseOrder.create({
      data: {
        wholesaler_id: wholesalerId,
        vendor_id: vendor.id,
        po_number: `PO-${Date.now()}`,
        order_date: todayInIndia(),
        total_amount: totals.grand_total,
        items: {
          create: lines,
        },
      },
      include: ITEMS_INCLUDE,
    });

    return res.status(201).json({
      success: true,
      message: "Purchase order created successfully",
      purchase_order: formatPO(created, { [vendor.id]: vendor }),
    });
  } catch (error) {
    return handleError(res, error, "Create purchase order error", "Failed to create purchase order");
  }
};

// Pending -> Cancelled, Partially Received -> Partially Closed
export const cancelPurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);

    const updated = await prisma.$transaction(async (tx) => {
      await lockPurchaseOrder(tx, id);

      const po = await tx.purchaseOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        select: { id: true, status: true },
      });

      if (!po) {
        throw createError(404, "Purchase order not found");
      }

      if (!OPEN_STATUSES.includes(po.status)) {
        throw createError(400, `A ${formatStatus(po.status)} purchase order cannot be cancelled`);
      }

      return tx.purchaseOrder.update({
        where: { id: po.id },
        data: {
          status: po.status === "Pending" ? "Cancelled" : "Partially_Closed",
        },
        include: ITEMS_INCLUDE,
      });
    }, TRANSACTION_OPTIONS);

    const vendorMap = await getVendorMap(wholesalerId, [updated.vendor_id]);

    return res.status(200).json({
      success: true,
      message: "Purchase order cancelled",
      purchase_order: formatPO(updated, vendorMap),
    });
  } catch (error) {
    return handleError(res, error, "Cancel purchase order error", "Failed to cancel purchase order");
  }
};

// each received line is its own batch, at cost after product discount
// defective qty is not stocked or paid, it stays pending on the order
export const receivePurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);
    const { items, discount, close_remaining } = req.body;

    const updated = await prisma.$transaction(async (tx) => {
      await lockPurchaseOrder(tx, id);

      const po = await tx.purchaseOrder.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: { items: true },
      });

      if (!po) {
        throw createError(404, "Purchase order not found");
      }

      if (!OPEN_STATUSES.includes(po.status)) {
        throw createError(400, `Cannot receive items for a ${formatStatus(po.status)} purchase order`);
      }

      const receipts = [];

      for (const entry of items) {
        if (entry.received_qty === 0 && entry.damaged_qty === 0) continue;

        const poItem = po.items.find((i) => i.id === entry.item_id);

        if (!poItem) {
          throw createError(400, "Item does not belong to this purchase order");
        }

        if (receipts.some((r) => r.poItem.id === poItem.id)) {
          throw createError(400, "Each product can be received only once per request");
        }

        const remaining = poItem.ordered_qty - poItem.received_qty;

        if (entry.received_qty + entry.damaged_qty > remaining) {
          throw createError(
            400,
            `Received and defective together can be at most ${remaining} for this product`
          );
        }

        receipts.push({
          poItem,
          quantity: entry.received_qty,
          damaged: entry.damaged_qty,
          unitPrice: entry.unit_price ?? Number(poItem.unit_price),
          discountPercent: entry.discount_percent,
        });
      }

      if (receipts.length === 0 && !close_remaining) {
        throw createError(400, "Enter a receiving or defective quantity for at least one product");
      }

      // only good qty is paid for
      const paid = receipts.filter((r) => r.quantity > 0);

      const subtotal = roundMoney(
        paid.reduce(
          (total, r) =>
            total +
            lineAmount({
              quantity: r.quantity,
              unit_price: r.unitPrice,
              discount_percent: r.discountPercent,
            }),
          0
        )
      );

      if (discount > subtotal) {
        throw createError(
          400,
          `Discount cannot be more than the subtotal of this receipt (${subtotal.toFixed(2)})`
        );
      }

      const productIds = paid.map((r) => r.poItem.product_id);

      await lockProducts(tx, productIds);

      const stock = await getStockByProduct(tx, wholesalerId, productIds);

      for (const { poItem, quantity, damaged, unitPrice, discountPercent } of receipts) {
        await tx.purchaseOrderItem.update({
          where: { id: poItem.id },
          data: {
            received_qty: { increment: quantity },
            damaged_qty: { increment: damaged },
          },
        });

        poItem.received_qty += quantity;

        if (quantity === 0) continue;

        const previousStock = stock.get(poItem.product_id) || 0;
        const cost = roundMoney(unitPrice * (1 - discountPercent / 100));

        const batch = await tx.inventoryBatch.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: poItem.product_id,
            purchase_order_id: po.id,
            unit_price: cost,
            quantity,
          },
        });

        await tx.stockMovement.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: poItem.product_id,
            batch_id: batch.id,
            type: "PURCHASE_RECEIPT",
            quantity_change: quantity,
            previous_stock: previousStock,
            new_stock: previousStock + quantity,
            unit_price: cost,
            reason: `Received from ${po.po_number}`,
            reference_type: "PURCHASE_ORDER",
            reference_id: po.id,
          },
        });

        // latest price paid becomes the purchase price
        await tx.product.update({
          where: { id: poItem.product_id },
          data: { purchase_price: unitPrice },
        });

        stock.set(poItem.product_id, previousStock + quantity);
      }

      const status = getReceiveStatus(po.items, close_remaining);

      let purchaseInvoice = null;

      if (paid.length > 0) {
        const ourGst = await getWholesalerGst(wholesalerId, tx);

        const vendor = await tx.vendor.findUnique({
          where: { id: po.vendor_id },
          select: { gst_number: true },
        });

        purchaseInvoice = await createPurchaseInvoice(tx, {
          wholesalerId,
          po,
          lines: receipts.map(({ poItem, quantity, damaged, unitPrice, discountPercent }) => ({
            product_id: poItem.product_id,
            quantity,
            damaged_qty: damaged,
            unit_price: unitPrice,
            discount_percent: discountPercent,
            gst_rate: poItem.gst_rate,
          })),
          discount,
          interState: isInterState(ourGst, vendor?.gst_number),
          date: new Date(),
        });
      }

      const order = await tx.purchaseOrder.update({
        where: { id: po.id },
        data: { status },
        include: ITEMS_INCLUDE,
      });

      return { order, purchaseInvoice };
    }, TRANSACTION_OPTIONS);

    const vendorMap = await getVendorMap(wholesalerId, [updated.order.vendor_id]);

    return res.status(200).json({
      success: true,
      message: "Purchase order items received into inventory",
      purchase_order: formatPO(updated.order, vendorMap),
      purchase_invoice: updated.purchaseInvoice,
    });
  } catch (error) {
    return handleError(res, error, "Receive purchase order error", "Failed to receive purchase order items");
  }
};
