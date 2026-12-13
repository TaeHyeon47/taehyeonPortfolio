// Walk-up-to-open logic (Peter Oravec style), kept free of Phaser so it can be unit tested.
//  - entering a zone and staying `dwellMs` opens it
//  - leaving it by more than `leavePad` px closes it (hysteresis: no flicker on the border)
//  - a zone the user dismissed (×/Esc) stays quiet until the player leaves it
import { contains, zoneAt, type Rect } from './tiled.ts';

export interface ProximityZone extends Rect {
  contentId: string;
}

export type ProximityEvent<Z extends ProximityZone> =
  { type: 'open'; zone: Z } | { type: 'close'; zone: Z } | { type: 'dismissed'; zone: Z | null };

export interface ProximityOptions {
  dwellMs: number;
  enterPad: number;
  leavePad: number;
}

const DEFAULTS: ProximityOptions = { dwellMs: 150, enterPad: 2, leavePad: 24 };

export class ProximityTracker<Z extends ProximityZone> {
  private readonly zones: Z[];
  private readonly opts: ProximityOptions;
  private candidate?: Z;
  private since = 0;
  private openZone?: Z;
  private suppressed = new Set<string>();
  private lastDismissed: Z | null = null;

  constructor(zones: Z[], opts: Partial<ProximityOptions> = {}) {
    this.zones = zones;
    this.opts = { ...DEFAULTS, ...opts };
  }

  get open(): Z | undefined {
    return this.openZone;
  }

  update(x: number, y: number, now: number): ProximityEvent<Z>[] {
    const events: ProximityEvent<Z>[] = [];
    const { leavePad, enterPad, dwellMs } = this.opts;

    if (this.openZone && !contains(this.openZone, x, y, leavePad)) {
      events.push({ type: 'close', zone: this.openZone });
      this.openZone = undefined;
    }
    for (const id of this.suppressed) {
      const z = this.zones.find((zone) => zone.contentId === id);
      if (!z || !contains(z, x, y, leavePad)) this.suppressed.delete(id);
    }

    const here = zoneAt(this.zones, x, y, enterPad);
    if (here && !this.suppressed.has(here.contentId) && here !== this.openZone) {
      if (this.candidate !== here) {
        this.candidate = here;
        this.since = now;
      } else if (now - this.since >= dwellMs) {
        if (this.openZone) events.push({ type: 'close', zone: this.openZone });
        this.openZone = here;
        this.candidate = undefined;
        events.push({ type: 'open', zone: here });
      }
    } else if (!here) {
      this.candidate = undefined;
    }

    const dismissedHere = here && this.suppressed.has(here.contentId) ? here : null;
    if (dismissedHere !== this.lastDismissed) {
      this.lastDismissed = dismissedHere;
      events.push({ type: 'dismissed', zone: dismissedHere });
    }
    return events;
  }

  /** The user closed the card: keep this zone quiet until the player leaves it. */
  dismiss(contentId: string): void {
    this.suppressed.add(contentId);
    if (this.openZone?.contentId === contentId) this.openZone = undefined;
  }

  /** Open a zone right away (menu travel, "다시 보기"), clearing any dismissal. */
  force(contentId: string): Z | undefined {
    const z = this.zones.find((zone) => zone.contentId === contentId);
    if (!z) return undefined;
    this.suppressed.delete(contentId);
    this.openZone = z;
    this.candidate = undefined;
    return z;
  }

  /** Forget the open zone without suppressing it (its card was replaced or closed elsewhere). */
  release(contentId: string): void {
    if (this.openZone?.contentId === contentId) this.openZone = undefined;
  }
}
