-- DropForeignKey
ALTER TABLE "vendor_products" DROP CONSTRAINT "vendor_products_product_id_fkey";

-- DropForeignKey
ALTER TABLE "vendor_products" DROP CONSTRAINT "vendor_products_vendor_id_fkey";

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "purchase_price" DECIMAL(12,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "purchase_invoice_items" ADD COLUMN     "damaged_qty" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "purchase_order_items" ADD COLUMN     "damaged_qty" INTEGER NOT NULL DEFAULT 0;

-- Backfill: each product's purchase price is the last price it was received at.
UPDATE "products" p
SET "purchase_price" = last_batch."unit_price"
FROM (
  SELECT DISTINCT ON ("product_id") "product_id", "unit_price"
  FROM "inventory_batches"
  WHERE "purchase_order_id" IS NOT NULL
  ORDER BY "product_id", "created_at" DESC, "id" DESC
) last_batch
WHERE last_batch."product_id" = p."id";

-- Never received: the cheapest price from an active vendor's old price list.
UPDATE "products" p
SET "purchase_price" = offer."price"
FROM (
  SELECT vp."product_id", MIN(vp."purchase_price") AS "price"
  FROM "vendor_products" vp
  JOIN "vendors" v ON v."id" = vp."vendor_id"
  WHERE vp."is_active" = true AND v."status" = 'Active'
  GROUP BY vp."product_id"
) offer
WHERE offer."product_id" = p."id" AND p."purchase_price" = 0;

-- DropTable
DROP TABLE "vendor_products";
