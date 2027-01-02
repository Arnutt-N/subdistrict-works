/**
 * ช่องของฟอร์ม "ข้อมูลเรื่อง" — ใช้ร่วมกันระหว่างฟอร์ม (client) กับ server action
 * § ไม่ import อะไรเลย จึงเข้า client bundle ได้โดยไม่ลากโค้ดฝั่ง server ไปด้วย
 */

/** ค่าทุกช่องเป็น string ตามที่ส่งผ่าน FormData */
export interface CaseDetailValues {
  officerId: string;
  departmentId: string;
  priority: string;
  budgetStatus: string;
  budgetAmount: string;
  actionDetails: string;
}

export type CaseDetailField = keyof CaseDetailValues;

/** ค่าแทน "ไม่มี" — ช่องที่ส่งค่านี้มาคือสั่งล้าง ต่างจากช่องที่ไม่ได้ส่งมา */
export const UNASSIGNED_VALUE = '__unassign__';
export const UNSET_VALUE = '__unset__';

/** ช่องที่ต้องเป็น supervisor ขึ้นไป — ต้องตรงกับ PATCH_PERMISSIONS ใน operations.ts */
export const SUPERVISOR_DETAIL_FIELDS: readonly CaseDetailField[] = [
  'departmentId',
  'budgetStatus',
  'budgetAmount',
  'actionDetails',
];

/** ตัดความต่างที่ server มองว่าเป็นค่าเดิมออก (ช่องว่างหัวท้าย เลขศูนย์นำหน้า) */
function normalize(field: CaseDetailField, value: string): string {
  const trimmed = value.trim();
  return field === 'budgetAmount' ? trimmed.replace(/^0+(?=\d)/, '') : trimmed;
}

/**
 * ช่องที่แก้แล้วต่างจากค่าปัจจุบันจริง
 *
 * § ส่งเฉพาะช่องเหล่านี้ ไม่ใช่ทั้งฟอร์ม — ถ้าส่งทุกช่อง ค่าเก่าที่ค้างอยู่ในหน้าจอจะทับ
 * สิ่งที่เจ้าหน้าที่คนอื่นเพิ่งแก้ในช่องที่เราไม่ได้แตะ
 */
export function changedDetailFields(
  current: CaseDetailValues,
  edits: Partial<CaseDetailValues>,
): Array<{ field: CaseDetailField; value: string }> {
  return (Object.keys(edits) as CaseDetailField[])
    .map((field) => ({ field, value: normalize(field, edits[field] ?? '') }))
    .filter(({ field, value }) => value !== normalize(field, current[field]));
}
