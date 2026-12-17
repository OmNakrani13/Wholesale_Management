-- CreateTable
CREATE TABLE "stores" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "store_name" TEXT NOT NULL,
    "owner_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "billing_address" TEXT NOT NULL,
    "delivery_address" TEXT NOT NULL,
    "gst_number" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stores_wholesaler_id_idx" ON "stores"("wholesaler_id");

-- CreateIndex
CREATE INDEX "stores_wholesaler_id_store_name_idx" ON "stores"("wholesaler_id", "store_name");

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
