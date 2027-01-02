"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getGames, getMonths } from "@/lib/chessComApi";
import { getLichessGames, PAGE_SIZE } from "@/lib/lichessApi";
import { PlayerNotFoundError, SITE_NAMES } from "@/lib/sites";
import { Site, SourceGame } from "@/types";

interface GameList {
  site: Site;
  player: string;
  games: SourceGame[];
  // Chess.com lists games by month, newest first. Empty for Lichess, and when
  // the player has no games.
  months: string[];
  month: string;
  // Lichess lists the latest games, and older ones are added on request.
  hasOlder: boolean;
}

const LAST_PLAYER: Record<Site, string> = {
  "chess.com": "chessalyze.lastPlayer",
  lichess: "chessalyze.lastPlayer.lichess",
};

// The player last looked up on a site, or "". Browser only.
export function lastPlayer(site: Site): string {
  return localStorage.getItem(LAST_PLAYER[site]) ?? "";
}

async function fetchList(
  site: Site,
  player: string,
  month: string | null,
): Promise<GameList> {
  if (site === "lichess") {
    const games = await getLichessGames(player);
    const hasOlder = games.length === PAGE_SIZE;
    return { site, player, games, months: [], month: "", hasOlder };
  }
  const months = await getMonths(player);
  const selected = month && months.includes(month) ? month : (months[0] ?? "");
  const games = selected ? await getGames(player, selected) : [];
  return { site, player, games, months, month: selected, hasOlder: false };
}

// Loads a player's games. The URL names the site, the player and, for
// Chess.com, the month, so refresh and the browser's Back button work.
export function useGameList(isActive: boolean) {
  const [site, setSite] = useState<Site>("chess.com");
  const [username, setUsername] = useState("");
  const [list, setList] = useState<GameList | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = useRef<GameList | null>(null);
  const latestId = useRef(0);

  // Shows what the request returns, unless a newer request has started.
  const load = useCallback(
    async (site: Site, player: string, request: () => Promise<GameList>) => {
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
        show(await request(), null);
        localStorage.setItem(LAST_PLAYER[site], player);
      } catch (error) {
        console.error("Failed to load games:", error);
        show(
          null,
          error instanceof PlayerNotFoundError
            ? `${SITE_NAMES[site]} has no player called "${player}". Check the spelling.`
            : `Couldn't reach ${SITE_NAMES[site]}. Try again in a moment.`,
        );
      }
    },
    [],
  );

  const showFromUrl = useCallback(
    (reload: boolean) => {
      const params = new URLSearchParams(window.location.search);
      if (params.has("g")) return;
      const site = params.get("site") === "lichess" ? "lichess" : "chess.com";
      const player = params.get("u") ?? lastPlayer(site);
      const month = params.get("m");
      const current = shown.current;
      setSite(site);
      setUsername(player);
      if (
        !reload &&
        current?.site === site &&
        current.player === player &&
        current.month === (month ?? current.months[0] ?? "")
      ) {
        return;
      }
      // Another site's or player's games must not stay on screen meanwhile.
      if (current?.site !== site || !player) {
        latestId.current++;
        shown.current = null;
        setList(null);
        setError(null);
        setIsLoading(false);
      }
      if (player) load(site, player, () => fetchList(site, player, month));
    },
    [load],
  );

  // While a review is open the list waits, and the URL belongs to the review.
  useEffect(() => {
    if (!isActive) return;
    const handlePopState = () => showFromUrl(false);
    handlePopState();
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [isActive, showFromUrl]);

  const open = (site: Site, player: string | null, month: string | null) => {
    const params = new URLSearchParams();
    if (site === "lichess") params.set("site", site);
    if (player) params.set("u", player);
    if (month) params.set("m", month);
    window.history.pushState(null, "", params.size ? `/?${params}` : "/");
    showFromUrl(true);
  };

  const loadOlder = () => {
    if (!list) return;
    load(list.site, list.player, async () => {
      const older = await getLichessGames(
        list.player,
        list.games.at(-1)?.playedAt,
      );
      return {
        ...list,
        games: [...list.games, ...older],
        hasOlder: older.length === PAGE_SIZE,
      };
    });
  };

  return {
    site,
    username,
    setUsername,
    list,
    isLoading,
    error,
    open,
    loadOlder,
  };
}
