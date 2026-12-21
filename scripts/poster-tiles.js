// The Leonida poster as the app ships it: brand/leonida-map.jpg (2805×3840, the master) cut into the WebP tiles of
// src/model/map.ts POSTER_TILES, written to src/ui/poster-tiles/ (Vite hashes them; public/sw.js precaches them with
// the build). A step's mini-map loads only the tiles its crop touches; the Map tab lays all of them out.
// Regenerate after changing the master or the grid: `npm run poster-tiles`, then commit the tiles. Needs cwebp
// (brew install webp).
import {execFileSync} from 'node:child_process';
import {mkdirSync, readdirSync, rmSync, statSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {POSTER_TILES} from '../src/model/map.ts';

const PROJECT_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const POSTER_MASTER_PATH = join(PROJECT_ROOT, 'brand/leonida-map.jpg');
const POSTER_TILES_DIRECTORY = join(PROJECT_ROOT, 'src/ui/poster-tiles');
/** the printed map's fine type stays crisp at 80; the whole set weighs about half the master JPEG */
const WEBP_QUALITY = 80;
const posterTileFileNameOf = ({column, row}) => `poster-${column}-${row}.webp`;

rmSync(POSTER_TILES_DIRECTORY, {recursive: true, force: true});
mkdirSync(POSTER_TILES_DIRECTORY, {recursive: true});
for (const tile of POSTER_TILES) {
  const crop = [tile.left, tile.top, tile.width, tile.height].map(String);
  const outputPath = join(POSTER_TILES_DIRECTORY, posterTileFileNameOf(tile));
  execFileSync('cwebp', [
    '-quiet',
    '-q',
    String(WEBP_QUALITY),
    '-m',
    '6',
    '-crop',
    ...crop,
    POSTER_MASTER_PATH,
    '-o',
    outputPath,
  ]);
}
const totalBytes = readdirSync(POSTER_TILES_DIRECTORY).reduce(
  (sum, fileName) => sum + statSync(join(POSTER_TILES_DIRECTORY, fileName)).size,
  0,
);
console.log(`${POSTER_TILES.length} poster tiles, ${Math.round(totalBytes / 1024)} KB, in ${POSTER_TILES_DIRECTORY}`);
