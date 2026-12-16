import { z } from "zod";

export const UNITS = [
  "Bag",
  "Packet",
  "Bottle",
  "Tin",
  "Can",
  "Pouch",
  "Carton",
  "Pack",
  "Piece",
  "Tube",
  "Kg",
  "Litre",
];

export const GST_RATES = [0, 5, 18, 40];

// Form inputs are strings: check the field is filled in, then turn it into a number.
const amount = (label) =>
  z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .pipe(
      z.coerce
        .number({ error: "Enter a valid amount" })
        .positive(`${label} must be more than 0`)
    );

export const productSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Product name is required")
      .max(150, "Product name is too long"),

    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "SKU is required")
      .max(40, "SKU is too long"),

    category: z
      .string()
      .trim()
      .max(100, "Category is too long"),

    unit: z.enum(UNITS, { error: "Select a unit" }),

    selling_price: amount("Selling price"),

    mrp: amount("MRP"),

    gst_rate: z
      .enum(GST_RATES.map(String), { error: "Select the GST rate" })
      .transform(Number),

    min_stock: z
      .string()
      .trim()
      .min(1, "Minimum stock is required")
      .pipe(
        z.coerce
          .number({ error: "Enter a valid number" })
          .int("Minimum stock must be a whole number")
          .min(0, "Minimum stock cannot be negative")
      ),

    description: z
      .string()
      .trim()
      .max(500, "Description is too long"),
  })
  .refine((product) => product.selling_price <= product.mrp, {
    message: "Selling price cannot be more than MRP",
    path: ["selling_price"],
  });
