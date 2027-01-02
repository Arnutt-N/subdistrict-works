'use client';

import { useRef } from 'react';
import { MessageSquarePlus } from 'lucide-react';
import { addUpdate } from '@/app/admin/actions/cases';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { Notice } from '@/components/admin/notice';
import { Button } from '@/components/ui/button';
import { Label, Textarea } from '@/components/ui/field';
import { PublicCheckbox } from './public-checkbox';
import { useCaseForm } from './use-case-form';

export function CaseProgressForm({ caseId }: { caseId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, handleSubmit } = useCaseForm(addUpdate, () => formRef.current?.reset());

  return (
    <AdminCard>
      <AdminCardTitle icon={<MessageSquarePlus className="h-4 w-4" aria-hidden="true" />}>
        เพิ่มความคืบหน้า
      </AdminCardTitle>
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
        <input type="hidden" name="caseId" value={caseId} />
        <div>
          <Label htmlFor="comment">ข้อความ</Label>
          <Textarea
            id="comment"
            name="comment"
            rows={3}
            maxLength={2000}
            placeholder="เช่น ลงพื้นที่ตรวจสอบแล้ว พบว่าต้องสั่งซื้อวัสดุเพิ่ม"
            required
          />
        </div>
        {/* § กลับทิศเป็น opt-in — เดิม checkbox นี้คือ "หมายเหตุภายใน" ที่ต้องติ๊กเอง
            แปลว่าค่าเริ่มต้นคือเผยแพร่สู่สาธารณะ ลืมติ๊กครั้งเดียวข้อความก็ไปโผล่
            บนหน้า /track ที่ใครมีเลขติดตามก็เปิดดูได้ และเรียกคืนไม่ได้ */}
        <PublicCheckbox
          id="comment-is-public"
          label="เผยแพร่ให้ประชาชนเห็น"
          ariaLabel="เผยแพร่ให้ประชาชนเห็นบนหน้าติดตามเรื่อง"
          hint="ถ้าไม่ติ๊ก เจ้าหน้าที่เห็นเท่านั้น ถ้าติ๊ก ทุกคนที่มีเลขติดตามจะอ่านข้อความนี้ได้ ห้ามระบุชื่อ เบอร์โทร หรือที่อยู่ของบุคคลอื่น"
        />
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        {state.success && <Notice tone="success">{state.success}</Notice>}
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? 'กำลังบันทึก...' : 'เพิ่มความคืบหน้า'}
        </Button>
      </form>
    </AdminCard>
  );
}
