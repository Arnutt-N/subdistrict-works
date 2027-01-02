import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { StatusPill, type PillTone } from '@/components/admin/status-pill';

const DRAFT = { label: 'ร่าง', icon: Clock, tone: 'neutral' as PillTone };

const STATUS: Record<string, typeof DRAFT> = {
  draft: DRAFT,
  scheduled: { label: 'รอส่ง', icon: Clock, tone: 'warning' },
  sending: { label: 'กำลังส่ง', icon: Loader2, tone: 'accent' },
  sent: { label: 'ส่งแล้ว', icon: CheckCircle2, tone: 'success' },
  failed: { label: 'ล้มเหลว', icon: XCircle, tone: 'danger' },
  cancelled: { label: 'ยกเลิก', icon: XCircle, tone: 'neutral' },
};

/** สถานะประกาศ — ใช้ทั้งหน้ารายการและหน้ารายละเอียด */
export function BroadcastStatusPill({ status }: { status: string }) {
  const { label, icon: Icon, tone } = STATUS[status] ?? DRAFT;
  return (
    <StatusPill tone={tone}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {label}
    </StatusPill>
  );
}
