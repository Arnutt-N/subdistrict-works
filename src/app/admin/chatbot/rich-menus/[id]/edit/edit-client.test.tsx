// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RichMenuItemDetail } from '@/app/admin/_lib/admin-api';
import { RichMenuEditClient } from './edit-client';

const getRichMenu = vi.fn();
const listMenuAliases = vi.fn();
const updateRichMenu = vi.fn();
const syncRichMenu = vi.fn();
const publishRichMenu = vi.fn();
vi.mock('@/app/admin/_lib/admin-api', () => ({
  adminApi: {
    getRichMenu: (...args: unknown[]) => getRichMenu(...args),
    listMenuAliases: (...args: unknown[]) => listMenuAliases(...args),
    listIntents: vi.fn().mockResolvedValue({ ok: true, data: { items: [] } }),
    listReplyObjects: vi.fn().mockResolvedValue({ ok: true, data: { items: [] } }),
    updateRichMenu: (...args: unknown[]) => updateRichMenu(...args),
    syncRichMenu: (...args: unknown[]) => syncRichMenu(...args),
    publishRichMenu: (...args: unknown[]) => publishRichMenu(...args),
    uploadRichMenuImage: vi.fn(),
  },
}));

function detail(over: Partial<RichMenuItemDetail> = {}): RichMenuItemDetail {
  return {
    id: 'm1',
    name: 'main-menu-v2',
    chatBarText: 'เปิด/ปิด เมนู',
    lineRichMenuId: 'richmenu-abc',
    status: 'active',
    displayMode: 'ALWAYS',
    syncStatus: 'synced',
    lastSyncError: null,
    imageUrl: null,
    displayStartAt: null,
    displayEndAt: null,
    createdAt: '2026-01-01T00:00:00Z',
    config: {
      size: { width: 2500, height: 1686 },
      areas: [
        {
          bounds: { x: 0, y: 0, width: 1250, height: 1686 },
          action: { type: 'uri', uri: 'https://example.com' },
        },
        {
          bounds: { x: 1250, y: 0, width: 1250, height: 1686 },
          action: { type: 'message', text: 'ติดต่อเจ้าหน้าที่' },
        },
      ],
    },
    ...over,
  };
}

vi.setConfig({ testTimeout: 30_000 });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  getRichMenu.mockReset();
  listMenuAliases.mockReset();
  getRichMenu.mockResolvedValue({ ok: true, data: detail() });
  listMenuAliases.mockResolvedValue({ ok: true, data: { items: [] } });
  updateRichMenu.mockResolvedValue({ ok: true, data: { ok: true } });
  syncRichMenu.mockResolvedValue({ ok: true, data: { ok: true } });
  publishRichMenu.mockResolvedValue({ ok: true, data: { ok: true } });
});

describe('RichMenuEditClient', () => {
  it('แก้ชื่อ/แถบแชทได้ + แสดง area actions และปุ่มบันทึก', async () => {
    render(<RichMenuEditClient menuId="m1" />);
    expect(await screen.findByText('main-menu-v2')).toBeInTheDocument();
    expect(screen.getByLabelText('ชื่อเมนู')).toHaveValue('main-menu-v2');
    expect(screen.getByLabelText('ข้อความแถบแชท')).toHaveValue('เปิด/ปิด เมนู');
    expect(screen.getByLabelText('ประเภทการทำงานพื้นที่ 1')).toBeInTheDocument();
    expect(screen.getByLabelText('ประเภทการทำงานพื้นที่ 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'บันทึกฉบับร่าง' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'บันทึกและซิงค์' })).toBeInTheDocument();
  });

  it('ไม่มีเมนูแสดงข้อความไทย', async () => {
    getRichMenu.mockResolvedValue({ ok: false, error: 'ไม่พบ rich menu', status: 404 });
    render(<RichMenuEditClient menuId="nope" />);
    expect(await screen.findByText('ไม่พบเมนูนี้')).toBeInTheDocument();
  });

  it('บันทึกและซิงค์: อัปเดต → ซิงค์ → ตั้งเป็นเมนูหลัก แล้วโหลดสถานะใหม่', async () => {
    const user = userEvent.setup();
    render(<RichMenuEditClient menuId="m1" />);
    const name = await screen.findByLabelText('ชื่อเมนู');
    await user.clear(name);
    await user.type(name, 'เมนูใหม่');
    await user.click(screen.getByRole('button', { name: 'บันทึกและซิงค์' }));

    await vi.waitFor(() => expect(getRichMenu).toHaveBeenCalledTimes(2));
    expect(updateRichMenu).toHaveBeenCalledWith(
      'm1',
      expect.objectContaining({ name: 'เมนูใหม่', displayMode: 'ALWAYS', displayStartAt: null }),
    );
    expect(syncRichMenu).toHaveBeenCalledWith('m1');
    expect(publishRichMenu).toHaveBeenCalledWith('m1');
  });

  it('ซิงค์พลาดหลังบันทึก: บอกว่าบันทึกแล้ว และสิ่งที่พิมพ์ไว้ยังอยู่', async () => {
    syncRichMenu.mockResolvedValue({ ok: false, error: 'LINE ไม่ตอบ', status: 502 });
    const user = userEvent.setup();
    render(<RichMenuEditClient menuId="m1" />);
    const name = await screen.findByLabelText('ชื่อเมนู');
    await user.type(name, ' แก้ไข');
    await user.click(screen.getByRole('button', { name: 'บันทึกและซิงค์' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('บันทึกแล้ว แต่ซิงค์ไม่สำเร็จ: LINE ไม่ตอบ');
    expect(screen.getByLabelText('ชื่อเมนู')).toHaveValue('main-menu-v2 แก้ไข');
    expect(publishRichMenu).not.toHaveBeenCalled();
  });

  it('แก้ไขได้ครบเหมือนหน้าสร้าง รวมถึงเลือกคำตอบที่มีอยู่', async () => {
    render(<RichMenuEditClient menuId="m1" />);
    expect(await screen.findByRole('combobox', { name: 'เลือกคำตอบที่มีอยู่ พื้นที่ 2' })).toBeInTheDocument();
    expect(screen.getByText('ซ้าย')).toBeInTheDocument();
    expect(screen.queryByText(/area|large|compact/i)).not.toBeInTheDocument();
  });
});
