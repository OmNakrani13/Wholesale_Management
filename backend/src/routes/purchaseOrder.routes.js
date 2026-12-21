import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
} from "../schemas/purchaseOrder.schema.js";
import {
  getPurchaseOrders,
  getPurchaseOrderById,
  createPurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
} from "../controllers/purchaseOrder.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getPurchaseOrders);
router.get("/:id", getPurchaseOrderById);
router.post("/", validate(createPurchaseOrderSchema), createPurchaseOrder);
router.patch("/:id/cancel", cancelPurchaseOrder);
router.post("/:id/receive", validate(receivePurchaseOrderSchema), receivePurchaseOrder);

export default router;
