// Created once and reused: building an Intl.NumberFormat is slow,
// and tables call this for every cell on every render.
const rupees = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
});

// 1234.5 -> "₹1,234.50"
export const formatCurrency = (amount) => rupees.format(Number(amount) || 0);
