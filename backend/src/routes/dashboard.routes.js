import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getDashboard,
  getDashboardSales,
} from "../controllers/dashboard.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getDashboard);
router.get("/sales", getDashboardSales);

export default router;
