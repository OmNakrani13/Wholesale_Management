CREATE TYPE "ProductStatus" AS ENUM ('Active', 'Inactive');

CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "selling_price" DECIMAL(12,2) NOT NULL,
    "mrp" DECIMAL(12,2) NOT NULL,
    "gst_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "min_stock" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT NOT NULL DEFAULT '',
    "status" "ProductStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "products_wholesaler_id_sku_key"
ON "products"("wholesaler_id", "sku");

CREATE INDEX "products_wholesaler_id_status_idx"
ON "products"("wholesaler_id", "status");

ALTER TABLE "products"
ADD CONSTRAINT "products_wholesaler_id_fkey"
FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
