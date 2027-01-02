import { Site } from "@/types";

export const SITE_NAMES: Record<Site, string> = {
  "chess.com": "Chess.com",
  lichess: "Lichess",
};

export class PlayerNotFoundError extends Error {}

// 180 seconds, 2 and "blitz" become "3 min + 2 blitz".
export function formatClock(seconds: number, increment: number, speed: string) {
  const time = seconds < 60 ? `${seconds} sec` : `${seconds / 60} min`;
  return `${time}${increment ? ` + ${increment}` : ""} ${speed}`;
}
