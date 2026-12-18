import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getInventorySummary,
  getInventory,
  getStockMovements,
  adjustStock,
} from "../controllers/inventory.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/summary", getInventorySummary);
router.get("/movements", getStockMovements);
router.get("/", getInventory);
router.post("/:productId/adjust", adjustStock);

export default router;
