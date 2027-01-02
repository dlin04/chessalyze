export type MoveClassification =
  | "book"
  | "best"
  | "great"
  | "good"
  | "miss"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export interface Player {
  rating: number;
  result: string;
  "@id": string;
  username: string;
  uuid: string;
}

export interface PlayerMoveStats {
  book: number;
  best: number;
  great: number;
  good: number;
  miss: number;
  inaccuracy: number;
  mistake: number;
  blunder: number;
}

export interface StockfishEvaluation {
  type: "cp" | "mate";
  value: number;
  bestMove: string;
}

export interface PositionEvaluation {
  moveNumber: number;
  move: string | null;
  fen: string;
  evaluation: StockfishEvaluation;
  bestMoveSan: string;
  classification?: MoveClassification;
  // The last named opening reached, if any.
  opening?: string;
}

export interface Game {
  url: string;
  pgn: string;
  time_control: string;
  end_time: number;
  rated: boolean;
  tcn: string;
  uuid: string;
  initial_setup: string;
  fen: string;
  time_class: string;
  rules: string;
  white: Player;
  black: Player;
  eco: string;
}

export interface ReviewGame {
  uuid: string;
  white: Pick<Player, "username" | "rating">;
  black: Pick<Player, "username" | "rating">;
  result: string;
  timeControl: string;
  playedAt: Date | null;
}

export interface Review {
  // "unsupported" is a chess variant, where trying again won't help.
  status: "opening" | "analyzing" | "done" | "failed" | "unsupported";
  game: ReviewGame | null;
  positions: PositionEvaluation[];
  moveCount: number;
  whiteStats: PlayerMoveStats | null;
  blackStats: PlayerMoveStats | null;
  save: "saving" | "saved" | "failed" | null;
}

export interface StoredPosition {
  id: string;
  moveNumber: number;
  move: string | null;
  fen: string;
  evalType: string;
  evalValue: number;
  bestMove: string;
  classification: string;
}

// A saved game without its positions, for lists.
export interface StoredSummary {
  id: string;
  chessComUuid: string;
  whitePlayerName: string;
  whitePlayerRating: number;
  whiteBest: number;
  whiteGreat: number;
  whiteGood: number;
  whiteInaccuracy: number;
  whiteMistake: number;
  whiteBlunder: number;
  blackPlayerName: string;
  blackPlayerRating: number;
  blackBest: number;
  blackGreat: number;
  blackGood: number;
  blackInaccuracy: number;
  blackMistake: number;
  blackBlunder: number;
  result: string;
  playedAt: Date | null;
}

export interface StoredGame extends StoredSummary {
  positions: StoredPosition[];
}
