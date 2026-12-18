import { apiFetch } from "./api.js";


// Common Request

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


// Get Profile

export const getProfile = (signal) =>
    request("/auth/me", {
        method: "GET",
        signal,
    });


// Update Business Details

export const updateBusinessDetails = (data) =>
    request("/profile/business", {
        method: "PATCH",
        body: JSON.stringify(data),
    });


// Change Password

export const changePassword = (data) =>
    request("/profile/password", {
        method: "PATCH",
        body: JSON.stringify(data),
    });