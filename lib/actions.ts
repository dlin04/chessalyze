"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "./auth";
import prisma from "./prisma";
import { Player, PositionEvaluation, PlayerMoveStats } from "@/types";

interface StoreAnalysisProps {
  chessComUuid: string;
  analyzedPositions: PositionEvaluation[];
  whitePlayer: Player;
  blackPlayer: Player;
  whitePlayerStats: PlayerMoveStats | null;
  blackPlayerStats: PlayerMoveStats | null;
  result: string;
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
}: StoreAnalysisProps) {
  const userEmail = await requireUserEmail();

  if (!whitePlayerStats || !blackPlayerStats) return;

  const user = await prisma.user.findUnique({
    where: { email: userEmail },
  });

  if (!user) throw new Error("User not found");

  await prisma.game.create({
    data: {
      userId: user.id,
      chessComUuid: chessComUuid,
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
      result: result,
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
    },
  });
}

export async function getStored() {
  const userEmail = await requireUserEmail();

  const user = await prisma.user.findUnique({
    where: { email: userEmail },
    include: {
      analyzedGames: {
        include: {
          positions: true,
        },
      },
    },
  });

  if (!user) throw new Error("User not found");

  return user.analyzedGames;
}
