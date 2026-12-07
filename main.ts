// Starlight Drift hand-in (Node 22, standard library only).
//
// This repo's game is the static files under game/ (game/index.html plus its
// ES modules, no library and no network request). This program hands it in:
// it copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: an entry over any of these is refused, so the checks
// below mirror the strictest of them before buildDossier runs.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Stop with a clear message on stderr and a non-zero exit. */
function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/** Every plain file under a directory, at any depth, in walk order. */
function listFiles(dir: string): string[] {
  const found: string[] = [];
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) found.push(path);
    }
  }
  return found;
}

/** Total bytes of a list of files. */
function totalBytes(files: string[]): number {
  return files.reduce((sum, file) => sum + statSync(file).size, 0);
}

/**
 * Copy one directory tree into the output directory and report what landed.
 * Fails instead of producing a partial hand-in when the source is missing.
 */
function copyTree(src: string, dest: string, label: string): { files: number; bytes: number } {
  if (!existsSync(src)) fail(`${label} is missing (expected ${src})`);
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
  const files = listFiles(dest);
  return { files: files.length, bytes: totalBytes(files) };
}

/** The page a browser opens must be there and non-empty. */
function checkGameEntry(gameDir: string): void {
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) fail('game/index.html is missing (the page a browser opens, at game/\'s root)');
  if (statSync(index).size === 0) fail('game/index.html is empty');
}

/**
 * Validate the screenshots before they are copied: at least one, at most
 * four, each a non-empty file under the per-shot cap. Returns the count and
 * total bytes of the shots that passed.
 */
function checkScreenshots(shotsDir: string): { files: number; bytes: number } {
  if (!existsSync(shotsDir)) fail('screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  const names = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (names.length === 0) fail('screenshots/ holds no image (the first by name is the cover)');
  if (names.length > caps.screenshots.max) {
    fail(`screenshots/ has ${names.length} files (max ${caps.screenshots.max}): ${names.join(', ')}`);
  }
  let bytes = 0;
  for (const name of names) {
    const path = join(shotsDir, name);
    const size = statSync(path).size;
    if (size === 0) fail(`screenshots/${name} is empty`);
    if (size > caps.screenshots.max_bytes) {
      fail(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
    }
    bytes += size;
  }
  return { files: names.length, bytes };
}

/** Build dossier.json from the handed-in output directory and confirm it landed. */
function writeDossier(): number {
  let dossier: string;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
    throw err;
  }
  const dossierPath = join(outDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const size = statSync(dossierPath).size;
  if (size === 0) fail('dossier.json was not written');
  return size;
}

function main(): void {
  checkGameEntry(join(root, 'game'));
  const shots = checkScreenshots(join(root, 'screenshots'));
  const game = copyTree(join(root, 'game'), join(outDir, 'game'), 'game/');
  copyTree(join(root, 'screenshots'), join(outDir, 'screenshots'), 'screenshots/');
  const dossierBytes = writeDossier();
  console.log(
    `hand-in ok: game/ ${game.files} files (${game.bytes} bytes), ` +
    `screenshots/ ${shots.files} files (${shots.bytes} bytes), ` +
    `dossier.json ${dossierBytes} bytes`,
  );
}

main();
