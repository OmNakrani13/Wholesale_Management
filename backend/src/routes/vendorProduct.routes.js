import express from "express";

import {

    getVendorProducts,

    addVendorProduct,

    updateVendorProduct,

    removeVendorProduct,

    getVendorPurchaseOrders,

} from "../controllers/vendorProduct.controller.js";


import {

    validate,

} from "../middleware/validate.middleware.js";


import {

    addVendorProductSchema,

    updateVendorProductSchema,

} from "../schemas/vendorProduct.schema.js";


// mergeParams allows access to the parent vendor ID.

const router = express.Router({

    mergeParams: true,

});


// ========================================
// Get Vendor Products
// ========================================

router.get(

    "/products",

    getVendorProducts

);


// ========================================
// Add Product to Vendor
// ========================================

router.post(

    "/products",

    validate(addVendorProductSchema),

    addVendorProduct

);


// ========================================
// Update Vendor Product
// ========================================

router.patch(

    "/products/:vendorProductId",

    validate(updateVendorProductSchema),

    updateVendorProduct

);


// ========================================
// Remove Vendor Product
// ========================================

router.delete(

    "/products/:vendorProductId",

    removeVendorProduct

);


// ========================================
// Get Purchase Order History
// ========================================

router.get(

    "/purchase-orders",

    getVendorPurchaseOrders

);


export default router;