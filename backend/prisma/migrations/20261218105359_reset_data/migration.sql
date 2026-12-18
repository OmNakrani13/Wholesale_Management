/*
  Warnings:

  - You are about to drop the column `user_id` on the `refresh_tokens` table. All the data in the column will be lost.
  - You are about to drop the column `user_id` on the `wholesalers` table. All the data in the column will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[email]` on the table `wholesalers` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `wholesaler_id` to the `refresh_tokens` table without a default value. This is not possible if the table is not empty.
  - Added the required column `hashed_password` to the `wholesalers` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "refresh_tokens" DROP CONSTRAINT "refresh_tokens_user_id_fkey";

-- DropForeignKey
ALTER TABLE "wholesalers" DROP CONSTRAINT "wholesalers_user_id_fkey";

-- DropIndex
DROP INDEX "refresh_tokens_user_id_idx";

-- DropIndex
DROP INDEX "wholesalers_user_id_idx";

-- AlterTable
ALTER TABLE "refresh_tokens" DROP COLUMN "user_id",
ADD COLUMN     "wholesaler_id" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "wholesalers" DROP COLUMN "user_id",
ADD COLUMN     "hashed_password" TEXT NOT NULL,
ADD COLUMN     "last_login_at" TIMESTAMP(3);

-- DropTable
DROP TABLE "users";

-- CreateIndex
CREATE INDEX "refresh_tokens_wholesaler_id_idx" ON "refresh_tokens"("wholesaler_id");

-- CreateIndex
CREATE UNIQUE INDEX "wholesalers_email_key" ON "wholesalers"("email");

-- AddForeignKey
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_wholesaler_id_fkey" FOREIGN KEY ("wholesaler_id") REFERENCES "wholesalers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
