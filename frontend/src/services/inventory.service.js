const API_URL = import.meta.env.VITE_API_URL;

const request = async (
    endpoint,
    accessToken,
    options = {}
) => {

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

    const result = await response.json();

    if (!response.ok) {
        throw new Error(
            result.message || "Something went wrong."
        );
    }

    return result;
};


// Get inventory summary

export const getInventorySummary = (accessToken) => {

    return request(
        "/inventory/summary",
        accessToken
    );

};


// Get current inventory

export const getInventory = (accessToken) => {

    return request(
        "/inventory",
        accessToken
    );

};


// Get stock movement history

export const getStockMovements = (
    accessToken,
    page = 1,
    limit = 10
) => {

    return request(
        `/inventory/movements?page=${page}&limit=${limit}`,
        accessToken
    );

};


// Adjust product stock

export const adjustStock = (
    productId,
    data,
    accessToken
) => {

    return request(
        `/inventory/${productId}/adjust`,
        accessToken,
        {
            method: "POST",
            body: JSON.stringify(data),
        }
    );

};