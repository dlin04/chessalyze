import { PositionEvaluation } from "@/types";
import MoveButton from "./MoveButton";
import { moveLabel } from "./ratings";

interface ExploredLineProps {
  moves: PositionEvaluation[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

export default function ExploredLine({
  moves,
  index,
  onIndexChange,
  onClose,
}: ExploredLineProps) {
  return (
    <section className="bg-card border-status-engine rounded-lg border p-3">
      <div className="flex items-center justify-between gap-3 pl-2">
        <h2 className="font-semibold">Your line</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-status-engine hover:text-foreground min-h-11 cursor-pointer px-2 font-semibold lg:min-h-9"
        >
          Back to game
        </button>
      </div>
      <ol className="flex max-h-36 flex-wrap gap-1 overflow-y-auto [color-scheme:dark]">
        {moves.map((position) => (
          <li key={position.moveNumber}>
            <MoveButton
              position={position}
              label={moveLabel(position)}
              isCurrent={position.moveNumber === index}
              onClick={() => onIndexChange(position.moveNumber)}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
