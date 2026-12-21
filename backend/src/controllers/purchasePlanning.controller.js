import prisma from "../config/prisma.js";

import { roundMoney } from "../utils/orderTotals.js";
import { getStockByProduct } from "../utils/stock.js";
import { handleError } from "../utils/reports.js";


// Store orders still need products while Pending or Partially Delivered;
// purchase orders still bring stock while Pending or Partially Received.
const OPEN_STORE_ORDER = ["Pending", "Partially_Delivered"];
const OPEN_PURCHASE_ORDER = ["Pending", "Partially_Received"];

const remainingQty = (item) =>
  Math.max(0, item.quantity - item.delivered_qty - item.cancelled_qty);

const addUnique = (list, entry) => {
  if (!list.some((e) => e.id === entry.id)) list.push(entry);
};


// ========================================
// Purchase Plan
// GET /api/purchase-planning
// ========================================

/**
 * For each product the open store orders need, or that is below its min stock:
 *   needed    = quantity still to deliver on open store orders
 *   min_stock = stock to keep (0 for an inactive product: it is not restocked)
 *   shortage  = needed + min_stock - stock
 *   on_order  = quantity still to arrive on open purchase orders
 *   to_order  = shortage - on_order (never below 0)
 * Products to order are grouped by their cheapest vendor (same price: the lower
 * vendor ID), one suggested purchase order per vendor.
 */
export const getPurchasePlan = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;

    const [products, storeOrders, purchaseOrders, offers] = await Promise.all([
      prisma.product.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: { name: "asc" },
        select: { id: true, name: true, sku: true, status: true, min_stock: true },
      }),
      prisma.storeOrder.findMany({
        where: { wholesaler_id: wholesalerId, status: { in: OPEN_STORE_ORDER } },
        orderBy: [{ order_date: "asc" }, { so_number: "asc" }],
        select: {
          id: true,
          so_number: true,
          items: {
            select: { product_id: true, quantity: true, delivered_qty: true, cancelled_qty: true },
          },
        },
      }),
      prisma.purchaseOrder.findMany({
        where: { wholesaler_id: wholesalerId, status: { in: OPEN_PURCHASE_ORDER } },
        orderBy: { id: "asc" },
        select: {
          id: true,
          po_number: true,
          store_order_id: true,
          items: { select: { product_id: true, ordered_qty: true, received_qty: true } },
        },
      }),
      prisma.vendorProduct.findMany({
        where: {
          is_active: true,
          vendor: { wholesaler_id: wholesalerId, status: "Active" },
          product: { wholesaler_id: wholesalerId, status: "Active" },
        },
        orderBy: [{ purchase_price: "asc" }, { vendor_id: "asc" }],
        select: {
          product_id: true,
          purchase_price: true,
          vendor: { select: { id: true, vendor_name: true } },
        },
      }),
    ]);

    const stock = await getStockByProduct(prisma, wholesalerId, products.map((p) => p.id));

    // ---------- What the open store orders still need

    const needed = new Map();

    for (const order of storeOrders) {
      for (const item of order.items) {
        const left = remainingQty(item);
        if (!left) continue;

        const need = needed.get(item.product_id) || { quantity: 0, orders: [] };
        need.quantity += left;
        addUnique(need.orders, { id: order.id, so_number: order.so_number });
        needed.set(item.product_id, need);
      }
    }

    // ---------- What the open purchase orders still bring

    const onOrder = new Map();

    for (const po of purchaseOrders) {
      for (const item of po.items) {
        const left = item.ordered_qty - item.received_qty;
        if (left <= 0) continue;

        const incoming = onOrder.get(item.product_id) || { quantity: 0, orders: [] };
        incoming.quantity += left;
        addUnique(incoming.orders, { id: po.id, po_number: po.po_number });
        onOrder.set(item.product_id, incoming);
      }
    }

    // ---------- Store orders that stock and purchase orders do not cover yet
    // A purchase order raised for a store order serves that order first; the
    // rest of it and the stock serve the open orders oldest first.

    const left = new Map(
      storeOrders.map((order) => {
        const products = new Map();
        order.items.forEach((item) => {
          products.set(item.product_id, (products.get(item.product_id) || 0) + remainingQty(item));
        });
        return [order.id, products];
      })
    );

    const pool = new Map(products.map((p) => [p.id, stock.get(p.id) || 0]));

    for (const po of purchaseOrders) {
      for (const item of po.items) {
        let quantity = Math.max(0, item.ordered_qty - item.received_qty);
        const forOrder = po.store_order_id ? left.get(po.store_order_id) : null;

        if (forOrder && forOrder.get(item.product_id) && quantity) {
          const take = Math.min(quantity, forOrder.get(item.product_id));
          forOrder.set(item.product_id, forOrder.get(item.product_id) - take);
          quantity -= take;
        }

        pool.set(item.product_id, (pool.get(item.product_id) || 0) + quantity);
      }
    }

    const uncovered = new Map();

    for (const order of storeOrders) {
      for (const [productId, want] of left.get(order.id)) {
        const take = Math.min(want, pool.get(productId) || 0);
        pool.set(productId, (pool.get(productId) || 0) - take);

        if (want > take) {
          const list = uncovered.get(productId) || [];
          addUnique(list, { id: order.id, so_number: order.so_number });
          uncovered.set(productId, list);
        }
      }
    }

    // ---------- Cheapest vendor of each product

    const cheapest = new Map();

    for (const offer of offers) {
      if (!cheapest.has(offer.product_id)) cheapest.set(offer.product_id, offer);
    }

    // ---------- One row per product that is short

    const rows = [];

    for (const product of products) {
      const need = needed.get(product.id) || { quantity: 0, orders: [] };
      const incoming = onOrder.get(product.id) || { quantity: 0, orders: [] };
      const inStock = stock.get(product.id) || 0;
      const active = product.status === "Active";
      const minStock = active ? product.min_stock : 0;
      const shortage = need.quantity + minStock - inStock;

      // Stock covers the open orders and the min stock.
      if (shortage <= 0) continue;

      const offer = cheapest.get(product.id);
      const toOrder = Math.max(0, shortage - incoming.quantity);

      rows.push({
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        needed: need.quantity,
        min_stock: minStock,
        stock: inStock,
        shortage,
        on_order: incoming.quantity,
        purchase_orders: incoming.orders,
        to_order: toOrder,
        // The part of to_order the store orders need (the rest is for the min stock).
        order_short: Math.max(0, need.quantity - inStock - incoming.quantity),
        low: active && inStock < product.min_stock,
        stock_status:
          inStock === 0 ? "Out of Stock" : inStock < product.min_stock ? "Low Stock" : "In Stock",
        store_orders: need.orders,
        uncovered_orders: uncovered.get(product.id) || [],
        vendor: offer ? offer.vendor : null,
        price: offer ? Number(offer.purchase_price) : 0,
      });
    }

    rows.sort((a, b) => b.to_order - a.to_order || a.name.localeCompare(b.name));

    // ---------- One suggested purchase order per vendor

    const groups = new Map();

    for (const row of rows) {
      if (!row.to_order || !row.vendor) continue;

      const group = groups.get(row.vendor.id) || {
        vendor: row.vendor,
        rows: [],
        quantity: 0,
        cost: 0,
        store_orders: [],
        restock: false,
      };

      group.rows.push(row);
      group.quantity += row.to_order;
      group.cost = roundMoney(group.cost + row.to_order * row.price);
      if (row.to_order > row.order_short) group.restock = true;
      row.uncovered_orders.forEach((order) => addUnique(group.store_orders, order));

      groups.set(row.vendor.id, group);
    }

    return res.status(200).json({
      success: true,
      plan: {
        rows,
        groups: [...groups.values()],
        no_vendor: rows
          .filter((row) => row.to_order && !row.vendor)
          .map((row) => ({ product_id: row.product_id, name: row.name, to_order: row.to_order })),
      },
    });
  } catch (error) {
    return handleError(res, error, "Get purchase plan error", "Failed to fetch purchase plan");
  }
};
