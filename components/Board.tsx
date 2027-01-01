"use client";

import { useState } from "react";
import { Chessboard } from "react-chessboard";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
} from "lucide-react";

type orientation = "white" | "black";

// The empty board shown while picking a game.
export default function Board() {
  const [orientation, setOrientation] = useState<orientation>("white");

  const topColor = orientation === "white" ? "bg-black" : "bg-white";
  const bottomColor = orientation === "white" ? "bg-white" : "bg-black";

  return (
    <div className="bg-background rounded-lg p-5">
      <div className="bg-card mb-3 flex items-center justify-between rounded px-4 py-2">
        <div className="flex items-center gap-3">
          <div className={`h-6 w-6 rounded-full ${topColor}`}></div>
          <span>
            {orientation === "white" ? "Black Player" : "White Player"}
          </span>
        </div>
        <span>-</span>
      </div>

      <div className="mb-3">
        <Chessboard options={{ boardOrientation: orientation }} />
      </div>

      <div className="bg-card mb-4 flex items-center justify-between rounded px-4 py-2">
        <div className="flex items-center gap-3">
          <div className={`h-6 w-6 rounded-full ${bottomColor}`}></div>
          <span>
            {orientation === "white" ? "White Player" : "Black Player"}
          </span>
        </div>
        <span>-</span>
      </div>

      <div className="bg-background flex justify-center gap-2 rounded p-2">
        <button
          disabled
          className="bg-interactive text-foreground hover:bg-border flex w-16 cursor-pointer items-center justify-center rounded py-2 transition-colors"
        >
          <ChevronsLeft size={24} />
        </button>
        <button
          disabled
          className="bg-interactive text-foreground hover:bg-border flex w-16 cursor-pointer items-center justify-center rounded py-2 transition-colors"
        >
          <ChevronLeft size={24} />
        </button>
        <button
          disabled
          className="bg-interactive text-foreground hover:bg-border flex w-16 cursor-pointer items-center justify-center rounded py-2 transition-colors"
        >
          <ChevronRight size={24} />
        </button>
        <button
          disabled
          className="bg-interactive text-foreground hover:bg-border flex w-16 cursor-pointer items-center justify-center rounded py-2 transition-colors"
        >
          <ChevronsRight size={24} />
        </button>
        <button
          onClick={() =>
            setOrientation(orientation === "white" ? "black" : "white")
          }
          className="bg-interactive text-foreground hover:bg-border flex w-16 cursor-pointer items-center justify-center rounded py-2 transition-colors"
        >
          <ArrowUpDown size={24} />
        </button>
      </div>
    </div>
  );
}
