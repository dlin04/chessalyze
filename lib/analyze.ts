import { Chess } from "chess.js";
import { getStockfish } from "./stockfish";
import {
  PlayerMoveStats,
  PositionEvaluation,
  MoveClassification,
  StockfishEvaluation,
} from "@/types";

const MATE_CP = 10000;

export function emptyStats(): PlayerMoveStats {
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

// White's estimated chance of winning, from 0 to 1. This is Lichess's formula:
// one pawn matters a lot in an equal game and little in a decided one.
function whiteWinChance({ evaluation, fen }: PositionEvaluation): number {
  return 1 / (1 + Math.exp(-0.00368208 * toCentipawns(evaluation, fen)));
}

// Uses Chess.com's published limits for how much winning chance a move loses.
function classifyMove(chanceLost: number): MoveClassification {
  if (chanceLost <= 0.02) return "great";
  if (chanceLost <= 0.05) return "good";
  if (chanceLost <= 0.1) return "inaccuracy";
  if (chanceLost <= 0.2) return "mistake";
  return "blunder";
}

// Rates the move that led from one evaluated position to the next.
export function ratePosition(
  previous: PositionEvaluation,
  position: PositionEvaluation,
): MoveClassification {
  if (position.move === previous.bestMoveSan) return "best";
  const change = whiteWinChance(position) - whiteWinChance(previous);
  return classifyMove(previous.fen.split(" ")[1] === "w" ? -change : change);
}

// Stockfish writes moves as "g1f3"; players read them as "Nf3".
export function toSan(chess: Chess, uciMove: string): string {
  if (!uciMove) return "";
  const san = chess.move(uciMove).san;
  chess.undo();
  return san;
}

// Plays one move on the board and rates it against the position before it.
export async function evaluateMove(
  chess: Chess,
  san: string,
  previous: PositionEvaluation,
): Promise<PositionEvaluation & { classification: MoveClassification }> {
  const move = chess.move(san);
  const fen = chess.fen();
  const evaluation = await evaluateForWhite(chess, 15);

  const position = {
    moveNumber: previous.moveNumber + 1,
    move: move.san,
    fen,
    evaluation,
    bestMoveSan: toSan(chess, evaluation.bestMove),
  };
  return { ...position, classification: ratePosition(previous, position) };
}

export async function analyze(
  pgn: string,
  onProgress: (positions: PositionEvaluation[], moveCount: number) => void,
): Promise<{
  positions: PositionEvaluation[];
  whiteStats: PlayerMoveStats;
  blackStats: PlayerMoveStats;
}> {
  const chess = new Chess();
  chess.loadPgn(pgn);
  const moves = chess.history();
  const whiteStats = emptyStats();
  const blackStats = emptyStats();

  chess.reset();
  const evaluation = await evaluateForWhite(chess, 15);
  let latest: PositionEvaluation = {
    moveNumber: 0,
    move: null,
    fen: chess.fen(),
    evaluation,
    bestMoveSan: toSan(chess, evaluation.bestMove),
  };
  const positions = [latest];
  onProgress([...positions], moves.length);

  for (const san of moves) {
    const stats = chess.turn() === "w" ? whiteStats : blackStats;
    const position = await evaluateMove(chess, san, latest);
    stats[position.classification]++;
    positions.push(position);
    latest = position;
    onProgress([...positions], moves.length);
  }

  return { positions, whiteStats, blackStats };
}
