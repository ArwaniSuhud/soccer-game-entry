// main.ts — hand in the Sunset Strikers soccer game.
// Copies game/ and screenshots/ into the output directory and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// No network, no temp files, no installs: Node standard library only.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const repoRoot = new URL('.', import.meta.url).pathname;

  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ directory missing in repository');
  if (!existsSync(join(gameSrc, 'index.html'))) throw new Error('game/index.html missing in repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ directory missing in repository');

  mkdirSync(outDir, { recursive: true });

  // Copy game/ fresh: remove any stale copy first so the output is exactly
  // what the repository holds, then copy in sorted order for determinism.
  const gameOut = join(outDir, 'game');
  const shotsOut = join(outDir, 'screenshots');
  rmSync(gameOut, { recursive: true, force: true });
  rmSync(shotsOut, { recursive: true, force: true });
  cpSync(gameSrc, gameOut, { recursive: true });
  cpSync(shotsSrc, shotsOut, { recursive: true });

  // Screenshot names are part of the entry: refuse anything unexpected
  // instead of silently handing in a broken set.
  const shots = readdirSync(shotsOut).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`expected 3 or 4 screenshots, found ${shots.length}`);
  }
  for (const name of shots) {
    if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('-')) {
      throw new Error(`bad screenshot name: ${name}`);
    }
  }

  const dossier = buildDossier(outDir, CAPS);
  if (dossier.length > 1572864) {
    throw new Error(`dossier.json too large: ${dossier.length} bytes (cap 1572864)`);
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const dossierPath = join(outDir, 'dossier.json');
  if (!existsSync(dossierPath) || statSync(dossierPath).size === 0) {
    throw new Error('dossier.json was not written or is empty');
  }

  // Final sanity pass on what we just wrote: the entry must be complete.
  const gameFiles = readdirSync(gameOut, { recursive: true });
  if (!gameFiles.includes('index.html')) {
    throw new Error('output game/ is missing index.html');
  }
  console.log(`wrote ${shots.length} screenshots and dossier.json to ${outDir}`);
}

main();
