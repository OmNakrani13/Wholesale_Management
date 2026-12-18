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
// Get Vendor Details
// ========================================

export const getVendorDetails = (vendorId, signal) =>
    request(`/vendors/${vendorId}`, {
        method: "GET",
        signal,
    });


// ========================================
// Get Master Products
// ========================================

export const getMasterProducts = (signal) =>
    request("/products", {
        method: "GET",
        signal,
    });


// ========================================
// Get Vendor Products
// ========================================

export const getVendorProducts = (vendorId, signal) =>
    request(`/vendors/${vendorId}/products`, {
        method: "GET",
        signal,
    });


// ========================================
// Add Product to Vendor
// ========================================

export const addVendorProduct = (vendorId, data) =>
    request(`/vendors/${vendorId}/products`, {
        method: "POST",
        body: JSON.stringify(data),
    });


// ========================================
// Update Vendor Product
// ========================================

export const updateVendorProduct = (
    vendorId,
    vendorProductId,
    data
) =>
    request(
        `/vendors/${vendorId}/products/${vendorProductId}`,
        {
            method: "PATCH",
            body: JSON.stringify(data),
        }
    );


// ========================================
// Remove Vendor Product
// ========================================

export const removeVendorProduct = (
    vendorId,
    vendorProductId
) =>
    request(
        `/vendors/${vendorId}/products/${vendorProductId}`,
        {
            method: "DELETE",
        }
    );


// ========================================
// Get Purchase Order History
// ========================================

export const getVendorPurchaseOrders = (
    vendorId,
    signal
) =>
    request(
        `/vendors/${vendorId}/purchase-orders`,
        {
            method: "GET",
            signal,
        }
    );