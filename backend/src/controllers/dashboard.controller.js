import prisma from "../config/prisma.js";

import { roundMoney } from "../utils/orderTotals.js";
import { invoiceTotals } from "../utils/invoices.js";
import { getStockByProduct } from "../utils/stock.js";
import {
  MONTHS,
  formatStatus,
  getDateRange,
  getTimezoneOffset,
  handleError,
} from "../utils/reports.js";


const INVOICE_ITEMS = {
  items: {
    select: {
      quantity: true,
      unit_price: true,
      gst_rate: true,
    },
  },
};

const SALES_INVOICE_ITEMS = {
  items: {
    select: {
      quantity: true,
      unit_price: true,
      discount_percent: true,
      gst_rate: true,
    },
  },
};

const sumTotals = (invoices) =>
  roundMoney(
    invoices.reduce((total, invoice) => total + invoiceTotals(invoice).grand_total, 0)
  );


// ========================================
// 1. Dashboard
// GET /api/dashboard?tz=-330
// ========================================

export const getDashboard = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const offset = getTimezoneOffset(req.query.tz);

    // Dates moved to the user's time zone, so their UTC parts are local parts.
    const toLocal = (date) => new Date(date.getTime() - offset * 60 * 1000);

    const today = toLocal(new Date());
    const year = today.getUTCFullYear();
    const month = today.getUTCMonth();
    const yearStart = new Date(Date.UTC(year, 0, 1) + offset * 60 * 1000);

    const [
      totalProducts,
      totalVendors,
      totalStores,
      batches,
      pendingPurchaseOrders,
      pendingStoreOrders,
      salesInvoices,
      purchaseInvoices,
      recentPurchaseOrders,
      recentStoreOrders,
      activeProducts,
    ] = await Promise.all([
      prisma.product.count({ where: { wholesaler_id: wholesalerId } }),
      prisma.vendor.count({ where: { wholesaler_id: wholesalerId } }),
      prisma.store.count({ where: { wholesaler_id: wholesalerId } }),
      prisma.inventoryBatch.findMany({
        where: { wholesaler_id: wholesalerId, quantity: { gt: 0 } },
        select: { quantity: true, unit_price: true },
      }),
      prisma.purchaseOrder.count({ where: { wholesaler_id: wholesalerId, status: "Pending" } }),
      prisma.storeOrder.count({ where: { wholesaler_id: wholesalerId, status: "Pending" } }),
      prisma.salesInvoice.findMany({
        where: { wholesaler_id: wholesalerId, invoice_date: { gte: yearStart } },
        select: { invoice_date: true, discount: true, is_inter_state: true, ...SALES_INVOICE_ITEMS },
      }),
      prisma.purchaseInvoice.findMany({
        where: { wholesaler_id: wholesalerId, invoice_date: { gte: yearStart } },
        select: { invoice_date: true, discount: true, is_inter_state: true, ...INVOICE_ITEMS },
      }),
      prisma.purchaseOrder.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        take: 5,
        select: { id: true, po_number: true, vendor_id: true, total_amount: true, status: true },
      }),
      prisma.storeOrder.findMany({
        where: { wholesaler_id: wholesalerId },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        take: 5,
        select: {
          id: true,
          so_number: true,
          total_amount: true,
          status: true,
          store: { select: { store_name: true } },
        },
      }),
      prisma.product.findMany({
        where: { wholesaler_id: wholesalerId, status: "Active" },
        select: { id: true, sku: true, name: true, min_stock: true },
      }),
    ]);

    const [vendors, stock] = await Promise.all([
      prisma.vendor.findMany({
        where: {
          wholesaler_id: wholesalerId,
          id: { in: recentPurchaseOrders.map((po) => po.vendor_id) },
        },
        select: { id: true, vendor_name: true },
      }),
      getStockByProduct(prisma, wholesalerId, activeProducts.map((p) => p.id)),
    ]);

    const vendorNames = new Map(vendors.map((v) => [v.id, v.vendor_name]));

    // ---------- Sales and purchases of each month of this year

    const byMonth = (invoices) => {
      const totals = Array(12).fill(0);

      for (const invoice of invoices) {
        const index = toLocal(invoice.invoice_date).getUTCMonth();
        totals[index] = roundMoney(totals[index] + invoiceTotals(invoice).grand_total);
      }

      return totals;
    };

    const sales = byMonth(salesInvoices);
    const purchases = byMonth(purchaseInvoices);

    const monthlySales = MONTHS.slice(0, month + 1).map((label, index) => ({
      month: label,
      sales: sales[index],
    }));

    const purchasesVsSales = MONTHS.slice(Math.max(0, month - 5), month + 1).map((label) => {
      const index = MONTHS.indexOf(label);
      return { month: label, sales: sales[index], purchases: purchases[index] };
    });

    // ---------- Products out of stock or below their min stock

    const lowStock = activeProducts
      .map((product) => ({ ...product, stock: stock.get(product.id) || 0 }))
      .filter((product) => product.stock === 0 || product.stock < product.min_stock)
      .sort((a, b) => a.stock - b.stock || a.name.localeCompare(b.name))
      .map((product) => ({
        ...product,
        status: product.stock === 0 ? "Out of Stock" : "Low Stock",
      }));

    return res.status(200).json({
      success: true,
      dashboard: {
        stats: {
          total_products: totalProducts,
          total_vendors: totalVendors,
          total_stores: totalStores,
          inventory_value: roundMoney(
            batches.reduce((total, b) => total + b.quantity * Number(b.unit_price), 0)
          ),
          pending_purchase_orders: pendingPurchaseOrders,
          pending_store_orders: pendingStoreOrders,
        },
        year,
        month: MONTHS[month],
        monthly_sales: monthlySales,
        purchases_vs_sales: purchasesVsSales,
        recent_purchase_orders: recentPurchaseOrders.map((po) => ({
          id: po.id,
          po_number: po.po_number,
          vendor_name: vendorNames.get(po.vendor_id) || "",
          total_amount: Number(po.total_amount),
          status: formatStatus(po.status),
        })),
        recent_store_orders: recentStoreOrders.map((order) => ({
          id: order.id,
          so_number: order.so_number,
          store_name: order.store?.store_name || "",
          total_amount: Number(order.total_amount),
          status: formatStatus(order.status),
        })),
        low_stock: lowStock,
      },
    });
  } catch (error) {
    return handleError(res, error, "Get dashboard error", "Failed to fetch dashboard");
  }
};


// ========================================
// 2. Total Sales of a Period
// GET /api/dashboard/sales?from=&to=
// ========================================

export const getDashboardSales = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const range = getDateRange(req.query);

    const invoices = await prisma.salesInvoice.findMany({
      where: {
        wholesaler_id: wholesalerId,
        ...(Object.keys(range).length ? { invoice_date: range } : {}),
      },
      select: { discount: true, is_inter_state: true, ...SALES_INVOICE_ITEMS },
    });

    return res.status(200).json({
      success: true,
      total_sales: sumTotals(invoices),
    });
  } catch (error) {
    return handleError(res, error, "Get dashboard sales error", "Failed to fetch sales");
  }
};
