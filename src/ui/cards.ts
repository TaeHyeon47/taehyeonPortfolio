// Detail cards in one <dialog>, in two modes:
//  - 'panel' (in game): non-modal side panel / bottom sheet opened by walking up to a spot. Focus stays on
//    the game so arrow keys keep moving the player; walking away closes it (Peter Oravec style).
//  - 'modal' (text resume, deep links): showModal() with focus trap, Esc and inert background.
// Deep links: #/c/<contentId or section>, e.g. #/c/career.nglis or #/c/skills.
import { allEntries } from '../content/resume.ko.ts';
import type { CardId } from '../content/types.ts';
import { bus } from './bus.ts';
import { attachContactForm } from './contact.ts';
import { renderCard } from './render-resume.ts';

export type CardMode = 'panel' | 'modal';
export type CloseReason = 'user' | 'auto';

const SECTIONS: CardId[] = ['about', 'career', 'projects', 'planning', 'skills', 'contact', 'credits', 'guide', 'site'];

export const cardToHash = (id: CardId): string => `#/c/${id.startsWith('entry:') ? id.slice(6) : id}`;

export function cardFromHash(hash: string): CardId | undefined {
  const m = /^#\/c\/([\w.-]+)$/.exec(hash);
  if (!m) return undefined;
  const key = m[1];
  if ((SECTIONS as string[]).includes(key)) return key as CardId;
  return allEntries.some((e) => e.id === key) ? (`entry:${key}` as CardId) : undefined;
}

let dialog: HTMLDialogElement;
let current: { id: CardId; mode: CardMode } | undefined;
let closeReason: CloseReason = 'user';
let returnFocus: HTMLElement | null = null;
/** Hash to restore when a card closes (e.g. '#/play' while the game is running). */
let baseHash = '';

export const setCardBaseHash = (hash: string): void => {
  baseHash = hash;
};

export function initCards(): void {
  dialog = document.querySelector<HTMLDialogElement>('#card')!;
  dialog.addEventListener('close', () => {
    const closed = current;
    current = undefined;
    dialog.classList.remove('card--panel');
    document.body.classList.remove('has-panel');
    if (location.hash.startsWith('#/c/')) history.replaceState(null, '', location.pathname + location.search + baseHash);
    if (closed?.mode === 'modal' || dialog.contains(document.activeElement)) returnFocus?.focus({ preventScroll: true });
    if (closed) bus.emit('card:closed', { id: closed.id, reason: closeReason });
    closeReason = 'user';
  });
  // modal: click on the backdrop closes
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && current?.mode === 'modal') dialog.close();
  });
  // non-modal dialogs don't close on Esc by themselves
  window.addEventListener('keydown', (e) => {
    const otherDialog = (e.target as Element | null)?.closest?.('dialog');
    if (otherDialog && otherDialog !== dialog) return; // e.g. the map: let it handle its own Esc
    if (e.code === 'Escape' && current?.mode === 'panel' && !e.defaultPrevented) {
      e.preventDefault();
      dialog.close();
    }
  });
  bus.on('card:open', ({ id, mode }) => openCard(id, mode));
  bus.on('card:close', () => closeCard('auto'));
  window.addEventListener('hashchange', () => {
    const id = cardFromHash(location.hash);
    if (id && id !== current?.id) openCard(id, 'modal');
  });
}

export function openCard(id: CardId, mode: CardMode = 'modal'): void {
  const card = renderCard(id);
  if (!card) return;
  if (dialog.open && current?.mode !== mode) closeCard('auto');
  if (!dialog.open) returnFocus = document.activeElement as HTMLElement | null;
  current = { id, mode };
  dialog.querySelector('#card-title')!.textContent = card.title;
  const body = dialog.querySelector<HTMLElement>('.card__body')!;
  body.innerHTML = card.html;
  body.scrollTop = 0;
  if (id === 'contact') attachContactForm(body);
  if (location.hash !== cardToHash(id)) history.replaceState(null, '', cardToHash(id));
  dialog.classList.toggle('card--panel', mode === 'panel');
  document.body.classList.toggle('has-panel', mode === 'panel');
  if (!dialog.open) {
    if (mode === 'modal') dialog.showModal();
    else {
      dialog.show();
      // show() moves focus into the dialog; give it back so the arrow keys keep walking
      if (returnFocus && !dialog.contains(returnFocus)) returnFocus.focus({ preventScroll: true });
    }
  }
  if (mode === 'modal') dialog.querySelector<HTMLElement>('.card__close')!.focus({ preventScroll: true });
  else {
    const live = document.getElementById('sr-live');
    if (live) live.textContent = `${card.title} 카드가 열렸습니다. Esc로 닫을 수 있습니다.`;
  }
  bus.emit('card:opened', { id, mode });
}

export function closeCard(reason: CloseReason = 'user'): void {
  if (!dialog?.open) return;
  closeReason = reason;
  dialog.close();
}

export const isCardOpen = (): boolean => dialog?.open ?? false;
export const isModalCardOpen = (): boolean => (dialog?.open ?? false) && current?.mode === 'modal';
export const currentCard = (): CardId | undefined => current?.id;

/** Opens the card named in the current URL hash, if any. */
export function openCardFromLocation(): void {
  const id = cardFromHash(location.hash);
  if (id) openCard(id, 'modal');
}
