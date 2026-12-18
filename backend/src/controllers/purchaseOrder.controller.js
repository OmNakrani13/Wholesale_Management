import prisma from "../config/prisma.js";

const formatStatus = (status) =>
  status === "Partially_Received"
    ? "Partially Received"
    : status === "Partially_Closed"
      ? "Partially Closed"
      : status;

const formatPO = (po, vendorMap = {}) => ({
  ...po,
  status: formatStatus(po.status),
  total_amount: Number(po.total_amount),
  vendor: vendorMap[po.vendor_id] || null,
  items: (po.items || []).map((item) => ({
    ...item,
    unit_price: Number(item.unit_price),
  })),
});

export const getPurchaseOrders = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const [orders, vendors] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: { created_at: "desc" },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true, sku: true, unit: true },
              },
            },
          },
        },
      }),
      prisma.vendor.findMany({
        where: { wholesaler_id: wholesalerId },
        select: { id: true, name: true, company_name: true, phone: true },
      }),
    ]);

    const vendorMap = Object.fromEntries(vendors.map((v) => [v.id, v]));

    return res.status(200).json({
      success: true,
      purchase_orders: orders.map((po) => formatPO(po, vendorMap)),
    });
  } catch (error) {
    console.error("Get purchase orders error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch purchase orders",
    });
  }
};

export const getPurchaseOrderById = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = Number(req.params.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid purchase order ID",
      });
    }

    const po = await prisma.purchaseOrder.findFirst({
      where: { id, wholesaler_id: wholesalerId },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, unit: true },
            },
          },
        },
      },
    });

    if (!po) {
      return res.status(404).json({
        success: false,
        message: "Purchase order not found",
      });
    }

    const vendor = await prisma.vendor.findFirst({
      where: { id: po.vendor_id, wholesaler_id: wholesalerId },
      select: { id: true, name: true, company_name: true, phone: true, email: true },
    });

    return res.status(200).json({
      success: true,
      purchase_order: formatPO(po, vendor ? { [vendor.id]: vendor } : {}),
    });
  } catch (error) {
    console.error("Get purchase order error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch purchase order",
    });
  }
};

export const createPurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const { vendor_id, expected_date, notes = "", items } = req.body;

    const vendorId = Number(vendor_id);
    if (!Number.isSafeInteger(vendorId) || vendorId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Valid vendor_id is required",
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one item is required",
      });
    }

    const vendor = await prisma.vendor.findFirst({
      where: { id: vendorId, wholesaler_id: wholesalerId },
      select: { id: true, name: true, company_name: true },
    });

    if (!vendor) {
      return res.status(404).json({
        success: false,
        message: "Vendor not found",
      });
    }

    let totalAmount = 0;
    const normalizedItems = items.map((item) => {
      const productId = Number(item.product_id);
      const orderedQty = Number(item.ordered_qty ?? item.quantity);
      const unitPrice = Number(item.unit_price ?? item.purchase_price);

      if (
        !Number.isSafeInteger(productId) ||
        productId <= 0 ||
        !Number.isSafeInteger(orderedQty) ||
        orderedQty <= 0 ||
        !Number.isFinite(unitPrice) ||
        unitPrice < 0
      ) {
        throw new Error("INVALID_ITEM");
      }

      totalAmount += orderedQty * unitPrice;

      return {
        product_id: productId,
        ordered_qty: orderedQty,
        unit_price: unitPrice,
      };
    });

    const poNumber = `PO-${Date.now()}`;

    const created = await prisma.purchaseOrder.create({
      data: {
        wholesaler_id: wholesalerId,
        vendor_id: vendorId,
        po_number: poNumber,
        expected_date: expected_date ? new Date(expected_date) : null,
        notes: String(notes || "").trim(),
        total_amount: totalAmount,
        items: {
          create: normalizedItems,
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: { id: true, name: true, sku: true, unit: true },
            },
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Purchase order created successfully",
      purchase_order: formatPO(created, { [vendor.id]: vendor }),
    });
  } catch (error) {
    if (error.message === "INVALID_ITEM") {
      return res.status(400).json({
        success: false,
        message: "Each item must have valid product_id, ordered_qty, and unit_price",
      });
    }
    console.error("Create purchase order error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create purchase order",
    });
  }
};

export const cancelPurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = Number(req.params.id);

    const po = await prisma.purchaseOrder.findFirst({
      where: { id, wholesaler_id: wholesalerId },
      select: { id: true, status: true },
    });

    if (!po) {
      return res.status(404).json({
        success: false,
        message: "Purchase order not found",
      });
    }

    if (po.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: "Only pending purchase orders can be cancelled",
      });
    }

    const updated = await prisma.purchaseOrder.update({
      where: { id: po.id },
      data: { status: "Cancelled" },
    });

    return res.status(200).json({
      success: true,
      message: "Purchase order cancelled",
      purchase_order: formatPO(updated),
    });
  } catch (error) {
    console.error("Cancel purchase order error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel purchase order",
    });
  }
};

export const receivePurchaseOrder = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = Number(req.params.id);
    const { items = [], close_remaining = false } = req.body;

    const po = await prisma.purchaseOrder.findFirst({
      where: { id, wholesaler_id: wholesalerId },
      include: { items: true },
    });

    if (!po) {
      return res.status(404).json({
        success: false,
        message: "Purchase order not found",
      });
    }

    if (po.status === "Cancelled" || po.status === "Received" || po.status === "Partially_Closed") {
      return res.status(400).json({
        success: false,
        message: `Cannot receive items for a ${formatStatus(po.status)} purchase order`,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      for (const entry of items) {
        const qty = Number(entry.received_qty ?? entry.quantity ?? 0);
        if (!Number.isSafeInteger(qty) || qty <= 0) continue;

        const poItem = po.items.find(
          (i) =>
            (entry.item_id && i.id === Number(entry.item_id)) ||
            (entry.product_id && i.product_id === Number(entry.product_id))
        );

        if (!poItem) continue;

        const remaining = poItem.ordered_qty - poItem.received_qty;
        const acceptQty = Math.min(qty, remaining);
        if (acceptQty <= 0) continue;

        const unitPrice =
          entry.unit_price !== undefined && entry.unit_price !== null
            ? Number(entry.unit_price)
            : Number(poItem.unit_price);

        await tx.purchaseOrderItem.update({
          where: { id: poItem.id },
          data: { received_qty: poItem.received_qty + acceptQty },
        });

        const existingBatches = await tx.inventoryBatch.findMany({
          where: { wholesaler_id: wholesalerId, product_id: poItem.product_id },
          select: { quantity: true },
        });
        const previousStock = existingBatches.reduce((s, b) => s + b.quantity, 0);

        // Create a dedicated batch for this price & PO receipt
        const batch = await tx.inventoryBatch.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: poItem.product_id,
            purchase_order_id: po.id,
            unit_price: unitPrice,
            quantity: acceptQty,
          },
        });

        await tx.stockMovement.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: poItem.product_id,
            batch_id: batch.id,
            type: "PURCHASE_RECEIPT",
            quantity_change: acceptQty,
            previous_stock: previousStock,
            new_stock: previousStock + acceptQty,
            unit_price: unitPrice,
            reason: `Received from ${po.po_number}`,
            reference_type: "PURCHASE_ORDER",
            reference_id: po.id,
          },
        });
      }

      const refreshedItems = await tx.purchaseOrderItem.findMany({
        where: { purchase_order_id: po.id },
      });

      const allReceived = refreshedItems.every(
        (i) => i.received_qty >= i.ordered_qty
      );
      const anyReceived = refreshedItems.some((i) => i.received_qty > 0);

      let nextStatus = po.status;
      if (allReceived) {
        nextStatus = "Received";
      } else if (close_remaining) {
        nextStatus = "Partially_Closed";
      } else if (anyReceived) {
        nextStatus = "Partially_Received";
      }

      return tx.purchaseOrder.update({
        where: { id: po.id },
        data: { status: nextStatus },
        include: {
          items: {
            include: {
              product: {
                select: { id: true, name: true, sku: true, unit: true },
              },
            },
          },
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Purchase order items received into inventory",
      purchase_order: formatPO(updated),
    });
  } catch (error) {
    console.error("Receive purchase order error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to receive purchase order items",
    });
  }
};
