import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, type LucideIcon } from 'lucide-react';
import type { Feedback } from '@/app/admin/_lib/use-resource';
import { cn } from '@/lib/cn';

type NoticeTone = 'success' | 'warning' | 'danger';

const toneStyle: Record<NoticeTone, { icon: LucideIcon; role?: 'status' | 'alert'; className: string }> = {
  success: {
    icon: CheckCircle2,
    role: 'status',
    className: 'border-success-ink/30 bg-success-soft text-success-ink',
  },
  // § ไม่มี role — คำเตือนเป็นข้อมูลที่ค้างอยู่บนหน้า ไม่ใช่ผลของสิ่งที่เพิ่งกด
  warning: { icon: AlertTriangle, className: 'border-warning-ink/30 bg-warning-soft text-warning-ink' },
  danger: {
    icon: AlertCircle,
    role: 'alert',
    className: 'border-danger-ink/30 bg-danger-soft text-danger-ink',
  },
};

/** แถบแจ้งผลและคำเตือน ใช้ทั้งบนหัวหน้าและในฟอร์ม — มีไอคอนคู่สีเสมอ ไม่สื่อด้วยสีอย่างเดียว */
export function Notice({
  tone,
  role,
  className,
  children,
}: {
  tone: NoticeTone;
  role?: 'status' | 'alert';
  className?: string;
  children: ReactNode;
}) {
  const style = toneStyle[tone];
  const Icon = style.icon;
  return (
    <div
      role={role ?? style.role}
      className={cn(
        'flex items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium',
        style.className,
        className,
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** ผลของการกดล่าสุดจาก useResource — ไม่มีผลก็ไม่แสดงอะไร */
export function FeedbackNotice({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <Notice tone={feedback.type === 'success' ? 'success' : 'danger'} role="status">
      {feedback.msg}
    </Notice>
  );
}
