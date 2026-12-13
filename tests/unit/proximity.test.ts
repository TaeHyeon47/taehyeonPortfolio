import { describe, expect, it } from 'vitest';
import { ProximityTracker } from '../../src/game/proximity.ts';

const zones = [
  { contentId: 'a', x: 0, y: 0, w: 32, h: 32 },
  { contentId: 'b', x: 200, y: 0, w: 32, h: 32 },
];
const types = (events: { type: string }[]) => events.map((e) => e.type);

describe('ProximityTracker', () => {
  it('opens a zone after the dwell time, not on the first frame', () => {
    const t = new ProximityTracker(zones, { dwellMs: 150 });
    expect(t.update(16, 16, 0)).toEqual([]);
    expect(t.update(16, 16, 100)).toEqual([]);
    const ev = t.update(16, 16, 160);
    expect(ev).toEqual([{ type: 'open', zone: zones[0] }]);
    expect(t.open).toBe(zones[0]);
  });

  it('passing through quickly opens nothing', () => {
    const t = new ProximityTracker(zones, { dwellMs: 150 });
    t.update(16, 16, 0);
    t.update(100, 16, 50);
    expect(t.update(100, 16, 400)).toEqual([]);
  });

  it('closes only after leaving by more than leavePad (hysteresis)', () => {
    const t = new ProximityTracker(zones, { dwellMs: 0, leavePad: 24 });
    t.update(16, 16, 0);
    t.update(16, 16, 1);
    expect(t.update(50, 16, 2)).toEqual([]); // 18px outside: still open
    expect(types(t.update(60, 16, 3))).toEqual(['close']);
    expect(t.open).toBeUndefined();
  });

  it('a dismissed zone stays quiet until the player leaves it, then works again', () => {
    const t = new ProximityTracker(zones, { dwellMs: 0, leavePad: 24 });
    t.update(16, 16, 0);
    t.update(16, 16, 1);
    t.dismiss('a');
    expect(t.update(16, 16, 2)).toEqual([{ type: 'dismissed', zone: zones[0] }]);
    expect(t.update(16, 16, 500)).toEqual([]);
    expect(t.update(120, 16, 600)).toEqual([{ type: 'dismissed', zone: null }]); // left the zone
    t.update(16, 16, 700);
    expect(types(t.update(16, 16, 701))).toEqual(['open']);
  });

  it('force() opens immediately and clears a dismissal (menu travel / "다시 보기")', () => {
    const t = new ProximityTracker(zones, { dwellMs: 0 });
    t.dismiss('b');
    expect(t.force('b')).toBe(zones[1]);
    expect(t.open).toBe(zones[1]);
    expect(t.update(216, 16, 0)).toEqual([]); // already open: no duplicate event
  });

  it('moving straight from one zone to another closes the first and opens the second', () => {
    const near = [
      { contentId: 'a', x: 0, y: 0, w: 32, h: 32 },
      { contentId: 'b', x: 40, y: 0, w: 32, h: 32 },
    ];
    const t = new ProximityTracker(near, { dwellMs: 0, leavePad: 24 });
    t.update(16, 16, 0);
    t.update(16, 16, 1);
    t.update(56, 16, 2);
    const ev = t.update(56, 16, 3);
    expect(types(ev)).toEqual(['close', 'open']);
    expect(t.open).toBe(near[1]);
  });
});
