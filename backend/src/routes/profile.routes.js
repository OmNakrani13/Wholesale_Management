import express from "express";

import {

    updateBusinessDetails,
    changePassword,

} from "../controllers/profile.controller.js";


import {

    updateBusinessDetailsSchema,
    changePasswordSchema,

} from "../schemas/profile.schema.js";


import { authenticate } from "../middleware/auth.middleware.js";

import { validate } from "../middleware/validate.middleware.js";

import { rateLimit } from "express-rate-limit";


const router = express.Router();


// ========================================
// Authentication
// ========================================

router.use(authenticate);


// ========================================
// Password Change Rate Limiter
// ========================================

const passwordChangeLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    keyGenerator: (req) => `user:${req.user.userId}`,

    message: {

        success: false,

        message: "Too many password change attempts. Try again later.",

    },

});


// ========================================
// Business Details
// ========================================

router.patch(

    "/business",

    validate(updateBusinessDetailsSchema),

    updateBusinessDetails

);


// ========================================
// Change Password
// ========================================

router.patch(

    "/password",

    passwordChangeLimiter,

    validate(changePasswordSchema),

    changePassword

);


export default router;