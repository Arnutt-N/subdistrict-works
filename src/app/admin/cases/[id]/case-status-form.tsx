'use client';

import { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { changeStatus } from '@/app/admin/actions/cases';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { Notice } from '@/components/admin/notice';
import { Button } from '@/components/ui/button';
import { Label, Textarea } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import {
  ALL_STATUSES,
  STATUS_LABELS_TH,
  assertTransition,
  type CaseStatus,
} from '@/lib/cases/state-machine';
import { PublicCheckbox } from './public-checkbox';
import { useCaseForm } from './use-case-form';

interface CaseStatusFormProps {
  caseId: string;
  currentStatus: CaseStatus;
  hasAssignee: boolean;
}

function statusOptions(currentStatus: CaseStatus) {
  return ALL_STATUSES.map((status) => {
    const allowed = assertTransition(currentStatus, status).ok;
    const suffix = status === currentStatus ? ' (สถานะปัจจุบัน)' : ' (ยังเปลี่ยนไม่ได้)';
    return {
      value: status,
      label: `${STATUS_LABELS_TH[status]}${allowed ? '' : suffix}`,
      disabled: !allowed,
    };
  });
}

export function CaseStatusForm({ caseId, currentStatus, hasAssignee }: CaseStatusFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const { state, pending, handleSubmit } = useCaseForm(changeStatus, () => formRef.current?.reset());

  // § ผูก draft กับ currentStatus แทนการเรียก setState ใน useEffect (ผิดกฎ react-hooks/set-state-in-effect)
  // หลัง router.refresh() ได้ currentStatus ใหม่ selectedStatus จะเลื่อนตามทันทีตั้งแต่ render แรก
  // ไม่เกิด cascading render และผู้ใช้ไม่เห็นสถานะเก่า + ข้อความแดง "อยู่ในสถานะปิดแล้ว"
  const [draft, setDraft] = useState({ base: currentStatus, value: currentStatus });
  const selectedStatus = draft.base === currentStatus ? draft.value : currentStatus;
  const isChanged = selectedStatus !== currentStatus;
  const transitionCheck = assertTransition(currentStatus, selectedStatus);

  // § FLOW-02: ตรวจสอบเงื่อนไขว่าสถานะ 'assigned' (มอบหมายแล้ว) ต้องมีผู้รับผิดชอบอยู่แล้วเสมอ
  const requiresAssignee = selectedStatus === 'assigned' && !hasAssignee;

  return (
    <AdminCard>
      <AdminCardTitle icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}>เปลี่ยนสถานะ</AdminCardTitle>
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
        <input type="hidden" name="caseId" value={caseId} />
        <input type="hidden" name="status" value={selectedStatus} />
        <div>
          <Label htmlFor="status">สถานะใหม่</Label>
          <SelectField
            id="status"
            value={selectedStatus}
            onValueChange={(value) => setDraft({ base: currentStatus, value: value as CaseStatus })}
            options={statusOptions(currentStatus)}
            disabled={pending}
          />
          {isChanged && !transitionCheck.ok && (
            <p role="alert" className="mt-1.5 text-sm font-semibold text-danger-ink">
              {transitionCheck.reason}
            </p>
          )}
          {isChanged && transitionCheck.ok && requiresAssignee && (
            <p role="alert" className="mt-1.5 text-sm font-semibold text-warning-ink">
              {'ไม่สามารถเปลี่ยนเป็นสถานะ "มอบหมายแล้ว" ได้เนื่องจากยังไม่ได้ระบุเจ้าหน้าที่รับผิดชอบ (กรุณาเลือกในช่อง "เจ้าหน้าที่รับผิดชอบ" ของกล่องข้อมูลเรื่อง แล้วบันทึกก่อน)'}
            </p>
          )}
        </div>
        <div>
          <Label htmlFor="status-comment">หมายเหตุ (ไม่จำเป็น)</Label>
          <Textarea
            id="status-comment"
            name="comment"
            rows={2}
            maxLength={2000}
            placeholder="เช่น ตรวจสอบแล้วอยู่ในขอบเขต ส่งต่อให้ช่าง"
          />
        </div>
        {/* § การเปลี่ยนสถานะยังคง defaultChecked ไว้โดยตั้งใจ — ต่างจากช่องความคืบหน้า
            ที่กลับทิศเป็น opt-in เพราะการรู้ว่าเรื่องถึงขั้นไหนแล้วคือสิ่งที่
            ผู้แจ้งควรได้รับ ส่วนความเสี่ยงอยู่ที่ "หมายเหตุ" ซึ่งเป็นข้อความอิสระ
            จึงเตือนไว้ใต้ช่องแทนการปิดค่าเริ่มต้นทั้งหมด */}
        <PublicCheckbox
          id="status-is-public"
          label="ให้ประชาชนเห็นการอัปเดตนี้"
          hint="หมายเหตุจะแสดงบนหน้าติดตามเรื่อง — ห้ามระบุชื่อ เบอร์โทร หรือที่อยู่ของบุคคลอื่น"
          defaultChecked
        />
        {state.error && <Notice tone="danger">{state.error}</Notice>}
        {state.success && !isChanged && <Notice tone="success">{state.success}</Notice>}
        <Button type="submit" size="sm" disabled={pending || !transitionCheck.ok || requiresAssignee}>
          {pending ? 'กำลังบันทึก...' : 'บันทึกสถานะ'}
        </Button>
      </form>
    </AdminCard>
  );
}
