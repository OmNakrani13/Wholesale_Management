import { z } from "zod";

const moneySchema = z.string()
    .trim()
    .regex(
        /^\d{1,10}(\.\d{1,2})?$/,
        "Enter a valid amount"
    );

const dateSchema = z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid date");

export const purchaseOrderSchema = z.object({

    vendor_id: z.string()
        .regex(/^[1-9]\d*$/, "Select a vendor"),

    order_date: dateSchema,

    expected_date: z.union([
        dateSchema,
        z.literal(""),
    ]),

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

            purchase_price: moneySchema.refine(
                (value) => Number(value) > 0,
                "Purchase price must be greater than zero"
            ),

        })

    ).min(1, "Add at least one product"),

}).superRefine((data, ctx) => {

    // Validate expected delivery date

    if (
        data.expected_date &&
        data.expected_date < data.order_date
    ) {

        ctx.addIssue({
            code: "custom",
            path: ["expected_date"],
            message: "Delivery date cannot be before order date",
        });

    }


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


    // Validate discount

    const subtotal = data.items.reduce(
        (total, item) =>
            total +
            item.quantity * Number(item.purchase_price),
        0
    );

    if (Number(data.discount) > subtotal) {

        ctx.addIssue({
            code: "custom",
            path: ["discount"],
            message: "Discount cannot exceed subtotal",
        });

    }

});