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
// Create and Update Store Order Schema
// ========================================

// Selling prices are not sent: they always come from the product master.
export const storeOrderSchema = z.object({

  store_id: idField("Select a store"),

  order_date: dateField,

  delivery_address: z.string({ error: "Delivery address is required" })
    .trim()
    .min(5, "Delivery address is required")
    .max(500, "Delivery address is too long"),

  notes: notesField,

  discount: moneyField("Enter a valid discount").default(0),

  items: z.array(
    z.object({
      product_id: idField("Select a product"),
      quantity: quantityField,
      discount_percent: z.coerce.number({ error: "Enter a valid discount" })
        .min(0, "Discount must be from 0 to 100%")
        .max(100, "Discount must be from 0 to 100%")
        .default(0),
    }).strict()
  )
    .min(1, "Add at least one product")
    .max(200, "An order can have at most 200 products"),

}).strict().superRefine((data, ctx) => {

  checkDuplicateProducts(data.items, ctx);

});
