import { describe, expect, it } from 'vitest';
import { normalizeBroadcastContent } from './broadcast-content-schema';

describe('normalizeBroadcastContent', () => {
  it('คืน array เดิมเมื่อข้อมูลถูกรูปอยู่แล้ว', () => {
    const content = [{ type: 'text', text: 'ก' }, { type: 'text', text: 'ข' }];
    expect(normalizeBroadcastContent(content)).toEqual(content);
  });

  it('ห่อ object เดี่ยวเป็น array — แถวที่ seed รุ่นแรกเขียนไว้', () => {
    expect(normalizeBroadcastContent({ type: 'text', text: 'ก' })).toEqual([{ type: 'text', text: 'ก' }]);
  });

  it.each([null, undefined, 'ข้อความ', 42])('ค่าที่ไม่ใช่ข้อความ (%s) กลายเป็นรายการว่าง', (value) => {
    expect(normalizeBroadcastContent(value)).toEqual([]);
  });
});
