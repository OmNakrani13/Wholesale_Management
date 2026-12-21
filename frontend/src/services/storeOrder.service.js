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
// Get All Store Orders
// ========================================

export const getStoreOrders = (signal) =>
    request("/store-orders", {
        signal,
    });


// ========================================
// Get Store Order Details
// ========================================

export const getStoreOrderById = (id, signal) =>
    request(`/store-orders/${id}`, {
        signal,
    });


// ========================================
// Create Store Order
// ========================================

export const createStoreOrder = (data) =>
    request("/store-orders", {
        method: "POST",
        body: JSON.stringify(data),
    });


// ========================================
// Update Pending Store Order
// ========================================

export const updateStoreOrder = (id, data) =>
    request(`/store-orders/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });


// ========================================
// What Delivering Would Do Now
// ========================================

export const getDeliveryPlan = (id, signal) =>
    request(`/store-orders/${id}/delivery-plan`, {
        signal,
    });


// ========================================
// Deliver Store Order
// ========================================

export const deliverStoreOrder = (id) =>
    request(`/store-orders/${id}/deliver`, {
        method: "POST",
    });


// ========================================
// Cancel Store Order (or its remaining quantities)
// ========================================

export const cancelStoreOrder = (id) =>
    request(`/store-orders/${id}/cancel`, {
        method: "PATCH",
    });
