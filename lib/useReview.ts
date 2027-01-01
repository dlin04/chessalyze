"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getSession } from "next-auth/react";
import { getStored, storeAnalysis } from "@/lib/actions";
import { analyze } from "@/lib/analyze";
import { getGame } from "@/lib/chessComApi";
import { fromChessCom, fromStored, reviewUrl } from "@/lib/review";
import { getStockfish } from "@/lib/stockfish";
import { Game, Review, StoredGame } from "@/types";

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
    async (source: Game, update: (changes: Partial<Review>) => boolean) => {
      const game = fromChessCom(source);
      if (!update({ status: "analyzing", game })) return;

      let result;
      try {
        result = await analyze(source.pgn, (positions, moveCount) =>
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
          chessComUuid: game.uuid,
          analyzedPositions: result.positions,
          whitePlayer: game.white,
          blackPlayer: game.black,
          whitePlayerStats: result.whiteStats,
          blackPlayerStats: result.blackStats,
          result: game.result,
          playedAt: new Date(source.end_time * 1000),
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
    const uuid = params.get("g");
    if (!uuid) {
      begin(null);
      return;
    }

    const update = begin(OPENING);
    try {
      if (await getSession()) {
        const stored = (await getStored()).find((g) => g.chessComUuid === uuid);
        if (stored) {
          update(fromStored(stored));
          return;
        }
      }
      const game = await getGame(
        params.get("u") ?? "",
        params.get("m") ?? "",
        uuid,
      );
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

  const openGame = (game: Game) => {
    window.history.pushState(null, "", reviewUrl(fromChessCom(game)));
    run(game, begin(OPENING));
  };

  const openStored = (stored: StoredGame) => {
    const next = fromStored(stored);
    window.history.pushState(null, "", reviewUrl(next.game!));
    begin(next);
  };

  const close = () => {
    window.history.pushState(null, "", "/");
    begin(null);
  };

  return { review, openGame, openStored, close };
}
