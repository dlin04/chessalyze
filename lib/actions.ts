"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import prisma from "./prisma";
import { Player, PositionEvaluation, PlayerMoveStats } from "@/types";

interface StoreAnalysisProps {
  chessComUuid: string;
  analyzedPositions: PositionEvaluation[];
  whitePlayer: Pick<Player, "username" | "rating">;
  blackPlayer: Pick<Player, "username" | "rating">;
  whitePlayerStats: PlayerMoveStats | null;
  blackPlayerStats: PlayerMoveStats | null;
  result: string;
  playedAt: Date;
}

// Server actions are public HTTP endpoints, so the user must come from the
// session cookie, never from an argument. Not exported, so it isn't an action.
async function requireUserEmail() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) throw new Error("Not signed in");
  return session.user.email;
}

export async function storeAnalysis({
  chessComUuid,
  analyzedPositions,
  whitePlayer,
  blackPlayer,
  whitePlayerStats,
  blackPlayerStats,
  result,
  playedAt,
}: StoreAnalysisProps) {
  const userEmail = await requireUserEmail();

  if (!whitePlayerStats || !blackPlayerStats) return;

  const user = await prisma.user.findUnique({
    where: { email: userEmail },
  });

  if (!user) throw new Error("User not found");

  const key = { userId: user.id, chessComUuid };
  const game = {
    whitePlayerName: whitePlayer.username,
    whitePlayerRating: whitePlayer.rating,
    whiteBest: whitePlayerStats.best,
    whiteGreat: whitePlayerStats.great,
    whiteGood: whitePlayerStats.good,
    whiteInaccuracy: whitePlayerStats.inaccuracy,
    whiteMistake: whitePlayerStats.mistake,
    whiteBlunder: whitePlayerStats.blunder,
    blackPlayerName: blackPlayer.username,
    blackPlayerRating: blackPlayer.rating,
    blackBest: blackPlayerStats.best,
    blackGreat: blackPlayerStats.great,
    blackGood: blackPlayerStats.good,
    blackInaccuracy: blackPlayerStats.inaccuracy,
    blackMistake: blackPlayerStats.mistake,
    blackBlunder: blackPlayerStats.blunder,
    result,
    playedAt,
    positions: {
      create: analyzedPositions.map((pos) => ({
        moveNumber: pos.moveNumber,
        move: pos.move,
        fen: pos.fen,
        evalType: pos.evaluation.type,
        evalValue: pos.evaluation.value,
        bestMove: pos.bestMoveSan,
        classification: pos.classification || "best",
      })),
    },
  };

  // Analyzing a game again replaces the earlier result. Both steps run in one
  // transaction, so a failure can't leave a game without its positions.
  await prisma.$transaction([
    prisma.position.deleteMany({ where: { game: key } }),
    prisma.game.upsert({
      where: { userId_chessComUuid: key },
      create: { ...key, ...game },
      update: game,
    }),
  ]);
}

// The signed-in user's saved games, without positions.
export async function getStoredList() {
  const email = await requireUserEmail();

  return prisma.game.findMany({
    where: { user: { email } },
    orderBy: { playedAt: { sort: "desc", nulls: "last" } },
  });
}

// One of the signed-in user's saved games, or null if they haven't saved it.
export async function getStored(chessComUuid: string) {
  const email = await requireUserEmail();

  return prisma.game.findFirst({
    where: { chessComUuid: String(chessComUuid), user: { email } },
    include: { positions: { orderBy: { moveNumber: "asc" } } },
  });
}
