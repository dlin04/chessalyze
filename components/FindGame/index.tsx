"use client";

import { Fragment, useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getStoredList } from "@/lib/actions";
import { summarizeStored } from "@/lib/review";
import { SITE_NAMES } from "@/lib/sites";
import { lastPlayer, useGameList } from "@/lib/useGameList";
import { ReviewGame, Site, SourceGame } from "@/types";
import GameRow from "./GameRow";

interface FindGameProps {
  // False while a review covers this screen.
  isActive: boolean;
  onAnalyze: (game: SourceGame, player: string) => void;
  onOpenSaved: (game: ReviewGame, player: string) => void;
}

const FIELD = "bg-card border-border h-11 rounded-lg border px-3";
const PRIMARY_BUTTON =
  "bg-status-engine text-background cursor-pointer rounded-lg px-5 font-bold disabled:cursor-default disabled:opacity-50";

function monthLabel(month: string) {
  const [year, number] = month.split("/").map(Number);
  return new Date(year, number - 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function Message({ children }: { children: React.ReactNode }) {
  return <p className="text-soft px-5 py-10 text-center">{children}</p>;
}

export default function FindGame({
  isActive,
  onAnalyze,
  onOpenSaved,
}: FindGameProps) {
  const { status } = useSession();
  const {
    site,
    username,
    setUsername,
    list,
    isLoading,
    error,
    open,
    loadOlder,
  } = useGameList(isActive);
  const [showSaved, setShowSaved] = useState(false);
  const [saved, setSaved] = useState<ReviewGame[] | null>(null);
  const [savedFailed, setSavedFailed] = useState(false);

  // Loads again after each review, which may have saved a game.
  useEffect(() => {
    if (!isActive || status !== "authenticated") return;
    getStoredList()
      .then((games) => {
        setSaved(games.map(summarizeStored));
        setSavedFailed(false);
      })
      .catch((error) => {
        console.error("Failed to load saved games:", error);
        setSavedFailed(true);
      });
  }, [isActive, status]);

  const savedIds = new Set(saved?.map((game) => game.id));
  const monthIndex = list ? list.months.indexOf(list.month) : -1;

  const showSite = (next: Site) => {
    setShowSaved(false);
    if (next !== site) open(next, null, null);
  };

  const renderTab = (label: string, isShown: boolean, onClick: () => void) => (
    <button
      type="button"
      aria-pressed={isShown}
      onClick={onClick}
      className={`min-h-11 cursor-pointer rounded-full border px-4.5 font-semibold transition-colors ${isShown ? "bg-status-engine border-status-engine text-background" : "hover:bg-interactive"}`}
    >
      {label}
    </button>
  );

  const renderMonthStep = (label: string, index: number) => {
    const Icon = index > monthIndex ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={label}
        disabled={isLoading || !list?.months[index]}
        onClick={() => list && open(site, list.player, list.months[index])}
        className="bg-card border-border enabled:hover:bg-interactive flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors disabled:cursor-default disabled:opacity-40"
      >
        <Icon size={20} />
      </button>
    );
  };

  const renderSiteGames = () => {
    if (error) {
      return (
        <p role="alert" className="px-5 py-10 text-center text-red-300">
          {error}
        </p>
      );
    }
    if (!list) {
      return (
        <Message>
          {isLoading
            ? "Loading games…"
            : `Enter a ${SITE_NAMES[site]} username to see its games.`}
        </Message>
      );
    }
    if (list.games.length === 0) {
      return <Message>{list.player} has no games yet.</Message>;
    }
    return list.games.map((game) => {
      const isSaved = savedIds.has(game.id);
      return (
        <GameRow
          key={game.id}
          game={game}
          player={list.player}
          isSaved={isSaved}
          onOpen={() =>
            isSaved
              ? onOpenSaved(game, list.player)
              : onAnalyze(game, list.player)
          }
        />
      );
    });
  };

  const renderSavedGames = () => {
    if (status === "unauthenticated") {
      return (
        <div className="flex flex-col items-center gap-4 px-5 py-10 text-center">
          <p className="text-soft">
            Sign in to save the games you analyze and open them again here.
          </p>
          <button
            type="button"
            onClick={() => signIn("google")}
            className={`${PRIMARY_BUTTON} min-h-11`}
          >
            Sign in with Google
          </button>
        </div>
      );
    }
    if (savedFailed) {
      return (
        <p role="alert" className="px-5 py-10 text-center text-red-300">
          Couldn&apos;t load your saved games.
        </p>
      );
    }
    if (!saved) return <Message>Loading saved games…</Message>;
    if (saved.length === 0) {
      return <Message>Games you analyze are saved here.</Message>;
    }
    return saved.map((game) => {
      const player = lastPlayer(game.site);
      return (
        <GameRow
          key={game.id}
          game={game}
          player={player}
          isSaved
          onOpen={() => onOpenSaved(game, player)}
        />
      );
    });
  };

  return (
    <main
      hidden={!isActive}
      className="mx-auto max-w-[860px] px-4 pt-5 pb-10 sm:px-6 sm:pt-10"
    >
      <h2 className="mb-5 text-3xl font-bold sm:mb-6 sm:text-4xl">
        Find a game
      </h2>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          setShowSaved(false);
          open(site, username.trim(), null);
        }}
        className="mb-5 flex gap-2.5"
      >
        <input
          type="text"
          aria-label={`${SITE_NAMES[site]} username`}
          placeholder={`${SITE_NAMES[site]} username`}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="bg-card border-muted h-13 min-w-0 flex-1 rounded-lg border px-4"
        />
        <button
          type="submit"
          disabled={!username.trim()}
          className={PRIMARY_BUTTON}
        >
          Show games
        </button>
      </form>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3.5">
        <div className="flex gap-2">
          {(Object.keys(SITE_NAMES) as Site[]).map((key) => (
            <Fragment key={key}>
              {renderTab(SITE_NAMES[key], !showSaved && site === key, () =>
                showSite(key),
              )}
            </Fragment>
          ))}
          {renderTab(
            saved ? `Saved (${saved.length})` : "Saved",
            showSaved,
            () => setShowSaved(true),
          )}
        </div>
        {!showSaved && list && list.months.length > 0 && (
          <div className="flex w-full gap-2 sm:w-auto">
            {renderMonthStep("Older month", monthIndex + 1)}
            <select
              aria-label="Month"
              value={list.month}
              onChange={(event) => open(site, list.player, event.target.value)}
              className={`${FIELD} min-w-0 flex-1 cursor-pointer sm:w-48`}
            >
              {list.months.map((month) => (
                <option key={month} value={month}>
                  {monthLabel(month)}
                </option>
              ))}
            </select>
            {renderMonthStep("Newer month", monthIndex - 1)}
          </div>
        )}
      </div>

      <div
        aria-busy={!showSaved && isLoading}
        className={`bg-card overflow-hidden rounded-lg transition-opacity ${!showSaved && isLoading && list ? "opacity-50" : ""}`}
      >
        {showSaved ? renderSavedGames() : renderSiteGames()}
      </div>

      {!showSaved && list?.hasOlder && (
        <button
          type="button"
          disabled={isLoading}
          onClick={loadOlder}
          className="border-border hover:bg-interactive mx-auto mt-4 flex min-h-11 cursor-pointer items-center rounded-lg border px-4 font-semibold transition-colors disabled:cursor-default disabled:opacity-50"
        >
          {isLoading ? "Loading…" : "Older games"}
        </button>
      )}
    </main>
  );
}
