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
// Get Stock Movement History
// ========================================

export const getStockMovements = (
    page = 1,
    limit = 10,
    signal
) =>
    request(
        `/inventory/movements?page=${page}&limit=${limit}`,
        {
            method: "GET",
            signal,
        }
    );


// ========================================
// Adjust Product Stock
// ========================================

export const adjustStock = (productId, data) =>
    request(`/inventory/${productId}/adjust`, {
        method: "POST",
        body: JSON.stringify(data),
    });