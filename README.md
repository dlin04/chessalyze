# Chessalyze

## Stockfish Integration Overview

Chessalyze uses the Stockfish chess engine (running in a Web Worker) to analyze every position in a user's game. The integration works as follows:

1. **Game Selection**: The user selects a game (PGN) from their Chess.com or Lichess games.
2. **Position Extraction**: The app uses `chess.js` to replay the game move by move, generating the FEN (Forsyth-Edwards Notation) for each position.
3. **Engine Evaluation**: For each position, the FEN is sent to Stockfish via a Web Worker. The engine is asked to analyze the position to a fixed depth (default: 15 plies).
4. **Result Parsing**: Stockfish returns an evaluation for each position, including:
   - **Type**: `cp` (centipawn) or `mate` (forced mate in N moves)
   - **Value**: Numeric score (see below)
   - **Depth**: How deep the engine searched
   - **Best Move**: The move Stockfish recommends
5. **Move Comparison**: The user's move is compared to Stockfish's best move. The drop in winning chance is used to classify the move.
6. **Progress Tracking**: The UI shows progress as each move is analyzed, with a progress bar and move counter.

## What is a Centipawn (cp)?

- **Centipawn** is 1/100th of a pawn. Stockfish evaluates positions in centipawns.
- **+100 cp** means White is up by 1 pawn; **-50 cp** means Black is up by half a pawn.
- **Mate scores**: If Stockfish finds a forced mate, it returns `type: "mate"` and `value: N` (mate in N moves).
- For move classification, mate scores are treated as ±10,000 cp (very decisive).

## Move Classification Logic

Each evaluation is turned into a chance of winning, using [Lichess's formula](https://github.com/lichess-org/scalachess/blob/master/core/src/main/scala/eval.scala):

`chance = 1 / (1 + e^(-0.00368208 × cp))`

A move is classified by how much of that chance the player lost, using [Chess.com's published limits](https://support.chess.com/en/articles/8572705-how-are-moves-classified-what-is-a-blunder-or-brilliant-etc). So losing a pawn in an equal game counts for much more than losing one when already winning by nine.

| Classification | Winning chance lost      |
| -------------- | ------------------------ |
| Book           | known opening, ≤ 5%      |
| Best           | matches stockfish output |
| Great          | ≤ 2%                     |
| Good           | ≤ 5%                     |
| Miss           | short checkmate let go   |
| Inaccuracy     | ≤ 10%                    |
| Mistake        | ≤ 20%                    |
| Blunder        | > 20%                    |

- **Book**: The move reaches a position in [Lichess's list of openings](https://github.com/lichess-org/chess-openings), and isn't weaker than Good. Rebuild the list with `node scripts/build-openings.mjs`.
- **Best**: User played the engine's top move.
- **Great/Good**: User's move is nearly as strong as the best move.
- **Miss**: The player had a forced checkmate in 5 moves or fewer and let it go. Mistake and Blunder take priority.
- **Inaccuracy**: Small but non-trivial mistake.
- **Mistake**: Significant error, but not losing.
- **Blunder**: Major error, likely losing the game.

---

For more details, see the code in `lib/analyze.ts` and `lib/stockfish.ts`.

## Running the tests

`npm test` checks the move ratings and the way saved games are reopened. The tests replace Stockfish with fixed answers, so they don't check the engine itself.
