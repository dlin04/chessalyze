import { expect, test } from "vitest";
import { MoveClassification, PositionEvaluation } from "@/types";
import { missedMove } from "./ratings";

function game(classification?: MoveClassification): PositionEvaluation[] {
  const position = {
    fen: "",
    evaluation: { type: "cp" as const, value: 0, bestMove: "" },
  };
  return [
    { ...position, moveNumber: 0, move: null, bestMoveSan: "Nf3" },
    { ...position, moveNumber: 1, move: "h4", bestMoveSan: "", classification },
  ];
}

test.each(["good", "miss", "inaccuracy", "mistake", "blunder"] as const)(
  "a %s move shows what was missed",
  (classification) => {
    expect(missedMove(game(classification), 1)).toBe("Nf3");
  },
);

test.each(["book", "best", "great"] as const)(
  "a %s move missed nothing",
  (classification) => {
    expect(missedMove(game(classification), 1)).toBeNull();
  },
);

test("nothing is shown at the start or before a rating arrives", () => {
  expect(missedMove(game("blunder"), 0)).toBeNull();
  expect(missedMove(game(), 1)).toBeNull();
});
