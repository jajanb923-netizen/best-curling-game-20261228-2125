// Senja Sweep — Brushbend Curling: entry program (Node 22, standard library
// only). The game is this directory's game/ folder — plain static files a
// desktop browser loads offline — and this program hands it in: it copies
// game/ and screenshots/ beside this file to the output directory
// (MAKEFUN_OUTPUT_DIR, else /output) and writes dossier.json there with the
// vendored make.fun library, exactly as the scorer will recompute it.
//
// Local run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Preflight: fail loudly here, with the reason, rather than handing the
// scorer an entry it would refuse — game/index.html present, 3-4 screenshots
// each within 256 KiB, and no http(s) reference in the game's own sources
// (the game must play offline with no network request).
function preflightEntry(): string[] {
  const problems: string[] = [];
  const indexPath = join(here, 'game', 'index.html');
  if (!existsSync(indexPath)) problems.push('game/index.html is missing');
  const shotsDir = join(here, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} images (want 3 or 4, first by name is the cover)`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
  }
  const scan = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) scan(path);
      else if (/\.(html|js|css)$/.test(entry.name)) {
        const text = readFileSync(path, 'utf8');
        if (/https?:\/\//.test(text)) problems.push(`${path.slice(here.length)} references the network`);
      }
    }
  };
  if (existsSync(join(here, 'game'))) scan(join(here, 'game'));
  return problems;
}

const preflightProblems = preflightEntry();
if (preflightProblems.length > 0) {
  console.error(`main.ts: preflight failed:\n  ${preflightProblems.join('\n  ')}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse (over 4 screenshots or one over
// 256 KiB, over 993 entries in game/, over 48 MiB of game files).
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
  console.log(`Senja Sweep dossier written: ${Buffer.byteLength(dossier)} bytes -> ${join(out, 'dossier.json')}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
