import { PieceSymbol } from "chess.js";
import { defaultPieces } from "react-chessboard";

const CHOICES: { piece: PieceSymbol; name: string }[] = [
  { piece: "q", name: "Queen" },
  { piece: "r", name: "Rook" },
  { piece: "b", name: "Bishop" },
  { piece: "n", name: "Knight" },
];

interface PromotionPickerProps {
  color: string;
  onPick: (piece: PieceSymbol) => void;
  onCancel: () => void;
}

// Covers the board while the user chooses what a pawn becomes.
export default function PromotionPicker({
  color,
  onPick,
  onCancel,
}: PromotionPickerProps) {
  return (
    <div
      role="group"
      aria-label="Promote pawn to"
      className="bg-background/70 absolute inset-0 z-10 flex flex-col items-center justify-center gap-3"
    >
      <div className="flex gap-2">
        {CHOICES.map(({ piece, name }) => {
          const Piece = defaultPieces[`${color}${piece.toUpperCase()}`];
          return (
            <button
              key={piece}
              type="button"
              aria-label={name}
              autoFocus={piece === "q"}
              onClick={() => onPick(piece)}
              className="bg-board-light hover:bg-board-dark h-16 w-16 cursor-pointer rounded-lg p-1.5 transition-colors"
            >
              <Piece />
            </button>
          );
        })}
      </div>
      <button
        type="button"
        onClick={onCancel}
        className="bg-interactive hover:bg-border min-h-11 cursor-pointer rounded-lg px-4 font-semibold"
      >
        Cancel
      </button>
    </div>
  );
}
