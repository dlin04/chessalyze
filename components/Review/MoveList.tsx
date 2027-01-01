import { useEffect, useRef } from "react";
import Image from "next/image";
import { PositionEvaluation } from "@/types";
import { RATINGS } from "./ratings";

interface MoveListProps {
  positions: PositionEvaluation[];
  index: number;
  onIndexChange: (index: number) => void;
}

export default function MoveList({
  positions,
  index,
  onIndexChange,
}: MoveListProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // Keeps the current move in view. Only the list scrolls: scrollIntoView
  // would also move the page, pulling the board off a phone screen.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list) return;
    list.scrollTop = current
      ? current.offsetTop - (list.clientHeight - current.clientHeight) / 2
      : 0;
  }, [index]);

  const renderMove = (moveIndex: number) => {
    const position = positions[moveIndex];
    if (!position) return <span className="flex-1" />;
    const rating = RATINGS[position.classification ?? "best"];
    const isCurrent = moveIndex === index;
    return (
      <button
        type="button"
        aria-current={isCurrent || undefined}
        onClick={() => onIndexChange(moveIndex)}
        className={`flex min-h-11 flex-1 cursor-pointer items-center gap-2 rounded-md px-2.5 text-left font-medium lg:min-h-9 ${isCurrent ? "bg-status-engine text-background" : "hover:bg-interactive"}`}
      >
        <Image src={rating.icon} alt={rating.label} width={20} height={20} />
        {position.move}
      </button>
    );
  };

  const rows = Math.ceil((positions.length - 1) / 2);

  return (
    <section className="bg-card rounded-lg p-3">
      <h2 className="mb-1.5 px-2 font-semibold">Moves</h2>
      <ol
        ref={listRef}
        className="relative flex max-h-68 flex-col gap-0.5 overflow-y-auto [color-scheme:dark]"
      >
        {Array.from({ length: rows }, (_, row) => (
          <li key={row} className="flex items-center gap-1">
            <span className="text-soft w-8 shrink-0 pr-1.5 text-right text-sm">
              {row + 1}
            </span>
            {renderMove(row * 2 + 1)}
            {renderMove(row * 2 + 2)}
          </li>
        ))}
      </ol>
    </section>
  );
}
