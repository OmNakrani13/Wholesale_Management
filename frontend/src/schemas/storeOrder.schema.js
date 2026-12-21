import { z } from "zod";

const moneySchema = z.string()
    .trim()
    .regex(
        /^\d{1,10}(\.\d{1,2})?$/,
        "Enter a valid amount"
    );

const dateSchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date");

export const storeOrderSchema = z.object({

    store_id: z.string()
        .regex(/^[1-9]\d*$/, "Select a store"),

    order_date: dateSchema,

    delivery_address: z.string()
        .trim()
        .min(5, "Delivery address is required")
        .max(500, "Delivery address is too long"),

    notes: z.string()
        .trim()
        .max(1000, "Notes cannot exceed 1000 characters"),

    discount: moneySchema,

    items: z.array(

        z.object({

            product_id: z.string()
                .regex(/^[1-9]\d*$/, "Select a product"),

            quantity: z.coerce.number()
                .int("Quantity must be a whole number")
                .positive("Quantity must be greater than zero")
                .max(1000000),

            discount_percent: z.string()
                .trim()
                .regex(/^\d{1,3}(\.\d{1,2})?$/, "Enter a valid discount")
                .refine(
                    (value) => Number(value) <= 100,
                    "Discount must be from 0 to 100%"
                ),

        })

    ).min(1, "Add at least one product"),

}).superRefine((data, ctx) => {

    // Prevent duplicate products

    const selectedProducts = new Set();

    data.items.forEach((item, index) => {

        if (selectedProducts.has(item.product_id)) {

            ctx.addIssue({
                code: "custom",
                path: ["items", index, "product_id"],
                message: "Product already selected",
            });

        }

        selectedProducts.add(item.product_id);

    });

});
