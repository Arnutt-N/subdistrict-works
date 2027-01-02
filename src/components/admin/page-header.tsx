import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * แถบหัวของเนื้อหา: คำอธิบายหน้าซ้าย ปุ่มขวา
 *
 * § ชื่อหน้าเป็น <h1> อยู่บนแถบบนแล้ว (admin-layout อ่านจาก admin-nav) — หน้ารายการจึงไม่ส่ง title
 * ใช้ title เฉพาะหน้าที่เนื้อหามีชื่อของตัวเอง เช่นชื่อคู่สนทนา และเป็น <h2> ใต้ชื่อหน้าเสมอ
 */
export function PageHeader({
  title,
  subtitle,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 pb-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {title && (
          <h2 className="truncate text-xl font-bold tracking-tight text-ink sm:text-2xl" title={title}>{title}</h2>
        )}
        {subtitle && <p className="truncate text-sm text-muted" title={subtitle}>{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2 sm:gap-3">{children}</div>}
    </div>
  );
}
