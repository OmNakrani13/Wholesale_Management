import { z } from "zod";


// ========================================
// Purchase Price Validation
// ========================================

const purchasePriceSchema = z.union([

    z.string(),

    z.number().finite(),

])
    .transform((value) => String(value).trim())
    .refine(
        (value) => /^\d{1,10}(\.\d{1,2})?$/.test(value),
        "Enter a valid purchase price"
    )
    .refine(
        (value) => Number(value) > 0,
        "Purchase price must be greater than zero"
    );


// ========================================
// Add Product to Vendor
// ========================================

export const addVendorProductSchema = z.object({

    product_id: z.number()
        .int()
        .positive()
        .max(2147483647),

    purchase_price: purchasePriceSchema,

}).strict();


// ========================================
// Update Vendor Product
// ========================================

export const updateVendorProductSchema = z.object({

    purchase_price: purchasePriceSchema,

}).strict();