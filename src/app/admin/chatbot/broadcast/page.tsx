import type { Metadata } from 'next';
import { requireStaff } from '@/lib/auth/require-staff';
import { ADMIN_ROLES } from '@/lib/auth/roles';
import { AdminShell } from '@/components/admin/admin-shell';
import { BroadcastClient } from './broadcast-client';

export const metadata: Metadata = { title: 'บรอดแคสต์' };
export const dynamic = 'force-dynamic';

export default async function BroadcastPage() {
  const { user: staffUser } = await requireStaff(ADMIN_ROLES);

  return (
    <AdminShell user={staffUser} active="broadcast" title="บรอดแคสต์">
      <BroadcastClient />
    </AdminShell>
  );
}
