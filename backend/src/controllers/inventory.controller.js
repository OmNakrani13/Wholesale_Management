import prisma from "../config/prisma.js";
import { lockProducts } from "../utils/stock.js";

/**
 * Compute total stock and value for a product from its price batches.
 */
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
      } else if (current_stock <= product.min_stock) {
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

export const getStockMovements = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const [movements, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: { created_at: "desc" },
        skip,
        take: limit,
        include: {
          product: {
            select: { id: true, name: true, sku: true, unit: true },
          },
        },
      }),
      prisma.stockMovement.count({
        where: { wholesaler_id: wholesalerId },
      }),
    ]);

    // Show order numbers instead of IDs.
    const idsOf = (type) =>
      movements
        .filter((m) => m.reference_type === type && m.reference_id)
        .map((m) => m.reference_id);

    const [purchaseOrders, storeOrders] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where: { wholesaler_id: wholesalerId, id: { in: idsOf("PURCHASE_ORDER") } },
        select: { id: true, po_number: true },
      }),
      prisma.storeOrder.findMany({
        where: { wholesaler_id: wholesalerId, id: { in: idsOf("STORE_ORDER") } },
        select: { id: true, so_number: true },
      }),
    ]);

    const poNumbers = new Map(purchaseOrders.map((po) => [po.id, po.po_number]));
    const soNumbers = new Map(storeOrders.map((so) => [so.id, so.so_number]));

    const referenceOf = (m) => {
      if (m.reference_type === "PURCHASE_ORDER" && m.reference_id) {
        return poNumbers.get(m.reference_id) || `PO #${m.reference_id}`;
      }
      if (m.reference_type === "STORE_ORDER" && m.reference_id) {
        return soNumbers.get(m.reference_id) || `SO #${m.reference_id}`;
      }
      return "Manual";
    };

    return res.status(200).json({
      success: true,
      movements: movements.map((m) => ({
        ...m,
        product_name: m.product?.name || "Unknown Product",
        movement_type: m.quantity_change >= 0 ? "IN" : "OUT",
        quantity: Math.abs(m.quantity_change),
        remaining_stock: m.new_stock,
        reference_order: referenceOf(m),
        unit_price: m.unit_price !== null ? Number(m.unit_price) : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error("Get stock movements error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch stock movements",
    });
  }
};

export const adjustStock = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const productId = Number(req.params.productId);
    const { new_stock, reason, unit_price } = req.body;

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

    const product = await prisma.product.findFirst({
      where: { id: productId, wholesaler_id: wholesalerId },
      select: { id: true, selling_price: true },
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const movement = await prisma.$transaction(async (tx) => {
      // Deliveries change the same batches; wait for them to finish.
      await lockProducts(tx, [productId]);

      const batches = await tx.inventoryBatch.findMany({
        where: { wholesaler_id: wholesalerId, product_id: productId },
        orderBy: { created_at: "asc" },
      });

      const previousStock = batches.reduce((sum, b) => sum + b.quantity, 0);
      const delta = targetStock - previousStock;

      let batchId = null;
      const effectivePrice =
        unit_price !== undefined && unit_price !== null
          ? Number(unit_price)
          : Number(product.selling_price);

      if (delta > 0) {
        const batch = await tx.inventoryBatch.create({
          data: {
            wholesaler_id: wholesalerId,
            product_id: productId,
            unit_price: effectivePrice,
            quantity: delta,
          },
        });
        batchId = batch.id;
      } else if (delta < 0) {
        // Deduct FIFO across existing batches
        let remainingToDeduct = Math.abs(delta);
        for (const batch of batches) {
          if (remainingToDeduct <= 0) break;
          if (batch.quantity <= 0) continue;

          const deduct = Math.min(batch.quantity, remainingToDeduct);
          await tx.inventoryBatch.update({
            where: { id: batch.id },
            data: { quantity: batch.quantity - deduct },
          });
          remainingToDeduct -= deduct;
          batchId = batch.id;
        }
      }

      return tx.stockMovement.create({
        data: {
          wholesaler_id: wholesalerId,
          product_id: productId,
          batch_id: batchId,
          type: "ADJUSTMENT",
          quantity_change: delta,
          previous_stock: previousStock,
          new_stock: targetStock,
          unit_price: effectivePrice,
          reason: String(reason).trim(),
          reference_type: "MANUAL",
        },
      });
    });

    return res.status(200).json({
      success: true,
      message: "Stock adjusted successfully",
      movement,
    });
  } catch (error) {
    console.error("Adjust stock error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to adjust stock",
    });
  }
};
