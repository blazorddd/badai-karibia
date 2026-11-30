// Badai Karibia: the entry program. It copies game/ and screenshots/ from
// this repository into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Node 22 standard library only,
// no network, deterministic: the same repository writes the same bytes.

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message: string): never {
  throw new Error('badai-karibia: ' + message);
}

function listFiles(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    const lst = lstatSync(full);
    if (lst.isSymbolicLink()) fail('game/ must hold plain files, found a symlink: ' + full);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...listFiles(full));
    else if (st.isFile()) out.push(full);
    else fail('not a plain file: ' + full);
  }
  return out;
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) fail('game/ is missing');
  if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
  const indexBytes = statSync(join(gameDir, 'index.html')).size;
  if (indexBytes > 1024 * 1024) fail('game/index.html is over 1 MiB');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) fail('screenshots/ is missing');

  const shots = readdirSync(shotsDir)
    .filter((n) => !n.startsWith('.'))
    .filter((n) => /\.(png|jpg|jpeg)$/i.test(n))
    .sort();
  if (shots.length < 3 || shots.length > 4) fail('screenshots/ must hold 3 or 4 images, found ' + shots.length);

  // The output is written fresh so a second run writes the same bytes.
  mkdirSync(outDir, { recursive: true });
  mkdirSync(join(outDir, 'game'), { recursive: true });
  mkdirSync(join(outDir, 'screenshots'), { recursive: true });

  // Copy game/ file by file in sorted order, then screenshots/ the same way.
  const gameFiles = listFiles(gameDir);
  for (const file of gameFiles) {
    const rel = file.slice(gameDir.length + 1);
    const dest = join(outDir, 'game', rel);
    mkdirSync(dirname(dest), { recursive: true });
    cpSync(file, dest);
  }
  for (const name of shots) {
    cpSync(join(shotsDir, name), join(outDir, 'screenshots', name));
  }

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(
    'badai-karibia: copied ' + gameFiles.length + ' game files and ' + shots.length +
    ' screenshots, dossier.json is ' + dossier.length + ' bytes',
  );
}

main();
