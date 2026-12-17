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
            result.message ||
            `Request failed (${response.status})`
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

export const getStores = (accessToken, signal) => {

    return request(
        "/stores",
        accessToken,
        { signal }
    );

};


// ========================================
// Get Store By ID
// ========================================

export const getStoreById = (
    storeId,
    accessToken,
    signal
) => {

    return request(
        `/stores/${storeId}`,
        accessToken,
        { signal }
    );

};


// ========================================
// Create Store
// ========================================

export const createStore = (
    data,
    accessToken
) => {

    return request(
        "/stores",
        accessToken,
        {
            method: "POST",
            body: JSON.stringify(data),
        }
    );

};


// ========================================
// Update Store
// ========================================

export const updateStore = (
    storeId,
    data,
    accessToken
) => {

    return request(
        `/stores/${storeId}`,
        accessToken,
        {
            method: "PATCH",
            body: JSON.stringify(data),
        }
    );

};