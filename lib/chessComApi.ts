import { Game } from "@/types";

export class PlayerNotFoundError extends Error {}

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
): Promise<Game[]> {
  const { games } = await getPlayerGames(username, month);
  return games.sort((a: Game, b: Game) => b.end_time - a.end_time);
}

export async function getGame(
  username: string,
  month: string,
  uuid: string,
): Promise<Game> {
  const games = await getGames(username, month);
  const game = games.find((g) => g.uuid === uuid);
  if (!game) throw new Error("Game not found");
  return game;
}
