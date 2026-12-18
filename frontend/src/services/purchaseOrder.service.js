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
// Get All Purchase Orders
// ========================================

export const getPurchaseOrders = (signal) =>
    request("/purchase-orders", {
        signal,
    });


// ========================================
// Get Purchase Order Details
// ========================================

export const getPurchaseOrderById = (id, signal) =>
    request(`/purchase-orders/${id}`, {
        signal,
    });


// ========================================
// Create Purchase Order
// ========================================

export const createPurchaseOrder = (data) =>
    request("/purchase-orders", {
        method: "POST",
        body: JSON.stringify(data),
    });


// ========================================
// Cancel Purchase Order
// ========================================

export const cancelPurchaseOrder = (id) =>
    request(`/purchase-orders/${id}/cancel`, {
        method: "PATCH",
    });


// ========================================
// Receive Purchase Order Products
// ========================================

export const receivePurchaseOrder = (id, data) =>
    request(`/purchase-orders/${id}/receive`, {
        method: "POST",
        body: JSON.stringify(data),
    });