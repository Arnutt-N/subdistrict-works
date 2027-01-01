import { isBusinessDay } from '../../app/queue/slots';
import { OPEN_STATUSES, type CaseStatus } from '../cases/state-machine';
import { BANGKOK_DAY_VERSION, bangkokDateKey, shiftBangkokDateKey } from '../cases/stats';
import { QUEUE_SLOT_IDS, type QueueSlotId } from '../validation';
import { DEMO_CASE_TEMPLATES, DEMO_CITIZENS, DEMO_FEEDBACK, DEMO_QUEUE } from './demo-content';

/**
 * demo-plan — สร้างแผนข้อมูลเดโมแบบ deterministic (pure ไม่ต่อ DB)
 *
 * § วันเวลาทุกค่าคำนวณย้อนจาก `now` ที่ส่งเข้ามา เดโมจึงดูเป็นปัจจุบันเสมอไม่ว่า seed เมื่อไร
 * § ทุกเรื่องเดินตาม STATUS_PATHS ทีละขั้น — เทสต์ตรวจกับ assertTransition ของระบบจริง
 */

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CASE_COUNT = 260;
const HISTORY_DAYS = 180;
/** >1 = เรื่องกระจุกใกล้ปัจจุบันมากกว่าอดีต ให้กราฟช่วงล่าสุดไม่โล่ง */
const RECENCY_EXPONENT = 1.25;
/** กระจายวันแจ้งไม่ให้จำนวนต่อวันเท่ากันเป๊ะจนกราฟเป็นเส้นตรง */
const JITTER_DAYS = 4;
const SLA_DAYS = 30;
const STATS_DAYS = 60;
const TRACKING_BASE = 100_000_000;
/** ไม่มีตัวหารร่วมกับ 10^9 เลขที่วนรอบแล้วจึงไม่ซ้ำกัน */
const TRACKING_STEP = 7_919_331;
const TRACKING_SPACE = 1_000_000_000;

const STATUS_PATHS: Record<CaseStatus, readonly CaseStatus[]> = {
  pending: ['pending'],
  received: ['pending', 'received'],
  reviewing: ['pending', 'received', 'reviewing'],
  awaiting_budget: ['pending', 'received', 'reviewing', 'awaiting_budget'],
  assigned: ['pending', 'received', 'reviewing', 'assigned'],
  in_progress: ['pending', 'received', 'reviewing', 'assigned', 'in_progress'],
  done: ['pending', 'received', 'reviewing', 'assigned', 'in_progress', 'done'],
  closed: ['pending', 'received', 'reviewing', 'assigned', 'in_progress', 'done', 'closed'],
  rejected: ['pending', 'received', 'rejected'],
};

/** สัดส่วนสถานะตามอายุเรื่อง — เรื่องใหม่ยังเปิดอยู่ เรื่องเก่าปิดแล้ว */
const STATUS_BY_AGE: readonly { maxDays: number; statuses: readonly CaseStatus[] }[] = [
  { maxDays: 2, statuses: ['pending', 'received', 'pending'] },
  { maxDays: 8, statuses: ['received', 'reviewing', 'assigned', 'in_progress'] },
  { maxDays: 25, statuses: ['closed', 'in_progress', 'closed', 'awaiting_budget', 'closed', 'done', 'closed', 'assigned', 'closed'] },
  { maxDays: 60, statuses: ['closed', 'closed', 'closed', 'in_progress', 'closed', 'closed', 'closed', 'rejected', 'closed', 'closed', 'awaiting_budget'] },
  { maxDays: Infinity, statuses: ['closed', 'closed', 'closed', 'closed', 'closed', 'closed', 'rejected'] },
];

export interface DemoCaseEvent {
  from: CaseStatus | null;
  to: CaseStatus;
  at: Date;
}

export interface DemoCasePlan {
  trackingCode: string;
  templateIndex: number;
  citizenIndex: number;
  villageIndex: number;
  status: CaseStatus;
  createdAt: Date;
  updatedAt: Date;
  closedAt: Date | null;
  dueDate: Date | null;
  events: readonly DemoCaseEvent[];
  budgetStatus: 'unspecified' | 'has_budget' | 'awaiting_budget';
  budgetAmount: number | null;
  feedback: { rating: number; comment: string | null } | null;
}

/** เลือกแบบวนรอบ — ใช้แทน arr[i % n]! เพื่อให้ชนิดข้อมูลไม่เป็น undefined */
function pick<T>(items: readonly T[], index: number): T {
  const item = items[index % items.length];
  if (item === undefined) throw new Error('pick: รายการว่าง');
  return item;
}

function buildEvents(path: readonly CaseStatus[], createdAt: Date, now: Date, index: number): DemoCaseEvent[] {
  const available = (now.getTime() - createdAt.getTime()) * 0.9;
  const target = (3 + (index % 11)) * DAY;
  const duration = Math.min(target, available);
  const steps = Math.max(path.length - 1, 1);
  return path.map((to, step) => ({
    from: step === 0 ? null : pick(path, step - 1),
    to,
    at: new Date(createdAt.getTime() + (duration * step) / steps),
  }));
}

function trackingCodeFor(index: number): string {
  const value = (TRACKING_BASE + index * TRACKING_STEP) % TRACKING_SPACE;
  return `DEMO${String(value).padStart(9, '0')}`;
}

function budgetFor(status: CaseStatus, amount: number | undefined): Pick<DemoCasePlan, 'budgetStatus' | 'budgetAmount'> {
  if (status === 'awaiting_budget') return { budgetStatus: 'awaiting_budget', budgetAmount: null };
  const isFunded = amount !== undefined && ['in_progress', 'done', 'closed'].includes(status);
  return isFunded
    ? { budgetStatus: 'has_budget', budgetAmount: amount }
    : { budgetStatus: 'unspecified', budgetAmount: null };
}

export function buildDemoCases(now: Date, villageCount: number): DemoCasePlan[] {
  return Array.from({ length: CASE_COUNT }, (_, index) => {
    const jitter = (index * 37) % 11 % JITTER_DAYS;
    const ageDays = Math.floor(HISTORY_DAYS * (index / CASE_COUNT) ** RECENCY_EXPONENT) + jitter;
    const offsetMinutes = 20 + ((index * 53) % 480);
    const createdAt = new Date(now.getTime() - ageDays * DAY - offsetMinutes * MINUTE);
    const bucket = STATUS_BY_AGE.find((b) => ageDays <= b.maxDays) ?? pick(STATUS_BY_AGE, STATUS_BY_AGE.length - 1);
    const status = pick(bucket.statuses, index);
    const events = buildEvents(STATUS_PATHS[status], createdAt, now, index);
    const lastEventAt = pick(events, events.length - 1).at;
    const templateIndex = (index * 7) % DEMO_CASE_TEMPLATES.length;
    const isOpen = OPEN_STATUSES.includes(status);

    return {
      trackingCode: trackingCodeFor(index),
      templateIndex,
      citizenIndex: (index * 5) % DEMO_CITIZENS.length,
      villageIndex: (index * 3) % villageCount,
      status,
      createdAt,
      updatedAt: lastEventAt,
      closedAt: status === 'closed' ? lastEventAt : null,
      dueDate: isOpen && status !== 'pending' ? new Date(createdAt.getTime() + SLA_DAYS * DAY) : null,
      events,
      ...budgetFor(status, pick(DEMO_CASE_TEMPLATES, templateIndex).budget),
      feedback: status === 'closed' && index % 4 !== 0 ? pick(DEMO_FEEDBACK, index) : null,
    };
  });
}

function statusAt(plan: DemoCasePlan, time: number): CaseStatus | null {
  return plan.events.reduce<CaseStatus | null>((acc, e) => (e.at.getTime() <= time ? e.to : acc), null);
}

export interface DemoDailyStats {
  date: string;
  totalReceived: number;
  totalClosed: number;
  totalRejected: number;
  totalInProgress: number;
  avgResolutionDays: number | null;
  metadata: Record<string, unknown>;
}

/** สถิติรายวันย้อนหลัง รูปแบบเดียวกับที่ cron stats-refresh เขียน */
export function buildDailyStats(plans: readonly DemoCasePlan[], now: Date): DemoDailyStats[] {
  const today = bangkokDateKey(now);
  return Array.from({ length: STATS_DAYS + 1 }, (_, i) => {
    const date = shiftBangkokDateKey(today, i - STATS_DAYS);
    const dayEnd = Math.min(Date.parse(`${date}T23:59:59.999+07:00`), now.getTime());
    const statuses = plans.map((p) => statusAt(p, dayEnd)).filter((s): s is CaseStatus => s !== null);
    const count = (predicate: (s: CaseStatus) => boolean) => statuses.filter(predicate).length;
    const inProgress = count((s) => OPEN_STATUSES.includes(s));
    const rejected = count((s) => s === 'rejected');
    const resolutionDays = plans.flatMap((p) =>
      p.closedAt && p.closedAt.getTime() <= dayEnd
        ? [Math.floor((p.closedAt.getTime() - p.createdAt.getTime()) / DAY)]
        : [],
    );

    return {
      date,
      totalReceived: plans.filter((p) => bangkokDateKey(p.createdAt) === date).length,
      totalClosed: plans.filter((p) => p.closedAt && bangkokDateKey(p.closedAt) === date).length,
      totalRejected: rejected,
      totalInProgress: inProgress,
      avgResolutionDays: resolutionDays.length
        ? Math.round(resolutionDays.reduce((a, b) => a + b, 0) / resolutionDays.length)
        : null,
      metadata: {
        refreshedAt: new Date(dayEnd).toISOString(),
        totalCases: statuses.length,
        dayVersion: BANGKOK_DAY_VERSION,
        statusCounts: {
          received: count((s) => s === 'received'),
          closed: count((s) => s === 'closed'),
          rejected,
          inProgress,
        },
        demo: true,
      },
    };
  });
}

export interface DemoQueuePlan {
  fullName: string;
  phoneNumber: string;
  category: 'technician' | 'government';
  serviceType: string;
  note: string | null;
  villageIndex: number | null;
  bookingDate: string;
  slot: QueueSlotId;
  status: 'booked' | 'confirmed' | 'done' | 'cancelled';
}

export function demoPhone(index: number): string {
  return `08000000${String(index + 1).padStart(2, '0')}`;
}

/** คิวย้อนหลัง 2 สัปดาห์ (เสร็จ/ยกเลิก) และล่วงหน้า 2 สัปดาห์ เฉพาะวันราชการ */
export function buildDemoQueue(now: Date, villageCount: number): DemoQueuePlan[] {
  const today = bangkokDateKey(now);
  const dates = Array.from({ length: 29 }, (_, i) => shiftBangkokDateKey(today, i - 14)).filter(isBusinessDay);
  return dates.map((bookingDate, index) => {
    const service = pick(DEMO_QUEUE, index);
    const citizenIndex = (index * 7) % DEMO_CITIZENS.length;
    const pastStatus = index % 5 === 4 ? 'cancelled' : 'done';
    const upcomingStatus = index % 2 === 0 ? 'confirmed' : 'booked';
    return {
      fullName: pick(DEMO_CITIZENS, citizenIndex),
      phoneNumber: demoPhone(citizenIndex),
      ...service,
      villageIndex: service.category === 'technician' ? index % villageCount : null,
      bookingDate,
      slot: pick(QUEUE_SLOT_IDS, index),
      status: bookingDate < today ? pastStatus : upcomingStatus,
    };
  });
}
