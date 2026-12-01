// Emberfall — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ to /output and
// writes /output/dossier.json with the vendored make.fun library, the
// summary the judge reads. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail fast, with a plain message, when the entry is incomplete: the
// grader would refuse it anyway, and a local run is where that should
// be caught. A hand-in needs its playable game and 3 or 4 screenshots.
function validateEntry(): { gameFiles: number; shots: string[] } {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) throw new Error('main.ts: game/index.html is missing — the game cannot be played');
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) throw new Error('main.ts: screenshots/ is missing — the entry needs 3 or 4 screenshots');
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`main.ts: screenshots/ holds ${shots.length} images — the entry needs 3 or 4`);
  }
  let gameFiles = 0;
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) walk(join(dir, entry.name));
      else gameFiles += 1;
    }
  };
  walk(join(here, 'game'));
  return { gameFiles, shots };
}

const checked = validateEntry();

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: the dossier text is capped at 160 KiB, at most
// 4 screenshots of 256 KiB each, game/ at most 993 files and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Emberfall handed in: ${checked.gameFiles} game files, ${checked.shots.length} screenshots (${checked.shots.join(', ')}), ${out}/dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
