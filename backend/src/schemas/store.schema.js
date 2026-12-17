import { z } from "zod";


// ========================================
// Create and Update Store Schema
// ========================================

export const storeSchema = z.object({

    store_name: z.string()
        .trim()
        .min(2, "Store name is required")
        .max(150),

    owner_name: z.string()
        .trim()
        .min(2, "Owner name is required")
        .max(100),

    phone: z.string()
        .trim()
        .transform((value) =>
            value.replace(/[\s-]/g, "")
        )
        .refine(
            (value) =>
                /^(?:\+91)?[6-9]\d{9}$/.test(value),
            "Enter a valid Indian phone number"
        ),

    email: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(150)
        .toLowerCase(),

    billing_address: z.string()
        .trim()
        .min(5, "Billing address is required")
        .max(500),

    delivery_address: z.string()
        .trim()
        .min(5, "Delivery address is required")
        .max(500),

    gst_number: z.string()
        .trim()
        .toUpperCase()
        .refine(
            (value) =>
                value === "" ||
                /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value),
            "Enter a valid GST number"
        )
        .nullish()
        .transform((value) => value || null),

}).strict();