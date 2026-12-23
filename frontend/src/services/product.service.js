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
// Get All Products
// ========================================

// API gives max 100 per page, so fetch every page
export const getAllProducts = async (signal) => {

    const products = [];

    let page = 1;
    let totalPages;

    do {

        const result = await request(
            `/products?page=${page}&limit=100`,
            {
                method: "GET",
                signal,
            }
        );

        if (!Array.isArray(result.products)) {
            throw new Error("Invalid products response");
        }

        products.push(...result.products);
        console.log(...result.products);

        totalPages = result.pagination?.totalPages || 1;

        page++;

    } while (page <= totalPages);

    return products;

};
