import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/require-staff';
import { ADMIN_ROLES } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/admin-shell';
import { PageHeader } from '@/components/admin/page-header';
import { HealthClient } from './health-client';

export const metadata: Metadata = { title: 'สุขภาพระบบ' };
export const dynamic = 'force-dynamic';

export default async function HealthPage() {
  const { user: staffUser } = await requireStaff(ADMIN_ROLES);

  return (
    <AdminShell user={staffUser} active="health" title="สุขภาพระบบ">
      <div className="space-y-6">
        <PageHeader subtitle="สถานะของฐานข้อมูล Redis LINE และที่เก็บไฟล์ — อัปเดตเองทุก 30 วินาที" />
        <HealthClient />
      </div>
    </AdminShell>
  );
}
