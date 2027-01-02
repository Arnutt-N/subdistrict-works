// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RICH_MENU_TEMPLATES,
  areaPosition,
  areaStyle,
  templateByKey,
  templatesByGroup,
  toLineAction,
  validateArea,
} from '../rich-menu-templates';
import { RichMenuBuilderClient } from './rich-menu-builder-client';

// § เทสต์ render RichMenuBuilderClient ใช้เวลาวัดจริง 1.8-2.6 วินาที (3 userEvent click + modal)
//   เกินค่าเริ่มต้น 5 วินาทีเมื่อรันในชุดเต็มที่มีภาระงานขนาน — ตั้งเพดานชัดแยกตามไฟล์
//   ตามรูปแบบ intake-test-timeouts ไม่ใช่เพิ่มแบบเงียบ ๆ
const RICH_MENU_BUILDER_TIMEOUT_MS = 20_000;

const listReplyObjects = vi.fn();
const listIntents = vi.fn();
const listMenuAliases = vi.fn();

const push = vi.fn();
const createRichMenu = vi.fn();
const syncRichMenu = vi.fn();
const uploadRichMenuImage = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/app/admin/_lib/admin-api', () => ({
  adminApi: {
    createRichMenu: (...args: unknown[]) => createRichMenu(...args),
    syncRichMenu: (...args: unknown[]) => syncRichMenu(...args),
    uploadRichMenuImage: (...args: unknown[]) => uploadRichMenuImage(...args),
    publishRichMenu: vi.fn().mockResolvedValue({ ok: true, data: { ok: true } }),
    listReplyObjects: (...args: unknown[]) => listReplyObjects(...args),
    listIntents: (...args: unknown[]) => listIntents(...args),
    listMenuAliases: (...args: unknown[]) => listMenuAliases(...args),
  },
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

beforeEach(() => {
  listReplyObjects.mockResolvedValue({ ok: true, data: { items: [] } });
  listIntents.mockResolvedValue({ ok: true, data: { items: [] } });
  listMenuAliases.mockResolvedValue({ ok: true, data: { items: [] } });
  createRichMenu.mockResolvedValue({ ok: true, data: { id: 'm1' } });
  syncRichMenu.mockResolvedValue({ ok: true, data: { ok: true } });
  uploadRichMenuImage.mockResolvedValue({ ok: true, data: { ok: true } });
  URL.createObjectURL = vi.fn(() => 'blob:menu');
  URL.revokeObjectURL = vi.fn();
});

describe('rich-menu-templates', () => {
  it('มี 11 เทมเพลต แยก Large 7 / Compact 4', () => {
    expect(RICH_MENU_TEMPLATES).toHaveLength(11);
    expect(templatesByGroup('Large')).toHaveLength(7);
    expect(templatesByGroup('Compact')).toHaveLength(4);
    expect(RICH_MENU_TEMPLATES[0]!.key).toBe('large-6');
    expect(RICH_MENU_TEMPLATES[0]!.areas).toHaveLength(6);
  });

  it('templateByKey คืน default เมื่อ key ผิด', () => {
    expect(templateByKey('ไม่มี')).toBe(RICH_MENU_TEMPLATES[0]);
  });

  it('validateArea ตรวจ uri ต้อง https และมี host ที่ถูกต้อง', () => {
    expect(validateArea({ type: 'uri', uri: '' })).toBeTruthy();
    expect(validateArea({ type: 'uri', uri: 'http://x' })).toBeTruthy();
    expect(validateArea({ type: 'uri', uri: 'https://' })).toBe('รูปแบบ URL ไม่ถูกต้อง');
    expect(validateArea({ type: 'uri', uri: 'https://x' })).toBeNull();
  });

  it('validateArea ตรวจ message ไม่ว่างไม่เกิน 300', () => {
    expect(validateArea({ type: 'message', text: '' })).toBeTruthy();
    expect(validateArea({ type: 'message', text: 'a'.repeat(301) })).toBeTruthy();
    expect(validateArea({ type: 'message', text: 'สวัสดี' })).toBeNull();
  });

  it('validateArea บล็อก placeholder LIFF_ID + บังคับ alias ของ richmenuswitch', () => {
    expect(validateArea({ type: 'uri', uri: 'https://liff.line.me/<LIFF_ID>/intake' })).toBe(
      'กรุณาแทน <LIFF_ID> ด้วยค่า LINE_LIFF_ID จริงก่อนบันทึก',
    );
    expect(validateArea({ type: 'richmenuswitch' })).toBe('ต้องเลือกนามแฝงปลายทาง');
    expect(validateArea({ type: 'richmenuswitch', richMenuAliasId: 'a' })).toBeNull();
    expect(toLineAction({ type: 'richmenuswitch', richMenuAliasId: 'a' })).toEqual({
      type: 'richmenuswitch',
      richMenuAliasId: 'a',
      data: 'richmenuswitch:a',
    });
  });

  it('areaPosition เรียกตำแหน่งเป็นคำไทย และไม่ซ้ำกันในเทมเพลตเดียวกัน', () => {
    const positions = (key: string) => {
      const { areas, size } = templateByKey(key);
      return areas.map((a) => areaPosition(a.bounds, size));
    };
    expect(positions('large-6')).toEqual(['บนซ้าย', 'บนกลาง', 'บนขวา', 'ล่างซ้าย', 'ล่างกลาง', 'ล่างขวา']);
    expect(positions('large-3-top')).toEqual(['บน', 'ล่างซ้าย', 'ล่างขวา']);
    expect(positions('large-1')).toEqual(['เต็มเมนู']);
    for (const { key, areas } of RICH_MENU_TEMPLATES) {
      expect(new Set(positions(key)).size, key).toBe(areas.length);
    }
  });

  it('areaStyle แปลง bounds เป็น percent', () => {
    const s = areaStyle({ x: 0, y: 0, width: 833, height: 843 }, { width: 2500, height: 1686 });
    expect(s.left).toBe('0%');
    expect(s.width).toContain('%');
  });
});

describe('RichMenuBuilderClient', () => {
  it('แสดงเทมเพลตเริ่มต้นและครบ 6 พื้นที่', { timeout: RICH_MENU_BUILDER_TIMEOUT_MS }, async () => {
    render(<RichMenuBuilderClient />);
    expect(await screen.findByText('6 ปุ่ม (3×2)')).toBeInTheDocument();
    expect(screen.getByLabelText('ประเภทการทำงานพื้นที่ 1')).toBeInTheDocument();
    expect(screen.getByLabelText('ประเภทการทำงานพื้นที่ 6')).toBeInTheDocument();
  });

  it('เปิด modal เลือกเทมเพลตและเปลี่ยนจำนวนพื้นที่', { timeout: RICH_MENU_BUILDER_TIMEOUT_MS }, async () => {
    const user = userEvent.setup();
    render(<RichMenuBuilderClient />);
    await user.click(screen.getByRole('button', { name: /เปลี่ยนเทมเพลต/ }));
    expect(await screen.findByText('เลือกเทมเพลต')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /4 ปุ่ม \(2×2\)/ }));
    await user.click(screen.getByRole('button', { name: 'ใช้เทมเพลตนี้' }));

    expect(screen.queryByLabelText('ประเภทการทำงานพื้นที่ 6')).not.toBeInTheDocument();
    expect(screen.getByLabelText('ประเภทการทำงานพื้นที่ 4')).toBeInTheDocument();
  });

  it('บล็อกเมื่อยังไม่กรอกชื่อเมนู', async () => {
    const user = userEvent.setup();
    render(<RichMenuBuilderClient />);
    await screen.findByText('6 ปุ่ม (3×2)');

    await user.click(screen.getByRole('button', { name: 'บันทึกฉบับร่าง' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('กรุณากรอกชื่อเมนู');
  });

  it('สร้างแล้วแต่ซิงค์ไม่ผ่าน ต้องพาไปหน้าแก้ไข ไม่ให้กดบันทึกซ้ำจนได้เมนูซ้ำ', { timeout: RICH_MENU_BUILDER_TIMEOUT_MS }, async () => {
    syncRichMenu.mockResolvedValue({ ok: false, error: 'LINE ไม่ตอบ', status: 502 });
    const user = userEvent.setup();
    render(<RichMenuBuilderClient />);
    await user.click(screen.getByRole('button', { name: /เปลี่ยนเทมเพลต/ }));
    await user.click(screen.getAllByRole('button', { name: '1 ปุ่ม (เต็ม)' })[0]!);
    await user.click(screen.getByRole('button', { name: 'ใช้เทมเพลตนี้' }));
    await user.type(screen.getByLabelText('ชื่อเมนู'), 'เมนูทดสอบ');
    await user.type(screen.getByLabelText('ลิงก์เว็บไซต์'), 'https://example.com');
    await user.upload(screen.getByLabelText('เลือกรูปเมนู'), new File(['x'], 'menu.png', { type: 'image/png' }));

    await user.click(screen.getByRole('button', { name: 'บันทึกและซิงค์' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('สร้างเมนูแล้ว แต่ซิงค์ไม่สำเร็จ: LINE ไม่ตอบ');
    expect(screen.getByRole('link', { name: 'ไปแก้ไขเมนูที่สร้างไว้' })).toHaveAttribute(
      'href',
      '/admin/chatbot/rich-menus/m1/edit',
    );
    expect(screen.queryByRole('button', { name: /^บันทึก/ })).not.toBeInTheDocument();
    expect(uploadRichMenuImage).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });
});
