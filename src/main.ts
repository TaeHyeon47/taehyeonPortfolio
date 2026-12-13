// Three views, Peter Oravec style:
//  landing — the live village (camera tour) behind a PLAY button; the text resume is one link away
//  play    — the player walks around; top menu / map fly to sections; cards open on approach
//  resume  — the prerendered text resume (also what crawlers and no-JS visitors get)
import './styles.css';
import { bus } from './ui/bus.ts';
import { cardFromHash, closeCard, initCards, openCardFromLocation, setCardBaseHash } from './ui/cards.ts';
import { initHud } from './ui/hud.ts';
import type { GameHandle } from './game/index.ts';

type View = 'landing' | 'play' | 'resume';

const PLAY_HASH = '#/play';
const RESUME_HASH = '#resume';
const body = document.body;
const gameEl = document.querySelector<HTMLElement>('#game')!;
const canvasRoot = document.querySelector<HTMLElement>('#game-canvas')!;
const landing = document.querySelector<HTMLElement>('.landing')!;
const resume = document.querySelector<HTMLElement>('#resume')!;
const playBtn = document.querySelector<HTMLButtonElement>('#play')!;
const progress = document.querySelector<HTMLElement>('#play-progress')!;

let view: View = 'landing';
let handle: GameHandle | undefined;
let loading: Promise<GameHandle> | undefined;
let ready = false;
let wantPlay = false;
let played = false;

function setView(v: View): void {
  view = v;
  body.classList.remove('view-landing', 'view-play', 'view-resume');
  body.classList.add(`view-${v}`);
  landing.inert = v !== 'landing';
  gameEl.inert = v === 'resume';
  setCardBaseHash(v === 'play' ? PLAY_HASH : v === 'resume' ? RESUME_HASH : '');
}

const loadGame = (): Promise<GameHandle> =>
  (loading ??= import('./game/index.ts').then((m) => m.startGame(canvasRoot)).then((h) => (handle = h)));

function startPlay(): void {
  wantPlay = true;
  if (location.hash !== PLAY_HASH && !cardFromHash(location.hash)) history.pushState(null, '', PLAY_HASH);
  if (!ready) {
    playBtn.disabled = true;
    progress.textContent = '마을을 불러오는 중…';
    void loadGame();
    return;
  }
  handle?.resume();
  if (!played) {
    played = true;
    handle?.play();
  }
  setView('play');
  canvasRoot.focus({ preventScroll: true });
}

function showResume(push = true): void {
  wantPlay = false;
  closeCard('auto');
  handle?.pause();
  setView('resume');
  if (push && location.hash !== RESUME_HASH) history.pushState(null, '', RESUME_HASH);
  window.scrollTo(0, 0);
  resume.focus({ preventScroll: true });
}

function showLanding(): void {
  wantPlay = false;
  closeCard('auto');
  handle?.resume();
  setView('landing');
  playBtn.focus({ preventScroll: true });
}

initCards();
initHud({ root: gameEl, canvasRoot, isPlaying: () => view === 'play', onResume: () => showResume() });

bus.on('load:progress', ({ value }) => {
  if (!ready) progress.textContent = `마을을 불러오는 중… ${Math.round(value * 100)}%`;
});
bus.on('game:ready', () => {
  ready = true;
  body.classList.add('is-game-ready');
  playBtn.disabled = false;
  progress.textContent = '';
  if (wantPlay) startPlay();
});

playBtn.addEventListener('click', startPlay);
landing.querySelector('.landing__resume')?.addEventListener('click', (e) => {
  e.preventDefault();
  showResume();
});
resume.querySelector('a[href="#/play"]')?.addEventListener('click', (e) => {
  e.preventDefault();
  if (played) startPlay();
  else {
    history.pushState(null, '', location.pathname + location.search);
    showLanding();
  }
});

window.addEventListener('hashchange', () => {
  if (location.hash === PLAY_HASH) startPlay();
  else if (location.hash === RESUME_HASH) showResume(false);
  else if (cardFromHash(location.hash)) {
    if (view === 'landing') setView('resume');
  } else if (view !== 'landing') showLanding();
});

// initial view from the URL
if (location.hash === RESUME_HASH) showResume(false);
else if (cardFromHash(location.hash)) {
  setView('resume');
  openCardFromLocation();
} else if (location.hash === PLAY_HASH) {
  setView('landing');
  startPlay();
} else setView('landing');

// Load the village right away (it is the landing background), unless the visitor asked to save data.
const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
if (!conn?.saveData) void loadGame();
else progress.textContent = 'PLAY를 누르면 마을을 불러옵니다.';
