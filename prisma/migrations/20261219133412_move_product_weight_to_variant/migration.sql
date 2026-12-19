-- AlterTable
ALTER TABLE "Variant" ADD COLUMN "weight" REAL NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Product" DROP COLUMN "weight";
