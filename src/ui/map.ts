// Minimap (bottom-left) and the big CRT-TV map (M), Peter Oravec style.
// Positions come from the game ('world:layout', 'player:move'); places from the content file.
import { places } from '../content/resume.ko.ts';
import type { PlaceId } from '../content/types.ts';
import { bus } from './bus.ts';
import { esc } from './render-resume.ts';
import { isVisited, visitedCount } from './visits.ts';

interface Layout {
  width: number;
  height: number;
  spots: { contentId: string; place: PlaceId; x: number; y: number }[];
}

let layout: Layout | undefined;
let player = { x: 0, y: 0 };

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(2)}%`;

/** Main spot of each place, in world pixels. */
const placePoints = () =>
  places
    .map((p) => ({ place: p, spot: layout?.spots.find((s) => s.contentId === p.main) }))
    .filter((p): p is { place: (typeof places)[number]; spot: Layout['spots'][number] } => !!p.spot);

export function initMap(opts: { onTravel: (place: PlaceId) => void; focusGame: () => void }): { open: () => void; toggle: () => void } {
  const dialog = document.querySelector<HTMLDialogElement>('#map')!;
  const screen = dialog.querySelector<HTMLElement>('.crt__map')!;
  const progress = dialog.querySelector<HTMLElement>('[data-map-progress]')!;
  const mini = document.querySelector<HTMLElement>('.hud-minimap')!;
  const miniLayer = mini.querySelector<HTMLElement>('.hud-minimap__marks')!;

  const render = () => {
    if (!layout) return;
    const L = layout;
    screen.querySelector('.crt__marks')!.innerHTML =
      placePoints()
        .map(
          ({ place, spot }) => `<button type="button" class="crt__mark${isVisited(place.id) ? ' is-visited' : ''}" data-place="${place.id}"
  style="left:${pct(spot.x, L.width)};top:${pct(spot.y, L.height)}" aria-label="${esc(place.name)} — ${esc(place.description)}${isVisited(place.id) ? ' (방문함)' : ''}">
  <span class="crt__dot" aria-hidden="true"></span><span class="crt__label">${esc(place.menuLabel)}</span></button>`,
        )
        .join('') +
      `<span class="crt__player" style="left:${pct(player.x, L.width)};top:${pct(player.y, L.height)}" aria-hidden="true"></span>`;
    const n = visitedCount();
    progress.textContent = `방문 ${n}/${places.length} · ${Math.round((n / places.length) * 100)}%`;
    miniLayer.innerHTML =
      placePoints()
        .map(
          ({ place, spot }) =>
            `<span class="hud-minimap__dot${isVisited(place.id) ? ' is-visited' : ''}" style="left:${pct(spot.x, L.width)};top:${pct(spot.y, L.height)}"></span>`,
        )
        .join('') + `<span class="hud-minimap__player" style="left:${pct(player.x, L.width)};top:${pct(player.y, L.height)}"></span>`;
  };

  const open = () => {
    render();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLElement>('.crt__mark')?.focus();
  };
  const close = () => dialog.open && dialog.close();
  const toggle = () => (dialog.open ? close() : open());

  dialog.addEventListener('close', () => opts.focusGame());
  dialog.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const mark = target.closest<HTMLElement>('[data-place]');
    if (mark) {
      close();
      opts.onTravel(mark.dataset.place as PlaceId);
    } else if (target === dialog || target.closest('[data-map-close]')) close();
  });
  mini.addEventListener('click', open);

  bus.on('world:layout', (l) => {
    layout = l;
    render();
  });
  bus.on('player:move', (p) => {
    player = p;
    const L = layout;
    if (!L) return;
    for (const el of document.querySelectorAll<HTMLElement>('.hud-minimap__player, .crt__player')) {
      el.style.left = pct(p.x, L.width);
      el.style.top = pct(p.y, L.height);
    }
  });
  bus.on('visited', render);
  return { open, toggle };
}
