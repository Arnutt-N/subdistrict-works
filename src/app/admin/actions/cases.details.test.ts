import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveCaseDetails } from './cases';
import { requireStaff } from '@/lib/auth/require-staff';
import { CASE_SUPERVISOR_ROLES } from '@/lib/auth/roles';
import { applyCaseUpdates } from '@/lib/cases/operations';
import { getDb } from '@/lib/db';
import { notifyUrgentCase } from '@/lib/notify';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
}));

vi.mock('@/lib/auth/require-staff', () => ({
  requireStaff: vi.fn(),
}));

vi.mock('@/lib/cases/operations', () => ({
  applyCaseUpdate: vi.fn(),
  applyCaseUpdates: vi.fn(),
}));

vi.mock('@/lib/db', () => ({
  getDb: vi.fn(),
}));

vi.mock('@/lib/notify', () => ({
  notifyUrgentCase: vi.fn().mockResolvedValue([]),
}));

const CASE_ID = 'case-123';

function form(fields: Record<string, string>): FormData {
  const fd = new FormData();
  fd.set('caseId', CASE_ID);
  for (const [key, value] of Object.entries(fields)) fd.set(key, value);
  return fd;
}

function mockCaseLookup() {
  const query = {
    from: () => query,
    leftJoin: () => query,
    where: () => query,
    limit: async () => [
      {
        trackingCode: 'DEMO-691103001',
        title: 'เสาไฟฟ้าล้มขวางทาง',
        categoryName: 'ไฟฟ้าสาธารณะ',
        assignedToName: 'สมชาย ช่างไฟ',
      },
    ],
  };
  vi.mocked(getDb).mockResolvedValue({ select: () => query } as never);
}

describe('saveCaseDetails server action', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(requireStaff).mockResolvedValue({
      user: { id: 'staff-1', role: 'admin' },
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
    } as never);
    vi.mocked(applyCaseUpdates).mockResolvedValue({ ok: true });
  });

  it('คืน error เมื่อข้อมูลฟอร์มไม่ถูกต้อง และไม่เขียนอะไร', async () => {
    const result = await saveCaseDetails({ error: null }, form({ priority: 'invalid-priority' }));
    expect(result.error).toBeTruthy();
    expect(applyCaseUpdates).not.toHaveBeenCalled();
  });

  it('ไม่มีช่องที่แก้ ไม่เขียนอะไร', async () => {
    const result = await saveCaseDetails({ error: null }, form({}));
    expect(result.error).toBe('ยังไม่มีข้อมูลที่แก้ไข');
    expect(applyCaseUpdates).not.toHaveBeenCalled();
  });

  it('ส่งทุกช่องที่แก้ไปบันทึกในครั้งเดียว และช่องที่ไม่ได้ส่งไม่ถูกแตะ', async () => {
    const result = await saveCaseDetails(
      { error: null },
      form({ officerId: '__unassign__', departmentId: 'dept-2', budgetAmount: '15000', actionDetails: '' }),
    );
    expect(result).toEqual({ error: null, success: 'บันทึกข้อมูลเรียบร้อย' });
    expect(applyCaseUpdates).toHaveBeenCalledTimes(1);
    expect(applyCaseUpdates).toHaveBeenCalledWith(
      CASE_ID,
      [
        { kind: 'assignment', officerId: null },
        { kind: 'department', departmentId: 'dept-2' },
        { kind: 'budget_amount', budgetAmount: 15000 },
        { kind: 'action_details', actionDetails: null },
      ],
      expect.objectContaining({ userId: 'staff-1' }),
    );
  });

  it.each(['departmentId', 'budgetStatus', 'budgetAmount', 'actionDetails'])(
    'ส่งช่อง %s มาต้องผ่านด่าน supervisor แม้จะส่งมาคู่กับช่องทั่วไป',
    async (field) => {
      await saveCaseDetails({ error: null }, form({ priority: 'normal', [field]: '1' }));
      expect(requireStaff).toHaveBeenCalledWith(CASE_SUPERVISOR_ROLES);
    },
  );

  it('ช่องทั่วไป (ผู้รับผิดชอบ ความเร่งด่วน) ใช้สิทธิ์เจ้าหน้าที่ธรรมดา', async () => {
    await saveCaseDetails({ error: null }, form({ officerId: 'off-1', priority: 'normal' }));
    expect(requireStaff).toHaveBeenCalledTimes(1);
    expect(requireStaff).toHaveBeenCalledWith();
  });

  it.each(['-5', '12.5', 'หนึ่งพัน', '1234567890123'])('ยอดเงิน "%s" ไม่ผ่านการตรวจ', async (budgetAmount) => {
    const result = await saveCaseDetails({ error: null }, form({ budgetAmount }));
    expect(result.error).toContain('ยอดงบประมาณต้องเป็นตัวเลขบาท');
    expect(applyCaseUpdates).not.toHaveBeenCalled();
  });

  it('ส่งเหตุผลที่ถูกปฏิเสธกลับไปให้ผู้ใช้ และไม่แจ้งเรื่องด่วน', async () => {
    vi.mocked(applyCaseUpdates).mockResolvedValue({ ok: false, error: 'ไม่พบเรื่องที่ระบุ' });
    const result = await saveCaseDetails({ error: null }, form({ priority: 'urgent' }));
    expect(result.error).toBe('ไม่พบเรื่องที่ระบุ');
    expect(getDb).not.toHaveBeenCalled();
  });

  it('ปรับเป็น urgent สำเร็จ พร้อมเรียก notifyUrgentCase', async () => {
    mockCaseLookup();
    const result = await saveCaseDetails({ error: null }, form({ priority: 'urgent' }));
    expect(result.error).toBeNull();
    await vi.waitFor(() => {
      expect(notifyUrgentCase).toHaveBeenCalledWith({
        trackingCode: 'DEMO-691103001',
        title: 'เสาไฟฟ้าล้มขวางทาง',
        categoryName: 'ไฟฟ้าสาธารณะ',
        assignedToName: 'สมชาย ช่างไฟ',
      });
    });
  });

  it('ปรับเป็น normal สำเร็จ และไม่เรียก notifyUrgentCase', async () => {
    const result = await saveCaseDetails({ error: null }, form({ priority: 'normal' }));
    expect(result.error).toBeNull();
    expect(getDb).not.toHaveBeenCalled();
    expect(notifyUrgentCase).not.toHaveBeenCalled();
  });
});
