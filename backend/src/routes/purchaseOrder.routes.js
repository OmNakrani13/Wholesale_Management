import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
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
router.post("/", createPurchaseOrder);
router.patch("/:id/cancel", cancelPurchaseOrder);
router.post("/:id/receive", receivePurchaseOrder);

export default router;
