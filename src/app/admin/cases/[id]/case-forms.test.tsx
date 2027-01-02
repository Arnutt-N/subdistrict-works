// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, configure, render, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as caseActions from '@/app/admin/actions/cases';
import { CaseDetailsForm } from './case-details-form';
import { CaseProgressForm } from './case-progress-form';
import { CaseStatusForm } from './case-status-form';

vi.setConfig({ testTimeout: 30_000 });
// § ค่าเริ่มต้นรอแค่ 1 วินาที เครื่องที่รันหลายไฟล์พร้อมกันแสดงผลไม่ทัน เทสต์จึงล้มทั้งที่โค้ดถูก
configure({ asyncUtilTimeout: 10_000 });

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock('@/app/admin/actions/cases', () => ({
  changeStatus: vi.fn(),
  saveCaseDetails: vi.fn(),
  addUpdate: vi.fn(),
}));

const SAVED = { error: null, success: 'บันทึกข้อมูลเรียบร้อย' };

const detailProps = {
  caseId: 'case-test-1',
  status: 'received' as const,
  priority: 'normal' as const,
  budgetStatus: 'unspecified' as const,
  budgetAmount: 50000,
  actionDetails: 'เทพื้นคอนกรีตเรียบร้อยแล้ว',
  assignedTo: 'off-1',
  departmentId: 'dept-1',
  officers: [{ id: 'off-1', fullName: 'สมชาย ช่างไฟ', role: 'officer' as const }],
  departments: [
    { id: 'dept-1', name: 'ช่าง' },
    { id: 'dept-2', name: 'สำนักปลัด' },
  ],
  canSupervise: true,
};

const DETAILS_LABEL = 'รายละเอียดการดำเนินการ (ภายใน)';
const PUBLIC_LABEL = 'เผยแพร่ให้ประชาชนเห็นบนหน้าติดตามเรื่อง';

async function choose(user: UserEvent, field: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: field }));
  await user.click(await screen.findByRole('option', { name: option }));
}

/** ข้อมูลที่ฟอร์มส่งให้ action ครั้งล่าสุด */
function sentFields(action: unknown): Record<string, FormDataEntryValue> {
  const formData = vi.mocked(action as typeof caseActions.saveCaseDetails).mock.lastCall![1];
  return Object.fromEntries(formData.entries());
}

beforeEach(() => {
  window.HTMLElement.prototype.hasPointerCapture = vi.fn();
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
  vi.mocked(caseActions.changeStatus).mockResolvedValue(SAVED);
  vi.mocked(caseActions.saveCaseDetails).mockResolvedValue(SAVED);
  vi.mocked(caseActions.addUpdate).mockResolvedValue(SAVED);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('CaseDetailsForm — FLOW-01: สิทธิ์และการแสดงผลแบบอ่านอย่างเดียว', () => {
  it('supervisor เห็นช่องแก้ไขครบทุกช่อง และมีปุ่มบันทึกปุ่มเดียว', () => {
    render(<CaseDetailsForm {...detailProps} />);

    expect(screen.getByRole('combobox', { name: 'หน่วยงานรับผิดชอบ' })).toBeInTheDocument();
    expect(screen.getByLabelText('งบประมาณที่ใช้ (บาท)')).toHaveValue('50000');
    expect(screen.getAllByRole('button', { name: /บันทึก/ })).toHaveLength(1);
  });

  it('เจ้าหน้าที่ทั่วไปเห็นหน่วยงาน งบ และรายละเอียดแบบอ่านอย่างเดียว', () => {
    render(<CaseDetailsForm {...detailProps} canSupervise={false} />);

    expect(screen.queryByRole('combobox', { name: 'หน่วยงานรับผิดชอบ' })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.getByText('หน่วยงานรับผิดชอบ')).toBeInTheDocument();
    expect(screen.getByText('ช่าง')).toBeInTheDocument();
    expect(screen.getByText('50,000 บาท')).toBeInTheDocument();
    expect(screen.getByText('เทพื้นคอนกรีตเรียบร้อยแล้ว')).toBeInTheDocument();
    // ยังมอบหมายและปรับความเร่งด่วนได้
    expect(screen.getByRole('combobox', { name: 'เจ้าหน้าที่รับผิดชอบ' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'ความเร่งด่วน' })).toBeInTheDocument();
  });

  it('ยังไม่ระบุหน่วยงาน แสดง "(ไม่ระบุ)"', () => {
    render(<CaseDetailsForm {...detailProps} departmentId={null} canSupervise={false} />);
    expect(screen.getByText('(ไม่ระบุ)')).toBeInTheDocument();
  });
});

describe('CaseDetailsForm — บันทึกเฉพาะช่องที่แก้', () => {
  it('ยังไม่แก้อะไร ปุ่มบันทึกปิดอยู่', () => {
    render(<CaseDetailsForm {...detailProps} />);
    expect(screen.getByRole('button', { name: 'บันทึกข้อมูลเรื่อง' })).toBeDisabled();
  });

  it('แก้สองช่อง ส่งไปเฉพาะสองช่องนั้น แล้วดึงข้อมูลใหม่', async () => {
    const user = userEvent.setup();
    render(<CaseDetailsForm {...detailProps} />);

    await choose(user, 'หน่วยงานรับผิดชอบ', 'สำนักปลัด');
    await user.clear(screen.getByLabelText('งบประมาณที่ใช้ (บาท)'));
    expect(screen.getByText('แก้ไขไว้ 2 ช่อง ยังไม่ได้บันทึก')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'บันทึกข้อมูลเรื่อง' }));
    await waitFor(() => expect(caseActions.saveCaseDetails).toHaveBeenCalledTimes(1));
    expect(sentFields(caseActions.saveCaseDetails)).toEqual({
      caseId: 'case-test-1',
      departmentId: 'dept-2',
      budgetAmount: '',
    });
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(await screen.findByText('บันทึกข้อมูลเรียบร้อย')).toBeInTheDocument();
  });

  it('server ปฏิเสธ → แสดงเหตุผล และค่าที่แก้ไว้ยังอยู่ครบ', async () => {
    vi.mocked(caseActions.saveCaseDetails).mockResolvedValue({ error: 'ไม่พบเรื่องที่ระบุ' });
    const user = userEvent.setup();
    render(<CaseDetailsForm {...detailProps} />);

    await user.type(screen.getByLabelText(DETAILS_LABEL), ' และเก็บงานแล้ว');
    await user.click(screen.getByRole('button', { name: 'บันทึกข้อมูลเรื่อง' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('ไม่พบเรื่องที่ระบุ');
    expect(screen.getByLabelText(DETAILS_LABEL)).toHaveValue('เทพื้นคอนกรีตเรียบร้อยแล้ว และเก็บงานแล้ว');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('ยกเลิกการแก้ไขคืนค่าปัจจุบัน', async () => {
    const user = userEvent.setup();
    render(<CaseDetailsForm {...detailProps} />);

    await user.clear(screen.getByLabelText(DETAILS_LABEL));
    await user.click(screen.getByRole('button', { name: 'ยกเลิกการแก้ไข' }));
    expect(screen.getByLabelText(DETAILS_LABEL)).toHaveValue('เทพื้นคอนกรีตเรียบร้อยแล้ว');
  });

  it('ข้อมูลใหม่จาก server อัปเดตช่องที่ไม่ได้แตะ และไม่ล้างช่องที่กำลังแก้', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<CaseDetailsForm {...detailProps} />);
    await user.type(screen.getByLabelText(DETAILS_LABEL), ' ร่าง');

    rerender(<CaseDetailsForm {...detailProps} budgetAmount={99000} />);

    expect(screen.getByLabelText('งบประมาณที่ใช้ (บาท)')).toHaveValue('99000');
    expect(screen.getByLabelText(DETAILS_LABEL)).toHaveValue('เทพื้นคอนกรีตเรียบร้อยแล้ว ร่าง');
  });
});

describe('FLOW-04: ฟอร์มแต่ละใบเป็นอิสระต่อกัน', () => {
  it('ส่งความคืบหน้าสำเร็จ ล้างเฉพาะช่องความคืบหน้า ร่างในข้อมูลเรื่องยังอยู่', async () => {
    const user = userEvent.setup();
    render(
      <>
        <CaseDetailsForm {...detailProps} actionDetails={null} />
        <CaseProgressForm caseId="case-test-1" />
      </>,
    );
    const comment = screen.getByLabelText('ข้อความ');
    await user.type(comment, 'ลงพื้นที่แล้ว');
    await user.click(screen.getByLabelText(PUBLIC_LABEL));
    await user.type(screen.getByLabelText(DETAILS_LABEL), 'ร่างที่ยังไม่บันทึก');

    await user.click(screen.getByRole('button', { name: 'เพิ่มความคืบหน้า' }));

    await waitFor(() => expect(comment).toHaveValue(''));
    expect(sentFields(caseActions.addUpdate)).toMatchObject({ comment: 'ลงพื้นที่แล้ว', isPublic: 'true' });
    expect(screen.getByLabelText(PUBLIC_LABEL)).not.toBeChecked();
    expect(screen.getByLabelText(DETAILS_LABEL)).toHaveValue('ร่างที่ยังไม่บันทึก');
  });

  it('ส่งความคืบหน้าไม่สำเร็จ ข้อความที่พิมพ์ไว้ต้องไม่หาย และไม่เผยแพร่ถ้าไม่ได้ติ๊ก', async () => {
    vi.mocked(caseActions.addUpdate).mockResolvedValue({ error: 'บันทึกไม่สำเร็จ' });
    const user = userEvent.setup();
    render(<CaseProgressForm caseId="case-test-1" />);

    await user.type(screen.getByLabelText('ข้อความ'), 'ข้อความยาว');
    await user.click(screen.getByRole('button', { name: 'เพิ่มความคืบหน้า' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('บันทึกไม่สำเร็จ');
    expect(screen.getByLabelText('ข้อความ')).toHaveValue('ข้อความยาว');
    expect(sentFields(caseActions.addUpdate)).not.toHaveProperty('isPublic');
  });

  it('เปลี่ยนสถานะสำเร็จ หมายเหตุถูกล้าง', async () => {
    const user = userEvent.setup();
    render(<CaseStatusForm caseId="case-test-1" currentStatus="received" hasAssignee />);

    await choose(user, 'สถานะใหม่', 'ตรวจสอบ');
    const note = screen.getByLabelText('หมายเหตุ (ไม่จำเป็น)');
    await user.type(note, 'หมายเหตุส่งต่อช่าง');
    await user.click(screen.getByRole('button', { name: 'บันทึกสถานะ' }));

    await waitFor(() => expect(note).toHaveValue(''));
    expect(sentFields(caseActions.changeStatus)).toEqual({
      caseId: 'case-test-1',
      status: 'reviewing',
      comment: 'หมายเหตุส่งต่อช่าง',
      isPublic: 'true',
    });
  });
});

describe('FLOW-02: ความสอดคล้องระหว่างการมอบหมายกับสถานะ assigned', () => {
  it('เลือกสถานะ "มอบหมายแล้ว" แต่ยังไม่มีผู้รับผิดชอบ → เตือนและปิดปุ่ม', async () => {
    const user = userEvent.setup();
    render(<CaseStatusForm caseId="case-test-1" currentStatus="reviewing" hasAssignee={false} />);

    await choose(user, 'สถานะใหม่', 'มอบหมาย');

    expect(screen.getByRole('alert')).toHaveTextContent('ยังไม่ได้ระบุเจ้าหน้าที่รับผิดชอบ');
    expect(screen.getByRole('button', { name: 'บันทึกสถานะ' })).toBeDisabled();
  });

  it('สถานะเป็น "มอบหมายแล้ว" แต่เลือก "(ยังไม่มอบหมาย)" → เตือนและปิดปุ่ม', async () => {
    const user = userEvent.setup();
    render(<CaseDetailsForm {...detailProps} status="assigned" />);

    await choose(user, 'เจ้าหน้าที่รับผิดชอบ', '(ยังไม่มอบหมาย)');

    expect(screen.getByRole('alert')).toHaveTextContent('ไม่สามารถยกเลิกผู้รับผิดชอบ');
    expect(screen.getByRole('button', { name: 'บันทึกข้อมูลเรื่อง' })).toBeDisabled();
  });

  it('สถานะเป็น reviewing และยังไม่มีผู้รับผิดชอบ → บอกขั้นตอนการมอบหมาย', () => {
    render(<CaseDetailsForm {...detailProps} status="reviewing" assignedTo={null} />);
    expect(screen.getByText(/เมื่อบันทึกผู้รับผิดชอบแล้ว จึงจะเปลี่ยนสถานะเรื่อง/)).toBeInTheDocument();
  });
});
