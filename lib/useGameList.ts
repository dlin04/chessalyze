"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getGames, getMonths, PlayerNotFoundError } from "@/lib/chessComApi";
import { Game } from "@/types";

interface GameList {
  player: string;
  // Newest first. Empty when the player has no games.
  months: string[];
  month: string;
  games: Game[];
}

const LAST_PLAYER = "chessalyze.lastPlayer";

// Loads a player's games a month at a time. The URL names the player and the
// month, so refresh and the browser's Back button work.
export function useGameList(isActive: boolean) {
  const [username, setUsername] = useState("");
  const [list, setList] = useState<GameList | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = useRef<GameList | null>(null);
  const latestId = useRef(0);

  const load = useCallback(async (player: string, month: string | null) => {
    // Answers to earlier requests are ignored if they arrive late.
    const id = ++latestId.current;
    const show = (next: GameList | null, message: string | null) => {
      if (id !== latestId.current) return;
      shown.current = next;
      setList(next);
      setError(message);
      setIsLoading(false);
    };

    setIsLoading(true);
    setError(null);
    try {
      const months = await getMonths(player);
      const selected =
        month && months.includes(month) ? month : (months[0] ?? "");
      const games = selected ? await getGames(player, selected) : [];
      show({ player, months, month: selected, games }, null);
      localStorage.setItem(LAST_PLAYER, player);
    } catch (error) {
      console.error("Failed to load games:", error);
      show(
        null,
        error instanceof PlayerNotFoundError
          ? `Chess.com has no player called "${player}". Check the spelling.`
          : "Couldn't reach Chess.com. Try again in a moment.",
      );
    }
  }, []);

  // While a review is open the list waits, and the URL belongs to the review.
  useEffect(() => {
    if (!isActive) return;
    const showFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.has("g")) return;
      const player = params.get("u") ?? localStorage.getItem(LAST_PLAYER);
      if (!player) return;
      const month = params.get("m");
      const current = shown.current;
      setUsername(player);
      if (
        current?.player === player &&
        current.month === (month ?? current.months[0])
      ) {
        return;
      }
      load(player, month);
    };
    showFromUrl();
    window.addEventListener("popstate", showFromUrl);
    return () => window.removeEventListener("popstate", showFromUrl);
  }, [isActive, load]);

  const open = (player: string, month: string | null) => {
    const params = new URLSearchParams({ u: player });
    if (month) params.set("m", month);
    window.history.pushState(null, "", `/?${params}`);
    load(player, month);
  };

  return { username, setUsername, list, isLoading, error, open };
}
