// SPOREWOOD — hand-in program (Node 22, standard library only).
// The game lives in game/ as plain static files a desktop browser loads
// offline; this program hands it in. It copies game/ and screenshots/
// from beside this file to /output (or MAKEFUN_OUTPUT_DIR outside the
// grader) and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. It never removes the output
// directory itself — it only writes files inside it — so a run as the
// grader, against a root-owned output directory, succeeds.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });
cpSync(join(here, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(outDir, "screenshots"), {
    recursive: true,
  });
}

// The scorer's own caps: only text_max_bytes shapes the dossier bytes;
// the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or
// 48 MiB of game files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
