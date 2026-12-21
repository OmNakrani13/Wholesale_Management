import prisma from "../config/prisma.js";


// ========================================
// Common Product Selection
// ========================================

const PRODUCT_INCLUDE = {

    product: {

        select: {

            id: true,

            name: true,

            sku: true,

            unit: true,

            status: true,

            gst_rate: true,

        },

    },

};


// ========================================
// Helper: Create HTTP Error
// ========================================

const createError = (status, message) => {

    const error = new Error(message);

    error.status = status;

    return error;

};


// ========================================
// Helper: Validate ID
// ========================================

const validateId = (value, fieldName) => {

    const id = Number(value);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0 ||
        id > 2147483647
    ) {

        throw createError(
            400,
            `Invalid ${fieldName}`
        );

    }

    return id;

};


// ========================================
// Helper: Get Authenticated Wholesaler
// ========================================

const getWholesaler = async (userId) => {

    const wholesalers = await prisma.wholesaler.findMany({

        where: {

            id: userId,

        },

        select: {

            id: true,

        },

        take: 2,

    });

    if (wholesalers.length !== 1) {

        throw createError(
            403,
            "Authorized wholesale business required"
        );

    }

    return wholesalers[0];

};


// ========================================
// Helper: Verify Vendor Ownership
// ========================================

const getAuthorizedVendor = async (req) => {

    const userId = req.user.userId;

    const vendorId = validateId(
        req.params.id,
        "vendor ID"
    );

    const wholesaler = await getWholesaler(userId);


    const vendor = await prisma.vendor.findFirst({

        where: {

            id: vendorId,

            wholesaler_id: wholesaler.id,

        },

        select: {

            id: true,

            wholesaler_id: true,

            status: true,

        },

    });


    if (!vendor) {

        throw createError(
            404,
            "Vendor not found"
        );

    }


    return {

        vendor,

        wholesaler,

    };

};


// ========================================
// Helper: Handle Errors
// ========================================

const handleError = (res, error) => {

    if (error.code === "P2002") {

        return res.status(409).json({

            success: false,

            message: "Product already assigned to this vendor",

        });

    }


    if (error.code === "P2025") {

        return res.status(404).json({

            success: false,

            message: "Vendor product not found",

        });

    }


    if (error.code === "P2003") {

        return res.status(409).json({

            success: false,

            message: "Related vendor or product is unavailable",

        });

    }


    if ([400, 403, 404, 409].includes(error.status)) {

        return res.status(error.status).json({

            success: false,

            message: error.message,

        });

    }


    console.error(
        "Vendor product controller error:",
        error
    );


    return res.status(500).json({

        success: false,

        message: "Internal server error",

    });

};


// ========================================
// 1. Get Vendor Products
// GET /api/vendors/:id/products
// ========================================

export const getVendorProducts = async (req, res) => {

    try {

        const { vendor, wholesaler } =
            await getAuthorizedVendor(req);


        const products = await prisma.vendorProduct.findMany({

            where: {

                vendor_id: vendor.id,

                is_active: true,

                product: {

                    wholesaler_id: wholesaler.id,

                },

            },

            include: PRODUCT_INCLUDE,

            orderBy: {

                created_at: "desc",

            },

        });


        return res.status(200).json({

            success: true,

            total: products.length,

            products,

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 2. Add Product to Vendor
// POST /api/vendors/:id/products
// ========================================

export const addVendorProduct = async (req, res) => {

    try {

        const { vendor, wholesaler } =
            await getAuthorizedVendor(req);


        const {

            product_id,

            purchase_price,

        } = req.body;


        if (vendor.status !== "Active") {

            throw createError(
                409,
                "Cannot add products to an inactive vendor"
            );

        }


        // Execute operations inside a transaction.

        const result = await prisma.$transaction(
            async (tx) => {

                // Verify product ownership.

                const product = await tx.product.findFirst({

                    where: {

                        id: product_id,

                        wholesaler_id: wholesaler.id,

                        status: "Active",

                    },

                    select: {

                        id: true,

                    },

                });


                if (!product) {

                    throw createError(
                        404,
                        "Active product not found"
                    );

                }


                // Check existing vendor-product association.

                const existingProduct =
                    await tx.vendorProduct.findUnique({

                        where: {

                            vendor_id_product_id: {

                                vendor_id: vendor.id,

                                product_id,

                            },

                        },

                    });


                // Already assigned.

                if (existingProduct?.is_active) {

                    throw createError(
                        409,
                        "Product already assigned to this vendor"
                    );

                }


                // Reactivate previously removed product.

                if (existingProduct) {

                    const updated =
                        await tx.vendorProduct.update({

                            where: {

                                id: existingProduct.id,

                                is_active: false,

                            },

                            data: {

                                purchase_price,

                                is_active: true,

                            },

                            include: PRODUCT_INCLUDE,

                        });


                    return {

                        vendorProduct: updated,

                        reactivated: true,

                    };

                }


                // Create new vendor-product association.

                const created =
                    await tx.vendorProduct.create({

                        data: {

                            vendor_id: vendor.id,

                            product_id,

                            purchase_price,

                            is_active: true,

                        },

                        include: PRODUCT_INCLUDE,

                    });


                return {

                    vendorProduct: created,

                    reactivated: false,

                };

            }
        );


        return res.status(
            result.reactivated ? 200 : 201
        ).json({

            success: true,

            message: result.reactivated
                ? "Vendor product reactivated successfully"
                : "Product added to vendor successfully",

            vendor_product: result.vendorProduct,

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 3. Update Vendor Product
// PATCH /api/vendors/:id/products/:vendorProductId
// ========================================

export const updateVendorProduct = async (req, res) => {

    try {

        const { vendor, wholesaler } =
            await getAuthorizedVendor(req);


        const vendorProductId = validateId(

            req.params.vendorProductId,

            "vendor product ID"

        );


        const { purchase_price } = req.body;


        if (vendor.status !== "Active") {

            throw createError(
                409,
                "Cannot update products of an inactive vendor"
            );

        }


        const vendorProduct =
            await prisma.vendorProduct.update({

                where: {

                    id: vendorProductId,

                    vendor_id: vendor.id,

                    is_active: true,

                    product: {

                        wholesaler_id: wholesaler.id,

                    },

                },

                data: {

                    purchase_price,

                },

                include: PRODUCT_INCLUDE,

            });


        return res.status(200).json({

            success: true,

            message: "Purchase price updated successfully",

            vendor_product: vendorProduct,

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 4. Remove Vendor Product
// DELETE /api/vendors/:id/products/:vendorProductId
// ========================================

export const removeVendorProduct = async (req, res) => {

    try {

        const { vendor, wholesaler } =
            await getAuthorizedVendor(req);


        const vendorProductId = validateId(

            req.params.vendorProductId,

            "vendor product ID"

        );


        // Soft delete instead of permanent deletion.

        await prisma.vendorProduct.update({

            where: {

                id: vendorProductId,

                vendor_id: vendor.id,

                is_active: true,

                product: {

                    wholesaler_id: wholesaler.id,

                },

            },

            data: {

                is_active: false,

            },

        });


        return res.status(200).json({

            success: true,

            message: "Product removed from vendor successfully",

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 5. Get Vendor Purchase Order History
// GET /api/vendors/:id/purchase-orders
// ========================================

export const getVendorPurchaseOrders = async (req, res) => {

    try {

        const { vendor, wholesaler } = await getAuthorizedVendor(req);


        const orders = await prisma.purchaseOrder.findMany({

            where: {

                wholesaler_id: wholesaler.id,

                vendor_id: vendor.id,

            },

            orderBy: {
                created_at: "desc",
            },

            select: {

                id: true,

                po_number: true,

                order_date: true,

                status: true,

                total_amount: true,

                items: {
                    select: {
                        ordered_qty: true,
                    },
                },

            },

        });


        return res.status(200).json({

            success: true,

            total: orders.length,

            orders: orders.map(({ items, ...order }) => ({

                ...order,

                status: order.status.replace("_", " "),

                total_amount: Number(order.total_amount),

                total_items: items.length,

                total_quantity: items.reduce(
                    (total, item) => total + item.ordered_qty,
                    0
                ),

            })),

        });

    } catch (error) {

        return handleError(res, error);

    }

};