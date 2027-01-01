"use client";

import { useState } from "react";
import { Chess, Move } from "chess.js";
import { evaluateMove } from "@/lib/analyze";
import { getStockfish } from "@/lib/stockfish";
import { PositionEvaluation } from "@/types";

interface Line {
  // Index of the game position the line starts from.
  start: number;
  moves: PositionEvaluation[];
}

// Steps through a game, and through moves the user tries from any point in it.
// The game's own positions are never changed: the line is kept apart, and
// "path" joins the two only for display.
export function useExplore(positions: PositionEvaluation[]) {
  const [line, setLine] = useState<Line | null>(null);
  const [index, setIndex] = useState(0);
  const [isRating, setIsRating] = useState(false);
  const [failed, setFailed] = useState(false);

  const path = line
    ? [...positions.slice(0, line.start + 1), ...line.moves]
    : positions;

  const goTo = (next: number) => {
    if (isRating && line) {
      // The user left before the newest move was rated, so drop that move.
      // Ending the worker means its result can never arrive.
      getStockfish().terminate();
      const moves = line.moves.slice(0, -1);
      setLine(moves.length ? { ...line, moves } : null);
      setIsRating(false);
    }
    setFailed(false);
    setIndex(next);
  };

  const goToGameMove = (next: number) => {
    goTo(next);
    setLine(null);
  };

  // Returns whether the move is legal, which tells the board to keep it.
  const play = (from: string, to: string): boolean => {
    if (isRating) return false;
    const previous = path[index];
    let move: Move;
    try {
      // "promotion" is ignored unless a pawn reaches the last row.
      move = new Chess(previous.fen).move({ from, to, promotion: "q" });
    } catch {
      return false;
    }

    setFailed(false);
    setIndex(index + 1);
    if (path[index + 1]?.move === move.san) return true;

    const start = line ? Math.min(line.start, index) : index;
    const earlier = path.slice(start + 1, index + 1);
    const showLast = (position: PositionEvaluation) =>
      setLine({ start, moves: [...earlier, position] });

    // Until the rating arrives, the move shows with the previous evaluation.
    showLast({
      moveNumber: index + 1,
      move: move.san,
      fen: move.after,
      evaluation: previous.evaluation,
      bestMoveSan: "",
    });
    setIsRating(true);
    evaluateMove(new Chess(previous.fen), move.san, previous)
      .then(showLast)
      .catch((error) => {
        console.error("Failed to rate move:", error);
        setLine(earlier.length ? { start, moves: earlier } : null);
        setIndex(index);
        setFailed(true);
      })
      .finally(() => setIsRating(false));
    return true;
  };

  return { path, line, index, isRating, failed, goTo, goToGameMove, play };
}
