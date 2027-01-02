// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CitizensClient, type CitizenRow } from './citizens-client';

vi.setConfig({ testTimeout: 30_000 });

vi.mock('@/app/admin/actions/citizens', () => ({
  deleteCitizen: vi.fn(async () => ({ error: null, success: 'ลบแล้ว' })),
  setCitizenCid: vi.fn(async () => ({ error: null })),
  toggleCitizenActive: vi.fn(async () => ({ error: null, success: 'สำเร็จ' })),
  unlinkCitizenLine: vi.fn(async () => ({ error: null, success: 'ถอดแล้ว' })),
  updateCitizen: vi.fn(async () => ({ error: null })),
}));

import { deleteCitizen, toggleCitizenActive, unlinkCitizenLine } from '@/app/admin/actions/citizens';

function citizen(over: Partial<CitizenRow> = {}): CitizenRow {
  return {
    id: 'c1',
    email: 'c1@placeholder.local',
    fullName: 'ประชาชน ตัวอย่าง',
    phoneNumber: null,
    contactEmail: null,
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    lineLinks: [{ lineUserId: 'U1234567', displayName: 'ตัวอย่าง' }],
    caseCount: 0,
    ...over,
  };
}

afterEach(() => cleanup());
beforeEach(() => vi.clearAllMocks());

describe('CitizensClient กล่องยืนยัน', () => {
  it('กดลบ → กล่องเปิด แล้วยืนยันจึงส่งคำสั่ง', async () => {
    const user = userEvent.setup();
    render(<CitizensClient rows={[citizen()]} query="" />);

    await user.click(screen.getByRole('button', { name: 'ลบบัญชี ประชาชน ตัวอย่าง' }));
    const dialog = screen.getByRole('dialog', { name: 'ลบบัญชีประชาชน' });
    expect(deleteCitizen).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'ลบถาวร' }));
    await waitFor(() => expect(deleteCitizen).toHaveBeenCalledTimes(1));
  });

  it('กดถอดการผูก LINE → กล่องเปิด แล้วยืนยันจึงส่งคำสั่ง', async () => {
    const user = userEvent.setup();
    render(<CitizensClient rows={[citizen()]} query="" />);

    await user.click(screen.getByRole('button', { name: 'ถอดการผูก LINE ของ ประชาชน ตัวอย่าง' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'ถอดการผูก' }));
    await waitFor(() => expect(unlinkCitizenLine).toHaveBeenCalledTimes(1));
  });

  it('บัญชีที่มีเรื่องค้าง → บอกเหตุผล ไม่มีปุ่มลบถาวรให้กด', async () => {
    const user = userEvent.setup();
    render(<CitizensClient rows={[citizen({ caseCount: 3 })]} query="" />);

    await user.click(screen.getByRole('button', { name: 'ลบบัญชี ประชาชน ตัวอย่าง' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('3 เรื่อง');
    expect(within(dialog).queryByRole('button', { name: 'ลบถาวร' })).not.toBeInTheDocument();
  });

  it('ระงับบัญชีต้องยืนยันก่อน', async () => {
    const user = userEvent.setup();
    render(<CitizensClient rows={[citizen()]} query="" />);

    await user.click(screen.getByRole('button', { name: 'ระงับบัญชี ประชาชน ตัวอย่าง' }));
    expect(toggleCitizenActive).not.toHaveBeenCalled();

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'ระงับบัญชี' }));
    await waitFor(() => expect(toggleCitizenActive).toHaveBeenCalledTimes(1));
  });

  it('เปิดใช้งานบัญชีก็ยืนยันก่อน เหมือนหน้าจัดการผู้ใช้', async () => {
    const user = userEvent.setup();
    render(<CitizensClient rows={[citizen({ isActive: false })]} query="" />);

    await user.click(screen.getByRole('button', { name: 'เปิดใช้งานบัญชี ประชาชน ตัวอย่าง' }));
    expect(toggleCitizenActive).not.toHaveBeenCalled();

    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'เปิดใช้งาน' }));
    await waitFor(() => expect(toggleCitizenActive).toHaveBeenCalledTimes(1));
  });
});
