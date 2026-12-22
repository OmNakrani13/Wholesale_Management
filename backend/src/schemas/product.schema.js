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
export const PRODUCT_STATUSES = ["Active", "Inactive"];

const numericInput = (message) =>
  z
    .union([z.number(), z.string().trim().min(1, message)])
    .pipe(z.coerce.number({ error: message }).finite(message));

const productFields = z.object({
  name: z.string().trim().min(1, "Product name is required").max(150),
  sku: z.string().trim().toUpperCase().min(1, "SKU is required").max(40),
  unit: z.enum(UNITS, { error: "Select a valid unit" }),
  purchase_price: numericInput("Enter a valid purchase price").refine(
    (price) => price > 0,
    "Purchase price must be more than 0"
  ),
  selling_price: numericInput("Enter a valid selling price").refine(
    (price) => price > 0,
    "Selling price must be more than 0"
  ),
  mrp: numericInput("Enter a valid MRP").refine(
    (price) => price > 0,
    "MRP must be more than 0"
  ),
  gst_rate: numericInput("Select a valid GST rate").refine(
    (rate) => GST_RATES.includes(rate),
    "Select a valid GST rate"
  ),
  min_stock: numericInput("Enter a valid minimum stock")
    .refine(Number.isInteger, "Minimum stock must be a whole number")
    .refine((stock) => stock >= 0, "Minimum stock cannot be negative"),
  description: z.string().trim().max(500, "Description is too long").optional(),
});

export const productSchema = productFields.refine(
  (product) => product.selling_price <= product.mrp,
  {
    message: "Selling price cannot be more than MRP",
    path: ["selling_price"],
  }
);

export const productUpdateSchema = productFields
  .partial()
  .refine((product) => Object.keys(product).length > 0, {
    message: "At least one product field is required",
  })
  .refine(
    (product) =>
      product.selling_price === undefined ||
      product.mrp === undefined ||
      product.selling_price <= product.mrp,
    {
      message: "Selling price cannot be more than MRP",
      path: ["selling_price"],
    }
  );

export const productStatusSchema = z.object({
  status: z.enum(PRODUCT_STATUSES, { error: "Select a valid product status" }),
});

export const productIdSchema = z.coerce.number().int().positive();

export const productListQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});