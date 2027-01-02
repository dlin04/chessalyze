import { formatClock, PlayerNotFoundError } from "@/lib/sites";
import { SourceGame } from "@/types";

interface ChessComPlayer {
  username: string;
  rating: number;
  result: string;
}

export interface ChessComGame {
  uuid: string;
  pgn: string;
  // "chess", or the name of a variant.
  rules: string;
  time_class: string;
  // "180+2", or "1/86400" for daily games.
  time_control: string;
  end_time: number;
  white: ChessComPlayer;
  black: ChessComPlayer;
}

export function fromChessCom(game: ChessComGame): SourceGame {
  const [seconds, increment] = game.time_control.split("+").map(Number);
  return {
    site: "chess.com",
    id: game.uuid,
    white: game.white,
    black: game.black,
    result:
      game.white.result === "win"
        ? "1-0"
        : game.black.result === "win"
          ? "0-1"
          : "½-½",
    timeControl:
      game.time_class === "daily"
        ? "Daily"
        : formatClock(seconds, increment, game.time_class),
    playedAt: new Date(game.end_time * 1000),
    pgn: game.pgn,
    isStandard: game.rules === "chess",
  };
}

async function getPlayerGames(username: string, path: string) {
  // Chess.com answers only to lower-case names and redirects the rest.
  const player = encodeURIComponent(username.toLowerCase());
  const res = await fetch(
    `https://api.chess.com/pub/player/${player}/games/${path}`,
  );
  if (res.status === 404) throw new PlayerNotFoundError();
  if (!res.ok) throw new Error(`Chess.com answered ${res.status}`);
  return res.json();
}

// Months the player has games in, like "2025/12", newest first.
export async function getMonths(username: string): Promise<string[]> {
  const { archives } = await getPlayerGames(username, "archives");
  return archives.map((url: string) => url.slice(-7)).reverse();
}

// A month's games, newest first.
export async function getGames(
  username: string,
  month: string,
): Promise<SourceGame[]> {
  const { games } = await getPlayerGames(username, month);
  return games
    .sort((a: ChessComGame, b: ChessComGame) => b.end_time - a.end_time)
    .map(fromChessCom);
}

export async function getGame(
  username: string,
  month: string,
  uuid: string,
): Promise<SourceGame> {
  const games = await getGames(username, month);
  const game = games.find(({ id }) => id === uuid);
  if (!game) throw new Error("Game not found");
  return game;
}
