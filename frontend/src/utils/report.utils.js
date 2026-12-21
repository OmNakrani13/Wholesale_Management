// ========================================
// Report Dates (India time)
// ========================================
// Every date in the app is shown in India time (see formatDate), so report
// days start and end at midnight India time too.

export const INDIA_TZ_OFFSET = -330;

const isoDay = (date) => date.toISOString().slice(0, 10);

// Today in India: "2026-12-21".
export const todayInIndia = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

// The India day of a saved date-time: "2026-12-21".
export const toIndiaDate = (date) =>
    date
        ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(date))
        : "";

export const addDays = (day, days) => {
    const date = new Date(`${day}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + days);
    return isoDay(date);
};

export const DATE_RANGES = [
    "Today",
    "Yesterday",
    "This Week",
    "This Month",
    "Last Month",
    "This Quarter",
    "This Year",
];

// [from, to] of a named range, as "YYYY-MM-DD" days. A week starts on Monday.
export const getDateRange = (name) => {
    const today = todayInIndia();
    const date = new Date(`${today}T00:00:00Z`);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = (y, m, d) => isoDay(new Date(Date.UTC(y, m, d)));

    switch (name) {
        case "Today":
            return [today, today];
        case "Yesterday":
            return [addDays(today, -1), addDays(today, -1)];
        case "This Week":
            return [addDays(today, -((date.getUTCDay() + 6) % 7)), today];
        case "Last Month":
            return [day(year, month - 1, 1), day(year, month, 0)];
        case "This Quarter":
            return [day(year, Math.floor(month / 3) * 3, 1), today];
        case "This Year":
            return [day(year, 0, 1), today];
        default:
            return [day(year, month, 1), today];
    }
};

// Days -> the date-times the API filters on (start and end of the India day).
export const toRangeParams = (from, to) => ({
    from: from ? `${from}T00:00:00.000+05:30` : "",
    to: to ? `${to}T23:59:59.999+05:30` : "",
});


// ========================================
// Numbers
// ========================================

export const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-IN");

// Short rupee label for chart axes: ₹12.5 L, ₹40K, ₹900.
export const shortCurrency = (amount) => {
    const value = Number(amount) || 0;

    if (value >= 1e5) return `₹${Math.round(value / 1e3) / 100} L`;
    if (value >= 1e3) return `₹${Math.round(value / 100) / 10}K`;

    return `₹${Math.round(value)}`;
};


// ========================================
// Amount in Words (Indian system)
// ========================================

const ONES = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
];

const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const twoDigits = (n) =>
    n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");

const threeDigits = (n) => {
    const hundreds = Math.floor(n / 100);
    const rest = n % 100;

    return (
        (hundreds ? `${ONES[hundreds]} Hundred${rest ? " " : ""}` : "") +
        (rest ? twoDigits(rest) : "")
    );
};

const toWords = (n) => {
    if (!n) return "Zero";

    const parts = [];
    const crore = Math.floor(n / 1e7);
    const lakh = Math.floor((n % 1e7) / 1e5);
    const thousand = Math.floor((n % 1e5) / 1000);
    const rest = n % 1000;

    if (crore) parts.push(`${toWords(crore)} Crore`);
    if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
    if (rest) parts.push(threeDigits(rest));

    return parts.join(" ");
};

// 49982.94 -> "Indian Rupees Forty-Nine Thousand Nine Hundred Eighty-Two and Ninety-Four Paise Only"
export const amountInWords = (amount) => {
    const paiseTotal = Math.round((Number(amount) || 0) * 100);
    const rupees = Math.floor(paiseTotal / 100);
    const paise = paiseTotal % 100;

    return `Indian Rupees ${toWords(rupees)}${paise ? ` and ${twoDigits(paise)} Paise` : ""} Only`;
};


// ========================================
// GST State
// ========================================

const STATES = {
    "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh",
    "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh",
    "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur",
    "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal",
    "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat",
    "25": "Daman and Diu", "26": "Dadra and Nagar Haveli and Daman and Diu", "27": "Maharashtra",
    "28": "Andhra Pradesh", "29": "Karnataka", "30": "Goa", "31": "Lakshadweep", "32": "Kerala",
    "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman and Nicobar Islands", "36": "Telangana",
    "37": "Andhra Pradesh", "38": "Ladakh", "97": "Other Territory",
};

// "24AAKFA4321R1ZK" -> "Gujarat (24)"
export const gstStateName = (gstNumber) => {
    const code = String(gstNumber || "").slice(0, 2);
    return STATES[code] ? `${STATES[code]} (${code})` : "";
};


// ========================================
// CSV Download
// ========================================

// rows: [["Header", ...], [value, ...], ...]
export const downloadCsv = (filename, rows) => {
    const csv =
        "\uFEFF" +
        rows
            .map((row) =>
                row
                    .map((cell) => {
                        const value = String(cell ?? "");
                        return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
                    })
                    .join(",")
            )
            .join("\r\n");

    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");

    link.href = url;
    link.download = `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
};
