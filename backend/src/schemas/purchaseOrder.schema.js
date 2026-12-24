import { z } from "zod";

import {
  idField,
  moneyField,
  quantityField,
  checkDuplicateProducts,
} from "./order.schema.js";


// ========================================
// Create Purchase Order Schema
// prices and discounts are entered at receiving
// ========================================

export const createPurchaseOrderSchema = z.object({

  vendor_id: idField("Select a vendor"),

  items: z.array(
    z.object({
      product_id: idField("Select a product"),
      quantity: quantityField,
    }).strict()
  )
    .min(1, "Add at least one product")
    .max(200, "An order can have at most 200 products"),

}).strict().superRefine((data, ctx) => {

  checkDuplicateProducts(data.items, ctx);

});


// ========================================
// Receive Purchase Order Schema
// ========================================

const receiveQuantity = (label) =>
  z.coerce.number({ error: `Enter a valid ${label.toLowerCase()} quantity` })
    .int(`${label} quantity must be a whole number`)
    .min(0, `${label} quantity cannot be negative`)
    .max(1000000, `${label} quantity is too large`);

export const receivePurchaseOrderSchema = z.object({

  items: z.array(
    z.object({
      item_id: idField("Invalid purchase order item"),
      received_qty: receiveQuantity("Receiving"),
      damaged_qty: receiveQuantity("Defective").default(0),
      unit_price: moneyField("Enter a valid purchase price")
        .refine((value) => value > 0, "Purchase price must be greater than zero")
        .optional(),
      discount_percent: z.coerce.number({ error: "Enter a valid discount" })
        .min(0, "Discount must be from 0 to 100%")
        .max(100, "Discount must be from 0 to 100%")
        .default(0),
    }).strict()
  ).max(200),

  // ₹ off this receipt, after the subtotal
  discount: moneyField("Enter a valid discount").default(0),

  close_remaining: z.boolean().optional().default(false),

}).strict().superRefine((data, ctx) => {

  // price is required for every good qty received
  data.items.forEach((item, index) => {
    if (item.received_qty > 0 && item.unit_price === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["items", index, "unit_price"],
        message: "Enter the purchase price",
      });
    }
  });

});
