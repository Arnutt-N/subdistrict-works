import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/require-staff';
import { ADMIN_ROLES } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/admin-shell';
import { PageHeader } from '@/components/admin/page-header';
import { ImageResizeClient } from './image-resize-client';

export const metadata: Metadata = { title: 'ย่อรูป' };
export const dynamic = 'force-dynamic';

export default async function ImageResizePage() {
  const { user: staffUser } = await requireStaff(ADMIN_ROLES);

  return (
    <AdminShell user={staffUser} active="image-resize" title="ย่อรูป">
      <div className="space-y-6">
        <PageHeader subtitle="ปรับขนาดรูปให้ตรงกับที่ LINE กำหนด แล้วดาวน์โหลดหรือส่งเข้าไฟล์สื่อ" />
        <ImageResizeClient />
      </div>
    </AdminShell>
  );
}
