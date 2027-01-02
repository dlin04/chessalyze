import { useEffect, useRef } from "react";
import { PositionEvaluation } from "@/types";
import MoveButton from "./MoveButton";

interface MoveListProps {
  positions: PositionEvaluation[];
  // Null while the board shows a move that isn't in the game.
  index: number | null;
  // The opening reached at the position on the board.
  opening?: string;
  onIndexChange: (index: number) => void;
}

export default function MoveList({
  positions,
  index,
  opening,
  onIndexChange,
}: MoveListProps) {
  const listRef = useRef<HTMLOListElement>(null);

  // Keeps the current move in view. Only the list scrolls: scrollIntoView
  // would also move the page, pulling the board off a phone screen.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector<HTMLElement>("[aria-current]");
    if (!list || index === null) return;
    list.scrollTop = current
      ? current.offsetTop - (list.clientHeight - current.clientHeight) / 2
      : 0;
  }, [index]);

  const renderMove = (moveIndex: number) => {
    const position = positions[moveIndex];
    if (!position) return <span className="flex-1" />;
    return (
      <MoveButton
        position={position}
        isCurrent={moveIndex === index}
        onClick={() => onIndexChange(moveIndex)}
        className="flex-1"
      />
    );
  };

  const rows = Math.ceil((positions.length - 1) / 2);

  return (
    <section className="bg-card rounded-lg p-3">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-x-3 px-2">
        <h2 className="font-semibold">Moves</h2>
        {opening && <p className="text-soft text-sm">{opening}</p>}
      </div>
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
