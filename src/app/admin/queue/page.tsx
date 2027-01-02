import type { Metadata } from 'next';
import Link from 'next/link';
import { getDb } from '@/lib/db';
import { requireStaff } from '@/lib/auth/require-staff';
import { AdminShell } from '@/components/admin/admin-shell';
import { Pagination } from '@/components/admin/pagination';
import { DataTable } from '@/components/admin/data-table';
import { PageHeader } from '@/components/admin/page-header';
import { StatusPill, type PillTone } from '@/components/admin/status-pill';
import { formatThaiDateLong } from '@/lib/thai-date';
import {
  QUEUE_BOOKING_STATUS_LABELS,
  QUEUE_CATEGORY_LABELS,
  QUEUE_CATEGORY_SHORT_LABELS,
  QUEUE_SLOT_LABELS,
  type QueueBookingStatus,
  type QueueCategory,
  type QueueSlotId,
} from '@/lib/validation';
import { QueueRowForm } from './queue-row-form';
import { DEMO_VILLAGES } from '@/app/queue/villages';
import { buildQueueHref, listQueueBookings, parseQueueListParams } from './queue-list';

export const metadata: Metadata = { title: 'คิวนัดหมายและนัดช่าง' };
export const dynamic = 'force-dynamic';

const STATUS_TONE: Record<QueueBookingStatus, PillTone> = {
  booked: 'accent',
  confirmed: 'success',
  done: 'neutral',
  cancelled: 'danger',
};

const CATEGORY_TONE: Record<QueueCategory, PillTone> = {
  technician: 'warning',
  government: 'neutral',
};

/** ผลการแจ้งผู้จองทาง LINE */
function LineDeliveryPill({ status }: { status: string | null }) {
  if (status === 'sent') return <StatusPill tone="success">ส่งแล้ว</StatusPill>;
  if (status === 'failed') return <StatusPill tone="danger">ส่งไม่สำเร็จ</StatusPill>;
  return <StatusPill>รอดำเนินการ</StatusPill>;
}

const villageNameMap = new Map(DEMO_VILLAGES.map((v) => [v.id, v.name]));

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

  const parsedParams = parseQueueListParams(await searchParams);
  const activeCategory = parsedParams.category;
  const activeRange = parsedParams.range;
  const { bookings, totalRows, totalPages, page } = await listQueueBookings(db, parsedParams);

  function filterHref(cat: string, rng: string) {
    return buildQueueHref(parsedParams, {
      category: cat as typeof parsedParams.category,
      range: rng as typeof parsedParams.range,
    });
  }

  return (
    <AdminShell user={staffUser} active="queue" title="คิวนัดหมายและนัดช่าง">
      <div className="space-y-6">
        <PageHeader subtitle="ยืนยัน เสร็จสิ้น หรือยกเลิกคิว ระบบจะแจ้งให้ประชาชนทราบ" />

        <div className="space-y-4">
          {/* แถบตัวกรองหมวดหมู่งาน */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">หมวดงาน:</span>
            {[
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'technician', label: 'งานช่างและสาธารณูปโภค' },
              { id: 'government', label: 'งานติดต่อราชการทั่วไป' },
            ].map((c) => (
              <Link
                key={c.id}
                href={filterHref(c.id, activeRange)}
                className={`inline-flex min-h-touch items-center rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  activeCategory === c.id
                    ? 'bg-accent-strong text-on-accent'
                    : 'bg-surface-raised text-ink hover:bg-accent-sunken border border-border'
                }`}
              >
                {c.label}
              </Link>
            ))}
          </div>

          {/* แถบตัวกรองช่วงเวลา */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted">ช่วงเวลา:</span>
            {[
              { id: 'upcoming', label: 'กำลังจะถึง' },
              { id: 'today', label: 'วันนี้' },
              { id: 'past', label: 'ย้อนหลัง' },
              { id: 'all', label: 'ทั้งหมด' },
            ].map((r) => (
              <Link
                key={r.id}
                href={filterHref(activeCategory, r.id)}
                className={`inline-flex min-h-touch items-center rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                  activeRange === r.id
                    ? 'bg-accent-strong text-on-accent'
                    : 'bg-surface-raised text-ink hover:bg-accent-sunken border border-border'
                }`}
              >
                {r.label}
              </Link>
            ))}
          </div>
        </div>

        <p className="text-sm text-muted">
          ทั้งหมด <strong className="text-ink">{totalRows.toLocaleString('th-TH')}</strong> รายการ
          · หน้า {page}/{totalPages}
        </p>

        {bookings.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-raised p-8 text-center text-muted">
            ไม่พบคิวนัดหมายตามเงื่อนไขที่เลือก
          </div>
        ) : (
          <>
            {/* Card View สำหรับหน้าจอขนาดเล็ก (Mobile / Tablet < 768px) */}
            <div className="space-y-4 md:hidden">
              {bookings.map((b) => {
                const villageName = b.villageId ? villageNameMap.get(b.villageId) : null;
                return (
                  <div
                    key={b.id}
                    className="rounded-xl border border-border bg-surface-raised p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <StatusPill tone={CATEGORY_TONE[b.category as QueueCategory]}>
                          {QUEUE_CATEGORY_LABELS[b.category as QueueCategory] ?? b.category}
                        </StatusPill>
                        <h3 className="mt-1 font-semibold text-ink">
                          {formatThaiDateLong(new Date(`${b.bookingDate}T00:00:00`))}
                        </h3>
                        <p className="text-xs text-muted">
                          ช่วง: {QUEUE_SLOT_LABELS[b.slot as QueueSlotId] ?? b.slot}
                        </p>
                      </div>
                      <StatusPill tone={STATUS_TONE[b.status as QueueBookingStatus]}>
                        {QUEUE_BOOKING_STATUS_LABELS[b.status as QueueBookingStatus]}
                      </StatusPill>
                    </div>

                    <div className="my-3 space-y-1.5 text-sm">
                      <div>
                        <span className="text-muted">ผู้จอง: </span>
                        <span className="font-medium text-ink">{b.fullName}</span>
                        <span className="mx-2 text-muted">·</span>
                        <a
                          href={`tel:${b.phoneNumber}`}
                          className="font-medium text-accent-strong hover:underline"
                        >
                          {b.phoneNumber}
                        </a>
                      </div>
                      <div>
                        <span className="text-muted">เรื่อง: </span>
                        <span className="font-semibold text-ink">{b.serviceType}</span>
                      </div>
                      {villageName && (
                        <div className="text-xs text-muted">
                          สถานที่/หมู่บ้าน: <span className="font-medium text-ink">{villageName}</span>
                        </div>
                      )}
                      {b.note && (
                        <div className="text-xs text-muted">
                          รายละเอียด: <span className="text-ink">{b.note}</span>
                        </div>
                      )}
                      {b.adminNote && (
                        <div className="rounded-md bg-surface-sunken p-2 text-xs">
                          <span className="font-semibold">โน้ตเจ้าหน้าที่: </span>
                          <span>{b.adminNote}</span>
                        </div>
                      )}
                      {b.lineUserIdEnc && (
                        <div className="text-xs">
                          <span className="text-muted">การแจ้งเตือน LINE: </span>
                          <LineDeliveryPill status={b.lineNotificationStatus} />
                        </div>
                      )}
                    </div>

                    <div className="border-t border-border pt-3">
                      <QueueRowForm
                        bookingId={b.id}
                        currentStatus={b.status as QueueBookingStatus}
                        currentNote={b.adminNote}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Table View สำหรับหน้าจอ Desktop (>= 768px) */}
            <DataTable minWidth="min-w-[920px]" framed className="hidden md:block">
              <thead>
                <tr>
                  <th scope="col">
                    วันที่นัด / ช่วงเวลา
                  </th>
                  <th scope="col">
                    หมวดงาน
                  </th>
                  <th scope="col">
                    ผู้จอง / เบอร์โทร
                  </th>
                  <th scope="col">
                    เรื่องที่นัดหมาย / สถานที่
                  </th>
                  <th scope="col">
                    สถานะ
                  </th>
                  <th scope="col">
                    LINE
                  </th>
                  <th scope="col">
                    จัดการ
                  </th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => {
                  const villageName = b.villageId ? villageNameMap.get(b.villageId) : null;
                  return (
                    <tr key={b.id} className="align-top">
                      <td className="whitespace-nowrap">
                        <span className="font-semibold text-ink">
                          {formatThaiDateLong(new Date(`${b.bookingDate}T00:00:00`))}
                        </span>
                        <span className="block text-xs text-muted">
                          {QUEUE_SLOT_LABELS[b.slot as QueueSlotId] ?? b.slot}
                        </span>
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={CATEGORY_TONE[b.category as QueueCategory]}>
                          {QUEUE_CATEGORY_SHORT_LABELS[b.category as QueueCategory] ?? b.category}
                        </StatusPill>
                      </td>
                      <td>
                        <span className="font-medium text-ink">{b.fullName}</span>
                        <a
                          href={`tel:${b.phoneNumber}`}
                          className="block text-xs font-medium text-accent-strong hover:underline"
                        >
                          {b.phoneNumber}
                        </a>
                      </td>
                      <td>
                        <span className="font-semibold text-ink">{b.serviceType}</span>
                        {villageName && (
                          <span className="block text-xs text-muted">
                            หมู่บ้าน: {villageName}
                          </span>
                        )}
                        {b.note && <span className="block text-xs text-muted">โน้ต: {b.note}</span>}
                        {b.adminNote && (
                          <span className="mt-1 block rounded bg-surface-sunken p-1 text-xs text-ink">
                            โน้ตภายใน: {b.adminNote}
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusPill tone={STATUS_TONE[b.status as QueueBookingStatus]}>
                          {QUEUE_BOOKING_STATUS_LABELS[b.status as QueueBookingStatus]}
                        </StatusPill>
                      </td>
                      <td className="whitespace-nowrap text-xs">
                        {b.lineUserIdEnc ? (
                          <LineDeliveryPill status={b.lineNotificationStatus} />
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <QueueRowForm
                          bookingId={b.id}
                          currentStatus={b.status as QueueBookingStatus}
                          currentNote={b.adminNote}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </DataTable>

            <Pagination
              currentPage={page}
              totalPages={totalPages}
              basePath="/admin/queue"
              searchParams={{ ...(await searchParams), page: String(page) }}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}
