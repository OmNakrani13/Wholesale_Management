const API_URL = import.meta.env.VITE_API_URL;

const request = async (
    endpoint,
    accessToken,
    options = {}
) => {
    if (!accessToken) {
        throw new Error("Authentication required.");
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,

        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
            ...options.headers,
        },

        credentials: "include",
    });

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


// Get Vendor Details

export const getVendorDetails = (vendorId, token, signal) =>
    request(`/vendors/${vendorId}`, token, { signal });


// Get Master Products

export const getMasterProducts = (token, signal) =>
    request("/products", token, { signal });


// Get Vendor Products

export const getVendorProducts = (vendorId, token, signal) =>
    request(`/vendors/${vendorId}/products`, token, { signal });


// Add Product to Vendor

export const addVendorProduct = (vendorId, data, token) =>
    request(`/vendors/${vendorId}/products`, token, {
        method: "POST",
        body: JSON.stringify(data),
    });


// Update Vendor Product

export const updateVendorProduct = (
    vendorId,
    vendorProductId,
    data,
    token
) =>
    request(
        `/vendors/${vendorId}/products/${vendorProductId}`,
        token,
        {
            method: "PATCH",
            body: JSON.stringify(data),
        }
    );


// Remove Vendor Product

export const removeVendorProduct = (
    vendorId,
    vendorProductId,
    token
) =>
    request(
        `/vendors/${vendorId}/products/${vendorProductId}`,
        token,
        {
            method: "DELETE",
        }
    );


// Get Purchase Order History

export const getVendorPurchaseOrders = (
    vendorId,
    token,
    signal
) =>
    request(
        `/vendors/${vendorId}/purchase-orders`,
        token,
        { signal }
    );