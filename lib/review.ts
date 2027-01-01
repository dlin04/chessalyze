import {
  Game,
  MoveClassification,
  PositionEvaluation,
  Review,
  ReviewGame,
  StoredGame,
} from "@/types";
import { toCentipawns } from "./analyze";

// "180+2" and "blitz" become "3 min + 2 blitz". Daily games have no clock.
function formatTimeControl(game: Game): string {
  if (game.time_class === "daily") return "Daily";
  const [seconds, increment] = game.time_control.split("+").map(Number);
  const clock = `${seconds / 60} min${increment ? ` + ${increment}` : ""}`;
  return `${clock} ${game.time_class}`;
}

export function fromChessCom(game: Game): ReviewGame {
  return {
    uuid: game.uuid,
    white: game.white,
    black: game.black,
    result:
      game.white.result === "win"
        ? "1-0"
        : game.black.result === "win"
          ? "0-1"
          : "½-½",
    timeControl: formatTimeControl(game),
    playedAt: new Date(game.end_time * 1000),
  };
}

export function fromStored(stored: StoredGame): Review {
  const positions: PositionEvaluation[] = stored.positions.map((pos) => ({
    moveNumber: pos.moveNumber,
    move: pos.move,
    fen: pos.fen,
    evaluation: {
      type: pos.evalType as "cp" | "mate",
      value: pos.evalValue,
      bestMove: pos.bestMove,
    },
    bestMoveSan: pos.bestMove,
    classification: pos.classification as MoveClassification,
  }));

  return {
    status: "done",
    game: {
      uuid: stored.chessComUuid,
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
    },
    positions,
    moveCount: positions.length - 1,
    whiteStats: {
      best: stored.whiteBest,
      great: stored.whiteGreat,
      good: stored.whiteGood,
      inaccuracy: stored.whiteInaccuracy,
      mistake: stored.whiteMistake,
      blunder: stored.whiteBlunder,
    },
    blackStats: {
      best: stored.blackBest,
      great: stored.blackGreat,
      good: stored.blackGood,
      inaccuracy: stored.blackInaccuracy,
      mistake: stored.blackMistake,
      blunder: stored.blackBlunder,
    },
    save: "saved",
  };
}

// Chess.com looks games up by player and month, so a link needs both. It
// files games by the month in US Pacific time, not UTC.
export function reviewUrl(game: ReviewGame): string {
  const params = new URLSearchParams({ u: game.white.username, g: game.uuid });
  if (game.playedAt) {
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
