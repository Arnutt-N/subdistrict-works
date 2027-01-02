import type { updateTypeEnum } from '@/lib/db/schema';

export type CaseUpdateType = (typeof updateTypeEnum.enumValues)[number];

/** ชื่อไทยของรายการในไทม์ไลน์เรื่อง — Record ครบทุกค่า เพิ่มชนิดใน schema แล้วลืมที่นี่ typecheck จะล้ม */
export const CASE_UPDATE_TYPE_LABELS_TH: Record<CaseUpdateType, string> = {
  status_change: 'เปลี่ยนสถานะ',
  assignment: 'มอบหมาย',
  comment: 'บันทึก',
  attachment: 'แนบไฟล์',
  metadata_change: 'แก้ไขข้อมูล',
};
