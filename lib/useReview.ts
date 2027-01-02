"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSession } from "next-auth/react";
import { getStored, storeAnalysis } from "@/lib/actions";
import { analyze } from "@/lib/analyze";
import { getGame } from "@/lib/chessComApi";
import { getLichessGame } from "@/lib/lichessApi";
import { fromStored, reviewUrl } from "@/lib/review";
import { getStockfish } from "@/lib/stockfish";
import { Review, ReviewGame, SourceGame } from "@/types";

const OPENING: Review = {
  status: "opening",
  game: null,
  positions: [],
  moveCount: 0,
  whiteStats: null,
  blackStats: null,
  save: null,
};

// Owns the game being reviewed. The URL names that game, so refresh, the
// browser's Back button and shared links all work.
export function useReview() {
  const [review, setReview] = useState<Review | null>(null);
  const latestId = useRef(0);

  // Replaces whatever is open. Ending the engine's worker stops a running
  // analysis, and the returned function ignores results that arrive too late.
  const begin = useCallback((next: Review | null) => {
    getStockfish().terminate();
    const id = ++latestId.current;
    setReview(next);
    return (changes: Partial<Review>) => {
      if (id !== latestId.current) return false;
      setReview((current) => current && { ...current, ...changes });
      return true;
    };
  }, []);

  const run = useCallback(
    async (game: SourceGame, update: (changes: Partial<Review>) => boolean) => {
      // The engine plays standard chess, so its ratings would be wrong here.
      if (!game.isStandard) {
        update({ status: "unsupported", game });
        return;
      }
      if (!update({ status: "analyzing", game })) return;

      let result;
      try {
        result = await analyze(game.pgn, (positions, moveCount) =>
          update({ positions, moveCount }),
        );
      } catch (error) {
        console.error("Failed to analyze game:", error);
        update({ status: "failed" });
        return;
      }
      if (!update({ ...result, status: "done" })) return;

      if (!(await getSession())) return;
      update({ save: "saving" });
      try {
        await storeAnalysis({
          game,
          analyzedPositions: result.positions,
          whitePlayerStats: result.whiteStats,
          blackPlayerStats: result.blackStats,
        });
        update({ save: "saved" });
      } catch (error) {
        console.error("Failed to save game:", error);
        update({ save: "failed" });
      }
    },
    [],
  );

  const openFromUrl = useCallback(async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get("g");
    if (!id) {
      begin(null);
      return;
    }

    const update = begin(OPENING);
    try {
      if (await getSession()) {
        const stored = await getStored(id);
        if (stored) {
          update(await fromStored(stored));
          return;
        }
      }
      const game =
        params.get("site") === "lichess"
          ? await getLichessGame(id)
          : await getGame(params.get("u") ?? "", params.get("m") ?? "", id);
      await run(game, update);
    } catch (error) {
      console.error("Failed to open game:", error);
      update({ status: "failed" });
    }
  }, [begin, run]);

  useEffect(() => {
    openFromUrl();
    window.addEventListener("popstate", openFromUrl);
    return () => {
      window.removeEventListener("popstate", openFromUrl);
      begin(null);
    };
  }, [openFromUrl, begin]);

  // Each review gets its own history entry. The marker tells close() that the
  // entry before it is the game list.
  const pushUrl = (game: ReviewGame, player: string) =>
    window.history.pushState({ fromList: true }, "", reviewUrl(game, player));

  const openGame = (game: SourceGame, player: string) => {
    pushUrl(game, player);
    run(game, begin(OPENING));
  };

  const openSaved = (game: ReviewGame, player: string) => {
    pushUrl(game, player);
    openFromUrl();
  };

  const close = () => {
    if (window.history.state?.fromList) {
      window.history.back();
      return;
    }
    // Opened from a link: show that player's games from the same month.
    const params = new URLSearchParams(window.location.search);
    params.delete("g");
    window.history.pushState(null, "", `/?${params}`);
    begin(null);
  };

  return { review, openGame, openSaved, retry: openFromUrl, close };
}
