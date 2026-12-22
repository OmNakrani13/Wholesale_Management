// ========================================
// Money Helpers for Purchase and Store Orders
// ========================================

export const roundMoney = (amount) =>
  Math.round((Number(amount) + Number.EPSILON) * 100) / 100;


// first 2 digits of a GSTIN = state code
const stateCode = (gstNumber) => {
  const value = String(gstNumber || "").trim();
  return /^\d{2}/.test(value) ? value.slice(0, 2) : "";
};


// other state -> IGST, same state or no GSTIN -> CGST + SGST
export const isInterState = (ourGstNumber, theirGstNumber) => {
  const ours = stateCode(ourGstNumber);
  const theirs = stateCode(theirGstNumber);
  return Boolean(ours && theirs && ours !== theirs);
};


// line amount after product discount %
export const lineAmount = (line) =>
  roundMoney(
    Number(line.quantity) *
      Number(line.unit_price) *
      (1 - Number(line.discount_percent || 0) / 100)
  );


// taxable = subtotal - order discount, GST is per line on its share
// benefit = MRP value - grand total
export const calculateOrderTotals = (lines, discount = 0, interState = false) => {
  const amounts = lines.map(lineAmount);

  const gross = roundMoney(
    lines.reduce(
      (total, line) => total + Number(line.quantity) * Number(line.unit_price),
      0
    )
  );

  const subtotal = roundMoney(amounts.reduce((total, amount) => total + amount, 0));
  const orderDiscount = roundMoney(Math.min(Math.max(Number(discount) || 0, 0), subtotal));
  const taxableAmount = roundMoney(subtotal - orderDiscount);

  // split order discount by line amount, last line takes the rest
  const lastIndex = amounts.reduce((last, amount, index) => (amount > 0 ? index : last), -1);
  let allocated = 0;

  const totalGST = roundMoney(
    lines.reduce((total, line, index) => {
      const amount = amounts[index];
      if (!subtotal || !amount) return total;

      const share =
        index === lastIndex
          ? roundMoney(orderDiscount - allocated)
          : Math.min(
              roundMoney((orderDiscount * amount) / subtotal),
              roundMoney(orderDiscount - allocated)
            );

      allocated = roundMoney(allocated + share);

      return total + roundMoney(((amount - share) * Number(line.gst_rate || 0)) / 100);
    }, 0)
  );

  const cgst = interState ? 0 : roundMoney(totalGST / 2);
  const sgst = interState ? 0 : roundMoney(totalGST - cgst);
  const igst = interState ? totalGST : 0;
  const grandTotal = roundMoney(taxableAmount + cgst + sgst + igst);

  const mrpValue = roundMoney(
    lines.reduce((total, line) => total + Number(line.quantity) * Number(line.mrp || 0), 0)
  );

  return {
    total_quantity: lines.reduce((total, line) => total + Number(line.quantity), 0),
    gross_amount: gross,
    product_discount: roundMoney(gross - subtotal),
    subtotal,
    discount: orderDiscount,
    taxable_amount: taxableAmount,
    cgst,
    sgst,
    igst,
    total_gst: totalGST,
    grand_total: grandTotal,
    mrp_value: mrpValue,
    total_benefit: roundMoney(mrpValue - grandTotal),
    is_inter_state: interState,
  };
};
