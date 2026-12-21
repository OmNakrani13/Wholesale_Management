import { Prisma } from "../generated/prisma/client.ts";


// ========================================
// Transaction Options
// ========================================

// Receiving and delivering run many queries in one transaction;
// on a remote database that takes longer than Prisma's 5 second default.
export const TRANSACTION_OPTIONS = {
  maxWait: 10000,
  timeout: 30000,
};


// ========================================
// Row Locks
// ========================================

// Lock the products whose stock is about to change, so two requests
// cannot take the same batch quantity at the same time.
export const lockProducts = async (tx, productIds) => {
  const ids = [...new Set(productIds)].sort((a, b) => a - b);

  if (ids.length === 0) return;

  await tx.$queryRaw`SELECT id FROM products WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`;
};

export const lockPurchaseOrder = (tx, id) =>
  tx.$queryRaw`SELECT id FROM purchase_orders WHERE id = ${id} FOR UPDATE`;

export const lockStoreOrder = (tx, id) =>
  tx.$queryRaw`SELECT id FROM store_orders WHERE id = ${id} FOR UPDATE`;


// ========================================
// Current Stock
// ========================================

// Stock of each product = the quantity left in its batches.
export const getStockByProduct = async (db, wholesalerId, productIds) => {
  const stock = new Map(productIds.map((id) => [id, 0]));

  if (productIds.length === 0) return stock;

  const rows = await db.inventoryBatch.groupBy({
    by: ["product_id"],
    where: {
      wholesaler_id: wholesalerId,
      product_id: { in: productIds },
      quantity: { gt: 0 },
    },
    _sum: { quantity: true },
  });

  rows.forEach((row) => stock.set(row.product_id, row._sum.quantity || 0));

  return stock;
};


// ========================================
// Take Stock Out (FIFO)
// ========================================

// Takes the quantity from the oldest batches first and records one
// movement per batch used (SALE, or ADJUSTMENT for a manual decrease),
// at that batch's cost. Returns the product's new stock.
export const takeStockFIFO = async (
  tx,
  { wholesalerId, productId, quantity, previousStock, reason, referenceType, referenceId, type = "SALE" }
) => {
  const batches = await tx.inventoryBatch.findMany({
    where: {
      wholesaler_id: wholesalerId,
      product_id: productId,
      quantity: { gt: 0 },
    },
    orderBy: [{ created_at: "asc" }, { id: "asc" }],
  });

  let left = quantity;
  let stock = previousStock;
  const movements = [];

  for (const batch of batches) {
    if (left <= 0) break;

    const take = Math.min(batch.quantity, left);

    await tx.inventoryBatch.update({
      where: { id: batch.id },
      data: { quantity: { decrement: take } },
    });

    movements.push({
      wholesaler_id: wholesalerId,
      product_id: productId,
      batch_id: batch.id,
      type,
      quantity_change: -take,
      previous_stock: stock,
      new_stock: stock - take,
      unit_price: batch.unit_price,
      reason,
      reference_type: referenceType,
      reference_id: referenceId,
    });

    stock -= take;
    left -= take;
  }

  if (left > 0) {
    const error = new Error(
      type === "SALE" ? "Not enough stock to deliver" : "Not enough stock"
    );
    error.status = 409;
    throw error;
  }

  await tx.stockMovement.createMany({ data: movements });

  return stock;
};
