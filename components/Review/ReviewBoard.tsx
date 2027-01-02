import { useState } from "react";
import { Chess, PieceSymbol, Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LucideIcon,
} from "lucide-react";
import { toCentipawns } from "@/lib/analyze";
import { formatEvaluation } from "@/lib/review";
import { PositionEvaluation, ReviewGame } from "@/types";
import PromotionPicker from "./PromotionPicker";
import { missedMove } from "./ratings";

const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

interface ReviewBoardProps {
  game: ReviewGame;
  positions: PositionEvaluation[];
  index: number;
  // Missing while the game is still being analyzed.
  onIndexChange?: (index: number) => void;
  onMove?: (from: string, to: string, promotion?: PieceSymbol) => boolean;
}

function highlightMove(positions: PositionEvaluation[], index: number) {
  const san = positions[index]?.move;
  if (!san) return {};
  const { from, to } = new Chess(positions[index - 1].fen).move(san);
  const style = { backgroundColor: "rgba(255, 221, 51, 0.55)" };
  return { [from]: style, [to]: style };
}

// Points from where the better move starts to where it ends.
function missedMoveArrow(positions: PositionEvaluation[], index: number) {
  const san = missedMove(positions, index);
  if (!san) return [];
  const { from, to } = new Chess(positions[index - 1].fen).move(san);
  return [{ startSquare: from, endSquare: to, color: "#4da6ff" }];
}

function PlayerName({
  player,
  color,
}: {
  player: ReviewGame["white"];
  color: "white" | "black";
}) {
  return (
    <div className="flex min-h-9 items-center gap-2.5 px-3 lg:px-0">
      <span
        role="img"
        aria-label={color === "white" ? "White" : "Black"}
        className={`border-soft h-4 w-4 shrink-0 rounded-full border ${color === "white" ? "bg-white" : "bg-black"}`}
      />
      <span className="truncate font-semibold">{player.username}</span>
      <span className="text-soft">{player.rating}</span>
    </div>
  );
}

function ControlButton({
  label,
  icon: Icon,
  onClick,
  disabled,
}: {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="bg-interactive enabled:hover:bg-border flex h-12 flex-1 cursor-pointer items-center justify-center rounded-lg transition-colors disabled:cursor-default disabled:opacity-40"
    >
      <Icon size={22} />
    </button>
  );
}

export default function ReviewBoard({
  game,
  positions,
  index,
  onIndexChange,
  onMove,
}: ReviewBoardProps) {
  const [flipped, setFlipped] = useState(false);
  // A pawn move waiting for the user to choose a piece.
  const [promotion, setPromotion] = useState<{
    fen: string;
    from: string;
    to: string;
  } | null>(null);
  const position = positions[index];
  const last = positions.length - 1;

  // Stepping to another position abandons the choice.
  if (promotion && promotion.fen !== position?.fen) setPromotion(null);

  const handleDrop = (from: string, to: string | null): boolean => {
    if (!position || !onMove || !to) return false;
    const isPromotion = new Chess(position.fen)
      .moves({ square: from as Square, verbose: true })
      .some((move) => move.to === to && move.promotion);
    if (isPromotion) {
      setPromotion({ fen: position.fen, from, to });
      return false;
    }
    return onMove(from, to);
  };

  // White's share of the bar. Ten pawns ahead fills it.
  const cp = position ? toCentipawns(position.evaluation, position.fen) : 0;
  const whiteShare = Math.max(0, Math.min(100, 50 + cp / 20));
  // The label sits at the leading side's end, so it is always on its colour.
  const whiteLeads = cp >= 0;
  const labelAtBottom = whiteLeads !== flipped;

  return (
    <div className="flex flex-col gap-2">
      <PlayerName
        player={flipped ? game.white : game.black}
        color={flipped ? "white" : "black"}
      />
      <div className="flex gap-1.5 lg:gap-3">
        <div
          aria-hidden="true"
          className={`relative flex w-8 shrink-0 overflow-hidden bg-black lg:w-10 lg:rounded ${flipped ? "flex-col" : "flex-col-reverse"}`}
        >
          <div
            className="bg-white transition-[height] duration-200"
            style={{ height: `${whiteShare}%` }}
          />
          {position && (
            <span
              className={`absolute inset-x-0 text-center text-[10px] font-semibold tabular-nums lg:text-xs ${labelAtBottom ? "bottom-1.5" : "top-1.5"} ${whiteLeads ? "text-black" : "text-white"}`}
            >
              {formatEvaluation(position)}
            </span>
          )}
        </div>
        <div className="relative min-w-0 flex-1">
          <Chessboard
            options={{
              position: position?.fen ?? START_FEN,
              boardOrientation: flipped ? "black" : "white",
              squareStyles: highlightMove(positions, index),
              // While the game is being analyzed, arrows would only flicker.
              arrows: onIndexChange ? missedMoveArrow(positions, index) : [],
              allowDragging: !!onMove,
              canDragPiece: ({ piece }) =>
                piece.pieceType[0] === position?.fen.split(" ")[1],
              onPieceDrop: ({ sourceSquare, targetSquare }) =>
                handleDrop(sourceSquare, targetSquare),
            }}
          />
          {promotion && onMove && (
            <PromotionPicker
              color={promotion.fen.split(" ")[1]}
              onPick={(piece) => {
                setPromotion(null);
                onMove(promotion.from, promotion.to, piece);
              }}
              onCancel={() => setPromotion(null)}
            />
          )}
        </div>
      </div>
      <PlayerName
        player={flipped ? game.black : game.white}
        color={flipped ? "black" : "white"}
      />
      {onIndexChange && (
        <div className="flex gap-2 px-3 lg:px-0">
          <ControlButton
            label="First move"
            icon={ChevronsLeft}
            onClick={() => onIndexChange(0)}
            disabled={index === 0}
          />
          <ControlButton
            label="Previous move"
            icon={ChevronLeft}
            onClick={() => onIndexChange(index - 1)}
            disabled={index === 0}
          />
          <ControlButton
            label="Next move"
            icon={ChevronRight}
            onClick={() => onIndexChange(index + 1)}
            disabled={index === last}
          />
          <ControlButton
            label="Last move"
            icon={ChevronsRight}
            onClick={() => onIndexChange(last)}
            disabled={index === last}
          />
          <ControlButton
            label="Flip board"
            icon={ArrowUpDown}
            onClick={() => setFlipped(!flipped)}
          />
        </div>
      )}
    </div>
  );
}
