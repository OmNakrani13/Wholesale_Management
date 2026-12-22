import "dotenv/config";

import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.routes.js";
import profileRoutes from "./routes/profile.routes.js";
import productRoutes from "./routes/product.routes.js";
import vendorRoutes from "./routes/vendor.routes.js";
import storeRoutes from "./routes/store.routes.js";
import inventoryRoutes from "./routes/inventory.routes.js";
import purchaseOrderRoutes from "./routes/purchaseOrder.routes.js";
import storeOrderRoutes from "./routes/storeOrder.routes.js";
import invoiceRoutes from "./routes/invoice.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import purchasePlanningRoutes from "./routes/purchasePlanning.routes.js";
import { warmUpDatabase } from "./config/prisma.js";
import { requestLogger, logError } from "./middleware/logger.middleware.js";

const app = express();


// ===============================
// MIDDLEWARE
// ===============================

app.use(helmet());

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    // needed for the refresh token cookie
    credentials: true,
  })
);

// logs each API call: method, url, status, time
app.use(requestLogger);

app.use(express.json({ limit: "100kb" }));

app.use(express.urlencoded({ extended: true }));

app.use(cookieParser());


app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "WholesaleDesk API is running",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/products", productRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/store-orders", storeOrderRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/purchase-planning", purchasePlanningRoutes);



app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});


app.use((err, req, res, next) => {
  // bad JSON body (400) already shows in the request log
  if (err.status !== 400) {
    logError(`${req.method} ${req.originalUrl} failed`, err);
  }

  res.status(err.status === 400 ? 400 : 500).json({
    success: false,
    message: err.status === 400
      ? "Invalid request body"
      : "Internal server error",
  });
});


const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);

  warmUpDatabase().catch((error) => {
    logError("Database warm-up failed", error);
  });
});