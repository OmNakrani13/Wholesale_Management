import { z } from "zod";

import {
  idField,
  dateField,
  moneyField,
  quantityField,
  notesField,
  checkDuplicateProducts,
} from "./order.fields.js";


// ========================================
// Create Purchase Order Schema
// ========================================

export const createPurchaseOrderSchema = z.object({

  vendor_id: idField("Select a vendor"),

  order_date: dateField,

  expected_date: z.union([dateField, z.literal("")])
    .nullish()
    .transform((value) => value || null),

  notes: notesField,

  discount: moneyField("Enter a valid discount").default(0),

  items: z.array(
    z.object({
      product_id: idField("Select a product"),
      quantity: quantityField,
      purchase_price: moneyField("Enter a valid purchase price")
        .refine((value) => value > 0, "Purchase price must be greater than zero"),
    }).strict()
  )
    .min(1, "Add at least one product")
    .max(200, "An order can have at most 200 products"),

}).strict().superRefine((data, ctx) => {

  if (data.expected_date && data.expected_date < data.order_date) {
    ctx.addIssue({
      code: "custom",
      path: ["expected_date"],
      message: "Delivery date cannot be before order date",
    });
  }

  checkDuplicateProducts(data.items, ctx);

  const subtotal = data.items.reduce(
    (total, item) => total + item.quantity * item.purchase_price,
    0
  );

  if (data.discount > Math.round(subtotal * 100) / 100) {
    ctx.addIssue({
      code: "custom",
      path: ["discount"],
      message: "Discount cannot exceed subtotal",
    });
  }

});


// ========================================
// Receive Purchase Order Schema
// ========================================

export const receivePurchaseOrderSchema = z.object({

  items: z.array(
    z.object({
      item_id: idField("Invalid purchase order item"),
      received_qty: z.coerce.number({ error: "Enter a receiving quantity" })
        .int("Receiving quantity must be a whole number")
        .min(0, "Receiving quantity cannot be negative")
        .max(1000000, "Receiving quantity is too large"),
      unit_price: moneyField("Enter a valid purchase price")
        .refine((value) => value > 0, "Purchase price must be greater than zero")
        .optional(),
    }).strict()
  ).max(200),

  close_remaining: z.boolean().optional().default(false),

}).strict();
