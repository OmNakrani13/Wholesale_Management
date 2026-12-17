-- CreateEnum
CREATE TYPE "VendorStatus" AS ENUM ('Active', 'Inactive');

-- CreateTable
CREATE TABLE "vendors" (
    "id" SERIAL NOT NULL,
    "wholesaler_id" INTEGER NOT NULL,
    "vendor_name" TEXT NOT NULL,
    "contact_person" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "gst_number" TEXT,
    "address" TEXT NOT NULL,
    "status" "VendorStatus" NOT NULL DEFAULT 'Active',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vendors_wholesaler_id_status_idx" ON "vendors"("wholesaler_id", "status");

-- CreateIndex
CREATE INDEX "vendors_wholesaler_id_vendor_name_idx" ON "vendors"("wholesaler_id", "vendor_name");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_wholesaler_id_gst_number_key" ON "vendors"("wholesaler_id", "gst_number");

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
