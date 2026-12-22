import { apiFetch } from "./api.js";

// ========================================
// Common API Request
// ========================================

const request = async (endpoint, options = {}) => {

    if (
        options.signal != null &&
        !(options.signal instanceof AbortSignal)
    ) {
        throw new TypeError(
            `Invalid AbortSignal for ${endpoint}. Pass controller.signal instead of accessToken.`
        );
    }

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


// ========================================
// Get Inventory Summary
// ========================================

export const getInventorySummary = (signal) =>
    request("/inventory/summary", {
        method: "GET",
        signal,
    });


// ========================================
// Get Current Inventory
// ========================================

export const getInventory = (signal) =>
    request("/inventory", {
        method: "GET",
        signal,
    });


// ========================================
// Stock Movement Report
// ========================================

export const getStockMovementReport = (
    { from, to, product_id, type },
    signal
) => {

    const params = new URLSearchParams();

    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (product_id) params.set("product_id", product_id);
    if (type) params.set("type", type);

    const query = params.toString();

    return request(
        `/inventory/movements/report${query ? `?${query}` : ""}`,
        {
            method: "GET",
            signal,
        }
    );

};


// ========================================
// Adjust Product Stock
// ========================================

export const adjustStock = (productId, data) =>
    request(`/inventory/${productId}/adjust`, {
        method: "POST",
        body: JSON.stringify(data),
    });