import { z } from "zod";


// ========================================
// Fields Shared by Purchase and Store Orders
// ========================================

export const idField = (message) =>
  z.coerce.number({ error: message })
    .int(message)
    .positive(message)
    .max(2147483647, message);


// "YYYY-MM-DD" and a real calendar date.
export const dateField = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Select a valid date");


export const moneyField = (message) =>
  z.coerce.number({ error: message })
    .min(0, message)
    .max(9999999999.99, message)
    .refine((value) => Math.round(value * 100) === Number((value * 100).toFixed(6)), "Use at most 2 decimal places");


export const quantityField = z.coerce.number({ error: "Enter a quantity" })
  .int("Quantity must be a whole number")
  .positive("Quantity must be greater than zero")
  .max(1000000, "Quantity is too large");


export const notesField = z.string()
  .trim()
  .max(1000, "Notes cannot exceed 1000 characters")
  .nullish()
  .transform((value) => value || "");


// Adds an issue for every product chosen twice.
export const checkDuplicateProducts = (items, ctx) => {
  const seen = new Set();

  items.forEach((item, index) => {
    if (seen.has(item.product_id)) {
      ctx.addIssue({
        code: "custom",
        path: ["items", index, "product_id"],
        message: "Product already selected",
      });
    }

    seen.add(item.product_id);
  });
};
