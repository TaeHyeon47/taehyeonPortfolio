import { describe, expect, it } from 'vitest';
import { autotile, rectSampler, wangIdAt } from '../../tools/map/lib/wang.mjs';
import { cornersFromWangId } from '../../tools/map/lib/tsx.mjs';

describe('wangIdAt', () => {
  // A mixed-set rectangle whose border runs through tile centres (how LPC roofs are authored).
  const sample = rectSampler([{ x0: 1, x1: 5, y0: 1, y1: 5, color: 3 }]);
  it('top-left cell of a mixed region has right, bottom-right and bottom set', () => {
    expect(wangIdAt(sample, 0, 0, 'mixed').join(',')).toBe('0,0,3,3,3,0,0,0');
  });
  it('centre cell is fully coloured', () => {
    expect(wangIdAt(sample, 1, 1, 'mixed').join(',')).toBe('3,3,3,3,3,3,3,3');
  });
  it('corner sets ignore edge samples', () => {
    expect(wangIdAt(sample, 1, 1, 'corner').join(',')).toBe('0,3,0,3,0,3,0,3');
  });
});

describe('autotile', () => {
  const wangset = {
    type: 'corner',
    wangtiles: [
      { tileid: 10, wangid: '0,1,0,1,0,1,0,1' },
      { tileid: 11, wangid: '0,1,0,1,0,1,0,1' },
      { tileid: 20, wangid: '0,0,0,1,0,0,0,0' },
    ],
  };
  it('picks a matching tile and reports misses', () => {
    const { tiles, misses } = autotile({
      wangset,
      width: 2,
      height: 1,
      random: () => 0,
      sample: (sx) => (sx >= 2 ? 1 : 0),
    });
    expect(tiles[1]).toBe(10); // cell 1: all corners colour 1
    expect(misses).toEqual([{ cx: 0, cy: 0, wangid: '0,1,0,1,0,0,0,0' }]); // no tile for that pattern
  });
});

describe('cornersFromWangId', () => {
  it('returns [topLeft, topRight, bottomRight, bottomLeft]', () => {
    expect(cornersFromWangId('0,2,0,3,0,4,0,1')).toEqual([1, 2, 3, 4]);
  });
});
