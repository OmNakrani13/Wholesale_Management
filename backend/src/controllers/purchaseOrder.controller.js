import prisma from "../config/prisma.js";

import {
  calculateOrderTotals,
  isInterState,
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
        select: { id: true, name: true, sku: true, unit: true },
      },
    },
  },
};

// A purchase order can still bring stock while it is Pending or Partially Received.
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

const getVendorMap = async (wholesalerId, vendorIds) => {
  const vendors = await prisma.vendor.findMany({
    where: { wholesaler_id: wholesalerId, id: { in: [...new Set(vendorIds)] } },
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

// Pending -> Partially Received -> Received, from the received quantities.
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

    const po = await prisma.purchaseOrder.findFirst({
      where: { id, wholesaler_id: wholesalerId },
      include: {
        ...ITEMS_INCLUDE,
        store_order: { select: { id: true, so_number: true } },
        invoices: {
          orderBy: { id: "asc" },
          select: { id: true, invoice_number: true, invoice_date: true },
        },
      },
    });

    if (!po) {
      throw createError(404, "Purchase order not found");
    }

    const [vendorMap, ourGst, stock] = await Promise.all([
      getVendorMap(wholesalerId, [po.vendor_id]),
      getWholesalerGst(wholesalerId),
      getStockByProduct(prisma, wholesalerId, po.items.map((i) => i.product_id)),
    ]);

    const formatted = formatPO(po, vendorMap);

    formatted.items = formatted.items.map((item) => ({
      ...item,
      available_stock: stock.get(item.product_id) || 0,
    }));

    formatted.totals = calculateOrderTotals(
      formatted.items.map((item) => ({
        quantity: item.ordered_qty,
        unit_price: item.unit_price,
        gst_rate: item.gst_rate,
      })),
      formatted.discount,
      isInterState(ourGst, formatted.vendor?.gst_number)
    );

    return res.status(200).json({
      success: true,
      purchase_order: formatted,
    });
  } catch (error) {
    return handleError(res, error, "Get purchase order error", "Failed to fetch purchase order");
  }
};

export const createPurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const { vendor_id, order_date, expected_date, notes, discount, items } = req.body;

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

    // Every product must be an active product this vendor supplies.
    const vendorProducts = await prisma.vendorProduct.findMany({
      where: {
        vendor_id: vendor.id,
        is_active: true,
        product_id: { in: items.map((item) => item.product_id) },
        product: { wholesaler_id: wholesalerId, status: "Active" },
      },
      select: {
        product_id: true,
        product: { select: { gst_rate: true } },
      },
    });

    const gstRates = new Map(
      vendorProducts.map((vp) => [vp.product_id, Number(vp.product.gst_rate)])
    );

    if (items.some((item) => !gstRates.has(item.product_id))) {
      throw createError(400, "One or more products are not supplied by this vendor");
    }

    const lines = items.map((item) => ({
      product_id: item.product_id,
      ordered_qty: item.quantity,
      unit_price: item.purchase_price,
      gst_rate: gstRates.get(item.product_id),
    }));

    const totals = calculateOrderTotals(
      lines.map((line) => ({ ...line, quantity: line.ordered_qty })),
      discount,
      isInterState(await getWholesalerGst(wholesalerId), vendor.gst_number)
    );

    const created = await prisma.purchaseOrder.create({
      data: {
        wholesaler_id: wholesalerId,
        vendor_id: vendor.id,
        po_number: `PO-${Date.now()}`,
        order_date: new Date(order_date),
        expected_date: expected_date ? new Date(expected_date) : null,
        notes,
        discount: totals.discount,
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

// Pending: the whole order is cancelled.
// Partially Received: the rest is closed and the order becomes Partially Closed.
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

// Each received line becomes its own stock batch with the price paid,
// so the same product bought at different prices is kept apart.
export const receivePurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id);
    const { items, close_remaining } = req.body;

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
        if (entry.received_qty === 0) continue;

        const poItem = po.items.find((i) => i.id === entry.item_id);

        if (!poItem) {
          throw createError(400, "Item does not belong to this purchase order");
        }

        if (receipts.some((r) => r.poItem.id === poItem.id)) {
          throw createError(400, "Each product can be received only once per request");
        }

        const remaining = poItem.ordered_qty - poItem.received_qty;

        if (entry.received_qty > remaining) {
          throw createError(400, `You can receive at most ${remaining} more of this product`);
        }

        receipts.push({
          poItem,
          quantity: entry.received_qty,
          unitPrice: entry.unit_price ?? Number(poItem.unit_price),
        });
      }

      if (receipts.length === 0 && !close_remaining) {
        throw createError(400, "Enter a receiving quantity for at least one product");
      }

      const productIds = receipts.map((r) => r.poItem.product_id);

      await lockProducts(tx, productIds);

      const stock = await getStockByProduct(tx, wholesalerId, productIds);

      for (const { poItem, quantity, unitPrice } of receipts) {
        const previousStock = stock.get(poItem.product_id) || 0;

        await tx.purchaseOrderItem.update({
          where: { id: poItem.id },
          data: { received_qty: { increment: quantity } },
        });

        const batch = await tx.inventoryBatch.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: poItem.product_id,
            purchase_order_id: po.id,
            unit_price: unitPrice,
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
            unit_price: unitPrice,
            reason: `Received from ${po.po_number}`,
            reference_type: "PURCHASE_ORDER",
            reference_id: po.id,
          },
        });

        poItem.received_qty += quantity;
        stock.set(poItem.product_id, previousStock + quantity);
      }

      const status = getReceiveStatus(po.items, close_remaining);

      // A purchase invoice for what was received, at the prices paid.
      if (receipts.length > 0) {
        const ourGst = await getWholesalerGst(wholesalerId, tx);

        const vendor = await tx.vendor.findUnique({
          where: { id: po.vendor_id },
          select: { gst_number: true },
        });

        await createPurchaseInvoice(tx, {
          wholesalerId,
          po,
          lines: receipts.map(({ poItem, quantity, unitPrice }) => ({
            product_id: poItem.product_id,
            quantity,
            unit_price: unitPrice,
            gst_rate: poItem.gst_rate,
          })),
          interState: isInterState(ourGst, vendor?.gst_number),
          last: status === "Received",
          date: new Date(),
        });
      }

      return tx.purchaseOrder.update({
        where: { id: po.id },
        data: { status },
        include: ITEMS_INCLUDE,
      });
    }, TRANSACTION_OPTIONS);

    const vendorMap = await getVendorMap(wholesalerId, [updated.vendor_id]);

    return res.status(200).json({
      success: true,
      message: "Purchase order items received into inventory",
      purchase_order: formatPO(updated, vendorMap),
    });
  } catch (error) {
    return handleError(res, error, "Receive purchase order error", "Failed to receive purchase order items");
  }
};
