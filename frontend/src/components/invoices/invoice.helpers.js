import { formatCurrency } from "../../utils/format";


// ========================================
// Helpers
// ========================================

// −₹10.00 for a discount; ₹0.00 when there is none.
export const minusCurrency = (amount) =>
    Number(amount) > 0 ? `−${formatCurrency(amount)}` : formatCurrency(0);

// CGST + SGST within our state, IGST for another state.
export const taxRows = (totals, isInterState) =>
    isInterState
        ? [{ label: "IGST", value: formatCurrency(totals.igst) }]
        : [
            { label: "CGST", value: formatCurrency(totals.cgst) },
            { label: "SGST", value: formatCurrency(totals.sgst) },
        ];
