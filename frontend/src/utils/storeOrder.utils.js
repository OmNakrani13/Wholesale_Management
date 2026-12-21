import { roundMoney } from "./purchaseOrder.utils";


export const EMPTY_STORE_ITEM = {

    product_id: "",
    quantity: 1,
    discount_percent: "0",

};


export const STORE_ORDER_STATUSES = [

    "Pending",
    "Partially Delivered",
    "Delivered",
    "Partially Closed",
    "Cancelled",

];


// A store order still needs products while it is Pending or Partially Delivered.
export const OPEN_STORE_ORDER_STATUSES = [

    "Pending",
    "Partially Delivered",

];


export const ORDER_STATUS_CLASSES = {

    Pending: "bg-yellow-100 text-yellow-700",
    "Partially Delivered": "bg-orange-100 text-orange-700",
    "Partially Received": "bg-orange-100 text-orange-700",
    Delivered: "bg-green-100 text-green-700",
    Received: "bg-green-100 text-green-700",
    "Partially Closed": "bg-orange-100 text-orange-700",
    Cancelled: "bg-red-100 text-red-700",

};


export const formatDate = (date) => {

    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {

        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",

    });

};


// "2026-12-21" in India time, for date inputs.
export const toDateInput = (date) => {

    if (!date) return "";

    const parts = new Intl.DateTimeFormat("en-GB", {

        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",

    }).formatToParts(new Date(date));

    const getPart = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

};


// One sentence per thing a delivery did: units delivered, purchase orders
// raised for the shortage, the new status, and products now below min stock.
export const deliveryMessage = (result) => {

    const order = result.store_order;
    const parts = [];

    if (result.delivered_qty > 0) {

        parts.push(
            `Delivered ${result.delivered_qty.toLocaleString("en-IN")} units of ${order.so_number} and deducted them from inventory.`
        );

    }

    if (result.purchase_orders?.length) {

        parts.push(
            `Shortage ordered from vendors: ${result.purchase_orders
                .map((po) => `${po.po_number} (${po.vendor_name})`)
                .join(", ")}.`
        );

    }

    parts.push(`Order status: ${order.status}.`);

    if (result.low_stock?.length) {

        parts.push(
            `Below min stock: ${result.low_stock
                .map((p) => `${p.name} (${p.stock} in stock, min ${p.min_stock})`)
                .join(", ")}.`
        );

    }

    return parts.join(" ");

};


// GST is decided by GST numbers: the same two-digit state code as ours
// means CGST + SGST; another state means IGST.
const stateCode = (gstNumber) => {

    const value = String(gstNumber || "").trim();

    return /^\d{2}/.test(value) ? value.slice(0, 2) : "";

};


export const isInterStateGst = (ourGstNumber, theirGstNumber) => {

    const ours = stateCode(ourGstNumber);
    const theirs = stateCode(theirGstNumber);

    return Boolean(ours && theirs && ours !== theirs);

};


const safeNumber = (value) => {

    const number = Number(value);

    return Number.isFinite(number) ? Math.max(0, number) : 0;

};


// Amount of one line after its product discount (%).
export const lineAmount = (line) => roundMoney(

    safeNumber(line.quantity) *
    safeNumber(line.unit_price) *
    (1 - Math.min(safeNumber(line.discount_percent), 100) / 100)

);


// Same rules as the backend: line discounts, then the ₹ order discount shared
// across lines, GST on each line's share, and the benefit over MRP.
// lines: [{ quantity, unit_price, discount_percent, gst_rate, mrp }]
export const calculateStoreOrderSummary = (

    lines = [],
    discount = 0,
    isInterState = false

) => {

    const amounts = lines.map(lineAmount);

    const subtotal = roundMoney(
        amounts.reduce((total, amount) => total + amount, 0)
    );

    const discountAmount = roundMoney(
        Math.min(safeNumber(discount), subtotal)
    );

    const taxableAmount = roundMoney(subtotal - discountAmount);

    const lastIndex = amounts.reduce(
        (last, amount, index) => (amount > 0 ? index : last),
        -1
    );

    let allocated = 0;

    const totalGST = roundMoney(

        lines.reduce((total, line, index) => {

            const amount = amounts[index];

            if (!subtotal || !amount) return total;

            const share = index === lastIndex

                ? roundMoney(discountAmount - allocated)

                : Math.min(
                    roundMoney(discountAmount * amount / subtotal),
                    roundMoney(discountAmount - allocated)
                );

            allocated = roundMoney(allocated + share);

            return total + roundMoney(
                (amount - share) * safeNumber(line.gst_rate) / 100
            );

        }, 0)

    );

    const cgst = isInterState ? 0 : roundMoney(totalGST / 2);
    const sgst = isInterState ? 0 : roundMoney(totalGST - cgst);
    const igst = isInterState ? totalGST : 0;

    const grandTotal = roundMoney(taxableAmount + cgst + sgst + igst);

    const mrpValue = roundMoney(

        lines.reduce(
            (total, line) =>
                total + safeNumber(line.quantity) * safeNumber(line.mrp),
            0
        )

    );

    return {

        totalQuantity: lines.reduce(
            (total, line) => total + safeNumber(line.quantity),
            0
        ),

        subtotal,
        discount: discountAmount,
        taxableAmount,
        cgst,
        sgst,
        igst,
        grandTotal,
        totalBenefit: roundMoney(mrpValue - grandTotal),

    };

};
