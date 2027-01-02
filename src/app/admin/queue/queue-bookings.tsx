import { AdminCard } from '@/components/admin/admin-card';
import { DataTable } from '@/components/admin/data-table';
import { StatusPill, type PillTone } from '@/components/admin/status-pill';
import { DEMO_VILLAGES } from '@/app/queue/villages';
import { formatThaiDateLong } from '@/lib/thai-date';
import {
  QUEUE_BOOKING_STATUS_LABELS,
  QUEUE_CATEGORY_SHORT_LABELS,
  QUEUE_SLOT_LABELS,
  type QueueBookingStatus,
  type QueueCategory,
  type QueueSlotId,
} from '@/lib/validation';
import type { QueueListResult } from './queue-list';
import { QueueRowForm } from './queue-row-form';

type Booking = QueueListResult['bookings'][number];

// § "จองแล้ว" คือรอเจ้าหน้าที่ยืนยัน จึงเป็น warning ตามความหมายโทนใน status-pill
// เดิมใช้ accent ซึ่งเป็นสีแดงของธีม อ่านเป็นคิวที่มีปัญหา
const STATUS_TONE: Record<QueueBookingStatus, PillTone> = {
  booked: 'warning',
  confirmed: 'success',
  done: 'neutral',
  cancelled: 'danger',
};

const LINE_DELIVERY: Record<string, { tone: PillTone; label: string }> = {
  sent: { tone: 'success', label: 'แจ้ง LINE แล้ว' },
  failed: { tone: 'danger', label: 'แจ้ง LINE ไม่สำเร็จ' },
};
const LINE_PENDING = { tone: 'neutral' as PillTone, label: 'รอแจ้ง LINE' };

const villageNames = new Map(DEMO_VILLAGES.map((v) => [v.id, v.name]));

function bookingDate(booking: Booking): string {
  return formatThaiDateLong(new Date(`${booking.bookingDate}T00:00:00`));
}

function bookingSlot(booking: Booking): string {
  return QUEUE_SLOT_LABELS[booking.slot as QueueSlotId] ?? booking.slot;
}

function BookingStatus({ booking }: { booking: Booking }) {
  const status = booking.status as QueueBookingStatus;
  const delivery = LINE_DELIVERY[booking.lineNotificationStatus ?? ''] ?? LINE_PENDING;
  return (
    <div className="flex flex-col items-start gap-1.5">
      <StatusPill tone={STATUS_TONE[status]}>{QUEUE_BOOKING_STATUS_LABELS[status]}</StatusPill>
      {booking.lineUserIdEnc && <StatusPill tone={delivery.tone}>{delivery.label}</StatusPill>}
    </div>
  );
}

function PhoneLink({ phoneNumber }: { phoneNumber: string }) {
  return (
    <a href={`tel:${phoneNumber}`} className="text-xs font-medium text-accent-strong hover:underline">
      {phoneNumber}
    </a>
  );
}

/** เรื่องที่นัด สถานที่ และโน้ต — ใช้ทั้งในตารางและการ์ด */
function BookingSubject({ booking }: { booking: Booking }) {
  const villageName = booking.villageId ? villageNames.get(booking.villageId) : null;
  return (
    <div className="space-y-1">
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-ink">{booking.serviceType}</span>
        <StatusPill>
          {QUEUE_CATEGORY_SHORT_LABELS[booking.category as QueueCategory] ?? booking.category}
        </StatusPill>
      </p>
      {villageName && <p className="text-xs text-muted">หมู่บ้าน: {villageName}</p>}
      {booking.note && <p className="text-xs text-muted">โน้ตผู้จอง: {booking.note}</p>}
      {booking.adminNote && (
        <p className="rounded bg-surface-sunken px-2 py-1 text-xs text-ink">โน้ตภายใน: {booking.adminNote}</p>
      )}
    </div>
  );
}

function BookingForm({ booking }: { booking: Booking }) {
  return (
    <QueueRowForm
      bookingId={booking.id}
      currentStatus={booking.status as QueueBookingStatus}
      currentNote={booking.adminNote}
    />
  );
}

/**
 * รายการคิว — จอกว้าง (xl) เป็นตาราง แคบกว่านั้นเป็นการ์ด
 * § ตัดที่ xl ไม่ใช่ md เพราะแถบเมนูกินที่ 256px ตารางพร้อมฟอร์มในแถวจึงไม่พอจนถึง 1280px
 */
export function QueueBookings({ bookings }: { bookings: Booking[] }) {
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 xl:hidden">
        {bookings.map((booking) => (
          <AdminCard key={booking.id} as="article" className="flex min-w-0 flex-col gap-3">
            <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <h2 className="font-semibold text-ink">{bookingDate(booking)}</h2>
                <p className="text-xs text-muted">{bookingSlot(booking)}</p>
              </div>
              <BookingStatus booking={booking} />
            </div>
            <BookingSubject booking={booking} />
            <p className="flex flex-wrap items-center gap-x-2 text-sm">
              <span className="font-medium text-ink">{booking.fullName}</span>
              <PhoneLink phoneNumber={booking.phoneNumber} />
            </p>
            <div className="mt-auto border-t border-border pt-3">
              <BookingForm booking={booking} />
            </div>
          </AdminCard>
        ))}
      </div>

      <DataTable minWidth="min-w-224" framed className="hidden xl:block">
        <thead>
          <tr>
            <th scope="col">วันที่นัด</th>
            <th scope="col">ผู้จอง</th>
            <th scope="col">เรื่องที่นัด</th>
            <th scope="col">สถานะ</th>
            <th scope="col">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((booking) => (
            <tr key={booking.id} className="align-top">
              <td className="whitespace-nowrap">
                <span className="font-semibold text-ink">{bookingDate(booking)}</span>
                <span className="block text-xs text-muted">{bookingSlot(booking)}</span>
              </td>
              <td>
                <span className="block font-medium text-ink">{booking.fullName}</span>
                <PhoneLink phoneNumber={booking.phoneNumber} />
              </td>
              <td>
                <BookingSubject booking={booking} />
              </td>
              <td>
                <BookingStatus booking={booking} />
              </td>
              <td className="w-96">
                <BookingForm booking={booking} />
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
    </>
  );
}
