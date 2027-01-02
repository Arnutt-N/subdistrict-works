import { StatusPill, type PillTone } from '@/components/admin/status-pill';
import type { UserRole } from '@/lib/auth/roles';

/** ป้ายบทบาทภาษาไทย — export เพื่อให้หน้าอื่น (เช่น /admin/profile) ใช้ชื่อเดียวกัน */
export const ROLE_LABELS_TH: Record<UserRole, string> = {
  superadmin: 'ผู้ดูแลระบบ',
  head: 'หัวหน้า',
  chief: 'หัวหน้างาน',
  officer: 'เจ้าหน้าที่',
  citizen: 'ประชาชน',
};

const ROLE_TONE: Record<UserRole, PillTone> = {
  superadmin: 'accent',
  head: 'accent',
  chief: 'warning',
  officer: 'warning',
  citizen: 'neutral',
};

/** ป้ายบทบาทของผู้ใช้ */
export function RoleBadge({ role, className }: { role: UserRole; className?: string }) {
  return (
    <StatusPill tone={ROLE_TONE[role]} className={className}>
      {ROLE_LABELS_TH[role]}
    </StatusPill>
  );
}
