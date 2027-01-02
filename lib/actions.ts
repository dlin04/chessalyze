"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import prisma from "./prisma";
import { PlayerMoveStats, PositionEvaluation, ReviewGame } from "@/types";

interface StoreAnalysisProps {
  game: ReviewGame;
  analyzedPositions: PositionEvaluation[];
  whitePlayerStats: PlayerMoveStats | null;
  blackPlayerStats: PlayerMoveStats | null;
}

// Server actions are public HTTP endpoints, so the user must come from the
// session cookie, never from an argument. Not exported, so it isn't an action.
async function requireUserEmail() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) throw new Error("Not signed in");
  return session.user.email;
}

export async function storeAnalysis({
  game,
  analyzedPositions,
  whitePlayerStats,
  blackPlayerStats,
}: StoreAnalysisProps) {
  const userEmail = await requireUserEmail();

  if (!whitePlayerStats || !blackPlayerStats) return;

  const user = await prisma.user.findUnique({
    where: { email: userEmail },
  });

  if (!user) throw new Error("User not found");

  const key = { userId: user.id, siteGameId: game.id };
  const data = {
    site: game.site,
    whitePlayerName: game.white.username,
    whitePlayerRating: game.white.rating,
    whiteBest: whitePlayerStats.best,
    whiteGreat: whitePlayerStats.great,
    whiteGood: whitePlayerStats.good,
    whiteInaccuracy: whitePlayerStats.inaccuracy,
    whiteMistake: whitePlayerStats.mistake,
    whiteBlunder: whitePlayerStats.blunder,
    blackPlayerName: game.black.username,
    blackPlayerRating: game.black.rating,
    blackBest: blackPlayerStats.best,
    blackGreat: blackPlayerStats.great,
    blackGood: blackPlayerStats.good,
    blackInaccuracy: blackPlayerStats.inaccuracy,
    blackMistake: blackPlayerStats.mistake,
    blackBlunder: blackPlayerStats.blunder,
    result: game.result,
    playedAt: game.playedAt,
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
      where: { userId_siteGameId: key },
      create: { ...key, ...data },
      update: data,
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
export async function getStored(siteGameId: string) {
  const email = await requireUserEmail();

  return prisma.game.findFirst({
    where: { siteGameId: String(siteGameId), user: { email } },
    include: { positions: { orderBy: { moveNumber: "asc" } } },
  });
}
