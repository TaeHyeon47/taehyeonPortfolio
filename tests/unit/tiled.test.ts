import { describe, expect, it } from 'vitest';
import { contains, props, readInteractZones, readPlaces, zoneAt } from '../../src/game/tiled.ts';

describe('props', () => {
  it('turns a Tiled property array into an object', () => {
    expect(
      props({
        properties: [
          { name: 'contentId', type: 'string', value: 'about' },
          { name: 'n', type: 'int', value: 3 },
        ],
      }),
    ).toEqual({
      contentId: 'about',
      n: 3,
    });
  });
  it('unwraps Tiled 1.12 list properties', () => {
    expect(
      props({
        properties: [
          {
            name: 'tags',
            type: 'list',
            value: [
              { type: 'string', value: 'a' },
              { type: 'string', value: 'b' },
            ],
          },
        ],
      }),
    ).toEqual({
      tags: ['a', 'b'],
    });
  });
  it('handles missing properties', () => {
    expect(props({})).toEqual({});
  });
});

describe('object readers', () => {
  const objects = [
    {
      type: 'Interact',
      name: 'career',
      x: 64,
      y: 96,
      width: 32,
      height: 32,
      properties: [
        { name: 'contentId', value: 'career' },
        { name: 'kind', value: 'door' },
        { name: 'hitX', value: 64 },
        { name: 'hitY', value: 32 },
        { name: 'hitW', value: 32 },
        { name: 'hitH', value: 64 },
      ],
    },
    { type: 'Interact', name: 'legacy', x: 0, y: 0, width: 32, height: 32, properties: [{ name: 'contentId', value: 'about' }] },
    {
      type: 'Place',
      name: 'lab',
      x: 0,
      y: 0,
      width: 320,
      height: 320,
      properties: [
        { name: 'placeId', value: 'lab' },
        { name: 'labelX', value: 160 },
        { name: 'labelY', value: 8 },
      ],
    },
    { type: 'Spawn', x: 1, y: 2 },
  ];

  it('reads interact zones with hit areas (defaulting to the zone)', () => {
    const zones = readInteractZones(objects);
    expect(zones).toHaveLength(2);
    expect(zones[0]).toMatchObject({ contentId: 'career', kind: 'door', x: 64, y: 96, w: 32, h: 32, hit: { x: 64, y: 32, w: 32, h: 64 } });
    expect(zones[1].hit).toEqual({ x: 0, y: 0, w: 32, h: 32 });
  });

  it('reads places', () => {
    expect(readPlaces(objects)).toEqual([{ id: 'lab', x: 0, y: 0, w: 320, h: 320, label: { x: 160, y: 8 } }]);
  });
});

describe('zoneAt', () => {
  const zones = [
    { x: 0, y: 0, w: 32, h: 32, id: 'a' },
    { x: 24, y: 0, w: 32, h: 32, id: 'b' },
  ];
  it('returns the zone containing the point', () => {
    expect(zoneAt(zones, 5, 5)?.id).toBe('a');
  });
  it('prefers the nearest centre when zones overlap', () => {
    expect(zoneAt(zones, 30, 16)?.id).toBe('b');
  });
  it('returns undefined outside every zone (with padding)', () => {
    expect(zoneAt(zones, 200, 200)).toBeUndefined();
    expect(contains(zones[0], 34, 10, 4)).toBe(true);
    expect(contains(zones[0], 40, 10, 4)).toBe(false);
  });
});
