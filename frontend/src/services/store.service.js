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


// ========================================
// Get All Stores
// ========================================

export const getStores = (signal) =>
    request("/stores", {
        signal,
    });


// ========================================
// Get Store By ID
// ========================================

export const getStoreById = (storeId, signal) =>
    request(`/stores/${storeId}`, {
        signal,
    });


// ========================================
// Create Store
// ========================================

export const createStore = (data) =>
    request("/stores", {
        method: "POST",
        body: JSON.stringify(data),
    });


// ========================================
// Update Store
// ========================================

export const updateStore = (storeId, data) =>
    request(`/stores/${storeId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });