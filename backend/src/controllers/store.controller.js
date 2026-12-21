import prisma from "../config/prisma.js";

import {
    calculateOrderTotals,
    lineAmount,
    roundMoney,
} from "../utils/orderTotals.js";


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

        const error = new Error(
            "Authorized wholesale business required"
        );

        error.status = 403;

        throw error;

    }

    return wholesalers[0];

};


// ========================================
// Helper: Validate Store ID
// ========================================

const getStoreId = (id) => {

    const storeId = Number(id);

    if (
        !Number.isSafeInteger(storeId) ||
        storeId <= 0 ||
        storeId > 2147483647
    ) {

        const error = new Error("Invalid store ID");

        error.status = 400;

        throw error;

    }

    return storeId;

};


// ========================================
// Helper: Format Store Response
// ========================================

const formatStore = (store, totals) => ({

    ...store,

    total_orders: totals?.get(store.id)?.total_orders ?? 0,

    total_sales: totals?.get(store.id)?.total_sales ?? 0,

});


// ========================================
// Helper: Orders and Sales of Stores
// ========================================

// total_orders = every store order of the store
// total_sales  = what was delivered: delivered quantities at the order's
//                prices, its share of the order discount, plus GST
const getStoreTotals = async (wholesalerId, storeIds) => {

    const orders = await prisma.storeOrder.findMany({

        where: {

            wholesaler_id: wholesalerId,

            store_id: {
                in: storeIds,
            },

        },

        select: {

            store_id: true,

            discount: true,

            items: {

                select: {
                    quantity: true,
                    delivered_qty: true,
                    unit_price: true,
                    discount_percent: true,
                    gst_rate: true,
                },

            },

        },

    });

    const totals = new Map();

    for (const order of orders) {

        const storeTotals = totals.get(order.store_id) || {
            total_orders: 0,
            total_sales: 0,
        };

        storeTotals.total_orders += 1;

        const delivered = order.items
            .filter((item) => item.delivered_qty > 0)
            .map((item) => ({
                ...item,
                quantity: item.delivered_qty,
            }));

        if (delivered.length) {

            const orderSubtotal = order.items.reduce(
                (total, item) => total + lineAmount(item),
                0
            );

            const deliveredSubtotal = delivered.reduce(
                (total, item) => total + lineAmount(item),
                0
            );

            // The order discount is shared out in proportion to what was delivered.
            const discount = orderSubtotal
                ? roundMoney(Number(order.discount) * deliveredSubtotal / orderSubtotal)
                : 0;

            storeTotals.total_sales = roundMoney(
                storeTotals.total_sales +
                calculateOrderTotals(delivered, discount).grand_total
            );

        }

        totals.set(order.store_id, storeTotals);

    }

    return totals;

};


// ========================================
// Helper: Handle Controller Errors
// ========================================

const handleError = (res, error) => {

    if (error.code === "P2025") {

        return res.status(404).json({

            success: false,

            message: "Store not found",

        });

    }

    if (error.code === "P2002") {
        return res.status(409).json({
            success: false,
            message: "A store with this GST number already exists.",
            errors: [
                {
                    field: "gst_number",
                    message: "GST number is already registered.",
                },
            ],
        });
    }

    if (
        error.status === 400 ||
        error.status === 403
    ) {

        return res.status(error.status).json({

            success: false,

            message: error.message,

        });

    }

    console.error("Store controller error:", error);

    return res.status(500).json({

        success: false,

        message: "Internal server error",

    });

};


// ========================================
// 1. Get All Stores
// GET /api/stores
// ========================================

export const getStores = async (req, res) => {

    try {

        const userId = req.user.userId;

        const wholesaler = await getWholesaler(userId);

        const stores = await prisma.store.findMany({

            where: {
                wholesaler_id: wholesaler.id,
            },

            orderBy: {
                created_at: "desc",
            },

        });

        const totals = await getStoreTotals(
            wholesaler.id,
            stores.map((store) => store.id)
        );

        return res.status(200).json({

            success: true,

            total: stores.length,

            stores: stores.map((store) => formatStore(store, totals)),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 2. Get Store By ID
// GET /api/stores/:id
// ======================================== 

export const getStoreById = async (req, res) => {

    try {

        const userId = req.user.userId;

        const storeId = getStoreId(req.params.id);

        const wholesaler = await getWholesaler(userId);

        const store = await prisma.store.findFirst({

            where: {

                id: storeId,

                wholesaler_id: wholesaler.id,

            },

        });

        if (!store) {

            return res.status(404).json({

                success: false,

                message: "Store not found",

            });

        }

        const totals = await getStoreTotals(wholesaler.id, [store.id]);

        return res.status(200).json({

            success: true,

            store: formatStore(store, totals),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 3. Create Store
// POST /api/stores
// ========================================

export const createStore = async (req, res) => {

    try {

        const userId = req.user.userId;

        const wholesaler = await getWholesaler(userId);

        const {

            store_name,

            owner_name,

            phone,

            email,

            billing_address,

            delivery_address,

            gst_number,

        } = req.body;


        const store = await prisma.store.create({

            data: {

                wholesaler_id: wholesaler.id,

                store_name,

                owner_name,

                phone,

                email,

                billing_address,

                delivery_address,

                gst_number: gst_number || null,

            },

        });


        return res.status(201).json({

            success: true,

            message: "Store created successfully",

            store: formatStore(store),

        });

    } catch (error) {

        return handleError(res, error);

    }

};


// ========================================
// 4. Update Store
// PATCH /api/stores/:id
// ========================================

export const updateStore = async (req, res) => {

    try {

        const userId = req.user.userId;

        const storeId = getStoreId(req.params.id);

        const wholesaler = await getWholesaler(userId);

        const {

            store_name,

            owner_name,

            phone,

            email,

            billing_address,

            delivery_address,

            gst_number,

        } = req.body;


        const store = await prisma.store.update({

            where: {

                id: storeId,

                wholesaler_id: wholesaler.id,

            },

            data: {

                store_name,

                owner_name,

                phone,

                email,

                billing_address,

                delivery_address,

                gst_number: gst_number || null,

            },

        });

        const totals = await getStoreTotals(wholesaler.id, [store.id]);


        return res.status(200).json({

            success: true,

            message: "Store updated successfully",

            store: formatStore(store, totals),

        });

    } catch (error) {

        return handleError(res, error);

    }

};