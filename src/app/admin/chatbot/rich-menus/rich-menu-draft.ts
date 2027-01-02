import type { RichMenuAreaInput, RichMenuItemDetail } from '@/app/admin/_lib/admin-api';
import { toRichMenuDisplayMode, type RichMenuDisplayMode } from '@/lib/contracts';
import { toLineAction, validateArea, type RichMenuArea, type RichMenuAreaAction } from './rich-menu-templates';

/** ค่าที่แก้ได้ในฟอร์มริชเมนู ใช้ร่วมกันทั้งหน้าสร้างและหน้าแก้ไข */
export interface RichMenuDraft {
  name: string;
  chatBarText: string;
  areas: RichMenuArea[];
  displayMode: RichMenuDisplayMode;
  displayStartAt: string | null;
  displayEndAt: string | null;
}

const DEFAULT_CHAT_BAR_TEXT = 'เมนูหลัก';

export function newDraft(areas: RichMenuArea[]): RichMenuDraft {
  return {
    name: '',
    chatBarText: DEFAULT_CHAT_BAR_TEXT,
    areas,
    displayMode: 'ALWAYS',
    displayStartAt: null,
    displayEndAt: null,
  };
}

export function draftFromMenu(menu: RichMenuItemDetail): RichMenuDraft {
  return {
    name: menu.name,
    chatBarText: menu.chatBarText,
    displayMode: toRichMenuDisplayMode(menu.displayMode),
    displayStartAt: menu.displayStartAt,
    displayEndAt: menu.displayEndAt,
    areas: (menu.config?.areas ?? []).map(({ bounds, action }) => ({
      bounds,
      action: {
        type: (action.type as RichMenuAreaAction['type']) || 'uri',
        uri: action.uri ?? '',
        text: action.text ?? '',
        richMenuAliasId: action.richMenuAliasId ?? '',
      },
    })),
  };
}

/** ปัญหาแรกที่ต้องแก้ก่อนบันทึก หรือ null ถ้าบันทึกได้ */
export function validateDraft(draft: RichMenuDraft): string | null {
  if (!draft.name.trim()) return 'กรุณากรอกชื่อเมนู';
  for (const [index, area] of draft.areas.entries()) {
    const problem = validateArea(area.action);
    if (problem) return `พื้นที่ ${index + 1}: ${problem}`;
  }
  if (draft.displayMode !== 'SCHEDULED') return null;
  if (!draft.displayStartAt || !draft.displayEndAt) {
    return 'โหมด "ตามช่วงเวลา" ต้องระบุวันเวลาเริ่มต้นและสิ้นสุด';
  }
  if (new Date(draft.displayEndAt) <= new Date(draft.displayStartAt)) {
    return 'วันเวลาสิ้นสุดต้องอยู่หลังวันเวลาเริ่มต้น';
  }
  return null;
}

/** ค่าที่ส่งให้ API — ตัดช่องว่าง เติมข้อความแถบแชท และจัด action ตามรูปแบบของ LINE */
export function draftPayload(draft: RichMenuDraft): { name: string; chatBarText: string; areas: RichMenuAreaInput[] } {
  return {
    name: draft.name.trim(),
    chatBarText: draft.chatBarText.trim() || DEFAULT_CHAT_BAR_TEXT,
    areas: draft.areas.map(({ bounds, action }) => ({ bounds, action: toLineAction(action) })),
  };
}
