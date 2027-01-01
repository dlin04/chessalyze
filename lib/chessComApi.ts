import { Game } from "@/types";

export async function getPlayedMonths(username: string) {
  const res = await fetch(
    `https://api.chess.com/pub/player/${username}/games/archives`,
  );
  return res.json();
}

export async function getMonthGames(url: string) {
  const res = await fetch(url);
  return res.json();
}

export async function getGame(
  username: string,
  month: string,
  uuid: string,
): Promise<Game> {
  const { games } = await getMonthGames(
    `https://api.chess.com/pub/player/${encodeURIComponent(username)}/games/${month}`,
  );
  const game = games?.find((g: Game) => g.uuid === uuid);
  if (!game) throw new Error("Game not found");
  return game;
}
