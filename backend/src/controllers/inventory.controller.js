import prisma from "../config/prisma.js";
import {
  TRANSACTION_OPTIONS,
  lockProducts,
  takeStockFIFO,
} from "../utils/stock.js";

const createError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

// total stock and value from the batches
const aggregateBatches = (batches) => {
  let current_stock = 0;
  let total_value = 0;

  for (const batch of batches) {
    const qty = Number(batch.quantity) || 0;
    const price = Number(batch.unit_price) || 0;
    current_stock += qty;
    total_value += qty * price;
  }

  return { current_stock, total_value };
};

export const getInventorySummary = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const products = await prisma.product.findMany({
      where: { wholesaler_id: wholesalerId },
      select: {
        id: true,
        min_stock: true,
        inventory_batches: {
          where: { quantity: { gt: 0 } },
          select: { quantity: true, unit_price: true },
        },
      },
    });

    let total_stock_units = 0;
    let low_stock_products = 0;
    let out_of_stock_products = 0;
    let total_inventory_value = 0;

    for (const product of products) {
      const { current_stock, total_value } = aggregateBatches(
        product.inventory_batches
      );

      total_stock_units += current_stock;
      total_inventory_value += total_value;

      if (current_stock === 0) {
        out_of_stock_products += 1;
      } else if (current_stock < product.min_stock) {
        // equal to min stock is still ok
        low_stock_products += 1;
      }
    }

    return res.status(200).json({
      success: true,
      summary: {
        total_products: products.length,
        total_stock_units,
        low_stock_products,
        out_of_stock_products,
        total_inventory_value: Number(total_inventory_value.toFixed(2)),
      },
    });
  } catch (error) {
    console.error("Inventory summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory summary",
    });
  }
};

export const getInventory = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const products = await prisma.product.findMany({
      where: { wholesaler_id: wholesalerId },
      orderBy: { name: "asc" },
      select: {
        id: true,
        sku: true,
        name: true,
        unit: true,
        selling_price: true,
        mrp: true,
        gst_rate: true,
        min_stock: true,
        status: true,
        inventory_batches: {
          where: { quantity: { gt: 0 } },
          orderBy: { created_at: "asc" },
          select: {
            id: true,
            purchase_order_id: true,
            unit_price: true,
            selling_price: true,
            quantity: true,
            created_at: true,
          },
        },
      },
    });

    const inventory = products.map((product) => {
      const { current_stock, total_value } = aggregateBatches(
        product.inventory_batches
      );

      return {
        id: product.id,
        product_id: product.id,
        sku: product.sku,
        name: product.name,
        unit: product.unit,
        selling_price: Number(product.selling_price),
        mrp: Number(product.mrp),
        gst_rate: Number(product.gst_rate),
        min_stock: product.min_stock,
        status: product.status,
        available_stock: current_stock,
        current_stock,
        purchase_cost:
          current_stock > 0
            ? Number((total_value / current_stock).toFixed(2))
            : 0,
        stock_value: Number(total_value.toFixed(2)),
        total_value: Number(total_value.toFixed(2)),
        batches: product.inventory_batches.map((b) => ({
          ...b,
          unit_price: Number(b.unit_price),
          selling_price: b.selling_price !== null ? Number(b.selling_price) : null,
        })),
      };
    });

    return res.status(200).json({
      success: true,
      inventory,
    });
  } catch (error) {
    console.error("Get inventory error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch inventory",
    });
  }
};

export const adjustStock = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const productId = Number(req.params.productId);
    const { new_stock, expected_stock, reason, unit_price } = req.body;

    if (!Number.isSafeInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const targetStock = Number(new_stock);
    if (!Number.isSafeInteger(targetStock) || targetStock < 0) {
      return res.status(400).json({
        success: false,
        message: "new_stock must be a non-negative integer",
      });
    }

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({
        success: false,
        message: "Adjustment reason is required",
      });
    }

    // stock the page showed, to catch changes made meanwhile
    const expectedStock =
      expected_stock === undefined || expected_stock === null
        ? null
        : Number(expected_stock);
    if (
      expectedStock !== null &&
      (!Number.isSafeInteger(expectedStock) || expectedStock < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "expected_stock must be a non-negative integer",
      });
    }

    const costPrice =
      unit_price === undefined || unit_price === null ? null : Number(unit_price);
    if (costPrice !== null && !(Number.isFinite(costPrice) && costPrice > 0)) {
      return res.status(400).json({
        success: false,
        message: "unit_price must be more than 0",
      });
    }

    const product = await prisma.product.findFirst({
      where: { id: productId, wholesaler_id: wholesalerId },
      select: { id: true, purchase_price: true, selling_price: true },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const movement = await prisma.$transaction(async (tx) => {
      // wait for deliveries touching the same batches
      await lockProducts(tx, [productId]);

      const batches = await tx.inventoryBatch.findMany({
        where: { wholesaler_id: wholesalerId, product_id: productId },
        orderBy: [{ created_at: "asc" }, { id: "asc" }],
      });

      const previousStock = batches.reduce((sum, b) => sum + b.quantity, 0);
      const delta = targetStock - previousStock;

      // stock changed since the page loaded
      if (expectedStock !== null && expectedStock !== previousStock) {
        throw createError(
          409,
          `Stock changed to ${previousStock} while you were editing. Check it and try again.`
        );
      }

      if (delta === 0) {
        throw createError(400, "New stock is the same as current stock.");
      }

      const reasonText = String(reason).trim();

      if (delta < 0) {
        // oldest batch first (FIFO)
        await takeStockFIFO(tx, {
          wholesalerId,
          productId,
          quantity: -delta,
          previousStock,
          reason: reasonText,
          referenceType: "MANUAL",
          referenceId: null,
          type: "ADJUSTMENT",
        });

        return {
          product_id: productId,
          type: "ADJUSTMENT",
          quantity_change: delta,
          previous_stock: previousStock,
          new_stock: targetStock,
          reason: reasonText,
        };
      }

      // added stock is valued at cost: price sent, else purchase price
      let cost = costPrice;

      if (cost === null && Number(product.purchase_price) > 0) {
        cost = Number(product.purchase_price);
      }

      // no purchase price yet, fall back to selling price
      if (cost === null) cost = Number(product.selling_price);

      const batch = await tx.inventoryBatch.create({
        data: {
          wholesaler_id: wholesalerId,
          product_id: productId,
          unit_price: cost,
          quantity: delta,
        },
      });

      return tx.stockMovement.create({
        data: {
          wholesaler_id: wholesalerId,
          product_id: productId,
          batch_id: batch.id,
          type: "ADJUSTMENT",
          quantity_change: delta,
          previous_stock: previousStock,
          new_stock: targetStock,
          unit_price: cost,
          reason: reasonText,
          reference_type: "MANUAL",
        },
      });
    }, TRANSACTION_OPTIONS);

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      movement,
    });
  } catch (error) {
    if (error.status === 400 || error.status === 409) {
      return res.status(error.status).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Adjust stock error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to adjust stock",
    });
  }
};
