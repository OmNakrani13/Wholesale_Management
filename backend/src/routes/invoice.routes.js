import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import {
  getSalesInvoices,
  getSalesInvoiceById,
  getPurchaseInvoices,
  getPurchaseInvoiceById,
} from "../controllers/invoice.controller.js";

const router = express.Router();

router.use(authenticate);

router.get("/sales", getSalesInvoices);
router.get("/sales/:id", getSalesInvoiceById);
router.get("/purchases", getPurchaseInvoices);
router.get("/purchases/:id", getPurchaseInvoiceById);

export default router;
