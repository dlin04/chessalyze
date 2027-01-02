import { Chess } from "chess.js";
import { describe, expect, test, vi } from "vitest";
import { StoredGame } from "@/types";
import { formatEvaluation, fromStored, reviewUrl } from "./review";

// Keeps the engine's ratings visible. Book moves have their own tests.
vi.mock("./openings", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./openings")>()),
  loadOpenings: async () => ({}),
}));

// A saved game made of [move, evaluation for White, best move] per position.
function savedGame(rows: [string | null, number, string][]): StoredGame {
  const chess = new Chess();
  return {
    id: "1",
    site: "chess.com",
    siteGameId: "abc",
    whitePlayerName: "Alice",
    whitePlayerRating: 1500,
    whiteBest: 0,
    whiteGreat: 0,
    whiteGood: 0,
    whiteInaccuracy: 0,
    whiteMistake: 0,
    whiteBlunder: 9,
    blackPlayerName: "Bob",
    blackPlayerRating: 1400,
    blackBest: 0,
    blackGreat: 0,
    blackGood: 0,
    blackInaccuracy: 0,
    blackMistake: 0,
    blackBlunder: 9,
    result: "1-0",
    playedAt: new Date("2025-08-15T12:00:00Z"),
    positions: rows.map(([move, evalValue, bestMove], moveNumber) => {
      if (move) chess.move(move);
      return {
        id: String(moveNumber),
        moveNumber,
        move,
        fen: chess.fen(),
        evalType: "cp",
        evalValue,
        bestMove,
        // Wrong on purpose: saved ratings must not be used.
        classification: "blunder",
      };
    }),
  };
}

describe("opening a saved game", () => {
  test.each([
    ["Nf3", ["e4", "e5", "Nf3", "Nc6"]],
    ["g1f3", ["e2e4", "e7e5", "g1f3", "b8c6"]],
  ])("finds best moves saved as %s", async (_format, best) => {
    const review = await fromStored(
      savedGame([
        [null, 30, best[0]],
        ["e4", 30, best[1]],
        ["e5", 30, best[2]],
        ["Nf3", 30, best[3]],
      ]),
    );
    expect(review.positions.map((p) => p.bestMoveSan)).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
    ]);
    expect(review.whiteStats?.best).toBe(2);
    expect(review.blackStats?.best).toBe(1);
  });

  test("works out ratings and totals again", async () => {
    const review = await fromStored(
      savedGame([
        [null, 0, "e4"],
        ["d4", 0, "d5"],
        ["f6", 80, "e4"],
        ["Bg5", -300, "fxg5"],
      ]),
    );
    expect(review.positions.map((p) => p.classification)).toEqual([
      undefined,
      "great",
      "inaccuracy",
      "blunder",
    ]);
    expect(review.whiteStats).toMatchObject({ great: 1, blunder: 1 });
    expect(review.blackStats).toMatchObject({ inaccuracy: 1, blunder: 0 });
    expect(review.moveCount).toBe(3);
  });
});

test("links use the month Chess.com files the game under", async () => {
  const { game } = await fromStored(savedGame([[null, 0, "e4"]]));
  // 3 a.m. on August 1 in UTC is still July 31 in US Pacific time.
  const url = reviewUrl(
    { ...game!, playedAt: new Date("2025-08-01T03:00:00Z") },
    "bob",
  );
  const params = new URL(url, "http://localhost").searchParams;
  expect(Object.fromEntries(params)).toEqual({
    u: "Bob",
    m: "2025/07",
    g: "abc",
  });
});

test("Lichess links need the site but no month", async () => {
  const { game } = await fromStored({
    ...savedGame([[null, 0, "e4"]]),
    site: "lichess",
  });
  const params = new URL(reviewUrl(game!, "bob"), "http://localhost")
    .searchParams;
  expect(Object.fromEntries(params)).toEqual({
    site: "lichess",
    u: "Bob",
    g: "abc",
  });
});

test.each([
  ["cp", 34, "w", "+0.3"],
  ["cp", -120, "w", "-1.2"],
  ["cp", 0, "w", "0.0"],
  ["mate", 3, "w", "#3"],
  ["mate", -3, "w", "#-3"],
  // Mate in 0: the side to move has been checkmated.
  ["mate", 0, "b", "1-0"],
  ["mate", 0, "w", "0-1"],
] as const)("shows %s %i with %s to move as %s", (type, value, turn, text) => {
  const shown = formatEvaluation({
    moveNumber: 0,
    move: null,
    fen: `4k3/8/8/8/8/8/8/4K3 ${turn} - - 0 1`,
    evaluation: { type, value, bestMove: "" },
    bestMoveSan: "",
  });
  expect(shown).toBe(text);
});
