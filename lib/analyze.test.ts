import { Chess } from "chess.js";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { PositionEvaluation, StockfishEvaluation } from "@/types";
import { analyze, evaluateMove, ratePosition } from "./analyze";

// Stands in for Stockfish: each test decides what the engine answers. Like the
// real one, it scores from the side to move.
const engine = vi.hoisted(() => vi.fn());
vi.mock("./stockfish", () => ({
  getStockfish: () => ({ evaluatePosition: engine }),
}));

function engineAnswers(...answers: StockfishEvaluation[]) {
  for (const answer of answers) engine.mockResolvedValueOnce(answer);
}

beforeEach(() => {
  engine.mockReset();
});

const WHITE_TO_MOVE = "4k3/8/8/8/8/8/8/4K3 w - - 0 1";
const BLACK_TO_MOVE = "4k3/8/8/8/8/8/8/4K3 b - - 0 1";

// Evaluations here are from White's side, as the app stores them.
function position(
  fen: string,
  value: number,
  move: string | null = null,
  type: "cp" | "mate" = "cp",
): PositionEvaluation {
  return {
    moveNumber: 0,
    move,
    fen,
    evaluation: { type, value, bestMove: "" },
    bestMoveSan: "Kd2",
  };
}

describe("rating a move", () => {
  // From an equal position, a loss of 2, 5, 10 and 20% winning chance is
  // about 22, 55, 110 and 230 centipawns.
  test.each([
    [0, "great"],
    [21, "great"],
    [22, "good"],
    [54, "good"],
    [55, "inaccuracy"],
    [110, "inaccuracy"],
    [111, "mistake"],
    [230, "mistake"],
    [231, "blunder"],
  ])("losing %i centipawns from equal is %s", (lost, rating) => {
    const whiteMoved = ratePosition(
      position(WHITE_TO_MOVE, 0),
      position(BLACK_TO_MOVE, -lost, "Kf2"),
    );
    const blackMoved = ratePosition(
      position(BLACK_TO_MOVE, 0),
      position(WHITE_TO_MOVE, lost, "Kf7"),
    );
    expect([whiteMoved, blackMoved]).toEqual([rating, rating]);
  });

  test("the engine's own choice is best, whatever its score", () => {
    const rating = ratePosition(
      position(WHITE_TO_MOVE, 0),
      position(BLACK_TO_MOVE, -500, "Kd2"),
    );
    expect(rating).toBe("best");
  });

  test("the same loss matters less when already far ahead", () => {
    const rate = (before: number) =>
      ratePosition(
        position(WHITE_TO_MOVE, before),
        position(BLACK_TO_MOVE, before - 200, "Kf2"),
      );
    expect(rate(0)).toBe("mistake");
    expect(rate(1000)).toBe("good");
  });

  test("walking into a forced checkmate is a blunder", () => {
    const rating = ratePosition(
      position(WHITE_TO_MOVE, 0),
      position(BLACK_TO_MOVE, -3, "Kf2", "mate"),
    );
    expect(rating).toBe("blunder");
  });
});

describe("analyzing a game", () => {
  test("rates and counts every move up to checkmate", async () => {
    engineAnswers(
      { type: "cp", value: 30, bestMove: "e2e4" },
      { type: "cp", value: 50, bestMove: "e7e5" },
      { type: "cp", value: -60, bestMove: "e2e4" },
      { type: "mate", value: 1, bestMove: "d8h4" },
    );

    const result = await analyze("1. f3 e5 2. g4 Qh4# 0-1", () => {});

    expect(
      result.positions.map((p) => [
        p.move,
        p.evaluation.value,
        p.bestMoveSan,
        p.classification,
      ]),
    ).toEqual([
      [null, 30, "e4", undefined],
      ["f3", -50, "e5", "inaccuracy"],
      ["e5", -60, "e4", "best"],
      ["g4", -1, "Qh4#", "blunder"],
      ["Qh4#", 0, "", "best"],
    ]);
    expect(result.whiteStats).toMatchObject({ inaccuracy: 1, blunder: 1 });
    expect(result.blackStats).toMatchObject({ best: 2, blunder: 0 });
    // Stockfish can't search a position that is already checkmate.
    expect(engine).toHaveBeenCalledTimes(4);
  });

  test("a checkmate the engine didn't choose is not a mistake", async () => {
    const before = "6k1/5ppp/8/8/8/8/8/K2RR3 w - - 0 1";
    const rated = await evaluateMove(new Chess(before), "Rd8#", {
      ...position(before, 1, null, "mate"),
      bestMoveSan: "Re8#",
    });
    expect(rated.classification).toBe("great");
  });

  test("stalemate is a draw, so it throws away a win", async () => {
    const before = "7k/8/8/6K1/8/8/8/5Q2 w - - 0 1";
    const rated = await evaluateMove(new Chess(before), "Qf7", {
      ...position(before, 2, null, "mate"),
      bestMoveSan: "Kg6",
    });
    expect(rated.evaluation).toEqual({ type: "cp", value: 0, bestMove: "" });
    expect(rated.classification).toBe("blunder");
    expect(engine).not.toHaveBeenCalled();
  });
});
