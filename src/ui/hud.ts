// In-game HUD (Peter Oravec style): top menu that flies the player to each section, minimap + CRT map,
// bottom tools (fullscreen, map, "만든 방법", text resume), controls hint, "다시 보기" button.
import { places } from '../content/resume.ko.ts';
import type { PlaceId } from '../content/types.ts';
import { bus } from './bus.ts';
import { isModalCardOpen, openCard } from './cards.ts';
import { initMap } from './map.ts';
import { esc } from './render-resume.ts';
import { isVisited } from './visits.ts';

export function initHud(opts: { root: HTMLElement; canvasRoot: HTMLElement; isPlaying: () => boolean; onResume: () => void }): void {
  const { root, canvasRoot, isPlaying } = opts;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const menu = q<HTMLElement>('.hud-menu');
  const reopen = q<HTMLButtonElement>('.hud-reopen');
  const keysHint = q<HTMLElement>('.hud-keys');
  const fullscreen = q<HTMLButtonElement>('[data-tool="fullscreen"]');
  const focusGame = () => canvasRoot.focus({ preventScroll: true });

  const travel = (place: PlaceId) => {
    keysHint.classList.add('is-faded');
    bus.emit('travel', { place });
    focusGame();
  };
  const map = initMap({ onTravel: travel, focusGame });

  const renderMenu = () => {
    menu.innerHTML = places
      .map(
        (p) =>
          `<button type="button" class="hud-menu__btn${isVisited(p.id) ? ' is-visited' : ''}" data-place="${p.id}" title="${esc(p.name)} — ${esc(p.description)}">${esc(p.menuLabel)}</button>`,
      )
      .join('');
  };
  renderMenu();
  menu.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-place]');
    if (btn) travel(btn.dataset.place as PlaceId);
  });

  q('[data-tool="map"]').addEventListener('click', map.open);
  q('[data-tool="site"]').addEventListener('click', () => openCard('site', 'modal'));
  q('[data-tool="resume"]').addEventListener('click', (e) => {
    e.preventDefault();
    opts.onResume();
  });
  if (!document.fullscreenEnabled) fullscreen.hidden = true;
  fullscreen.addEventListener('click', () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => undefined);
    focusGame();
  });
  document.addEventListener('fullscreenchange', () => fullscreen.setAttribute('aria-pressed', String(!!document.fullscreenElement)));

  window.addEventListener('keydown', (e) => {
    if (!isPlaying() || isModalCardOpen() || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as HTMLElement).closest('input, textarea, select')) return;
    if (e.code === 'KeyM') {
      e.preventDefault();
      map.toggle();
    }
  });

  reopen.addEventListener('click', () => {
    bus.emit('reopen');
    focusGame();
  });
  bus.on('zone:dismissed', ({ contentId }) => (reopen.hidden = !contentId));
  bus.on('card:opened', () => (reopen.hidden = true));
  bus.on('visited', renderMenu);

  const hideHint = () => keysHint.classList.add('is-faded');
  bus.on('play:started', () => {
    keysHint.classList.remove('is-faded');
    window.setTimeout(hideHint, 12000);
    focusGame();
  });
  bus.on('player:first-move', hideHint);
}
