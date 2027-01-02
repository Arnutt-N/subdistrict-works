import { describe, expect, it } from 'vitest';
import { axisTicks, labelIndices } from './chart-geometry';

describe('axisTicks', () => {
  it.each([
    [0, [0, 1]],
    [1, [0, 1]],
    [5, [0, 2, 4, 6]],
    [8, [0, 2, 4, 6, 8]],
    [37, [0, 10, 20, 30, 40]],
  ])('ค่าสูงสุด %i', (max, expected) => {
    expect(axisTicks(max)).toEqual(expected);
  });

  it('เพดานกราฟไม่ต่ำกว่าค่าจริง และเป็นจำนวนเต็มห่างเท่ากัน', () => {
    for (let max = 0; max <= 500; max += 1) {
      const ticks = axisTicks(max);
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(max);
      expect(new Set(ticks.slice(1).map((t, i) => t - ticks[i]!)).size).toBe(1);
    }
  });
});

describe('labelIndices', () => {
  it.each([7, 30, 90])('%i วัน: มีวันล่าสุดเสมอ ไม่เกินจำนวนที่กำหนด และห่างเท่ากัน', (count) => {
    for (const maxLabels of [2, 4, 7, 14]) {
      const indices = labelIndices(count, maxLabels);
      expect(indices.at(-1)).toBe(count - 1);
      expect(indices.length).toBeLessThanOrEqual(maxLabels);
      const gaps = new Set(indices.slice(1).map((v, i) => v - indices[i]!));
      expect(gaps.size).toBeLessThanOrEqual(1);
    }
  });

  it('ไม่มีข้อมูลหรือมีวันเดียวก็ไม่พัง', () => {
    expect(labelIndices(0, 7)).toEqual([]);
    expect(labelIndices(1, 7)).toEqual([0]);
  });
});
