export type MoveClassification =
  | "book"
  | "best"
  | "great"
  | "good"
  | "miss"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export type Site = "chess.com" | "lichess";

export interface Player {
  username: string;
  // Null for anonymous players and the computer.
  rating: number | null;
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

export interface ReviewGame {
  site: Site;
  // The site's own id for the game.
  id: string;
  white: Player;
  black: Player;
  result: string;
  timeControl: string;
  playedAt: Date | null;
}

// A game as it comes from Chess.com or Lichess, ready to analyze.
export interface SourceGame extends ReviewGame {
  pgn: string;
  // False for variants, such as Chess960.
  isStandard: boolean;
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
  site: string;
  siteGameId: string;
  whitePlayerName: string;
  whitePlayerRating: number | null;
  whiteBest: number;
  whiteGreat: number;
  whiteGood: number;
  whiteInaccuracy: number;
  whiteMistake: number;
  whiteBlunder: number;
  blackPlayerName: string;
  blackPlayerRating: number | null;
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
