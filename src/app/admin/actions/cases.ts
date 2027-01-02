'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import { requireStaff } from '@/lib/auth/require-staff';
import { CASE_SUPERVISOR_ROLES } from '@/lib/auth/roles';
import { notifyCitizenStatusChange } from '@/lib/cases/line-notify';
import { notifyUrgentCase } from '@/lib/notify';
import {
  applyCaseUpdate,
  applyCaseUpdates,
  type CaseActor,
  type CasePatch,
} from '@/lib/cases/operations';
import {
  SUPERVISOR_DETAIL_FIELDS,
  UNASSIGNED_VALUE,
  UNSET_VALUE,
} from '@/lib/cases/detail-fields';
import { getDb } from '@/lib/db';
import { firstOrUndefined } from '@/lib/db/query-helpers';
import { cases, caseUpdates, categories, users } from '@/lib/db/schema';
import { generateId } from '@/lib/id';
import { AUDIT_ACTIONS, logAudit } from '@/lib/audit';
import { deleteFile, isStorageConfigured, uploadFile } from '@/lib/storage';
import {
  MEDIA_MAX_SIZE_BYTES,
  MEDIA_SIZE_ERROR,
  MEDIA_TYPE_ERROR,
  sniffImageMime,
} from '@/lib/media-upload-rules';
import {
  appendResolutionPhoto,
  mergeResolutionPhotosIntoMetadata,
  parseResolutionPhotos,
  removeResolutionPhoto,
  type ResolutionPhoto,
  type ResolutionPhotoTag,
} from '@/lib/cases/resolution-photos';
import {
  changeStatusFormSchema,
  caseDetailsFormSchema,
  addUpdateFormSchema,
  validateFormData,
} from '@/lib/validation';

export interface CaseActionState {
  error: string | null;
  success?: string;
}

function toActor(auth: Awaited<ReturnType<typeof requireStaff>>): CaseActor {
  return {
    userId: auth.user.id,
    role: auth.user.role,
    ipAddress: auth.ipAddress,
    userAgent: auth.userAgent,
  };
}

export async function changeStatus(
  _prevState: CaseActionState,
  formData: FormData
): Promise<CaseActionState> {
  const auth = await requireStaff();
  const v = validateFormData(changeStatusFormSchema, formData);
  if (!v.success) return { error: v.error };
  const { caseId, status, comment, isPublic } = v.data;

  const result = await applyCaseUpdate(caseId, {
    kind: 'status',
    newStatus: status,
    comment,
    isPublic: isPublic === 'true',
  }, toActor(auth));

  if (!result.ok) return { error: result.error };

  const publicChange = isPublic === 'true';
  if (publicChange) {
    await notifyCitizenStatusChange(caseId, status);
  }

  revalidatePath(`/admin/cases/${caseId}`);
  revalidatePath('/admin');
  return { error: null, success: 'บันทึกข้อมูลเรียบร้อย' };
}

/** ช่องที่ส่งมาในฟอร์มข้อมูลเรื่อง → รายการ patch (ช่องที่ไม่ส่งมาไม่ถูกแตะ) */
function toDetailPatches({
  officerId,
  departmentId,
  priority,
  budgetStatus,
  budgetAmount,
  actionDetails,
}: z.infer<typeof caseDetailsFormSchema>): CasePatch[] {
  const patches: CasePatch[] = [];
  if (officerId !== undefined) {
    patches.push({ kind: 'assignment', officerId: officerId === UNASSIGNED_VALUE ? null : officerId });
  }
  if (departmentId !== undefined) {
    patches.push({ kind: 'department', departmentId: departmentId === UNSET_VALUE ? null : departmentId });
  }
  if (priority !== undefined) patches.push({ kind: 'priority', priority });
  if (budgetStatus !== undefined) patches.push({ kind: 'budget', budgetStatus });
  if (budgetAmount !== undefined) patches.push({ kind: 'budget_amount', budgetAmount });
  if (actionDetails !== undefined) patches.push({ kind: 'action_details', actionDetails });
  return patches;
}

/**
 * บันทึกข้อมูลเรื่อง (ผู้รับผิดชอบ หน่วยงาน ความเร่งด่วน งบประมาณ รายละเอียดการดำเนินการ) ด้วยปุ่มเดียว
 *
 * § สิทธิ์ตรวจจากช่องที่ส่งมาจริง ไม่ใช่จากหน้าจอ — หน่วยงาน/งบ/รายละเอียดจำกัด supervisor ขึ้นไป
 * เจ้าหน้าที่ทั่วไปที่ส่งช่องเหล่านี้มาเองจะถูกปฏิเสธทั้งคำขอ (requireStaff เขียน audit ให้)
 * และ applyCaseUpdates ตรวจซ้ำต่อช่องอีกชั้น
 */
export async function saveCaseDetails(
  _prevState: CaseActionState,
  formData: FormData
): Promise<CaseActionState> {
  const needsSupervisor = SUPERVISOR_DETAIL_FIELDS.some((field) => formData.has(field));
  const auth = await (needsSupervisor ? requireStaff(CASE_SUPERVISOR_ROLES) : requireStaff());
  const v = validateFormData(caseDetailsFormSchema, formData);
  if (!v.success) return { error: v.error };
  const { caseId, priority } = v.data;

  const patches = toDetailPatches(v.data);
  if (patches.length === 0) return { error: 'ยังไม่มีข้อมูลที่แก้ไข' };

  const result = await applyCaseUpdates(caseId, patches, toActor(auth));
  if (!result.ok) return { error: result.error };

  if (priority === 'urgent') void sendUrgentNotice(caseId);

  revalidatePath(`/admin/cases/${caseId}`);
  revalidatePath('/admin');
  return { error: null, success: 'บันทึกข้อมูลเรียบร้อย' };
}

/** แจ้งเจ้าหน้าที่ว่ามีเรื่องด่วน — พลาดแล้วแค่เขียน log การบันทึกเรื่องสำเร็จไปแล้ว */
async function sendUrgentNotice(caseId: string): Promise<void> {
  try {
    const db = await getDb();
    const row = await firstOrUndefined(
      db
        .select({
          trackingCode: cases.trackingCode,
          title: cases.title,
          categoryName: categories.name,
          assignedToName: users.fullName,
        })
        .from(cases)
        .leftJoin(categories, eq(cases.categoryId, categories.id))
        .leftJoin(users, eq(cases.assignedTo, users.id))
        .where(eq(cases.id, caseId))
        .limit(1),
    );
    if (row) await notifyUrgentCase({ ...row, trackingCode: row.trackingCode ?? caseId });
  } catch (err) {
    console.warn('[cases-action] urgent notice failed', err);
  }
}

export async function addUpdate(
  _prevState: CaseActionState,
  formData: FormData
): Promise<CaseActionState> {
  const auth = await requireStaff();
  const v = validateFormData(addUpdateFormSchema, formData);
  if (!v.success) return { error: v.error };
  const { caseId, comment, isPublic } = v.data;

  const result = await applyCaseUpdate(caseId, {
    kind: 'comment',
    comment,
    /**
     * § privacy by default — ต้อง opt-in ถึงจะเผยแพร่ ไม่ใช่ opt-out
     *
     * เดิมเขียน `isPublic !== 'false'` ซึ่งแปลว่า "เผยแพร่ไว้ก่อนเสมอ เว้นแต่จะสั่งไม่"
     * โน้ตความคืบหน้าเป็นข้อความอิสระที่เจ้าหน้าที่มักพิมพ์ข้อมูลติดต่อของผู้แจ้งหรือ
     * บุคคลที่สามลงไป (เช่น "โทรแจ้งคุณ... เบอร์ ...") ถ้าลืมติ๊ก "หมายเหตุภายใน"
     * ข้อความนั้นจะไปโผล่บนหน้า /track ที่ใครมีเลขติดตามก็เปิดดูได้ทันที
     *
     * การพลาดในทิศทาง "ไม่เผยแพร่" แก้ได้ด้วยการติ๊กเพิ่ม แต่การพลาดในทิศทาง
     * "เผยแพร่ไปแล้ว" แก้ไม่ได้ — จึงต้องให้ค่าเริ่มต้นอยู่ฝั่งที่ปลอดภัยกว่า
     */
    isPublic: isPublic === 'true',
  }, toActor(auth));

  if (!result.ok) return { error: result.error };

  revalidatePath(`/admin/cases/${caseId}`);
  return { error: null, success: 'บันทึกข้อมูลเรียบร้อย' };
}

/**
 * uploadResolutionPhotoAction — แนบภาพถ่ายผลการดำเนินงานของเจ้าหน้าที่ (ก่อนทำ / หลังทำ)
 *
 * § ความปลอดภัยและการทำงาน:
 * - ตรวจสอบสิทธิ์เจ้าหน้าที่ผ่าน requireStaff()
 * - ตรวจสอบความพร้อมของระบบ S3 Storage
 * - ตรวจสอบขนาดไม่เกินเพดาน Media ร่วม (4.5MB) และ Magic bytes จริง (JPEG, PNG, WebP)
 * - ดำเนินการผ่าน Database Transaction ร่วมกับ `SELECT ... FOR UPDATE` บนเคส
 *   เพื่อป้องกัน Lost Updates จากการแก้ไข metadata พร้อมกัน
 * - บันทึกประวัติใน caseUpdates (updateType: 'attachment', isPublic: true)
 * - บันทึก audit log (AUDIT_ACTIONS.MEDIA_UPLOAD)
 */
export async function uploadResolutionPhotoAction(
  _prevState: CaseActionState,
  formData: FormData,
): Promise<CaseActionState> {
  const auth = await requireStaff();

  if (!isStorageConfigured()) {
    return { error: 'ระบบจัดเก็บไฟล์ยังไม่เปิดใช้งานในขณะนี้' };
  }

  const caseIdRaw = formData.get('caseId');
  const tagRaw = formData.get('tag');
  const captionRaw = formData.get('caption');
  const file = formData.get('file');

  if (!caseIdRaw || typeof caseIdRaw !== 'string') {
    return { error: 'ไม่พบรหัสเรื่อง' };
  }
  const caseId = caseIdRaw;

  if (tagRaw !== 'before' && tagRaw !== 'after') {
    return { error: 'กรุณาระบุประเภทภาพถ่าย (ก่อนทำ หรือ หลังทำ)' };
  }
  const tag: ResolutionPhotoTag = tagRaw;

  if (!file || !(file instanceof File) || file.size === 0) {
    return { error: 'กรุณาเลือกไฟล์ภาพถ่าย' };
  }

  if (file.size > MEDIA_MAX_SIZE_BYTES) {
    return { error: MEDIA_SIZE_ERROR };
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MEDIA_MAX_SIZE_BYTES) {
    return { error: MEDIA_SIZE_ERROR };
  }

  const sniffed = sniffImageMime(buffer);
  if (!sniffed) {
    return { error: MEDIA_TYPE_ERROR };
  }

  const photoId = generateId();
  const key = `cases/resolutions/${caseId}/${photoId}.${sniffed.ext}`;

  try {
    await uploadFile(key, buffer, sniffed.mime);
  } catch (err) {
    console.error('[uploadResolutionPhotoAction] uploadFile failed:', err);
    return { error: 'อัปโหลดไฟล์ไปยังระบบจัดเก็บไม่สำเร็จ กรุณาลองใหม่' };
  }

  const caption = typeof captionRaw === 'string' && captionRaw.trim() ? captionRaw.trim() : undefined;
  const newPhoto: ResolutionPhoto = {
    id: photoId,
    key,
    url: null,
    tag,
    caption,
    size: file.size,
    type: sniffed.mime,
    uploadedAt: new Date().toISOString(),
    uploadedBy: auth.user.id,
  };

  const db = await getDb();
  try {
    await db.transaction(async (tx) => {
      const current = await firstOrUndefined(
        tx
          .select({
            id: cases.id,
            metadata: cases.metadata,
            title: cases.title,
          })
          .from(cases)
          .where(eq(cases.id, caseId))
          .limit(1)
          .for('update'),
      );

      if (!current) {
        throw new Error('ไม่พบเรื่องที่ระบุ');
      }

      const currentPhotos = parseResolutionPhotos(current.metadata);
      const updatedPhotos = appendResolutionPhoto(currentPhotos, newPhoto);
      const newMetadata = mergeResolutionPhotosIntoMetadata(current.metadata, updatedPhotos);

      await tx
        .update(cases)
        .set({
          metadata: newMetadata,
          updatedAt: new Date(),
        })
        .where(eq(cases.id, caseId));

      await tx.insert(caseUpdates).values({
        id: generateId(),
        caseId,
        userId: auth.user.id,
        updateType: 'attachment',
        comment: tag === 'before' ? 'แนบภาพก่อนดำเนินการ' : 'แนบภาพผลการดำเนินงาน (หลังทำ)',
        isPublic: true,
        attachments: [
          {
            id: photoId,
            key,
            tag,
            type: sniffed.mime,
            size: file.size,
            caption,
          },
        ],
      });

      await logAudit(
        {
          userId: auth.user.id,
          action: AUDIT_ACTIONS.MEDIA_UPLOAD,
          resource: 'cases',
          resourceId: caseId,
          ipAddress: auth.ipAddress,
          userAgent: auth.userAgent,
          metadata: {
            title: current.title,
            photoId,
            tag,
            key,
          },
        },
        tx,
      );
    });

    revalidatePath(`/admin/cases/${caseId}`);
    revalidatePath('/track');
    return { error: null, success: 'บันทึกภาพถ่ายผลการดำเนินงานเรียบร้อย' };
  } catch (err) {
    console.error('[uploadResolutionPhotoAction] db transaction failed:', err);
    try {
      await deleteFile(key);
    } catch {
      // ignore rollback cleanup failure
    }
    const isDomainError =
      err instanceof Error &&
      (err.message === 'ไม่พบเรื่องที่ระบุ' ||
        err.message === 'สามารถแนบภาพถ่ายผลการดำเนินงานได้เฉพาะเรื่องที่กำลังดำเนินการหรือเสร็จสิ้นแล้วเท่านั้น');
    return {
      error: isDomainError ? err.message : 'บันทึกข้อมูลไม่สำเร็จ กรุณาลองใหม่',
    };
  }
}

/**
 * deleteResolutionPhotoAction — ลบภาพถ่ายผลการดำเนินงานของเจ้าหน้าที่
 *
 * § ความปลอดภัย:
 * - ตรวจสอบ requireStaff()
 * - ลบข้อมูลในฐานข้อมูลด้วย transaction + FOR UPDATE
 * - ลบไฟล์ใน S3 Object Storage
 * - บันทึก audit log (AUDIT_ACTIONS.MEDIA_DELETE)
 */
export async function deleteResolutionPhotoAction(
  _prevState: CaseActionState,
  formData: FormData,
): Promise<CaseActionState> {
  const auth = await requireStaff();

  const caseIdRaw = formData.get('caseId');
  const photoIdRaw = formData.get('photoId');

  if (!caseIdRaw || typeof caseIdRaw !== 'string') {
    return { error: 'ไม่พบรหัสเรื่อง' };
  }
  const caseId = caseIdRaw;

  if (!photoIdRaw || typeof photoIdRaw !== 'string') {
    return { error: 'ไม่พบรหัสภาพถ่าย' };
  }
  const photoId = photoIdRaw;

  const db = await getDb();
  let keyToDelete: string | null = null;
  let removedTag: ResolutionPhotoTag = 'before';

  try {
    await db.transaction(async (tx) => {
      const current = await firstOrUndefined(
        tx
          .select({
            id: cases.id,
            metadata: cases.metadata,
            title: cases.title,
          })
          .from(cases)
          .where(eq(cases.id, caseId))
          .limit(1)
          .for('update'),
      );

      if (!current) {
        throw new Error('ไม่พบเรื่องที่ระบุ');
      }

      const currentPhotos = parseResolutionPhotos(current.metadata);
      const { updatedPhotos, removedPhoto } = removeResolutionPhoto(currentPhotos, photoId);

      if (!removedPhoto) {
        throw new Error('ไม่พบภาพถ่ายที่ต้องการลบ');
      }

      keyToDelete = removedPhoto.key;
      removedTag = removedPhoto.tag;

      const newMetadata = mergeResolutionPhotosIntoMetadata(current.metadata, updatedPhotos);

      await tx
        .update(cases)
        .set({
          metadata: newMetadata,
          updatedAt: new Date(),
        })
        .where(eq(cases.id, caseId));

      await tx.insert(caseUpdates).values({
        id: generateId(),
        caseId,
        userId: auth.user.id,
        updateType: 'attachment',
        comment: `ลบภาพถ่ายผลการดำเนินงาน (${removedTag === 'before' ? 'ก่อนทำ' : 'หลังทำ'})`,
        isPublic: true,
      });

      await logAudit(
        {
          userId: auth.user.id,
          action: AUDIT_ACTIONS.MEDIA_DELETE,
          resource: 'cases',
          resourceId: caseId,
          ipAddress: auth.ipAddress,
          userAgent: auth.userAgent,
          metadata: {
            title: current.title,
            photoId,
            key: keyToDelete,
          },
        },
        tx,
      );
    });

    if (keyToDelete && isStorageConfigured()) {
      try {
        await deleteFile(keyToDelete);
      } catch (err) {
        console.error('[deleteResolutionPhotoAction] deleteFile error:', err);
      }
    }

    revalidatePath(`/admin/cases/${caseId}`);
    revalidatePath('/track');
    return { error: null, success: 'ลบภาพถ่ายเรียบร้อย' };
  } catch (err) {
    console.error('[deleteResolutionPhotoAction] failed:', err);
    const isDomainError =
      err instanceof Error &&
      (err.message === 'ไม่พบเรื่องที่ระบุ' || err.message === 'ไม่พบภาพถ่ายที่ต้องการลบ');
    return {
      error: isDomainError ? err.message : 'ลบภาพถ่ายไม่สำเร็จ กรุณาลองใหม่',
    };
  }
}
