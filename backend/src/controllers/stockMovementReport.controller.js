import prisma from "../config/prisma.js";
import { StockMovementType } from "../generated/prisma/client.ts";
import {
  createError,
  getDateRange,
  getId,
  handleError,
} from "../utils/reports.js";


// ========================================
// Helpers
// ========================================

const MOVEMENT_TYPES = Object.values(StockMovementType);

const roundMoney = (value) => Math.round(value * 100) / 100;

const getType = (value) => {
  if (value === undefined || value === "") return undefined;

  const type = String(value);

  if (!MOVEMENT_TYPES.includes(type)) {
    throw createError(400, "Invalid movement type");
  }

  return type;
};

// PO / SO numbers for the movements, in two queries
const getReferenceNumbers = async (wholesalerId, movements) => {
  const idsOf = (type) => [
    ...new Set(
      movements
        .filter((m) => m.reference_type === type && m.reference_id)
        .map((m) => m.reference_id)
    ),
  ];

  const poIds = idsOf("PURCHASE_ORDER");
  const soIds = idsOf("STORE_ORDER");

  const purchaseOrders = poIds.length
    ? await prisma.purchaseOrder.findMany({
      where: { wholesaler_id: wholesalerId, id: { in: poIds } },
      select: { id: true, po_number: true },
    })
    : [];

  const storeOrders = soIds.length
    ? await prisma.storeOrder.findMany({
      where: { wholesaler_id: wholesalerId, id: { in: soIds } },
      select: { id: true, so_number: true },
    })
    : [];

  return {
    PURCHASE_ORDER: new Map(purchaseOrders.map((po) => [po.id, po.po_number])),
    STORE_ORDER: new Map(storeOrders.map((so) => [so.id, so.so_number])),
  };
};


// ========================================
// Stock Movement Report
// GET /api/inventory/movements/report?from&to&product_id&type
// ========================================

export const getStockMovementReport = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const createdAt = getDateRange(req.query);
    const type = getType(req.query.type);

    const productId =
      req.query.product_id === undefined || req.query.product_id === ""
        ? undefined
        : getId(req.query.product_id, "product");

    const movements = await prisma.stockMovement.findMany({
      where: {
        wholesaler_id: wholesalerId,
        ...(Object.keys(createdAt).length && { created_at: createdAt }),
        ...(productId && { product_id: productId }),
        ...(type && { type }),
      },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      select: {
        id: true,
        created_at: true,
        type: true,
        quantity_change: true,
        previous_stock: true,
        new_stock: true,
        unit_price: true,
        reason: true,
        reference_type: true,
        reference_id: true,
        product: {
          select: { id: true, name: true, sku: true, unit: true },
        },
      },
    });

    const numbers = await getReferenceNumbers(wholesalerId, movements);

    const summary = {
      movements: movements.length,
      units_in: 0,
      units_out: 0,
      net_change: 0,
      value_in: 0,
      value_out: 0,
    };

    const rows = movements.map((m) => {
      const unitPrice = m.unit_price !== null ? Number(m.unit_price) : null;
      const quantity = Math.abs(m.quantity_change);
      const value = unitPrice !== null ? roundMoney(quantity * unitPrice) : null;

      if (m.quantity_change >= 0) {
        summary.units_in += quantity;
        summary.value_in += value ?? 0;
      } else {
        summary.units_out += quantity;
        summary.value_out += value ?? 0;
      }

      return {
        id: m.id,
        created_at: m.created_at,
        type: m.type,
        quantity_change: m.quantity_change,
        previous_stock: m.previous_stock,
        new_stock: m.new_stock,
        unit_price: unitPrice,
        value,
        reason: m.reason,
        reference_type: m.reference_type,
        reference_id: m.reference_id,
        reference_number: numbers[m.reference_type]?.get(m.reference_id) ?? null,
        product: m.product,
      };
    });

    summary.net_change = summary.units_in - summary.units_out;
    summary.value_in = roundMoney(summary.value_in);
    summary.value_out = roundMoney(summary.value_out);

    return res.status(200).json({
      success: true,
      movements: rows,
      summary,
    });
  } catch (error) {
    return handleError(
      res,
      error,
      "Stock movement report error",
      "Failed to fetch stock movement report"
    );
  }
};
