import type { Metadata } from 'next';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/require-staff';
import { AdminCard } from '@/components/admin/admin-card';
import { AdminShell } from '@/components/admin/admin-shell';
import { PageHeader } from '@/components/admin/page-header';
import { Pagination } from '@/components/admin/pagination';
import { QueueBookings } from './queue-bookings';
import { QueueFilters } from './queue-filters';
import { listQueueBookings, parseQueueListParams } from './queue-list';

export const metadata: Metadata = { title: 'คิวนัดหมายและนัดช่าง' };
export const dynamic = 'force-dynamic';

interface AdminQueuePageProps {
  searchParams: Promise<{
    category?: string | string[];
    range?: string | string[];
    page?: string | string[];
  }>;
}

export default async function AdminQueuePage({ searchParams }: AdminQueuePageProps) {
  const { user: staffUser } = await requireStaff();
  const db = await getDb();

  const query = await searchParams;
  const params = parseQueueListParams(query);
  const { bookings, totalRows, totalPages, page } = await listQueueBookings(db, params);

  return (
    <AdminShell user={staffUser} active="queue" title="คิวนัดหมายและนัดช่าง">
      <div className="space-y-6">
        <PageHeader subtitle="ยืนยัน เสร็จสิ้น หรือยกเลิกคิว ระบบจะแจ้งให้ประชาชนทราบ" />

        <div className="space-y-3">
          <QueueFilters params={params} />
          <p className="text-sm text-muted">
            ทั้งหมด <strong className="text-ink">{totalRows.toLocaleString('th-TH')}</strong> รายการ
            {totalPages > 1 && ` · หน้า ${page}/${totalPages}`}
          </p>
        </div>

        {bookings.length === 0 ? (
          <AdminCard className="text-center text-sm text-muted">ไม่พบคิวนัดหมายตามเงื่อนไขที่เลือก</AdminCard>
        ) : (
          <>
            <QueueBookings bookings={bookings} />
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              basePath="/admin/queue"
              searchParams={{ ...query, page: String(page) }}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}
