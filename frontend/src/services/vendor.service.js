const API_URL = import.meta.env.VITE_API_URL;


// ========================================
// Common API Request
// ========================================

const request = async (
    endpoint,
    accessToken,
    options = {}
) => {

    if (!accessToken) {
        throw new Error("Authentication required.");
    }

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,

            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
                ...options.headers,
            },

            credentials: "include",
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {

        const error = new Error(
            result.message || `Request failed (${response.status})`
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

export const getVendors = (accessToken) => {

    return request(
        "/vendors",
        accessToken
    );

};


// ========================================
// Get Individual Vendor
// ========================================

export const getVendorById = (
    vendorId,
    accessToken
) => {

    return request(
        `/vendors/${vendorId}`,
        accessToken
    );

};


// ========================================
// Create Vendor
// ========================================

export const createVendor = (
    data,
    accessToken
) => {

    return request(
        "/vendors",
        accessToken,
        {
            method: "POST",
            body: JSON.stringify(data),
        }
    );

};


// ========================================
// Update Vendor
// ========================================

export const updateVendor = (
    vendorId,
    data,
    accessToken
) => {

    return request(
        `/vendors/${vendorId}`,
        accessToken,
        {
            method: "PATCH",
            body: JSON.stringify(data),
        }
    );

};


// ========================================
// Update Vendor Status
// ========================================

export const updateVendorStatus = (
    vendorId,
    status,
    accessToken
) => {

    return request(
        `/vendors/${vendorId}/status`,
        accessToken,
        {
            method: "PATCH",
            body: JSON.stringify({
                status,
            }),
        }
    );

};

export const getVendorProducts = (

    vendorId,

    accessToken,

    signal

) =>

    request(

        `/vendors/${vendorId}/products`,

        accessToken,

        { signal }

    );