import { expect, test } from "vitest";
import { ChessComGame, fromChessCom } from "./chessComApi";
import { fromLichess, LichessGame } from "./lichessApi";

const chessCom: ChessComGame = {
  uuid: "c2e362cc-d3d2-11f0-b266-cf0e1f01000f",
  pgn: "1. e4 *",
  rules: "chess",
  time_class: "blitz",
  time_control: "180+2",
  end_time: 1767225600,
  white: { username: "Alice", rating: 1500, result: "win" },
  black: { username: "Bob", rating: 1400, result: "resigned" },
};

const lichess: LichessGame = {
  id: "V8r3Xv7A",
  pgn: "1. e4 *",
  variant: "standard",
  speed: "blitz",
  createdAt: 1767225600000,
  winner: "white",
  players: {
    white: { user: { name: "Alice" }, rating: 1500 },
    black: { user: { name: "Bob" }, rating: 1400 },
  },
  clock: { initial: 180, increment: 2 },
};

test("both sites' games end up in the same format", () => {
  const shared = {
    white: { username: "Alice", rating: 1500 },
    black: { username: "Bob", rating: 1400 },
    result: "1-0",
    timeControl: "3 min + 2 blitz",
    playedAt: new Date("2026-01-01T00:00:00Z"),
    pgn: "1. e4 *",
    isStandard: true,
  };
  expect(fromChessCom(chessCom)).toMatchObject({
    ...shared,
    site: "chess.com",
    id: chessCom.uuid,
  });
  expect(fromLichess(lichess)).toEqual({
    ...shared,
    site: "lichess",
    id: lichess.id,
  });
});

test("variants are marked, even ones that look like normal chess", () => {
  expect(fromChessCom({ ...chessCom, rules: "threecheck" }).isStandard).toBe(
    false,
  );
  expect(fromLichess({ ...lichess, variant: "kingOfTheHill" }).isStandard).toBe(
    false,
  );
});

test("Lichess games without a winner, clock or named players", () => {
  const game = fromLichess({
    ...lichess,
    winner: undefined,
    clock: undefined,
    players: { white: { aiLevel: 3 }, black: {} },
  });
  expect(game).toMatchObject({
    result: "½-½",
    timeControl: "Correspondence",
    white: { username: "Stockfish level 3", rating: null },
    black: { username: "Anonymous", rating: null },
  });
});

test.each([
  ["black", "0-1"],
  ["white", "1-0"],
] as const)("a Lichess win for %s is %s", (winner, result) => {
  expect(fromLichess({ ...lichess, winner }).result).toBe(result);
});
