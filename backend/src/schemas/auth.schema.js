import { z } from "zod";

export const registerSchema = z
  .object({
    business_name: z
      .string()
      .trim()
      .min(3, "Business name is required")
      .max(100),

    name: z
      .string()
      .trim()
      .min(2, "Owner name is required")
      .max(100),

    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email("Invalid email address")),

    phone: z
      .string()
      .trim()
      .regex(
        /^(?:\+91)?[6-9]\d{9}$/,
        "Invalid phone number"
      ),

    gst_number: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
        "Invalid GSTIN number"
      ),

    address: z
      .string()
      .trim()
      .min(10, "Enter a valid address")
      .max(500),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .regex(/[A-Z]/, "Uppercase letter is required")
      .regex(/[a-z]/, "Lowercase letter is required")
      .regex(/[0-9]/, "Number is required")
      .regex(
        /[^A-Za-z0-9\s]/,
        "Special character is required"
      )
      .refine(
        (password) => Buffer.byteLength(password, "utf8") <= 72,
        "Password must not exceed 72 bytes"
      ),

    confirm_password: z.string(),
  })
  .refine(
    (data) => data.password === data.confirm_password,
    {
      message: "Passwords do not match",
      path: ["confirm_password"],
    }
  );

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.email("Invalid email address")),

  password: z
    .string()
    .min(1, "Password is required")
    .refine(
      (password) => Buffer.byteLength(password, "utf8") <= 72,
      "Invalid password length"
    ),

  remember_me: z.boolean().default(false),
});