-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "site" TEXT NOT NULL DEFAULT 'chess.com',
ALTER COLUMN "whitePlayerRating" DROP NOT NULL,
ALTER COLUMN "blackPlayerRating" DROP NOT NULL;

