import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getPurchasePlan } from "../controllers/purchasePlanning.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/", getPurchasePlan);

export default router;
