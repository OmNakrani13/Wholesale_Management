import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  register,
  login,
  getMe,
} from "../controllers/auth.controller.js";

import {
  registerSchema,
  loginSchema,
} from "../schemas/auth.schema.js";

import { validate } from "../middleware/validate.middleware.js";
import { authenticate } from "../middleware/auth.middleware.js";

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

router.get(
  "/me",
  authenticate,
  getMe
);

export default router;