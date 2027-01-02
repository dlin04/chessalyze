// Opening names by position. An empty name marks a position on the way to a
// named one.
export type Openings = Record<string, string>;

// The pieces, side to move and castling rights, without the move counters, so
// different move orders that reach the same position match.
export function openingKey(fen: string): string {
  return fen.split(" ").slice(0, 3).join(" ");
}

// Loaded only when needed, because the list is large. Without it, moves simply
// keep the engine's rating.
export async function loadOpenings(): Promise<Openings> {
  try {
    return (await import("./openings.json")).default;
  } catch (error) {
    console.error("Failed to load openings:", error);
    return {};
  }
}
