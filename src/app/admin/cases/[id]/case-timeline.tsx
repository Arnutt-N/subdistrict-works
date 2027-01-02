import { History } from 'lucide-react';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { StatusPill } from '@/components/admin/status-pill';
import { STATUS_LABELS_TH, type CaseStatus } from '@/lib/cases/state-machine';
import { CASE_UPDATE_TYPE_LABELS_TH, type CaseUpdateType } from '@/lib/cases/update-types';
import { formatThaiDateTime } from '@/lib/thai-date';

export interface CaseTimelineEntry {
  id: string;
  createdAt: Date;
  updateType: CaseUpdateType;
  oldValue: string | null;
  newValue: string | null;
  comment: string | null;
  isPublic: boolean;
  userId: string;
}

interface CaseTimelineProps {
  entries: CaseTimelineEntry[];
  /** id → ชื่อ ของผู้ทำรายการและผู้ที่ถูกมอบหมาย */
  names: ReadonlyMap<string, string>;
}

function describeChange(entry: CaseTimelineEntry, names: CaseTimelineProps['names']): string | null {
  const { updateType, oldValue, newValue } = entry;
  if (updateType === 'status_change') {
    const label = (value: string | null) => STATUS_LABELS_TH[value as CaseStatus] ?? value;
    return `${label(oldValue)} → ${label(newValue)}`;
  }
  // § มอบหมายเก็บค่าเป็น users.id — ต้องแปลงเป็นชื่อก่อนแสดง ไม่งั้นเจ้าหน้าที่เห็นแต่รหัสยาว
  if (updateType === 'assignment') {
    const name = (value: string | null) => (value && names.get(value)) ?? value;
    return `${name(oldValue)} → ${name(newValue)}`;
  }
  return null;
}

export function CaseTimeline({ entries, names }: CaseTimelineProps) {
  return (
    <AdminCard>
      <AdminCardTitle icon={<History className="h-4 w-4" aria-hidden="true" />}>ไทม์ไลน์</AdminCardTitle>
      {entries.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          ยังไม่มีความคืบหน้า เริ่มด้วยการเปลี่ยนสถานะหรือเพิ่มความคืบหน้า
        </p>
      ) : (
        <ol className="ml-1.5 space-y-5 border-l border-border pl-5">
          {entries.map((entry) => {
            const change = describeChange(entry, names);
            return (
              <li key={entry.id} className="relative">
                <span
                  className="absolute -left-[1.625rem] top-1.5 h-2.5 w-2.5 rounded-pill bg-accent-strong ring-4 ring-surface-raised"
                  aria-hidden="true"
                />
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                    <span>{CASE_UPDATE_TYPE_LABELS_TH[entry.updateType]}</span>
                    {/* § ติดป้ายทั้งสองฝั่ง ไม่ใช่เฉพาะ "ภายใน"
                        เดิมมีแต่ป้าย "ภายใน" ทำให้รายการที่เผยแพร่แล้วดูเหมือนรายการ
                        ธรรมดาที่ไม่มีป้ายอะไร เจ้าหน้าที่จึงไล่ดูย้อนหลังไม่ออกว่า
                        มีอันไหนที่เผยแพร่ไปโดยไม่ตั้งใจ ซึ่งเป็นความผิดพลาดที่แก้คืนไม่ได้ */}
                    {entry.isPublic ? (
                      <StatusPill tone="accent">เผยแพร่แล้ว</StatusPill>
                    ) : (
                      <StatusPill>ภายใน</StatusPill>
                    )}
                  </p>
                  <time dateTime={entry.createdAt.toISOString()} className="text-xs text-muted">
                    {formatThaiDateTime(entry.createdAt)}
                  </time>
                </div>
                {change && <p className="mt-1 text-sm text-ink">{change}</p>}
                {entry.comment && (
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{entry.comment}</p>
                )}
                <p className="mt-1 text-xs text-muted">โดย {names.get(entry.userId) ?? 'ระบบ'}</p>
              </li>
            );
          })}
        </ol>
      )}
    </AdminCard>
  );
}
