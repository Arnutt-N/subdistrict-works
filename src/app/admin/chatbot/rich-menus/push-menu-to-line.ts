import { adminApi } from '@/app/admin/_lib/admin-api';
import { fitRichMenuImage, RICH_MENU_FIT_GUIDANCE } from './rich-menu-image';

/** ย่อรูปให้พอดีแล้วอัปโหลด — คืนข้อความปัญหา หรือ null เมื่อสำเร็จ */
export async function uploadMenuImage(menuId: string, file: File): Promise<string | null> {
  try {
    const fitted = await fitRichMenuImage(file);
    if (!fitted.fits) return RICH_MENU_FIT_GUIDANCE;
    const uploadFile = fitted.converted
      ? new File([fitted.file], fitted.filename, { type: 'image/jpeg' })
      : fitted.file;
    const res = await adminApi.uploadRichMenuImage(menuId, uploadFile);
    return res.ok ? null : res.error;
  } catch (error) {
    return error instanceof Error ? error.message : 'รูปไม่พร้อมอัปโหลด';
  }
}

interface PushOptions {
  image: File | null;
  /** ตั้งเป็นเมนูหลักต่อเลยเมื่อซิงค์เสร็จ */
  publish: boolean;
}

/**
 * ส่งเมนูที่บันทึกแล้วขึ้น LINE: ซิงค์ → อัปรูป → ตั้งเป็นเมนูหลัก หยุดที่ขั้นแรกที่พลาด
 * § ลำดับสลับไม่ได้ — LINE แก้เมนูเดิมไม่ได้ การซิงค์คือสร้างใหม่ รูปที่อัปก่อนซิงค์จะหายไปกับเมนูเดิม
 */
export async function pushMenuToLine(menuId: string, { image, publish }: PushOptions): Promise<string | null> {
  const synced = await adminApi.syncRichMenu(menuId);
  if (!synced.ok) return `ซิงค์ไม่สำเร็จ: ${synced.error}`;

  const imageProblem = image ? await uploadMenuImage(menuId, image) : null;
  if (imageProblem) return `อัปรูปไม่สำเร็จ: ${imageProblem}`;

  if (!publish) return null;
  const published = await adminApi.publishRichMenu(menuId);
  return published.ok ? null : `ตั้งเป็นเมนูหลักไม่สำเร็จ: ${published.error}`;
}
