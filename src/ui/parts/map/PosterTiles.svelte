<!-- The Leonida poster, laid out in poster pixels from its WebP tiles (model/map.ts POSTER_TILES, scripts/poster-tiles.js):
     the parent places and scales this box. Pass `tiles` to load only those (a crop); each fades in as it decodes. -->
<script lang="ts">
  import {POSTER_HEIGHT, POSTER_TILES, POSTER_WIDTH, type PosterTile} from '../../../model/map.ts';

  const TILE_URLS = import.meta.glob<string>('../../poster-tiles/*.webp', {
    eager: true,
    query: '?no-inline',
    import: 'default',
  });
  function urlOf({column, row}: PosterTile) {
    const url = TILE_URLS[`../../poster-tiles/poster-${column}-${row}.webp`];
    if (!url) throw new Error(`poster tile ${column},${row} is missing: run npm run poster-tiles`);
    return url;
  }

  let {
    label,
    tiles = POSTER_TILES,
    onloaded,
  }: {
    label: string;
    tiles?: PosterTile[];
    /** every tile shown has decoded */
    onloaded?: () => void;
  } = $props();

  const shownTiles = $derived(tiles.map((tile) => ({tile, url: urlOf(tile)})));
  const loaded: Record<string, boolean> = $state({});
  function markLoaded(url: string) {
    if (loaded[url]) return;
    loaded[url] = true;
    if (shownTiles.every((shown) => loaded[shown.url])) onloaded?.();
  }
  // a tile already in the cache can finish before the handler is attached
  const watchTile = (url: string) => (image: HTMLImageElement) => {
    if (image.complete && image.naturalWidth) markLoaded(url);
  };
</script>

<div class="posterTiles" role="img" aria-label={label} style:width="{POSTER_WIDTH}px" style:height="{POSTER_HEIGHT}px">
  {#each shownTiles as { tile, url } (url)}
    <img
      class={[loaded[url] && 'loaded']}
      src={url}
      alt=""
      width={tile.width}
      height={tile.height}
      style:left="{tile.left}px"
      style:top="{tile.top}px"
      decoding="async"
      draggable="false"
      onload={() => markLoaded(url)}
      {@attach watchTile(url)}
    />
  {/each}
</div>

<style>
  .posterTiles {
    position: absolute;
    left: 0;
    top: 0;
    pointer-events: none;
  }
  img {
    position: absolute;
    max-width: none;
    opacity: 0;
    -webkit-user-drag: none;
    transition: opacity var(--duration-base) var(--ease-out);
  }
  img.loaded {
    opacity: 1;
  }
</style>
