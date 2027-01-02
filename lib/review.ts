import { Chess } from "chess.js";
import {
  PositionEvaluation,
  Review,
  ReviewGame,
  Site,
  StoredGame,
  StoredSummary,
} from "@/types";
import { emptyStats, rateMove, toCentipawns, toSan } from "./analyze";
import { loadOpenings } from "./openings";

export function summarizeStored(stored: StoredSummary): ReviewGame {
  return {
    site: stored.site as Site,
    id: stored.siteGameId,
    white: {
      username: stored.whitePlayerName,
      rating: stored.whitePlayerRating,
    },
    black: {
      username: stored.blackPlayerName,
      rating: stored.blackPlayerRating,
    },
    result: stored.result,
    timeControl: "",
    playedAt: stored.playedAt,
  };
}

// Ratings are worked out again from the saved evaluations, so games saved
// under an older rating rule match new ones.
export async function fromStored(stored: StoredGame): Promise<Review> {
  const openings = await loadOpenings();
  const whiteStats = emptyStats();
  const blackStats = emptyStats();
  const positions: PositionEvaluation[] = [];

  for (const pos of stored.positions) {
    const position: PositionEvaluation = {
      moveNumber: pos.moveNumber,
      move: pos.move,
      fen: pos.fen,
      evaluation: {
        type: pos.evalType as "cp" | "mate",
        value: pos.evalValue,
        bestMove: pos.bestMove,
      },
      // Some older saves hold "g1f3" instead of "Nf3".
      bestMoveSan: toSan(new Chess(pos.fen), pos.bestMove),
    };
    const previous = positions.at(-1);
    if (!previous) {
      positions.push(position);
      continue;
    }
    const rated = rateMove(previous, position, openings);
    const stats = pos.moveNumber % 2 ? whiteStats : blackStats;
    stats[rated.classification]++;
    positions.push(rated);
  }

  return {
    status: "done",
    game: summarizeStored(stored),
    positions,
    moveCount: positions.length - 1,
    whiteStats,
    blackStats,
    save: "saved",
  };
}

// Which side the player had, or null if they weren't in the game.
export function sideOf(
  game: ReviewGame,
  player: string,
): "white" | "black" | null {
  const name = player.toLowerCase();
  if (game.white.username.toLowerCase() === name) return "white";
  if (game.black.username.toLowerCase() === name) return "black";
  return null;
}

// Lichess finds a game by its id alone. Chess.com looks games up by player and
// month, and files them by the month in US Pacific time, not UTC.
export function reviewUrl(game: ReviewGame, player: string): string {
  const side = sideOf(game, player) ?? "white";
  const params = new URLSearchParams({ u: game[side].username, g: game.id });
  if (game.site === "lichess") {
    params.set("site", "lichess");
  } else if (game.playedAt) {
    const [month, year] = game.playedAt
      .toLocaleDateString("en-US", {
        timeZone: "America/Los_Angeles",
        month: "2-digit",
        year: "numeric",
      })
      .split("/");
    params.set("m", `${year}/${month}`);
  }
  return `/?${params}`;
}

// Pawns from White's side ("+0.3"), moves to mate ("#3"), or the result.
export function formatEvaluation({ evaluation, fen }: PositionEvaluation) {
  if (evaluation.type === "mate") {
    if (evaluation.value !== 0) return `#${evaluation.value}`;
    return toCentipawns(evaluation, fen) > 0 ? "1-0" : "0-1";
  }
  const pawns = (evaluation.value / 100).toFixed(1);
  return evaluation.value > 0 ? `+${pawns}` : pawns;
}
