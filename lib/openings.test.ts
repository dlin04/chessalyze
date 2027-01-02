import { Chess } from "chess.js";
import { expect, test } from "vitest";
import { loadOpenings, openingKey } from "./openings";

async function nameAfter(...moves: string[]) {
  const chess = new Chess();
  for (const move of moves) chess.move(move);
  return (await loadOpenings())[openingKey(chess.fen())];
}

test("knows common openings", async () => {
  expect(await nameAfter("e4", "e5")).toBe("King's Pawn Game");
  expect(await nameAfter("e4", "c5")).toBe("Sicilian Defense");
});

test("finds the same opening through a different move order", async () => {
  const usual = await nameAfter("d4", "d5", "c4", "e6");
  expect(usual).toBe("Queen's Gambit Declined");
  expect(await nameAfter("c4", "e6", "d4", "d5")).toBe(usual);
});

test("doesn't know unusual positions", async () => {
  expect(await nameAfter("a3", "h6", "h3", "a6")).toBeUndefined();
});
