import express from "express";

import {

    getStores,

    getStoreById,

    createStore,

    updateStore,

} from "../controllers/store.controller.js";


import {
    authenticate,
} from "../middleware/auth.middleware.js";


import {
    validate,
} from "../middleware/validate.middleware.js";


import {
    storeSchema,
} from "../schemas/store.schema.js";


const router = express.Router();


// ========================================
// Authentication for All Store Routes
// ========================================

router.use(authenticate);


// ========================================
// Get All Stores
// ========================================

router.get(
    "/",
    getStores
);


// ========================================
// Get Individual Store
// ========================================

router.get(
    "/:id",
    getStoreById
);


// ========================================
// Create Store
// ========================================

router.post(
    "/",
    validate(storeSchema),
    createStore
);


// ========================================
// Update Store
// ========================================

router.patch(
    "/:id",
    validate(storeSchema),
    updateStore
);


export default router;