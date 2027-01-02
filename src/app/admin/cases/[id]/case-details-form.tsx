'use client';

import { useState, type ReactNode } from 'react';
import { ClipboardList } from 'lucide-react';
import { saveCaseDetails } from '@/app/admin/actions/cases';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { Notice } from '@/components/admin/notice';
import { ROLE_LABELS_TH } from '@/components/admin/role-badge';
import { Button } from '@/components/ui/button';
import { Input, Label, Textarea } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import type { UserRole } from '@/lib/auth/roles';
import { ALL_BUDGET_STATUSES, BUDGET_LABELS_TH, type BudgetStatus } from '@/lib/cases/budget';
import {
  changedDetailFields,
  UNASSIGNED_VALUE,
  UNSET_VALUE,
  type CaseDetailField,
  type CaseDetailValues,
} from '@/lib/cases/detail-fields';
import type { CaseStatus } from '@/lib/cases/state-machine';
import { useCaseForm } from './use-case-form';

interface CaseDetailsFormProps {
  caseId: string;
  status: CaseStatus;
  priority: 'normal' | 'urgent';
  budgetStatus: BudgetStatus;
  budgetAmount: number | null;
  actionDetails: string | null;
  assignedTo: string | null;
  departmentId: string | null;
  officers: { id: string; fullName: string; role: UserRole }[];
  departments: { id: string; name: string }[];
  /** chief/head/superadmin เท่านั้น — ไม่มีสิทธิ์จะเห็นช่องกลุ่มนี้แบบอ่านอย่างเดียว */
  canSupervise: boolean;
}

const PRIORITY_OPTIONS = [
  { value: 'normal', label: 'ปกติ' },
  { value: 'urgent', label: 'ฉุกเฉิน' },
];

const BUDGET_OPTIONS = ALL_BUDGET_STATUSES.map((status) => ({
  value: status,
  label: BUDGET_LABELS_TH[status],
}));

function toValues(props: CaseDetailsFormProps): CaseDetailValues {
  return {
    officerId: props.assignedTo ?? UNASSIGNED_VALUE,
    departmentId: props.departmentId ?? UNSET_VALUE,
    priority: props.priority,
    budgetStatus: props.budgetStatus,
    budgetAmount: props.budgetAmount === null ? '' : String(props.budgetAmount),
    actionDetails: props.actionDetails ?? '',
  };
}

/**
 * ข้อมูลเรื่องทั้งหมดที่เจ้าหน้าที่แก้ได้ ในฟอร์มเดียวและปุ่มบันทึกเดียว
 *
 * § เก็บเฉพาะช่องที่ผู้ใช้แตะ (edits) ไม่คัดลอกค่าทั้งเรื่องลง state — ช่องที่ไม่ได้แตะ
 * จึงตามค่าล่าสุดจาก server เสมอ และไม่ถูกส่งกลับไปทับสิ่งที่คนอื่นเพิ่งแก้
 */
export function CaseDetailsForm(props: CaseDetailsFormProps) {
  const { caseId, status, officers, departments, canSupervise } = props;
  const current = toValues(props);
  const [edits, setEdits] = useState<Partial<CaseDetailValues>>({});
  const { state, pending, handleSubmit } = useCaseForm(saveCaseDetails, () => setEdits({}));

  const values: CaseDetailValues = { ...current, ...edits };
  const changes = changedDetailFields(current, edits);
  const edit = (field: CaseDetailField) => (value: string) =>
    setEdits((previous) => ({ ...previous, [field]: value }));

  // § FLOW-02: ห้ามยกเลิกผู้รับผิดชอบขณะที่สถานะเรื่องยังเป็น 'assigned'
  const cannotUnassign = status === 'assigned' && values.officerId === UNASSIGNED_VALUE;
  const needsAssigneeFirst = (status === 'reviewing' || status === 'awaiting_budget') && !props.assignedTo;

  return (
    <AdminCard>
      <AdminCardTitle icon={<ClipboardList className="h-4 w-4" aria-hidden="true" />}>ข้อมูลเรื่อง</AdminCardTitle>
      <form onSubmit={handleSubmit}>
        <input type="hidden" name="caseId" value={caseId} />
        {changes.map(({ field, value }) => (
          <input key={field} type="hidden" name={field} value={value} />
        ))}

        <fieldset disabled={pending} className="min-w-0 space-y-4">
          <legend className="sr-only">ข้อมูลเรื่องที่แก้ไขได้</legend>
          <div>
            <Label htmlFor="officerId">เจ้าหน้าที่รับผิดชอบ</Label>
            <SelectField
              id="officerId"
              value={values.officerId}
              onValueChange={edit('officerId')}
              options={[
                { value: UNASSIGNED_VALUE, label: '(ยังไม่มอบหมาย)' },
                ...officers.map((o) => ({ value: o.id, label: `${o.fullName} · ${ROLE_LABELS_TH[o.role]}` })),
              ]}
            />
            {cannotUnassign && (
              <p role="alert" className="mt-1.5 text-sm font-semibold text-danger-ink">
                {'ไม่สามารถยกเลิกผู้รับผิดชอบขณะเรื่องอยู่ในสถานะ "มอบหมายแล้ว" ได้ (กรุณาเปลี่ยนสถานะเรื่องกลับเป็น "กำลังตรวจสอบ" ก่อน)'}
              </p>
            )}
            {needsAssigneeFirst && (
              <p className="mt-1.5 text-xs text-muted">
                {'เมื่อบันทึกผู้รับผิดชอบแล้ว จึงจะเปลี่ยนสถานะเรื่องเป็น "มอบหมายแล้ว" ได้'}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="priority">ความเร่งด่วน</Label>
            <SelectField
              id="priority"
              value={values.priority}
              onValueChange={edit('priority')}
              options={PRIORITY_OPTIONS}
            />
          </div>

          {canSupervise ? (
            <SupervisorFields values={values} edit={edit} departments={departments} />
          ) : (
            <SupervisorFacts {...props} />
          )}
        </fieldset>

        <div className="mt-5 space-y-3 border-t border-border pt-4">
          {state.error && <Notice tone="danger">{state.error}</Notice>}
          {state.success && changes.length === 0 && <Notice tone="success">{state.success}</Notice>}
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={pending || changes.length === 0 || cannotUnassign}>
              {pending ? 'กำลังบันทึก...' : 'บันทึกข้อมูลเรื่อง'}
            </Button>
            {changes.length > 0 && !pending && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setEdits({})}>
                ยกเลิกการแก้ไข
              </Button>
            )}
          </div>
          <p role="status" className="text-xs text-muted">
            {changes.length > 0 ? `แก้ไขไว้ ${changes.length} ช่อง ยังไม่ได้บันทึก` : ''}
          </p>
        </div>
      </form>
    </AdminCard>
  );
}

function SupervisorFields({
  values,
  edit,
  departments,
}: {
  values: CaseDetailValues;
  edit: (field: CaseDetailField) => (value: string) => void;
  departments: CaseDetailsFormProps['departments'];
}) {
  return (
    <>
      <div>
        <Label htmlFor="departmentId">หน่วยงานรับผิดชอบ</Label>
        <SelectField
          id="departmentId"
          value={values.departmentId}
          onValueChange={edit('departmentId')}
          options={[
            { value: UNSET_VALUE, label: '(ไม่ระบุ)' },
            ...departments.map((d) => ({ value: d.id, label: d.name })),
          ]}
        />
      </div>
      <div>
        <Label htmlFor="budgetStatus">สถานะงบประมาณ</Label>
        <SelectField
          id="budgetStatus"
          value={values.budgetStatus}
          onValueChange={edit('budgetStatus')}
          options={BUDGET_OPTIONS}
        />
      </div>
      <div>
        <Label htmlFor="budgetAmount">งบประมาณที่ใช้ (บาท)</Label>
        <Input
          id="budgetAmount"
          inputMode="numeric"
          maxLength={12}
          value={values.budgetAmount}
          onChange={(event) => edit('budgetAmount')(event.target.value)}
          placeholder="เช่น 15000"
        />
      </div>
      <div>
        <Label htmlFor="actionDetails">รายละเอียดการดำเนินการ (ภายใน)</Label>
        <Textarea
          id="actionDetails"
          rows={4}
          maxLength={2000}
          value={values.actionDetails}
          onChange={(event) => edit('actionDetails')(event.target.value)}
          placeholder="เช่น เทคอนกรีตเสริมผิวทาง 50 เมตร"
        />
      </div>
    </>
  );
}

/** ช่องกลุ่ม supervisor แบบอ่านอย่างเดียว สำหรับเจ้าหน้าที่ทั่วไป */
function SupervisorFacts({
  departmentId,
  departments,
  budgetStatus,
  budgetAmount,
  actionDetails,
}: CaseDetailsFormProps) {
  return (
    <dl className="space-y-3 border-t border-border pt-4 text-sm">
      <Fact label="หน่วยงานรับผิดชอบ">
        {departments.find((d) => d.id === departmentId)?.name ?? '(ไม่ระบุ)'}
      </Fact>
      <Fact label="สถานะงบประมาณ">{BUDGET_LABELS_TH[budgetStatus]}</Fact>
      <Fact label="งบประมาณที่ใช้">
        {budgetAmount === null ? '—' : `${budgetAmount.toLocaleString('th-TH')} บาท`}
      </Fact>
      <Fact label="รายละเอียดการดำเนินการ (ภายใน)">{actionDetails ?? '—'}</Fact>
    </dl>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-muted">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap text-ink">{children}</dd>
    </div>
  );
}
