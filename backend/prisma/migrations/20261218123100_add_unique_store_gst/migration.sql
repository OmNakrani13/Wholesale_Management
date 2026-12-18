-- CreateIndex
CREATE UNIQUE INDEX "stores_wholesaler_id_gst_number_key"
ON "stores"("wholesaler_id", "gst_number");