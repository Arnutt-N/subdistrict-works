import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/require-staff';
import { ADMIN_ROLES } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/admin-shell';
import { BackLink } from '@/components/admin/back-link';
import { BroadcastWizardClient } from './broadcast-wizard-client';

export const metadata: Metadata = { title: 'สร้างประกาศ' };
export const dynamic = 'force-dynamic';

export default async function BroadcastNewPage() {
  const { user: staffUser } = await requireStaff(ADMIN_ROLES);

  return (
    <AdminShell user={staffUser} active="broadcast" title="สร้างประกาศ">
      <div className="space-y-6">
        <BackLink href="/admin/chatbot/broadcast" />
        <BroadcastWizardClient />
      </div>
    </AdminShell>
  );
}
