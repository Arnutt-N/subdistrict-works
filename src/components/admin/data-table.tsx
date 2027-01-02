import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * หัวคอลัมน์ของรายการที่วางด้วย grid (จัดการเรื่อง, ผู้ใช้) ซึ่งยุบเป็นบล็อกบนมือถือจึงใช้ <table> ไม่ได้
 * § ต้องหน้าตาเท่ากับ thead ของ .data-table ใน tokens.css แก้ที่หนึ่งต้องแก้อีกที่
 */
export const LIST_HEAD_CLASS =
  'border-b border-border bg-surface-sunken/60 px-4 py-3 text-sm font-semibold text-muted';

/**
 * ตารางของทุกหน้าแอดมิน — ข้างในเขียน <thead>/<tbody> ตามปกติ
 *
 * § ระยะ สีหัว เส้นคั่น และ hover มาจาก .data-table ใน tokens.css ช่องตารางจึงใส่เฉพาะสิ่งที่
 * ต่างจากเพื่อน เช่น text-right หรือ w-40 กฎอยู่ใน @layer components ทำให้ utility บนช่องชนะเสมอ
 *
 * § กรอบเลื่อนต้องเป็น relative — ข้อความ sr-only ในช่องตารางเป็น position: absolute ถ้าไม่มีจุดยึด
 * มันจะหลุดออกนอกกรอบแล้วดันทั้งหน้าให้กว้างเกินจอมือถือ (เคยเกิดกับหน้าเพื่อน LINE)
 *
 * @param minWidth - ความกว้างต่ำสุดก่อนเลื่อนแนวนอน เป็น utility เช่น min-w-180
 * @param framed   - ใส่กรอบการ์ดให้ ใช้เมื่อตารางไม่ได้อยู่ใน AdminCard
 * @param compact  - ช่องไฟเล็ก สำหรับตารางในการ์ดแคบ
 */
export function DataTable({
  minWidth,
  framed = false,
  compact = false,
  className,
  children,
}: {
  minWidth?: string;
  framed?: boolean;
  compact?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('relative overflow-x-auto', framed && 'glass-panel rounded-xl shadow-sm', className)}>
      <table data-compact={compact || undefined} className={cn('data-table', minWidth)}>
        {children}
      </table>
    </div>
  );
}
