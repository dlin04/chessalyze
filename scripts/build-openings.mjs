// Rebuilds lib/openings.json from Lichess's public-domain list of openings:
//   node scripts/build-openings.mjs
import { writeFileSync } from "node:fs";
import { Chess } from "chess.js";
import { openingKey } from "../lib/openings.ts";

// https://github.com/lichess-org/chess-openings
const COMMIT = "468fab651fdf9d85683f1536b60a90c069b45c32";

const openings = {};

for (const volume of ["a", "b", "c", "d", "e"]) {
  const res = await fetch(
    `https://raw.githubusercontent.com/lichess-org/chess-openings/${COMMIT}/${volume}.tsv`,
  );
  if (!res.ok) throw new Error(`${volume}.tsv: ${res.status}`);

  const [, ...lines] = (await res.text()).trim().split("\n");
  for (const line of lines) {
    const [, name, pgn] = line.split("\t");
    const chess = new Chess();
    chess.loadPgn(pgn);
    for (const move of chess.history({ verbose: true })) {
      openings[openingKey(move.after)] ??= "";
    }
    openings[openingKey(chess.fen())] = name;
  }
}

writeFileSync("lib/openings.json", JSON.stringify(openings) + "\n");
console.log(`${Object.keys(openings).length} positions`);
