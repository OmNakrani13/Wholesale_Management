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


// Get all purchase orders

export const getPurchaseOrders = (token, signal) =>

    request("/purchase-orders", token, { signal });


// Get purchase order details

export const getPurchaseOrderById = (id, token, signal) =>

    request(`/purchase-orders/${id}`, token, { signal });


// Create purchase order

export const createPurchaseOrder = (data, token) =>

    request("/purchase-orders", token, {

        method: "POST",

        body: JSON.stringify(data),

    });


// Cancel purchase order

export const cancelPurchaseOrder = (id, token) =>

    request(`/purchase-orders/${id}/cancel`, token, {

        method: "PATCH",

    });


// Receive purchase order products

export const receivePurchaseOrder = (id, data, token) =>

    request(`/purchase-orders/${id}/receive`, token, {

        method: "POST",

        body: JSON.stringify(data),

    });