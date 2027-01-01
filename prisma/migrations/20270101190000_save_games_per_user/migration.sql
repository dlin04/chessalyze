-- DropIndex
DROP INDEX "Game_chessComUuid_key";

-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "playedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Game_userId_chessComUuid_key" ON "Game"("userId", "chessComUuid");

-- CreateIndex
CREATE UNIQUE INDEX "Position_gameId_moveNumber_key" ON "Position"("gameId", "moveNumber");

