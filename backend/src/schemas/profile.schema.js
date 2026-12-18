import { z } from "zod";


// ========================================
// Common Validation
// ========================================

const phoneSchema = z
    .string()
    .trim()
    .regex(
        /^[6-9]\d{9}$/,
        "Enter a valid 10-digit mobile number"
    );


const gstSchema = z
    .string()
    .trim()
    .toUpperCase()
    .refine(
        (value) =>
            value === "" ||
            /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value),
        "Invalid GST number"
    )
    .nullish()
    .transform((value) => value || null);


// ========================================
// Business Details Schema
// ========================================

export const updateBusinessDetailsSchema = z.object({

    business_name: z.string()
        .trim()
        .min(2, "Business name is required")
        .max(150, "Business name is too long"),

    email: z.string()
        .trim()
        .email("Invalid business email")
        .toLowerCase(),

    phone: phoneSchema,

    gst_number: gstSchema,

    address: z.string()
        .trim()
        .min(5, "Business address is required")
        .max(500, "Business address is too long"),

}).strict();


// ========================================
// Change Password Schema
// ========================================

export const changePasswordSchema = z.object({

    current_password: z.string()
        .min(1, "Current password is required")
        .max(1024, "Password is too long"),

    new_password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .regex(
            /[A-Z]/,
            "Include at least one uppercase letter"
        )
        .regex(
            /[a-z]/,
            "Include at least one lowercase letter"
        )
        .regex(
            /[0-9]/,
            "Include at least one number"
        )
        .refine(
            (value) => Buffer.byteLength(value, "utf8") <= 72,
            "Password must not exceed 72 bytes"
        ),

}).strict().superRefine((data, ctx) => {

    if (data.current_password === data.new_password) {

        ctx.addIssue({

            code: "custom",

            path: ["new_password"],

            message: "New password must be different",

        });

    }

});