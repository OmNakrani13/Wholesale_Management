import { apiFetch } from "./api.js";

// ========================================
// Common API Request
// ========================================

const request = async (endpoint, options = {}) => {
    const response = await apiFetch(endpoint, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        const error = new Error(
            result.message || "Request failed"
        );

        error.status = response.status;
        error.errors = result.errors;

        throw error;
    }

    return result;
};


const rangeQuery = ({ from, to }) => {
    const params = new URLSearchParams();

    if (from) params.set("from", from);
    if (to) params.set("to", to);

    const query = params.toString();
    return query ? `?${query}` : "";
};


// ========================================
// Sales Invoices (range: { from, to } date-times)
// ========================================

export const getSalesInvoices = (range, signal) =>
    request(`/invoices/sales${rangeQuery(range)}`, {
        signal,
    });


// ========================================
// Get Sales Invoice
// ========================================

export const getSalesInvoiceById = (id, signal) =>
    request(`/invoices/sales/${encodeURIComponent(id)}`, {
        signal,
    });


// ========================================
// Purchase Invoices (range: { from, to } date-times)
// ========================================

export const getPurchaseInvoices = (range, signal) =>
    request(`/invoices/purchases${rangeQuery(range)}`, {
        signal,
    });


// ========================================
// Get Purchase Invoice
// ========================================

export const getPurchaseInvoiceById = (id, signal) =>
    request(`/invoices/purchases/${encodeURIComponent(id)}`, {
        signal,
    });
