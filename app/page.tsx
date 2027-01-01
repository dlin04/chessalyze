"use client";

import { useState } from "react";
import { getStored } from "@/lib/actions";
import { useSession } from "next-auth/react";
import { ModalStep, Game, StoredGame } from "@/types";
import Board from "@/components/Board";
import SelectionModal from "@/components/SelectionModal";
import ReviewScreen from "@/components/Review";
import { getPlayedMonths, getMonthGames } from "@/lib/chessComApi";
import { useReview } from "@/lib/useReview";
import Authentication from "@/components/Authentication";
import PreviousAnalyzedModal from "@/components/PreviousAnalyzedModal";

export default function Home() {
  const { data: session } = useSession();
  const [username, setUsername] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [showPreviousModal, setShowPreviousModal] = useState(false);
  const [previousGames, setPreviousGames] = useState<StoredGame[]>([]);
  const [modalStep, setModalStep] = useState<ModalStep>("username");
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [availableGames, setAvailableGames] = useState<Game[]>([]);
  const { review, openGame, openStored, close } = useReview();

  const handleUsernameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      setHasSubmitted(true);

      const data = await getPlayedMonths(username);
      setAvailableMonths(data.archives || []);

      setModalStep("month");
    }
  };

  const handleMonthSelect = async (month_url: string) => {
    const data = await getMonthGames(month_url);
    setAvailableGames(data.games || []);
    setModalStep("game");
  };

  const handleCancelModal = (current_step: string) => {
    if (current_step == "month") {
      setModalStep("username");
    } else if (current_step == "game") {
      setModalStep("month");
    }
  };

  const handleShowPrevious = async () => {
    if (session?.user?.email) {
      const previousGames = await getStored();
      setPreviousGames(previousGames);
      setShowPreviousModal(true);
    }
  };

  const handleSelectPrevious = (game: StoredGame) => {
    setShowPreviousModal(false);
    openStored(game);
  };

  const previousModal = (
    <PreviousAnalyzedModal
      isOpen={showPreviousModal}
      previousAnalyzed={previousGames}
      onClose={() => setShowPreviousModal(false)}
      handleSelectPrevious={handleSelectPrevious}
    />
  );

  return (
    <div className="bg-background min-h-screen">
      <header className="bg-panel border-border flex h-[70px] items-center justify-between border-b px-8">
        <h1 className="text-foreground text-2xl font-bold">Chessalyze</h1>
        <Authentication handleShowPrevious={handleShowPrevious} />
      </header>

      {review ? (
        <>
          <ReviewScreen
            key={review.game?.uuid}
            review={review}
            onClose={close}
          />
          {showPreviousModal && (
            <div className="fixed inset-0 z-50">{previousModal}</div>
          )}
        </>
      ) : (
        <main className="p-8">
          <div className="bg-panel mx-auto max-w-[1300px] rounded-lg p-5">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(300px,600px)_1fr]">
              <Board />

              <div className="bg-background relative min-h-[800px] rounded-lg p-5">
                {previousModal}
                <SelectionModal
                  months={availableMonths}
                  games={availableGames}
                  step={modalStep}
                  username={username}
                  hasSubmitted={hasSubmitted}
                  onUsernameChange={setUsername}
                  onUsernameSubmit={handleUsernameSubmit}
                  onMonthSelect={handleMonthSelect}
                  onGameSelect={openGame}
                  onCancel={handleCancelModal}
                />
              </div>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}
