import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { storeOrderSchema } from "../schemas/storeOrder.schema.js";
import {
  getStoreOrders,
  getStoreOrderById,
  createStoreOrder,
  updateStoreOrder,
  getDeliveryPlan,
  deliverStoreOrder,
  cancelStoreOrder,
} from "../controllers/storeOrder.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getStoreOrders);
router.get("/:id", getStoreOrderById);
router.post("/", validate(storeOrderSchema), createStoreOrder);
router.put("/:id", validate(storeOrderSchema), updateStoreOrder);
router.get("/:id/delivery-plan", getDeliveryPlan);
router.post("/:id/deliver", deliverStoreOrder);
router.patch("/:id/cancel", cancelStoreOrder);

export default router;
