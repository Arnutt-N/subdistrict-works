import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/require-staff';
import { ADMIN_ROLES } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/admin-shell';
import { PageHeader } from '@/components/admin/page-header';
import { FilesClient } from './files-client';

export const metadata: Metadata = { title: 'ไฟล์สื่อ' };
export const dynamic = 'force-dynamic';

export default async function FilesPage() {
  const { user: staffUser } = await requireStaff(ADMIN_ROLES);

  return (
    <AdminShell user={staffUser} active="files" title="ไฟล์สื่อ">
      <div className="space-y-6">
        <PageHeader subtitle="รูปภาพที่ใช้ในริชเมนู ข้อความภาพ และประกาศ" />
        <FilesClient />
      </div>
    </AdminShell>
  );
}
