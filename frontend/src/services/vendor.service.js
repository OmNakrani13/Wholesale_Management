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
// Get All Vendors
// ========================================

export const getVendors = (signal) =>
    request("/vendors", {
        method: "GET",
        signal,
    });


// ========================================
// Get Individual Vendor
// ========================================

export const getVendorById = (vendorId, signal) =>
    request(`/vendors/${vendorId}`, {
        method: "GET",
        signal,
    });


// ========================================
// Create Vendor
// ========================================

export const createVendor = (data) =>
    request("/vendors", {
        method: "POST",
        body: JSON.stringify(data),
    });


// ========================================
// Update Vendor
// ========================================

export const updateVendor = (vendorId, data) =>
    request(`/vendors/${vendorId}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });


// ========================================
// Update Vendor Status
// ========================================

export const updateVendorStatus = (vendorId, status) =>
    request(`/vendors/${vendorId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
            status,
        }),
    });


// ========================================
// Get Vendor Products
// ========================================

export const getVendorProducts = (vendorId, signal) =>
    request(`/vendors/${vendorId}/products`, {
        method: "GET",
        signal,
    });