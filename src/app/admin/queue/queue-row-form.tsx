'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { SelectField } from '@/components/ui/select';
import { updateQueueBooking, type QueueActionState } from '@/app/admin/actions/queue';
import {
  QUEUE_BOOKING_STATUS_LABELS,
  QUEUE_TRANSITIONS,
  type QueueBookingStatus,
} from '@/lib/validation';

const initialState: QueueActionState = { error: null };

/**
 * เปลี่ยนสถานะคิวหนึ่งรายการ — บรรทัดเดียวในตาราง (ช่อง 352px ที่จอ 1280)
 * ในการ์ดแคบปุ่มลงบรรทัดใหม่เต็มความกว้าง และบนมือถือเล็กสุดเรียงช่องละบรรทัด
 */
export function QueueRowForm({
  bookingId,
  currentStatus,
  currentNote,
}: {
  bookingId: string;
  currentStatus: QueueBookingStatus;
  currentNote: string | null;
}) {
  const [state, formAction, pending] = useActionState(updateQueueBooking, initialState);
  const [chosen, setChosen] = useState<QueueBookingStatus | null>(null);

  const next = QUEUE_TRANSITIONS[currentStatus];
  // § บันทึกแล้วแถวนี้ไม่ remount แต่ตัวเลือกเปลี่ยนตามสถานะใหม่ — ค่าที่เลือกค้างไว้ใช้ได้
  // เฉพาะเมื่อยังอยู่ในตัวเลือก ไม่งั้นช่องจะว่างและกดบันทึกซ้ำจะถูกปฏิเสธ
  const status = chosen && next.includes(chosen) ? chosen : next[0];

  if (!status) {
    return <span className="text-sm text-muted">—</span>;
  }

  const isCancelling = status === 'cancelled';

  return (
    <form action={formAction} className="@container space-y-2">
      <input type="hidden" name="id" value={bookingId} />
      <input type="hidden" name="status" value={status} />

      <div className="flex flex-wrap items-center gap-2">
        <SelectField
          ariaLabel="เปลี่ยนสถานะคิว"
          value={status}
          onValueChange={(value) => setChosen(value as QueueBookingStatus)}
          options={next.map((s) => ({ value: s, label: QUEUE_BOOKING_STATUS_LABELS[s] }))}
          className="w-36 flex-none @max-[18rem]:w-full"
        />
        <div className="min-w-28 flex-1">
          <Input
            name="adminNote"
            type="text"
            aria-label="โน้ตภายใน"
            defaultValue={currentNote ?? ''}
            placeholder={isCancelling ? 'เหตุผลที่ยกเลิก' : 'โน้ตภายใน'}
            maxLength={500}
            invalid={isCancelling}
          />
        </div>
        <Button
          type="submit"
          size="sm"
          variant={isCancelling ? 'destructive' : 'primary'}
          disabled={pending}
          className="flex-none @max-[22rem]:w-full"
        >
          {pending ? 'กำลังบันทึก…' : 'บันทึก'}
        </Button>
      </div>

      {isCancelling && (
        <p className="text-xs font-semibold text-danger-ink">
          การยกเลิกคิวจะแจ้งประชาชนทาง LINE กรุณาระบุเหตุผลในช่องโน้ต
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-xs font-semibold text-danger-ink">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-xs font-semibold text-success-ink">
          {state.success}
        </p>
      )}
    </form>
  );
}
