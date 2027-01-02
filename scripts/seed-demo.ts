/**
 * seed-demo.ts — เติมข้อมูลสมมติทั้งระบบสำหรับเดโมสาธารณะ
 *
 *   npx tsx scripts/seed.ts                  # หน่วยงาน หมวดหมู่ และผู้ดูแลระบบ (ต้องรันก่อน)
 *   DEMO_SEED=yes npx tsx scripts/seed-demo.ts
 *
 * § ต้องตั้ง DEMO_SEED=yes เอง — กันการเผลอรันใส่ฐานข้อมูลที่ใช้งานจริง
 * § ทำงานใน transaction เดียว และข้ามทั้งหมดถ้าเคย seed แล้ว ไม่มีการลบหรือแก้ข้อมูลเดิม
 * § เจ้าหน้าที่เดโมไม่มีรหัสผ่าน จึงเข้าระบบไม่ได้ ใช้แสดงชื่อผู้รับผิดชอบเท่านั้น
 */
import { config } from 'dotenv';
import { eq } from 'drizzle-orm';
import { DEMO_VILLAGES } from '../src/app/queue/villages';
import { CONSENT_VERSION } from '../src/lib/consent';
import { closeDb, getDb, type Tx } from '../src/lib/db';
import { firstOrUndefined } from '../src/lib/db/query-helpers';
import {
  caseFeedback, cases, caseStatsDaily, caseUpdates, categories, chatBroadcasts, chatCannedResponses,
  chatConversations, chatCsatResponses, chatIntentKeywords, chatIntentResponses, chatIntents, chatMessages,
  chatReplyObjects, chatTags, consentRecords, departments, lineUsers, queueBookings, users,
} from '../src/lib/db/schema';
import {
  DEMO_AREA, DEMO_BROADCASTS, DEMO_CASE_TEMPLATES, DEMO_CHATS, DEMO_CITIZENS, DEMO_INTENTS, DEMO_REPLY_OBJECTS,
  DEMO_STAFF,
} from '../src/lib/demo/demo-content';
import { ensureDemoArea } from '../src/lib/demo/demo-area';
import { buildDailyStats, buildDemoCases, buildDemoQueue, demoPhone } from '../src/lib/demo/demo-plan';
import { generateId } from '../src/lib/id';
import { pseudonymizeLineId } from '../src/lib/line/identity';

config({ path: '.env.local', override: false });

const DEMO_METADATA = { demo: true } as const;
const MIN_KEY_LENGTH = 32;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function required<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`ไม่พบ ${what} — รัน scripts/seed.ts ก่อน`);
  return value;
}

async function seedPeople(tx: Tx, now: Date) {
  const departmentRows = await tx.select({ id: departments.id, slug: departments.slug }).from(departments);
  const departmentId = new Map(departmentRows.map((d) => [d.slug, d.id]));
  const staff = DEMO_STAFF.map((s) => ({
    id: generateId(), email: s.email, fullName: s.fullName, role: s.role,
    departmentId: required(departmentId.get(s.departmentSlug), `หน่วยงาน ${s.departmentSlug}`),
    metadata: DEMO_METADATA,
  }));
  const citizens = DEMO_CITIZENS.map((fullName, i) => ({
    id: generateId(), email: `demo-citizen-${i + 1}@placeholder.local`, fullName,
    role: 'citizen' as const, phoneNumber: demoPhone(i), metadata: DEMO_METADATA,
  }));
  await tx.insert(users).values([...staff, ...citizens]);
  await tx.insert(consentRecords).values(citizens.map((c) => ({
    id: generateId(), userId: c.id, consentType: 'data_collection', version: CONSENT_VERSION,
    isGranted: true, grantedAt: now, metadata: DEMO_METADATA,
  })));
  return { staff, citizens, departmentId };
}

type People = Awaited<ReturnType<typeof seedPeople>>;

async function seedCases(tx: Tx, now: Date, people: People, villageRows: { id: number; name: string }[]) {
  const categoryRows = await tx.select({ id: categories.id, slug: categories.slug }).from(categories);
  const categoryId = new Map(categoryRows.map((c) => [c.slug, c.id]));
  const plans = buildDemoCases(now, villageRows.length);

  const rows = plans.map((plan, i) => {
    const template = required(DEMO_CASE_TEMPLATES[plan.templateIndex], 'แม่แบบเรื่อง');
    const caseDepartment = required(people.departmentId.get(template.departmentSlug), template.departmentSlug);
    const team = people.staff.filter((s) => s.departmentId === caseDepartment && s.role === 'officer');
    const officer = required(team[i % team.length], `เจ้าหน้าที่ของ ${template.departmentSlug}`);
    const isAssigned = plan.events.some((e) => e.to === 'assigned');
    const village = required(villageRows[plan.villageIndex], 'หมู่บ้าน');
    return {
      officer, plan,
      values: {
        id: generateId(), createdAt: plan.createdAt, updatedAt: plan.updatedAt, status: plan.status,
        priority: template.urgent ? ('urgent' as const) : ('normal' as const),
        title: template.title, description: template.description, location: template.spot,
        provinceId: DEMO_AREA.province.id, districtId: DEMO_AREA.district.id,
        subDistrictId: DEMO_AREA.subDistrict.id, villageId: village.id, village: village.name,
        categoryId: required(categoryId.get(template.categorySlug), `หมวดหมู่ ${template.categorySlug}`),
        submittedBy: required(people.citizens[plan.citizenIndex], 'ผู้แจ้ง').id,
        assignedTo: isAssigned ? officer.id : null, departmentId: caseDepartment,
        dueDate: plan.dueDate, closedAt: plan.closedAt, trackingCode: plan.trackingCode,
        budgetStatus: plan.budgetStatus, budgetAmount: plan.budgetAmount, metadata: DEMO_METADATA,
      },
    };
  });

  await tx.insert(cases).values(rows.map((r) => r.values));
  await tx.insert(caseUpdates).values(rows.flatMap(({ plan, officer, values }) =>
    plan.events.filter((e) => e.from !== null).map((e) => ({
      id: generateId(), createdAt: e.at, caseId: values.id, userId: officer.id,
      updateType: 'status_change' as const, oldValue: e.from, newValue: e.to, isPublic: true,
    }))));
  await tx.insert(caseFeedback).values(rows.flatMap(({ plan, values }) =>
    plan.feedback && plan.closedAt
      ? [{ id: generateId(), caseId: values.id, createdAt: plan.closedAt, ...plan.feedback }]
      : []));
  await tx.insert(caseStatsDaily)
    .values(buildDailyStats(plans, now).map((row) => ({ id: generateId(), byDepartment: {}, byCategory: {}, ...row })))
    .onConflictDoNothing();
  return rows.length;
}

async function seedQueue(tx: Tx, now: Date): Promise<number> {
  const plans = buildDemoQueue(now, DEMO_VILLAGES.length);
  await tx.insert(queueBookings).values(plans.map(({ villageIndex, ...plan }) => ({
    id: generateId(), ...plan,
    villageId: villageIndex === null ? null : required(DEMO_VILLAGES[villageIndex], 'หมู่บ้าน').id,
  })));
  return plans.length;
}

async function seedChats(tx: Tx, now: Date, people: People): Promise<number> {
  const agent = required(people.staff.find((s) => s.role === 'officer'), 'เจ้าหน้าที่');
  for (const [index, chat] of DEMO_CHATS.entries()) {
    // § LINE user id สมมติ: U + เลขฐานสิบหก 32 หลักที่ขึ้นต้นด้วยศูนย์ ไม่ตรงกับบัญชีจริง
    const identity = pseudonymizeLineId(`U${(index + 1).toString(16).padStart(32, '0')}`);
    const startedAt = now.getTime() - (index * 5 + 1) * HOUR;
    const messageTime = (i: number) => new Date(startedAt + i * 2 * MINUTE);
    const lastIndex = chat.messages.length - 1;
    const [lastSender, lastText] = required(chat.messages[lastIndex], 'ข้อความ');
    const resolvedAt = chat.mode === 'resolved' ? messageTime(lastIndex + 1) : null;
    const conversationId = generateId();

    await tx.insert(lineUsers).values({
      id: generateId(), displayName: chat.displayName, lineUserIdHash: identity.hash, lineUserIdEnc: identity.enc,
      lineUserIdHashV: identity.v, lastMessageAt: messageTime(lastIndex), metadata: DEMO_METADATA,
    });
    await tx.insert(chatConversations).values({
      id: conversationId, createdAt: messageTime(0), updatedAt: messageTime(lastIndex),
      lineUserIdHash: identity.hash, mode: chat.mode,
      assignedAdminId: ['human_active', 'resolved'].includes(chat.mode) ? agent.id : null,
      unreadAdmin: chat.mode === 'waiting_handoff' ? 1 : 0,
      lastMessageText: lastText, lastMessageAt: messageTime(lastIndex), lastMessageSender: lastSender,
      resolvedAt, metadata: DEMO_METADATA,
    });
    await tx.insert(chatMessages).values(chat.messages.map(([sender, textContent], i) => ({
      id: generateId(), createdAt: messageTime(i), conversationId, sender, textContent,
      adminUserId: sender === 'admin' ? agent.id : null, metadata: DEMO_METADATA,
    })));
    if (chat.csat && resolvedAt) {
      await tx.insert(chatCsatResponses).values({ id: generateId(), conversationId, resolvedAt, score: chat.csat });
    }
  }

  await tx.insert(chatTags)
    .values(['ไฟฟ้า', 'ประปา', 'นัดหมาย'].map((name) => ({ id: generateId(), name })))
    .onConflictDoNothing();
  await tx.insert(chatCannedResponses).values([
    { title: 'ทักทาย', shortcut: 'hello', content: 'สวัสดีครับ มีอะไรให้ช่วยไหมครับ' },
    { title: 'ขอรายละเอียดสถานที่', shortcut: 'place', content: 'รบกวนแจ้งหมู่บ้านและจุดสังเกตเพิ่มเติมครับ' },
    { title: 'ปิดการสนทนา', shortcut: 'bye', content: 'ขอบคุณที่ติดต่อครับ หากมีเรื่องเพิ่มเติมทักได้ตลอดครับ' },
  ].map((row) => ({ id: generateId(), ...row }))).onConflictDoNothing();
  return DEMO_CHATS.length;
}

async function seedChatbot(tx: Tx, now: Date, people: People): Promise<number> {
  const createdBy = required(people.staff[0], 'เจ้าหน้าที่').id;
  const objects = DEMO_REPLY_OBJECTS.map(({ text, ...row }) => ({
    id: generateId(), ...row, objectType: 'text' as const, payload: { text }, createdBy,
  }));
  await tx.insert(chatReplyObjects).values(objects);

  for (const { name, description, keywords, objectId } of DEMO_INTENTS) {
    const intentId = generateId();
    const replyObject = required(objects.find((o) => o.objectId === objectId), `เทมเพลต ${objectId}`);
    await tx.insert(chatIntents).values({ id: intentId, name, description });
    await tx.insert(chatIntentKeywords).values(keywords.map((keyword) => ({ id: generateId(), intentId, keyword })));
    await tx.insert(chatIntentResponses).values({
      id: generateId(), intentId, replyType: 'reply_object', replyObjectId: replyObject.id,
    });
  }

  await tx.insert(chatBroadcasts).values(DEMO_BROADCASTS.map((b) => {
    const at = new Date(now.getTime() - b.daysAgo * 24 * HOUR);
    return {
      id: generateId(), createdAt: at, updatedAt: at, title: b.title, content: [{ type: 'text', text: b.text }],
      status: b.status, sentAt: b.status === 'sent' ? at : null, totalRecipients: b.recipients,
      successCount: b.recipients - b.failed, failedCount: b.failed, createdBy,
    };
  }));
  return DEMO_INTENTS.length;
}

async function main(): Promise<void> {
  if (process.env.DEMO_SEED !== 'yes') {
    throw new Error('ต้องตั้ง DEMO_SEED=yes เพื่อยืนยันว่าฐานข้อมูลนี้เป็นของเดโม');
  }
  if ((process.env.LINE_ID_HMAC_KEY ?? '').length < MIN_KEY_LENGTH) {
    throw new Error(`LINE_ID_HMAC_KEY ต้องยาวอย่างน้อย ${MIN_KEY_LENGTH} ตัวอักษร`);
  }

  const db = await getDb();
  const marker = required(DEMO_STAFF[0], 'เจ้าหน้าที่เดโม').email;
  const alreadySeeded = await firstOrUndefined(
    db.select({ id: users.id }).from(users).where(eq(users.email, marker)).limit(1),
  );
  if (alreadySeeded) {
    console.log('ข้าม: ฐานข้อมูลนี้มีข้อมูลเดโมแล้ว');
    return;
  }

  const now = new Date();
  const summary = await db.transaction(async (tx) => {
    const villageRows = await ensureDemoArea(tx);
    const people = await seedPeople(tx, now);
    return {
      villages: villageRows.length,
      people: people.staff.length + people.citizens.length,
      cases: await seedCases(tx, now, people, villageRows),
      queue: await seedQueue(tx, now),
      chats: await seedChats(tx, now, people),
      intents: await seedChatbot(tx, now, people),
    };
  });
  console.log('เติมข้อมูลเดโมเสร็จแล้ว', summary);
}

try {
  await main();
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDb();
}
