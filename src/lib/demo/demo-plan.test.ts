import { describe, expect, it } from 'vitest';
import { normalizeTrackingCode } from '../case-tracking';
import { ALL_STATUSES, assertTransition } from '../cases/state-machine';
import { bangkokDateKey, isDailySnapshot } from '../cases/stats';
import { broadcastContentSchema } from '../line/broadcast-content-schema';
import { validateReplyPayload } from '../line/reply-object-validation';
import {
  DEMO_BROADCASTS, DEMO_CASE_TEMPLATES, DEMO_CHATS, DEMO_CITIZENS, DEMO_INTENTS, DEMO_REPLY_OBJECTS, DEMO_STAFF,
} from './demo-content';
import { buildDailyStats, buildDemoCases, buildDemoQueue, demoPhone } from './demo-plan';

const NOW = new Date('2027-01-04T05:00:00.000Z');
const VILLAGES = 13;
const cases = buildDemoCases(NOW, VILLAGES);

describe('buildDemoCases', () => {
  it('ให้ผลเดิมทุกครั้งเมื่อเวลาอ้างอิงเท่ากัน', () => {
    expect(buildDemoCases(NOW, VILLAGES)).toEqual(cases);
  });

  it('มีครบทุกสถานะให้โชว์ในเดโม', () => {
    expect(new Set(cases.map((c) => c.status))).toEqual(new Set(ALL_STATUSES));
  });

  it('ทุกเรื่องเปลี่ยนสถานะตามกติกาของระบบจริง เรียงเวลา และไม่เกินปัจจุบัน', () => {
    for (const plan of cases) {
      expect(plan.events[0]).toMatchObject({ from: null, to: 'pending' });
      expect(plan.events.at(-1)?.to).toBe(plan.status);
      plan.events.slice(1).forEach((event, i) => {
        expect(assertTransition(event.from!, event.to).ok).toBe(true);
        expect(event.at.getTime()).toBeGreaterThan(plan.events[i]!.at.getTime());
      });
      expect(plan.updatedAt.getTime()).toBeLessThanOrEqual(NOW.getTime());
    }
  });

  it('เลขติดตามไม่ซ้ำและค้นหาผ่านหน้าเว็บได้', () => {
    const codes = cases.map((c) => c.trackingCode);
    expect(new Set(codes).size).toBe(codes.length);
    for (const code of codes) expect(normalizeTrackingCode(code)).toBe(code);
  });

  it('วันปิดเรื่องและความพึงพอใจมีเฉพาะเรื่องที่ปิดแล้ว', () => {
    for (const plan of cases) {
      expect(plan.closedAt !== null).toBe(plan.status === 'closed');
      if (plan.feedback) expect(plan.status).toBe('closed');
    }
  });
});

describe('buildDailyStats', () => {
  const stats = buildDailyStats(cases, NOW);

  it('วันล่าสุดคือวันนี้ตามเวลาไทย และยอดรวมตรงกับเรื่องทั้งหมด', () => {
    const today = stats.at(-1)!;
    expect(today.date).toBe(bangkokDateKey(NOW));
    expect(today.metadata.totalCases).toBe(cases.length);
    expect(today.metadata.statusCounts).toMatchObject({
      closed: cases.filter((c) => c.status === 'closed').length,
      rejected: cases.filter((c) => c.status === 'rejected').length,
    });
  });

  it('แดชบอร์ดยอมรับทุกแถวเป็นข้อมูลรายวันรุ่นปัจจุบัน', () => {
    expect(stats.every((row) => isDailySnapshot(row.metadata))).toBe(true);
  });
});

describe('buildDemoQueue', () => {
  const queue = buildDemoQueue(NOW, VILLAGES);

  it('นัดเฉพาะวันจันทร์ถึงศุกร์ และไม่มีช่วงเวลาชนกันในหมวดเดียวกัน', () => {
    const keys = queue.map((q) => `${q.category}|${q.bookingDate}|${q.slot}`);
    expect(new Set(keys).size).toBe(keys.length);
    for (const q of queue) expect([1, 2, 3, 4, 5]).toContain(new Date(`${q.bookingDate}T00:00:00Z`).getUTCDay());
  });

  it('คิวในอดีตจบแล้ว คิววันนี้เป็นต้นไปยังเปิดอยู่', () => {
    const today = bangkokDateKey(NOW);
    for (const q of queue) {
      expect(q.bookingDate < today ? ['done', 'cancelled'] : ['booked', 'confirmed']).toContain(q.status);
    }
  });
});

describe('ข้อมูลแชทบอท', () => {
  it('เทมเพลตและประกาศผ่านด่านตรวจเดียวกับที่หลังบ้านใช้', () => {
    for (const { text } of DEMO_REPLY_OBJECTS) expect(validateReplyPayload('text', { text })).toBeNull();
    for (const { text } of DEMO_BROADCASTS) expect(broadcastContentSchema.safeParse({ type: 'text', text }).success).toBe(true);
  });

  it('ทุกหมวดคำตอบชี้ไปเทมเพลตที่มีอยู่จริง', () => {
    const ids = DEMO_REPLY_OBJECTS.map((o) => o.objectId);
    for (const intent of DEMO_INTENTS) expect(ids).toContain(intent.objectId);
  });

  it('ไม่มีประกาศที่รอส่ง เพราะ cron จะหยิบไปส่งจริง', () => {
    expect(DEMO_BROADCASTS.every((b) => b.status === 'sent' || b.status === 'draft')).toBe(true);
  });
});

describe('เนื้อหาเดโมต้องเป็นข้อมูลสมมติ', () => {
  it('อีเมลเจ้าหน้าที่ใช้โดเมนเดโม และเบอร์โทรอยู่ในช่วงสมมติ', () => {
    expect(DEMO_STAFF.every((s) => s.email.endsWith('@sw.demo'))).toBe(true);
    DEMO_CITIZENS.forEach((_, i) => expect(demoPhone(i)).toMatch(/^08000000\d{2}$/));
  });

  it('ไม่มีชื่อพื้นที่หรือเบอร์โทรอื่นปนในข้อความ', () => {
    const text = JSON.stringify([
      DEMO_CASE_TEMPLATES, DEMO_CHATS, DEMO_CITIZENS, DEMO_STAFF, DEMO_REPLY_OBJECTS, DEMO_INTENTS, DEMO_BROADCASTS,
    ]);
    expect(text).not.toMatch(/อบต\.|ตำบล|อำเภอ|จังหวัด|0\d{1,2}-?\d{3}-?\d{4}/);
  });
});
