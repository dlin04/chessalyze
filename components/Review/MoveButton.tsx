import Image from "next/image";
import { PositionEvaluation } from "@/types";
import { RATINGS } from "./ratings";

interface MoveButtonProps {
  position: PositionEvaluation;
  label?: string;
  isCurrent: boolean;
  onClick: () => void;
  className?: string;
}

export default function MoveButton({
  position,
  label = position.move ?? "",
  isCurrent,
  onClick,
  className = "",
}: MoveButtonProps) {
  const rating = position.classification && RATINGS[position.classification];
  return (
    <button
      type="button"
      aria-current={isCurrent || undefined}
      onClick={onClick}
      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md px-2.5 text-left font-medium lg:min-h-9 ${isCurrent ? "bg-status-engine text-background" : "hover:bg-interactive"} ${className}`}
    >
      {rating ? (
        <Image src={rating.icon} alt={rating.label} width={20} height={20} />
      ) : (
        <span className="h-5 w-5" />
      )}
      {label}
    </button>
  );
}
