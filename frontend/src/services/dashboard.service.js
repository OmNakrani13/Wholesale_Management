import { apiFetch } from "./api.js";
import { INDIA_TZ_OFFSET } from "../utils/report.utils.js";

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
// Dashboard (months counted in India time)
// ========================================

export const getDashboard = (signal) =>
    request(`/dashboard?tz=${INDIA_TZ_OFFSET}`, {
        signal,
    });


// ========================================
// Total Sales of a Period (range: { from, to } date-times)
// ========================================

export const getDashboardSales = ({ from, to }, signal) =>
    request(
        `/dashboard/sales?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
        { signal }
    );
