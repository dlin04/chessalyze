import { formatClock, PlayerNotFoundError } from "@/lib/sites";
import { SourceGame } from "@/types";

interface LichessPlayer {
  // Missing for anonymous players and for the computer, which has a level.
  user?: { name: string };
  aiLevel?: number;
  rating?: number;
}

export interface LichessGame {
  id: string;
  pgn: string;
  // "standard", or the name of a variant.
  variant: string;
  speed: string;
  createdAt: number;
  winner?: "white" | "black";
  players: { white: LichessPlayer; black: LichessPlayer };
  // Missing for correspondence games.
  clock?: { initial: number; increment: number };
}

// Lichess sends about 20 games a second, so a page takes a second or two.
export const PAGE_SIZE = 30;

const PGN_ONLY = "pgnInJson=true&clocks=false&evals=false";

function toPlayer({ user, aiLevel, rating }: LichessPlayer) {
  const computer = aiLevel && `Stockfish level ${aiLevel}`;
  return {
    username: user?.name ?? (computer || "Anonymous"),
    rating: rating ?? null,
  };
}

export function fromLichess(game: LichessGame): SourceGame {
  const { clock, winner } = game;
  return {
    site: "lichess",
    id: game.id,
    white: toPlayer(game.players.white),
    black: toPlayer(game.players.black),
    result: winner === "white" ? "1-0" : winner === "black" ? "0-1" : "½-½",
    timeControl: clock
      ? formatClock(clock.initial, clock.increment, game.speed.toLowerCase())
      : "Correspondence",
    playedAt: new Date(game.createdAt),
    pgn: game.pgn,
    isStandard: game.variant === "standard",
  };
}

// A page of the player's games, newest first, all from before the given date.
export async function getLichessGames(
  username: string,
  before?: Date | null,
): Promise<SourceGame[]> {
  const until = before ? `&until=${before.getTime() - 1}` : "";
  const res = await fetch(
    `https://lichess.org/api/games/user/${encodeURIComponent(username)}?max=${PAGE_SIZE}&${PGN_ONLY}${until}`,
    { headers: { Accept: "application/x-ndjson" } },
  );
  if (res.status === 404) throw new PlayerNotFoundError();
  if (!res.ok) throw new Error(`Lichess answered ${res.status}`);
  // One game per line.
  const lines = (await res.text()).split("\n").filter(Boolean);
  return lines.map((line) => fromLichess(JSON.parse(line)));
}

export async function getLichessGame(id: string): Promise<SourceGame> {
  const res = await fetch(
    `https://lichess.org/game/export/${encodeURIComponent(id)}?${PGN_ONLY}`,
    { headers: { Accept: "application/json" } },
  );
  if (!res.ok) throw new Error(`Lichess answered ${res.status}`);
  return fromLichess(await res.json());
}
