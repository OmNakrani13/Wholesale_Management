import {
  calculateOrderTotals,
  lineAmount,
  roundMoney,
} from "./orderTotals.js";


// ========================================
// Invoice Numbers
// ========================================

// Lock keys, one per invoice series.
const SERIES = {
  SINV: 1,
  PINV: 2,
};

// Next number of the year for this wholesaler: SINV-2026-0001.
// The lock makes two deliveries (or receipts) at the same moment wait for
// each other, so they cannot take the same number.
const nextInvoiceNumber = async (tx, delegate, wholesalerId, prefix, date) => {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${wholesalerId}::int, ${SERIES[prefix]}::int)`;

  const start = `${prefix}-${date.getUTCFullYear()}-`;

  const count = await delegate.count({
    where: {
      wholesaler_id: wholesalerId,
      invoice_number: { startsWith: start },
    },
  });

  return `${start}${String(count + 1).padStart(4, "0")}`;
};


// ========================================
// Discount Share
// ========================================

// An invoice carries the part of the order discount that matches what it is
// worth. The last invoice of a fully delivered (received) order takes what is
// left, so the invoices add up to the order.
const discountShare = ({ orderDiscount, orderSubtotal, invoiceSubtotal, earlier }) => {
  const share =
    earlier === null
      ? orderSubtotal > 0
        ? (Number(orderDiscount) * invoiceSubtotal) / orderSubtotal
        : 0
      : Number(orderDiscount) - earlier;

  return roundMoney(Math.min(Math.max(share, 0), invoiceSubtotal));
};

const sumAmounts = (lines) =>
  roundMoney(lines.reduce((total, line) => total + lineAmount(line), 0));


// ========================================
// Sales Invoice (a delivery)
// ========================================

/**
 * order: the store order with its items (quantity, unit_price, discount_percent)
 * lines: what this delivery hands over:
 *        [{ product_id, quantity, unit_price, discount_percent, gst_rate, mrp }]
 * last:  true when this delivery completes the order
 */
export const createSalesInvoice = async (
  tx,
  { wholesalerId, order, lines, interState, last, date }
) => {
  let earlier = null;

  if (last) {
    const previous = await tx.salesInvoice.aggregate({
      where: { store_order_id: order.id },
      _sum: { discount: true },
    });

    earlier = Number(previous._sum.discount || 0);
  }

  const discount = discountShare({
    orderDiscount: order.discount,
    orderSubtotal: sumAmounts(order.items),
    invoiceSubtotal: sumAmounts(lines),
    earlier,
  });

  const invoiceNumber = await nextInvoiceNumber(tx, tx.salesInvoice, wholesalerId, "SINV", date);

  return tx.salesInvoice.create({
    data: {
      wholesaler_id: wholesalerId,
      store_id: order.store_id,
      store_order_id: order.id,
      invoice_number: invoiceNumber,
      invoice_date: date,
      discount,
      is_inter_state: interState,
      items: { create: lines },
    },
    select: { id: true, invoice_number: true },
  });
};


// ========================================
// Purchase Invoice (a receipt)
// ========================================

/**
 * po:    the purchase order with its items (ordered_qty, unit_price)
 * lines: what was received: [{ product_id, quantity, unit_price, gst_rate }]
 * last:  true when this receipt completes the order
 */
export const createPurchaseInvoice = async (
  tx,
  { wholesalerId, po, lines, interState, last, date }
) => {
  let earlier = null;

  if (last) {
    const previous = await tx.purchaseInvoice.aggregate({
      where: { purchase_order_id: po.id },
      _sum: { discount: true },
    });

    earlier = Number(previous._sum.discount || 0);
  }

  const discount = discountShare({
    orderDiscount: po.discount,
    orderSubtotal: sumAmounts(
      po.items.map((item) => ({ quantity: item.ordered_qty, unit_price: item.unit_price }))
    ),
    invoiceSubtotal: sumAmounts(lines),
    earlier,
  });

  const invoiceNumber = await nextInvoiceNumber(tx, tx.purchaseInvoice, wholesalerId, "PINV", date);

  return tx.purchaseInvoice.create({
    data: {
      wholesaler_id: wholesalerId,
      vendor_id: po.vendor_id,
      purchase_order_id: po.id,
      invoice_number: invoiceNumber,
      invoice_date: date,
      discount,
      is_inter_state: interState,
      items: { create: lines },
    },
    select: { id: true, invoice_number: true },
  });
};


// ========================================
// Totals of a Saved Invoice
// ========================================

export const invoiceTotals = (invoice) =>
  calculateOrderTotals(
    invoice.items.map((item) => ({
      quantity: item.quantity,
      unit_price: Number(item.unit_price),
      discount_percent: Number(item.discount_percent || 0),
      gst_rate: Number(item.gst_rate),
      mrp: Number(item.mrp || 0),
    })),
    Number(invoice.discount),
    invoice.is_inter_state
  );
