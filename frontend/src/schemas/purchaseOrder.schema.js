import { z } from "zod";

export const purchaseOrderSchema = z.object({

    vendor_id: z.string()
        .regex(/^[1-9]\d*$/, "Select a vendor"),

    items: z.array(

        z.object({

            product_id: z.string()
                .regex(/^[1-9]\d*$/, "Select a product"),

            quantity: z.coerce.number()
                .int("Quantity must be a whole number")
                .positive("Quantity must be greater than zero")
                .max(1000000),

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
