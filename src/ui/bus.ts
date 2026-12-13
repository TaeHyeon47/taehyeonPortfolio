// Tiny typed event bus between the Phaser game and the DOM UI.
import type { CardId, PlaceId } from '../content/types.ts';

export interface BusEvents {
  /** Request to open a card (from the game, HUD or a deep link). */
  'card:open': { id: CardId; mode: 'panel' | 'modal' };
  /** Game → cards: the player walked away, close the panel. */
  'card:close': undefined;
  'card:opened': { id: CardId; mode: 'panel' | 'modal' };
  /** reason 'user' = ×/Esc (the spot stays quiet until the player leaves it), 'auto' = walked away. */
  'card:closed': { id: CardId; reason: 'user' | 'auto' };
  /** Game → HUD: player stands in a spot whose card was dismissed (offer "다시 보기"). */
  'zone:dismissed': { contentId: string | null };
  /** HUD → game: reopen the dismissed spot's card. */
  reopen: undefined;
  /** HUD/map → game: fly to a place. */
  travel: { place: PlaceId };
  /** Game → HUD: player position in world pixels (throttled), for the minimap. */
  'player:move': { x: number; y: number };
  /** A place counts as visited once something in it was opened. */
  visited: { place: PlaceId };
  /** Main → game: leave attract mode and start playing. */
  play: undefined;
  /** Game → HUD: the player took control (show HUD, hints). */
  'play:started': undefined;
  /** Game → HUD: first movement (hide the controls hint). */
  'player:first-move': undefined;
  'game:ready': undefined;
  /** Game → map UI: world size and spot positions (world pixels) for the minimap and the big map. */
  'world:layout': { width: number; height: number; spots: { contentId: string; place: PlaceId; x: number; y: number }[] };
  'load:progress': { value: number };
}

type Handler<K extends keyof BusEvents> = (detail: BusEvents[K]) => void;

class Bus {
  private target = new EventTarget();

  on<K extends keyof BusEvents>(type: K, handler: Handler<K>): () => void {
    const listener = (e: Event) => handler((e as CustomEvent<BusEvents[K]>).detail);
    this.target.addEventListener(type, listener);
    return () => this.target.removeEventListener(type, listener);
  }

  emit<K extends keyof BusEvents>(type: K, ...detail: BusEvents[K] extends undefined ? [] : [BusEvents[K]]): void {
    this.target.dispatchEvent(new CustomEvent(type, { detail: detail[0] }));
  }
}

export const bus = new Bus();
