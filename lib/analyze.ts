import { Chess } from "chess.js";
import { getStockfish } from "./stockfish";
import {
  PlayerMoveStats,
  PositionEvaluation,
  MoveClassification,
  StockfishEvaluation,
} from "@/types";

const MATE_CP = 10000;

function emptyStats(): PlayerMoveStats {
  return {
    best: 0,
    great: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

// Evaluates a position from White's point of view: positive is good for White.
async function evaluateForWhite(
  chess: Chess,
  depth: number,
): Promise<StockfishEvaluation> {
  // With no legal moves there is nothing to search: Stockfish would answer
  // "bestmove (none)".
  if (chess.isCheckmate()) return { type: "mate", value: 0, bestMove: "" };
  if (chess.isStalemate()) return { type: "cp", value: 0, bestMove: "" };

  const evaluation = await getStockfish().evaluatePosition(chess.fen(), depth);

  // Stockfish scores from the side to move, for both "cp" and "mate".
  if (chess.turn() === "b") {
    return { ...evaluation, value: -evaluation.value };
  }
  return evaluation;
}

// Turns an evaluation from White's point of view into centipawns. "Mate in 0"
// has no sign, so the winner is the side that is not to move.
export function toCentipawns(
  evaluation: StockfishEvaluation,
  fen: string,
): number {
  if (evaluation.type === "cp") return evaluation.value;
  if (evaluation.value === 0) {
    return fen.split(" ")[1] === "b" ? MATE_CP : -MATE_CP;
  }
  return evaluation.value > 0 ? MATE_CP : -MATE_CP;
}

function classifyMove(cpLoss: number): MoveClassification {
  if (cpLoss <= 20) return "great";
  if (cpLoss <= 50) return "good";
  if (cpLoss <= 100) return "inaccuracy";
  if (cpLoss <= 300) return "mistake";
  return "blunder";
}

export async function analyze(
  pgn: string,
  onProgress?: (
    status: "parsing" | "analyzing",
    current: number,
    total: number,
  ) => void,
): Promise<{
  positions: PositionEvaluation[];
  whitePlayerStats: PlayerMoveStats;
  blackPlayerStats: PlayerMoveStats;
}> {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const moves = chess.history();
  const whitePlayerStats = emptyStats();
  const blackPlayerStats = emptyStats();
  const positions: (PositionEvaluation & {
    classification?: MoveClassification;
  })[] = [];

  chess.reset();
  const startEval = await evaluateForWhite(chess, 15);
  positions.push({
    moveNumber: 0,
    move: null,
    fen: chess.fen(),
    evaluation: startEval,
    bestMoveSan: "e4",
    classification: undefined,
  });

  let prevEval = startEval;
  let prevFen = chess.fen();

  onProgress?.("analyzing", 0, moves.length);
  for (let i = 0; i < moves.length; i++) {
    const moveObj = chess.move(moves[i]);
    const evaluation = await evaluateForWhite(chess, 15);

    const player = i % 2 === 0 ? "white" : "black";
    const uciMove =
      moveObj.from + moveObj.to + (moveObj.promotion ? moveObj.promotion : "");

    let bestMoveSan = null;
    if (evaluation.bestMove) {
      const moveObj = chess.move({
        from: evaluation.bestMove.slice(0, 2),
        to: evaluation.bestMove.slice(2, 4),
        promotion:
          evaluation.bestMove.length > 4 ? evaluation.bestMove[4] : undefined,
      });
      bestMoveSan = moveObj ? moveObj.san : null;
      if (moveObj) chess.undo();
    }

    let classification: MoveClassification | "best" = "best";
    if (uciMove === prevEval.bestMove) {
      if (player === "white") {
        whitePlayerStats.best++;
      } else {
        blackPlayerStats.best++;
      }
      classification = "best";
    } else {
      const cpBefore = toCentipawns(prevEval, prevFen);
      const cpAfter = toCentipawns(evaluation, chess.fen());
      const cpLoss =
        player === "white" ? cpBefore - cpAfter : cpAfter - cpBefore;
      classification = classifyMove(cpLoss);

      if (player === "white") {
        whitePlayerStats[classification]++;
      } else {
        blackPlayerStats[classification]++;
      }
    }

    positions.push({
      moveNumber: i + 1,
      move: moveObj.san,
      fen: chess.fen(),
      evaluation: evaluation,
      bestMoveSan: bestMoveSan || "",
      classification,
    });

    prevEval = evaluation;
    prevFen = chess.fen();
    onProgress?.("analyzing", i + 1, moves.length);
  }

  return {
    positions,
    whitePlayerStats,
    blackPlayerStats,
  };
}
