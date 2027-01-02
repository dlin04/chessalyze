import { PositionEvaluation } from "@/types";
import Book from "@/public/moveClassifications/book.svg";
import Best from "@/public/moveClassifications/best.png";
import Great from "@/public/moveClassifications/great.png";
import Good from "@/public/moveClassifications/good.png";
import Miss from "@/public/moveClassifications/miss.svg";
import Inaccuracy from "@/public/moveClassifications/inaccuracy.png";
import Mistake from "@/public/moveClassifications/mistake.png";
import Blunder from "@/public/moveClassifications/blunder.png";

export const RATINGS = {
  book: { name: "Book", label: "Book move", icon: Book },
  best: { name: "Best", label: "Best move", icon: Best },
  great: { name: "Great", label: "Great move", icon: Great },
  good: { name: "Good", label: "Good move", icon: Good },
  miss: { name: "Miss", label: "Missed a checkmate", icon: Miss },
  inaccuracy: { name: "Inaccuracy", label: "Inaccuracy", icon: Inaccuracy },
  mistake: { name: "Mistake", label: "Mistake", icon: Mistake },
  blunder: { name: "Blunder", label: "Blunder", icon: Blunder },
};

// "6. Bg5" for White and "6... Be7" for Black.
export function moveLabel({ moveNumber, move }: PositionEvaluation): string {
  return `${Math.ceil(moveNumber / 2)}${moveNumber % 2 ? "." : "..."} ${move}`;
}

// The engine's choice, when the move played was clearly weaker. Book and great
// moves are too close to it to say that anything was missed.
export function missedMove(
  positions: PositionEvaluation[],
  index: number,
): string | null {
  const classification = positions[index]?.classification;
  if (index === 0 || !classification) return null;
  if (["book", "best", "great"].includes(classification)) return null;
  return positions[index - 1].bestMoveSan || null;
}
