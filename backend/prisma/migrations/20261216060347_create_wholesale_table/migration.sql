-- CreateTable
CREATE TABLE "wholesalers" (
    "id" SERIAL NOT NULL,
    "business_name" TEXT NOT NULL,
    "user_id" INTEGER NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "gst_number" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "wholesalers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "wholesalers_gst_number_key" ON "wholesalers"("gst_number");

-- CreateIndex
CREATE INDEX "wholesalers_user_id_idx" ON "wholesalers"("user_id");

-- AddForeignKey
ALTER TABLE "wholesalers" ADD CONSTRAINT "wholesalers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
