// Pixel-perfect sizing: the canvas renders at a low internal resolution with camera zoom 1,
// and CSS scales it by an integer factor (image-rendering: pixelated). Same idea as peteroravec.com v2.

export const TILE = 32;
export const FRAME = 64;
/** Target internal resolution the integer scale is derived from. */
export const BASE_WIDTH = 480;
export const BASE_HEIGHT = 400;

export interface ViewSize {
  scale: number;
  width: number;
  height: number;
}

/** Largest integer scale that keeps at least BASE_WIDTH×BASE_HEIGHT visible (min 1). */
export function computeView(viewportWidth: number, viewportHeight: number): ViewSize {
  const scale = Math.max(1, Math.floor(Math.min(viewportWidth / BASE_WIDTH, viewportHeight / BASE_HEIGHT)));
  return {
    scale,
    width: Math.max(1, Math.floor(viewportWidth / scale)),
    height: Math.max(1, Math.floor(viewportHeight / scale)),
  };
}

export const PLAYER_SPEED = 120; // px/s
/** Physics body (feet) inside the 64×64 LPC frame. */
export const PLAYER_BODY = { width: 20, height: 12, offsetX: 22, offsetY: 50 };
/** Distance from sprite centre to the centre of the feet body. */
export const FEET_OFFSET_Y = PLAYER_BODY.offsetY + PLAYER_BODY.height / 2 - FRAME / 2;

export const DEPTH = {
  ground: 0,
  decor: 1,
  buildings: 2,
  detail: 3,
  detail2: 4,
  player: 10,
  above: 20,
  labels: 30,
  prompt: 40,
  ui: 100,
} as const;

export const FONT = 'NeoDunggeunmo';
