// Canting & Cloth — The Indigo Ascent: entry program.
// Copies the static game and its screenshots to the output directory and
// writes dossier.json with the kit's buildDossier, byte for byte.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Guard: refuse to hand in a game with no cover screenshot or no index page,
// so a broken tree fails loudly here instead of silently at the gate.
const shots = existsSync(join(root, "screenshots"))
  ? readdirSync(join(root, "screenshots")).filter((f) => /\.(png|jpe?g)$/i.test(f))
  : [];
if (shots.length < 3 || shots.length > 4)
  throw new Error(`expected 3-4 screenshots, found ${shots.length}`);
if (!existsSync(join(root, "game", "index.html")))
  throw new Error("game/index.html is missing");

mkdirSync(out, { recursive: true });
cpSync(join(root, "game"), join(out, "game"), { recursive: true });
cpSync(join(root, "screenshots"), join(out, "screenshots"), { recursive: true });

const dossier = buildDossier(root, {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log(`dossier.json: ${dossier.length} bytes -> ${out}`);
