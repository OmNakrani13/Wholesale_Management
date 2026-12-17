import express from "express";

import {
  createProduct,
  getProduct,
  listProducts,
  updateProduct,
  updateProductStatus,
} from "../controllers/product.controller.js";

import { authenticate } from "../middleware/auth.middleware.js";
import {
  validateProductId,
  validateProductQuery,
} from "../middleware/product.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  productSchema,
  productStatusSchema,
  productUpdateSchema,
} from "../schemas/product.schema.js";

const router = express.Router();

router.use(authenticate);

router.get("/", validateProductQuery, listProducts);
router.post("/", validate(productSchema), createProduct);
router.get("/:id", validateProductId, getProduct);
router.patch(
  "/:id",
  validateProductId,
  validate(productUpdateSchema),
  updateProduct
);
router.patch(
  "/:id/status",
  validateProductId,
  validate(productStatusSchema),
  updateProductStatus
);

export default router;