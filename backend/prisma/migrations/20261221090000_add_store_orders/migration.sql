-- CreateEnum
CREATE TYPE "StoreOrderStatus" AS ENUM ('Pending', 'Partially Delivered', 'Delivered', 'Partially Closed', 'Cancelled');

-- AlterTable
ALTER TABLE "purchase_order_items" ADD COLUMN     "gst_rate" DECIMAL(5,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "purchase_orders" ADD COLUMN     "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN     "store_order_id" INTEGER;

-- CreateTable
CREATE TABLE "store_orders" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "store_id" INTEGER NOT NULL,
    "so_number" TEXT NOT NULL,
    "status" "StoreOrderStatus" NOT NULL DEFAULT 'Pending',
    "order_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "delivery_address" TEXT NOT NULL,
    "notes" TEXT NOT NULL DEFAULT '',
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "total_amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "delivered_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "store_order_items" (
    "id" SERIAL NOT NULL,
    "store_order_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "delivered_qty" INTEGER NOT NULL DEFAULT 0,
    "cancelled_qty" INTEGER NOT NULL DEFAULT 0,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "gst_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "mrp" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "store_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "store_orders_wholesaler_id_status_idx" ON "store_orders"("wholesaler_id", "status");

-- CreateIndex
CREATE INDEX "store_orders_store_id_idx" ON "store_orders"("store_id");

-- CreateIndex
CREATE UNIQUE INDEX "store_orders_wholesaler_id_so_number_key" ON "store_orders"("wholesaler_id", "so_number");

-- CreateIndex
CREATE INDEX "store_order_items_store_order_id_idx" ON "store_order_items"("store_order_id");

-- CreateIndex
CREATE INDEX "store_order_items_product_id_idx" ON "store_order_items"("product_id");

-- CreateIndex
CREATE INDEX "purchase_orders_store_order_id_idx" ON "purchase_orders"("store_order_id");

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_store_order_id_fkey" FOREIGN KEY ("store_order_id") REFERENCES "store_orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_orders" ADD CONSTRAINT "store_orders_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_orders" ADD CONSTRAINT "store_orders_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_order_items" ADD CONSTRAINT "store_order_items_store_order_id_fkey" FOREIGN KEY ("store_order_id") REFERENCES "store_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "store_order_items" ADD CONSTRAINT "store_order_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Existing purchase order lines take the product's current GST rate.
UPDATE "purchase_order_items" AS i
SET "gst_rate" = p."gst_rate"
FROM "products" AS p
WHERE p."id" = i."product_id";
