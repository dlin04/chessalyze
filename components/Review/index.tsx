"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { Check, ChevronLeft } from "lucide-react";
import { formatEvaluation } from "@/lib/review";
import { useExplore } from "@/lib/useExplore";
import { MoveClassification, PositionEvaluation, Review } from "@/types";
import ExploredLine from "./ExploredLine";
import MoveList from "./MoveList";
import { missedMove, moveLabel, RATINGS } from "./ratings";
import ReviewBoard from "./ReviewBoard";

interface ReviewScreenProps {
  review: Review;
  onRetry: () => void;
  onClose: () => void;
}

const SECONDARY_BUTTON =
  "border-border hover:bg-interactive flex min-h-11 cursor-pointer items-center rounded-lg border px-4 font-semibold transition-colors";

function Title({ game }: { game: NonNullable<Review["game"]> }) {
  const white = game.white.username;
  const black = game.black.username;
  const title =
    game.result === "1-0"
      ? `${white} beat ${black}`
      : game.result === "0-1"
        ? `${black} beat ${white}`
        : `${white} and ${black} drew`;
  const date = game.playedAt?.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="min-w-0">
      <h2 className="text-xl leading-tight font-bold break-words">{title}</h2>
      <p className="text-soft text-sm">
        {[game.timeControl, date].filter(Boolean).join(", ")}
      </p>
    </div>
  );
}

function SaveStatus({ save }: { save: Review["save"] }) {
  const { status } = useSession();

  if (save === "saving") return <span className="text-soft">Saving…</span>;
  if (save === "failed") {
    return (
      <span role="alert" className="text-red-300">
        Couldn&apos;t save this game
      </span>
    );
  }
  if (save === "saved") {
    return (
      <span className="flex items-center gap-1.5 font-semibold text-green-300">
        <Check size={18} />
        Saved
      </span>
    );
  }
  if (status !== "unauthenticated") return null;
  return (
    <button
      type="button"
      onClick={() => signIn("google")}
      className="bg-status-engine text-background min-h-11 cursor-pointer rounded-lg px-4 font-bold"
    >
      Sign in to save
    </button>
  );
}

function CopyLink() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
      }}
      className={SECONDARY_BUTTON}
    >
      {copied ? "Link copied" : "Copy link"}
    </button>
  );
}

function CurrentMove({
  positions,
  index,
  isRating,
}: {
  positions: PositionEvaluation[];
  index: number;
  isRating: boolean;
}) {
  const position = positions[index];
  const rating =
    index > 0 && position.classification && RATINGS[position.classification];
  const better = missedMove(positions, index);

  return (
    <section
      aria-live="polite"
      className="bg-card flex min-h-23 items-center gap-3.5 rounded-lg px-5 py-4"
    >
      {rating && <Image src={rating.icon} alt="" width={44} height={44} />}
      <div className="min-w-0 flex-1">
        <p className="text-xl font-bold">
          {index > 0 ? moveLabel(position) : "Starting position"}
        </p>
        <p className="text-soft">
          {isRating
            ? "Rating your move…"
            : rating
              ? rating.label
              : "Step through the moves, or move a piece to try your own"}
          {better && (
            <>
              , best was <strong className="text-foreground">{better}</strong>
            </>
          )}
        </p>
      </div>
      <p className="text-xl font-bold tabular-nums">
        {!isRating && formatEvaluation(position)}
      </p>
    </section>
  );
}

function Totals({ review }: { review: Review }) {
  const cell = "border-interactive border-t px-2.5 py-1.5";
  return (
    <section className="bg-card rounded-lg p-3">
      <table className="w-full table-fixed">
        <thead className="text-soft text-sm">
          <tr>
            <th scope="col" className="px-2.5 pb-2 text-left font-semibold">
              Totals
            </th>
            {[review.game?.white, review.game?.black].map((player, i) => (
              <th
                key={i}
                scope="col"
                className="truncate px-2.5 pb-2 text-right font-semibold"
              >
                {player?.username}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {(Object.keys(RATINGS) as MoveClassification[]).map((key) => (
            <tr key={key}>
              <th scope="row" className={`${cell} text-left font-normal`}>
                <span className="flex items-center gap-2.5">
                  <Image src={RATINGS[key].icon} alt="" width={20} />
                  {RATINGS[key].name}
                </span>
              </th>
              <td className={`${cell} text-right font-semibold tabular-nums`}>
                {review.whiteStats?.[key]}
              </td>
              <td className={`${cell} text-right font-semibold tabular-nums`}>
                {review.blackStats?.[key]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Progress({
  review,
  onCancel,
}: {
  review: Review;
  onCancel: () => void;
}) {
  const done = Math.max(0, review.positions.length - 1);
  return (
    <section className="bg-card flex flex-col items-start gap-4 rounded-lg p-6">
      <h2 className="text-xl font-bold">Analyzing the game</h2>
      <progress
        aria-label="Analysis progress"
        value={done}
        max={review.moveCount || 1}
        className="[&::-moz-progress-bar]:bg-status-engine [&::-webkit-progress-value]:bg-status-engine bg-background h-2.5 w-full appearance-none overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-transparent"
      />
      <p className="text-soft">
        {review.moveCount
          ? `Move ${done} of ${review.moveCount}`
          : "Starting the engine…"}
      </p>
      <button type="button" onClick={onCancel} className={SECONDARY_BUTTON}>
        Cancel
      </button>
    </section>
  );
}

function Failure({
  title,
  reason,
  onRetry,
}: {
  title: string;
  reason: string;
  // Missing when trying again can't help.
  onRetry?: () => void;
}) {
  return (
    <section
      role="alert"
      className="flex flex-col items-center gap-2 px-3 py-16 text-center"
    >
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="text-soft">{reason}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className={`${SECONDARY_BUTTON} mt-3`}
        >
          Try again
        </button>
      )}
    </section>
  );
}

export default function ReviewScreen({
  review,
  onRetry,
  onClose,
}: ReviewScreenProps) {
  const { status, game, positions } = review;
  const explore = useExplore(positions);
  const isDone = status === "done";
  const hasFailed = status === "failed" || status === "unsupported";
  const last = positions.length - 1;
  // While analyzing, the board follows the newest position.
  const index = isDone ? explore.index : Math.max(0, last);
  const inLine = !!explore.line && index > explore.line.start;

  useEffect(() => {
    if (!isDone) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "ArrowLeft" && index > 0) explore.goTo(index - 1);
      if (event.key === "ArrowRight" && index < explore.path.length - 1) {
        explore.goTo(index + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  return (
    <main className="mx-auto flex max-w-[1180px] flex-col gap-3 pt-2 pb-8 lg:gap-4 lg:px-6 lg:pt-5">
      <div className="flex flex-wrap items-center gap-x-7 gap-y-1 px-3 lg:px-0">
        <button
          type="button"
          onClick={onClose}
          className="text-status-engine hover:text-foreground flex min-h-11 cursor-pointer items-center gap-1 font-semibold"
        >
          <ChevronLeft size={20} />
          Games
        </button>
        {isDone && (
          <div className="ml-auto flex items-center gap-4 lg:order-last">
            <SaveStatus save={review.save} />
            <CopyLink />
          </div>
        )}
        {game && (
          <div className="w-full min-w-0 lg:w-auto lg:flex-1">
            <Title game={game} />
          </div>
        )}
      </div>

      {status === "opening" && !game && (
        <p className="text-soft px-3 py-16 text-center">Opening the game…</p>
      )}

      {hasFailed && (
        <Failure
          title={
            game ? "Couldn't analyze this game" : "Couldn't open this game"
          }
          reason={
            status === "unsupported"
              ? "It's a chess variant, such as Chess960. Only standard games are supported."
              : game
                ? "The chess engine may not have loaded. Check your connection and try again."
                : "The link may be wrong, or the site it's from may be unavailable."
          }
          onRetry={status === "failed" ? onRetry : undefined}
        />
      )}

      {game && !hasFailed && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:gap-7">
          {/* On desktop the board also shrinks to fit the window's height. */}
          <div className="w-full max-w-[640px] justify-self-center lg:max-w-[clamp(360px,calc(100dvh-290px),640px)] lg:justify-self-end">
            <ReviewBoard
              game={game}
              positions={explore.path}
              index={index}
              onIndexChange={isDone ? explore.goTo : undefined}
              onMove={isDone && !explore.isRating ? explore.play : undefined}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-3 px-3 lg:px-0">
            {isDone ? (
              <>
                <CurrentMove
                  positions={explore.path}
                  index={index}
                  isRating={explore.isRating}
                />
                {explore.failed && (
                  <p role="alert" className="px-2 text-red-300">
                    Couldn&apos;t rate that move. Try again.
                  </p>
                )}
                {explore.line && (
                  <ExploredLine
                    moves={explore.line.moves}
                    index={index}
                    onIndexChange={explore.goTo}
                    onClose={() => explore.goToGameMove(explore.line!.start)}
                  />
                )}
                <MoveList
                  positions={positions}
                  index={inLine ? null : index}
                  opening={explore.path[index].opening}
                  onIndexChange={explore.goToGameMove}
                />
                <Totals review={review} />
              </>
            ) : (
              <Progress review={review} onCancel={onClose} />
            )}
          </div>
        </div>
      )}
    </main>
  );
}
