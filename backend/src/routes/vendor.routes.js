import express from "express";

import {

    getVendors,

    getVendorById,

    createVendor,

    updateVendor,

    updateVendorStatus,

} from "../controllers/vendor.controller.js";


import {
    authenticate,
} from "../middleware/auth.middleware.js";


import {
    validate,
} from "../middleware/validate.middleware.js";


import {

    vendorSchema,

    vendorStatusSchema,

} from "../schemas/vendor.schema.js";
import vendorProductRoutes from "./vendorProduct.routes.js";

const router = express.Router();


router.use(authenticate);


router.get(
    "/",
    getVendors
);


router.get(
    "/:id",
    getVendorById
);


router.post(
    "/",
    validate(vendorSchema),
    createVendor
);


router.patch(
    "/:id",
    validate(vendorSchema),
    updateVendor
);


router.patch(
    "/:id/status",
    validate(vendorStatusSchema),
    updateVendorStatus
);

router.use(

    "/:id",

    vendorProductRoutes
);


export default router;