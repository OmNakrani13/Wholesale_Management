import prisma from "../config/prisma.js";

import { lineAmount } from "../utils/orderTotals.js";
import { invoiceTotals } from "../utils/invoices.js";
import {
  createError,
  getDateRange,
  getId,
  handleError,
} from "../utils/reports.js";


// ========================================
// Selects
// ========================================

const PRODUCT_SELECT = {
  product: {
    select: { id: true, name: true, sku: true, unit: true },
  },
};

const BUSINESS_SELECT = {
  business_name: true,
  email: true,
  phone: true,
  address: true,
  gst_number: true,
};


// ========================================
// Format
// ========================================

const formatSalesInvoice = (invoice) => ({
  ...invoice,
  discount: Number(invoice.discount),
  items: invoice.items.map((item) => {
    const line = {
      ...item,
      unit_price: Number(item.unit_price),
      discount_percent: Number(item.discount_percent),
      gst_rate: Number(item.gst_rate),
      mrp: Number(item.mrp),
    };

    return { ...line, line_total: lineAmount(line) };
  }),
  totals: invoiceTotals(invoice),
});

const formatPurchaseInvoice = (invoice) => ({
  ...invoice,
  discount: Number(invoice.discount),
  items: invoice.items.map((item) => {
    const line = {
      ...item,
      unit_price: Number(item.unit_price),
      discount_percent: Number(item.discount_percent),
      gst_rate: Number(item.gst_rate),
    };

    return { ...line, line_total: lineAmount(line) };
  }),
  totals: invoiceTotals(invoice),
});


// ========================================
// 1. Sales Invoices
// GET /api/invoices/sales?from=&to=
// ========================================

export const getSalesInvoices = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const range = getDateRange(req.query);

    const invoices = await prisma.salesInvoice.findMany({
      where: {
        wholesaler_id: wholesalerId,
        ...(Object.keys(range).length ? { invoice_date: range } : {}),
      },
      orderBy: [{ invoice_date: "asc" }, { id: "asc" }],
      include: {
        store: { select: { id: true, store_name: true } },
        store_order: { select: { id: true, so_number: true } },
        items: { orderBy: { id: "asc" }, include: PRODUCT_SELECT },
      },
    });

    return res.status(200).json({
      success: true,
      invoices: invoices.map(formatSalesInvoice),
    });
  } catch (error) {
    return handleError(res, error, "Get sales invoices error", "Failed to fetch sales invoices");
  }
};


// ========================================
// 2. Sales Invoice
// GET /api/invoices/sales/:id
// ========================================

export const getSalesInvoiceById = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id, "sales invoice");

    const [invoice, business] = await Promise.all([
      prisma.salesInvoice.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: {
          store: {
            select: {
              id: true,
              store_name: true,
              owner_name: true,
              phone: true,
              email: true,
              billing_address: true,
              delivery_address: true,
              gst_number: true,
            },
          },
          store_order: { select: { id: true, so_number: true, delivery_address: true } },
          items: { orderBy: { id: "asc" }, include: PRODUCT_SELECT },
        },
      }),
      prisma.wholesaler.findUnique({
        where: { id: wholesalerId },
        select: BUSINESS_SELECT,
      }),
    ]);

    if (!invoice) {
      throw createError(404, "Sales invoice not found");
    }

    return res.status(200).json({
      success: true,
      invoice: { ...formatSalesInvoice(invoice), business },
    });
  } catch (error) {
    return handleError(res, error, "Get sales invoice error", "Failed to fetch sales invoice");
  }
};


// ========================================
// 3. Purchase Invoices
// GET /api/invoices/purchases?from=&to=
// ========================================

export const getPurchaseInvoices = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const range = getDateRange(req.query);

    const invoices = await prisma.purchaseInvoice.findMany({
      where: {
        wholesaler_id: wholesalerId,
        ...(Object.keys(range).length ? { invoice_date: range } : {}),
      },
      orderBy: [{ invoice_date: "desc" }, { id: "desc" }],
      include: {
        vendor: { select: { id: true, vendor_name: true } },
        purchase_order: { select: { id: true, po_number: true } },
        items: { orderBy: { id: "asc" }, include: PRODUCT_SELECT },
      },
    });

    return res.status(200).json({
      success: true,
      invoices: invoices.map(formatPurchaseInvoice),
    });
  } catch (error) {
    return handleError(res, error, "Get purchase invoices error", "Failed to fetch purchase invoices");
  }
};


// ========================================
// 4. Purchase Invoice
// GET /api/invoices/purchases/:id
// ========================================

export const getPurchaseInvoiceById = async (req, res) => {
  try {
    const wholesalerId = req.user.userId;
    const id = getId(req.params.id, "purchase invoice");

    const [invoice, business] = await Promise.all([
      prisma.purchaseInvoice.findFirst({
        where: { id, wholesaler_id: wholesalerId },
        include: {
          vendor: {
            select: {
              id: true,
              vendor_name: true,
              contact_person: true,
              phone: true,
              email: true,
              gst_number: true,
              address: true,
            },
          },
          purchase_order: { select: { id: true, po_number: true } },
          items: { orderBy: { id: "asc" }, include: PRODUCT_SELECT },
        },
      }),
      prisma.wholesaler.findUnique({
        where: { id: wholesalerId },
        select: BUSINESS_SELECT,
      }),
    ]);

    if (!invoice) {
      throw createError(404, "Purchase invoice not found");
    }

    return res.status(200).json({
      success: true,
      invoice: { ...formatPurchaseInvoice(invoice), business },
    });
  } catch (error) {
    return handleError(res, error, "Get purchase invoice error", "Failed to fetch purchase invoice");
  }
};
