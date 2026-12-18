import { z } from "zod";

const phoneSchema = z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number");


// Personal Details

export const personalDetailsSchema = z.object({

    name: z.string()
        .trim()
        .min(2, "Name is required")
        .max(100),

    email: z.string()
        .trim()
        .email("Invalid email address"),

    phone: phoneSchema,

    address: z.string()
        .trim()
        .max(500, "Address is too long"),

});


// Business Details

export const businessDetailsSchema = z.object({

    business_name: z.string()
        .trim()
        .min(2, "Business name is required")
        .max(150),

    email: z.string()
        .trim()
        .email("Invalid business email"),

    phone: phoneSchema,

    gst_number: z.string()
        .trim()
        .toUpperCase()
        .refine(
            (value) =>
                value === "" ||
                /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value),
            "Invalid GST number"
        ),

    address: z.string()
        .trim()
        .min(5, "Business address is required")
        .max(500),

});


// Change Password

export const changePasswordSchema = z.object({

    current_password: z.string()
        .min(1, "Current password is required"),

    new_password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .regex(/[A-Z]/, "Include one uppercase letter")
        .regex(/[a-z]/, "Include one lowercase letter")
        .regex(/[0-9]/, "Include one number")
        .refine(
            (value) => new TextEncoder().encode(value).length <= 72,
            "Password is too long"
        ),

    confirm_password: z.string()
        .min(1, "Confirm your password"),

}).superRefine((data, ctx) => {

    if (data.new_password !== data.confirm_password) {

        ctx.addIssue({
            code: "custom",
            path: ["confirm_password"],
            message: "Passwords do not match",
        });

    }

    if (data.current_password === data.new_password) {

        ctx.addIssue({
            code: "custom",
            path: ["new_password"],
            message: "New password must be different",
        });

    }

});