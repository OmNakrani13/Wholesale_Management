import { z } from "zod";


// ========================================
// Create and Update Vendor Schema
// ========================================

export const vendorSchema = z.object({

    vendor_name: z.string()
        .trim()
        .min(2, "Vendor name is required")
        .max(150, "Vendor name is too long"),

    contact_person: z.string()
        .trim()
        .min(2, "Contact person is required")
        .max(100),

    phone: z.string()
        .trim()
        .regex(
            /^(?:\+91[\s-]?)?[6-9]\d{9}$/,
            "Enter a valid Indian phone number"
        ),

    email: z.string()
        .trim()
        .email("Enter a valid email address")
        .max(150),

    gst_number: z.string()
        .trim()
        .toUpperCase()
        .refine(
            (value) =>
                value === "" ||
                /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value),
            "Invalid GST number"
        )
        .nullish()
        .transform((value) => value || null),

    address: z.string()
        .trim()
        .min(5, "Address is required")
        .max(500),

}).strict();


// ========================================
// Vendor Status Schema
// ========================================

export const vendorStatusSchema = z.object({

    status: z.enum([
        "Active",
        "Inactive",
    ]),

}).strict();