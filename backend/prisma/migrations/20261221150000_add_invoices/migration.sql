-- CreateTable
CREATE TABLE "sales_invoices" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "store_id" INTEGER NOT NULL,
    "store_order_id" INTEGER NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "invoice_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "is_inter_state" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sales_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_invoice_items" (
    "id" SERIAL NOT NULL,
    "sales_invoice_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "discount_percent" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "gst_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "mrp" DECIMAL(12,2) NOT NULL DEFAULT 0,

    CONSTRAINT "sales_invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_invoices" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "vendor_id" INTEGER NOT NULL,
    "purchase_order_id" INTEGER NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "invoice_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "discount" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "is_inter_state" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_invoice_items" (
    "id" SERIAL NOT NULL,
    "purchase_invoice_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(12,2) NOT NULL,
    "gst_rate" DECIMAL(5,2) NOT NULL DEFAULT 0,

    CONSTRAINT "purchase_invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sales_invoices_wholesaler_id_invoice_date_idx" ON "sales_invoices"("wholesaler_id", "invoice_date");

-- CreateIndex
CREATE INDEX "sales_invoices_store_order_id_idx" ON "sales_invoices"("store_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_invoices_wholesaler_id_invoice_number_key" ON "sales_invoices"("wholesaler_id", "invoice_number");

-- CreateIndex
CREATE INDEX "sales_invoice_items_sales_invoice_id_idx" ON "sales_invoice_items"("sales_invoice_id");

-- CreateIndex
CREATE INDEX "sales_invoice_items_product_id_idx" ON "sales_invoice_items"("product_id");

-- CreateIndex
CREATE INDEX "purchase_invoices_wholesaler_id_invoice_date_idx" ON "purchase_invoices"("wholesaler_id", "invoice_date");

-- CreateIndex
CREATE INDEX "purchase_invoices_purchase_order_id_idx" ON "purchase_invoices"("purchase_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_invoices_wholesaler_id_invoice_number_key" ON "purchase_invoices"("wholesaler_id", "invoice_number");

-- CreateIndex
CREATE INDEX "purchase_invoice_items_purchase_invoice_id_idx" ON "purchase_invoice_items"("purchase_invoice_id");

-- CreateIndex
CREATE INDEX "purchase_invoice_items_product_id_idx" ON "purchase_invoice_items"("product_id");

-- AddForeignKey
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_invoices" ADD CONSTRAINT "sales_invoices_store_order_id_fkey" FOREIGN KEY ("store_order_id") REFERENCES "store_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_invoice_items" ADD CONSTRAINT "sales_invoice_items_sales_invoice_id_fkey" FOREIGN KEY ("sales_invoice_id") REFERENCES "sales_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_invoice_items" ADD CONSTRAINT "sales_invoice_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_invoices" ADD CONSTRAINT "purchase_invoices_purchase_order_id_fkey" FOREIGN KEY ("purchase_order_id") REFERENCES "purchase_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_purchase_invoice_id_fkey" FOREIGN KEY ("purchase_invoice_id") REFERENCES "purchase_invoices"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_invoice_items" ADD CONSTRAINT "purchase_invoice_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ========================================
-- Invoices for Deliveries and Receipts Made Before This Migration
-- ========================================
-- Stock movements of one order made less than 2 seconds apart belong to
-- the same delivery (or receipt). Each delivery becomes a sales invoice and
-- each receipt a purchase invoice, numbered SINV-<year>-0001 / PINV-<year>-0001
-- per wholesaler. The order discount is shared out in proportion to what each
-- invoice is worth; a fully delivered (received) order's last invoice takes
-- what is left, so the invoices add up to the order.

-- ---------- Sales invoices

CREATE TEMP TABLE "_delivery_lines" AS
WITH "moves" AS (
    SELECT
        m."id",
        m."wholesaler_id",
        m."reference_id" AS "store_order_id",
        m."product_id",
        -m."quantity_change" AS "quantity",
        m."created_at",
        CASE
            WHEN m."created_at" - LAG(m."created_at") OVER "w" <= INTERVAL '2 seconds' THEN 0
            ELSE 1
        END AS "starts"
    FROM "stock_movements" m
    JOIN "store_orders" o ON o."id" = m."reference_id" AND o."wholesaler_id" = m."wholesaler_id"
    WHERE m."type" = 'SALE' AND m."reference_type" = 'STORE_ORDER'
    WINDOW "w" AS (PARTITION BY m."reference_id" ORDER BY m."created_at", m."id")
),
"numbered" AS (
    SELECT *, SUM("starts") OVER (PARTITION BY "store_order_id" ORDER BY "created_at", "id") AS "delivery_no"
    FROM "moves"
)
SELECT
    n."wholesaler_id",
    n."store_order_id",
    n."delivery_no",
    n."product_id",
    SUM(n."quantity")::INTEGER AS "quantity",
    MIN(n."created_at") AS "delivered_at"
FROM "numbered" n
GROUP BY n."wholesaler_id", n."store_order_id", n."delivery_no", n."product_id";

-- One order line per product (duplicates are rejected when orders are saved).
CREATE TEMP TABLE "_order_lines" AS
SELECT DISTINCT ON (i."store_order_id", i."product_id")
    i."store_order_id", i."product_id", i."unit_price", i."discount_percent", i."gst_rate", i."mrp"
FROM "store_order_items" i
ORDER BY i."store_order_id", i."product_id", i."id";

CREATE TEMP TABLE "_deliveries" AS
SELECT
    d."wholesaler_id",
    d."store_order_id",
    d."delivery_no",
    MIN(d."delivered_at") AS "delivered_at",
    SUM(ROUND(d."quantity" * l."unit_price" * (1 - l."discount_percent" / 100), 2)) AS "delivered_sub",
    NULL::DECIMAL(12, 2) AS "discount"
FROM "_delivery_lines" d
JOIN "_order_lines" l ON l."store_order_id" = d."store_order_id" AND l."product_id" = d."product_id"
GROUP BY d."wholesaler_id", d."store_order_id", d."delivery_no";

UPDATE "_deliveries" x
SET "discount" = CASE
    WHEN s."order_sub" > 0 THEN ROUND(o."discount" * x."delivered_sub" / s."order_sub", 2)
    ELSE 0
END
FROM "store_orders" o,
    (
        SELECT i."store_order_id", SUM(ROUND(i."quantity" * i."unit_price" * (1 - i."discount_percent" / 100), 2)) AS "order_sub"
        FROM "store_order_items" i
        GROUP BY i."store_order_id"
    ) s
WHERE o."id" = x."store_order_id" AND s."store_order_id" = x."store_order_id";

-- The last delivery of a fully delivered order takes the rest of the discount.
UPDATE "_deliveries" x
SET "discount" = GREATEST(0, LEAST(x."delivered_sub", o."discount" - (
    SELECT COALESCE(SUM(p."discount"), 0)
    FROM "_deliveries" p
    WHERE p."store_order_id" = x."store_order_id" AND p."delivery_no" <> x."delivery_no"
)))
FROM "store_orders" o
WHERE o."id" = x."store_order_id"
    AND o."status" = 'Delivered'
    AND x."delivery_no" = (SELECT MAX(z."delivery_no") FROM "_deliveries" z WHERE z."store_order_id" = x."store_order_id");

CREATE TEMP TABLE "_sales_invoices" AS
SELECT
    nextval(pg_get_serial_sequence('"sales_invoices"', 'id'))::INTEGER AS "invoice_id",
    x.*
FROM "_deliveries" x
ORDER BY x."delivered_at", x."store_order_id", x."delivery_no";

INSERT INTO "sales_invoices" ("id", "wholesaler_id", "store_id", "store_order_id", "invoice_number", "invoice_date", "discount", "is_inter_state", "created_at")
SELECT
    x."invoice_id",
    x."wholesaler_id",
    o."store_id",
    x."store_order_id",
    'SINV-' || EXTRACT(YEAR FROM x."delivered_at")::INTEGER || '-' || LPAD((ROW_NUMBER() OVER (
        PARTITION BY x."wholesaler_id", EXTRACT(YEAR FROM x."delivered_at")
        ORDER BY x."delivered_at", x."store_order_id", x."delivery_no"
    ))::TEXT, 4, '0'),
    x."delivered_at",
    x."discount",
    COALESCE(
        SUBSTRING(w."gst_number" FROM '^[0-9]{2}') <> SUBSTRING(st."gst_number" FROM '^[0-9]{2}'),
        FALSE
    ),
    x."delivered_at"
FROM "_sales_invoices" x
JOIN "store_orders" o ON o."id" = x."store_order_id"
JOIN "stores" st ON st."id" = o."store_id"
JOIN "wholesalers" w ON w."id" = x."wholesaler_id";

INSERT INTO "sales_invoice_items" ("sales_invoice_id", "product_id", "quantity", "unit_price", "discount_percent", "gst_rate", "mrp")
SELECT x."invoice_id", d."product_id", d."quantity", l."unit_price", l."discount_percent", l."gst_rate", l."mrp"
FROM "_delivery_lines" d
JOIN "_sales_invoices" x ON x."store_order_id" = d."store_order_id" AND x."delivery_no" = d."delivery_no"
JOIN "_order_lines" l ON l."store_order_id" = d."store_order_id" AND l."product_id" = d."product_id"
ORDER BY x."invoice_id", d."product_id";

DROP TABLE "_sales_invoices";
DROP TABLE "_deliveries";
DROP TABLE "_order_lines";
DROP TABLE "_delivery_lines";

-- ---------- Purchase invoices

CREATE TEMP TABLE "_receipt_lines" AS
WITH "moves" AS (
    SELECT
        m."id",
        m."wholesaler_id",
        m."reference_id" AS "purchase_order_id",
        m."product_id",
        m."quantity_change" AS "quantity",
        m."unit_price",
        m."created_at",
        CASE
            WHEN m."created_at" - LAG(m."created_at") OVER "w" <= INTERVAL '2 seconds' THEN 0
            ELSE 1
        END AS "starts"
    FROM "stock_movements" m
    JOIN "purchase_orders" po ON po."id" = m."reference_id" AND po."wholesaler_id" = m."wholesaler_id"
    WHERE m."type" = 'PURCHASE_RECEIPT' AND m."reference_type" = 'PURCHASE_ORDER'
    WINDOW "w" AS (PARTITION BY m."reference_id" ORDER BY m."created_at", m."id")
),
"numbered" AS (
    SELECT *, SUM("starts") OVER (PARTITION BY "purchase_order_id" ORDER BY "created_at", "id") AS "receipt_no"
    FROM "moves"
)
SELECT
    n."wholesaler_id",
    n."purchase_order_id",
    n."receipt_no",
    n."product_id",
    COALESCE(n."unit_price", pl."unit_price") AS "unit_price",
    pl."gst_rate",
    SUM(n."quantity")::INTEGER AS "quantity",
    MIN(n."created_at") AS "received_at"
FROM "numbered" n
JOIN (
    SELECT DISTINCT ON (i."purchase_order_id", i."product_id")
        i."purchase_order_id", i."product_id", i."unit_price", i."gst_rate"
    FROM "purchase_order_items" i
    ORDER BY i."purchase_order_id", i."product_id", i."id"
) pl ON pl."purchase_order_id" = n."purchase_order_id" AND pl."product_id" = n."product_id"
GROUP BY n."wholesaler_id", n."purchase_order_id", n."receipt_no", n."product_id",
    COALESCE(n."unit_price", pl."unit_price"), pl."gst_rate";

CREATE TEMP TABLE "_receipts" AS
SELECT
    r."wholesaler_id",
    r."purchase_order_id",
    r."receipt_no",
    MIN(r."received_at") AS "received_at",
    SUM(ROUND(r."quantity" * r."unit_price", 2)) AS "receipt_sub",
    NULL::DECIMAL(12, 2) AS "discount"
FROM "_receipt_lines" r
GROUP BY r."wholesaler_id", r."purchase_order_id", r."receipt_no";

UPDATE "_receipts" x
SET "discount" = CASE
    WHEN s."order_sub" > 0 THEN LEAST(x."receipt_sub", ROUND(po."discount" * x."receipt_sub" / s."order_sub", 2))
    ELSE 0
END
FROM "purchase_orders" po,
    (
        SELECT i."purchase_order_id", SUM(ROUND(i."ordered_qty" * i."unit_price", 2)) AS "order_sub"
        FROM "purchase_order_items" i
        GROUP BY i."purchase_order_id"
    ) s
WHERE po."id" = x."purchase_order_id" AND s."purchase_order_id" = x."purchase_order_id";

-- The last receipt of a fully received order takes the rest of the discount.
UPDATE "_receipts" x
SET "discount" = GREATEST(0, LEAST(x."receipt_sub", po."discount" - (
    SELECT COALESCE(SUM(p."discount"), 0)
    FROM "_receipts" p
    WHERE p."purchase_order_id" = x."purchase_order_id" AND p."receipt_no" <> x."receipt_no"
)))
FROM "purchase_orders" po
WHERE po."id" = x."purchase_order_id"
    AND po."status" = 'Received'
    AND x."receipt_no" = (SELECT MAX(z."receipt_no") FROM "_receipts" z WHERE z."purchase_order_id" = x."purchase_order_id");

CREATE TEMP TABLE "_purchase_invoices" AS
SELECT
    nextval(pg_get_serial_sequence('"purchase_invoices"', 'id'))::INTEGER AS "invoice_id",
    x.*
FROM "_receipts" x
ORDER BY x."received_at", x."purchase_order_id", x."receipt_no";

INSERT INTO "purchase_invoices" ("id", "wholesaler_id", "vendor_id", "purchase_order_id", "invoice_number", "invoice_date", "discount", "is_inter_state", "created_at")
SELECT
    x."invoice_id",
    x."wholesaler_id",
    po."vendor_id",
    x."purchase_order_id",
    'PINV-' || EXTRACT(YEAR FROM x."received_at")::INTEGER || '-' || LPAD((ROW_NUMBER() OVER (
        PARTITION BY x."wholesaler_id", EXTRACT(YEAR FROM x."received_at")
        ORDER BY x."received_at", x."purchase_order_id", x."receipt_no"
    ))::TEXT, 4, '0'),
    x."received_at",
    x."discount",
    COALESCE(
        SUBSTRING(w."gst_number" FROM '^[0-9]{2}') <> SUBSTRING(v."gst_number" FROM '^[0-9]{2}'),
        FALSE
    ),
    x."received_at"
FROM "_purchase_invoices" x
JOIN "purchase_orders" po ON po."id" = x."purchase_order_id"
JOIN "vendors" v ON v."id" = po."vendor_id"
JOIN "wholesalers" w ON w."id" = x."wholesaler_id";

INSERT INTO "purchase_invoice_items" ("purchase_invoice_id", "product_id", "quantity", "unit_price", "gst_rate")
SELECT x."invoice_id", r."product_id", r."quantity", r."unit_price", r."gst_rate"
FROM "_receipt_lines" r
JOIN "_purchase_invoices" x ON x."purchase_order_id" = r."purchase_order_id" AND x."receipt_no" = r."receipt_no"
ORDER BY x."invoice_id", r."product_id";

DROP TABLE "_purchase_invoices";
DROP TABLE "_receipts";
DROP TABLE "_receipt_lines";
