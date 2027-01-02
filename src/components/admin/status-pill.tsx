import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type PillTone = 'accent' | 'success' | 'warning' | 'danger' | 'neutral';

/**
 * § ใช้ token *-ink เป็นสีข้อความเท่านั้น — สีเต็ม (text-warning ฯลฯ) บนพื้น *-soft ได้แค่ ~1.5:1
 * คู่สีทั้งสี่อยู่ใน contrast-pairs.ts แล้ว
 *
 * § neutral ใช้เทาชุดเดียวกับสถานะ "รอรับเรื่อง" ไม่ใช้ surface-sunken เพราะธีมสว่าง
 * ค่านั้นเป็นสีเดียวกับ accent-sunken ป้าย "ปิดแล้ว" กับ "จองแล้ว" จะแยกกันไม่ออก
 */
const toneClass: Record<PillTone, string> = {
  accent: 'bg-accent-sunken text-accent-strong ring-accent-strong/20',
  success: 'bg-success-soft text-success-ink ring-success-ink/20',
  warning: 'bg-warning-soft text-warning-ink ring-warning-ink/20',
  danger: 'bg-danger-soft text-danger-ink ring-danger-ink/20',
  neutral: 'bg-ink/5 text-ink ring-ink/15',
};

/**
 * ป้ายบอกสถานะ/ประเภทของทุกหน้าแอดมิน — สถานะเรื่องร้องเรียนใช้ CaseStatusBadge
 *
 * ความหมายของโทน: success = ทำงานอยู่/สำเร็จ, warning = รอคนทำต่อ, danger = ล้มเหลวหรือด่วน,
 * accent = ข้อมูลที่ต้องการเน้น, neutral = ปิดไว้ ร่าง หรือเป็นแค่ประเภท
 */
export function StatusPill({
  tone = 'neutral',
  title,
  className,
  children,
}: {
  tone?: PillTone;
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex flex-none items-center gap-1 whitespace-nowrap rounded-pill px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <StatusPill tone={isActive ? 'success' : 'neutral'}>{isActive ? 'ใช้งาน' : 'ปิดใช้งาน'}</StatusPill>
  );
}
