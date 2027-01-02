"use client";

import Authentication from "@/components/Authentication";
import FindGame from "@/components/FindGame";
import ReviewScreen from "@/components/Review";
import { useReview } from "@/lib/useReview";

export default function Home() {
  const { review, openGame, openSaved, retry, close } = useReview();

  return (
    <div className="bg-background min-h-screen">
      <header className="bg-panel border-border flex h-[70px] items-center justify-between border-b px-4 sm:px-8">
        <h1 className="text-foreground text-2xl font-bold">Chessalyze</h1>
        <Authentication />
      </header>

      {review && (
        <ReviewScreen
          key={review.game?.uuid}
          review={review}
          onRetry={retry}
          onClose={close}
        />
      )}
      {/* Stays loaded behind a review, so going back is instant. */}
      <FindGame
        isActive={!review}
        onAnalyze={openGame}
        onOpenSaved={openSaved}
      />
    </div>
  );
}
