import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getInventorySummary,
  getInventory,
  adjustStock,
} from "../controllers/inventory.controller.js";
import { getStockMovementReport } from "../controllers/stockMovementReport.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/summary", getInventorySummary);
router.get("/movements/report", getStockMovementReport);
router.get("/", getInventory);
router.post("/:productId/adjust", adjustStock);

export default router;
