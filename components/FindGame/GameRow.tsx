import { ChevronRight } from "lucide-react";
import { sideOf } from "@/lib/review";
import { ReviewGame } from "@/types";

interface GameRowProps {
  game: ReviewGame;
  // The row is told from this player's side.
  player: string;
  isSaved: boolean;
  onOpen: () => void;
}

export default function GameRow({
  game,
  player,
  isSaved,
  onOpen,
}: GameRowProps) {
  const side = sideOf(game, player);
  const opponent = side && game[side === "white" ? "black" : "white"];

  let result = game.result;
  let resultColor = "text-soft";
  if (side && game.result === "½-½") {
    result = "Draw";
  } else if (side) {
    const won = game.result === (side === "white" ? "1-0" : "0-1");
    result = won ? "Won" : "Lost";
    resultColor = won ? "text-green-300" : "text-red-300";
  }

  const date = game.playedAt?.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <button
      type="button"
      onClick={onOpen}
      className="border-background hover:bg-interactive flex min-h-15 w-full cursor-pointer items-center gap-3 border-b px-3.5 py-2.5 text-left transition-colors last:border-b-0 sm:gap-4 sm:px-5"
    >
      <span className={`w-11 shrink-0 font-bold ${resultColor}`}>{result}</span>
      <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-center sm:gap-4">
        <span className="flex min-w-0 flex-1 items-center gap-2.5">
          {side && (
            <span
              role="img"
              aria-label={side === "white" ? "Played White" : "Played Black"}
              className={`border-soft h-4 w-4 shrink-0 rounded-full border ${side === "white" ? "bg-white" : "bg-black"}`}
            />
          )}
          <span className="truncate font-semibold">
            {opponent
              ? opponent.username
              : `${game.white.username} vs ${game.black.username}`}
          </span>
          {opponent && <span className="text-soft">{opponent.rating}</span>}
        </span>
        <span className="text-soft flex gap-2 text-sm sm:text-base">
          <span className="sm:w-28">{date}</span>
          {game.timeControl && (
            <span className="sm:w-36">{game.timeControl}</span>
          )}
        </span>
      </span>
      <span
        className={`flex shrink-0 items-center gap-1 text-sm font-semibold ${isSaved ? "text-status-engine" : ""}`}
      >
        {isSaved ? "Review" : "Analyze"}
        <ChevronRight size={18} />
      </span>
    </button>
  );
}
