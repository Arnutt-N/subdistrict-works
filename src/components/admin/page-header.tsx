import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { BackLink } from './back-link';

/**
 * แถบหัวของเนื้อหา: ปุ่มกลับอยู่บนสุด คำอธิบายหน้าซ้าย ปุ่มขวา
 *
 * § ชื่อหน้าเป็น <h1> อยู่บนแถบบนแล้ว (admin-layout อ่านจาก admin-nav) — หน้ารายการจึงไม่ส่ง title
 * ใช้ title เฉพาะหน้าที่เนื้อหามีชื่อของตัวเอง เช่นชื่อคู่สนทนา และเป็น <h2> ใต้ชื่อหน้าเสมอ
 * § ชื่อกว้างอย่างน้อย basis-72 ปุ่มกลุ่มใหญ่จึงตกไปบรรทัดใหม่แทนที่จะบีบชื่อจนหาย (หน้า PMQA บนแท็บเล็ต)
 * § ไม่มีระยะล่างในตัว — หน้าที่เรียกใช้ต้องครอบด้วย space-y-6 ระยะทุกหน้าจึงเท่ากัน
 */
export function PageHeader({
  title,
  subtitle,
  back,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  back?: { href: string; label?: string };
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1', className)}>
      {back && <BackLink href={back.href}>{back.label}</BackLink>}
      {(title || subtitle || children) && (
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="min-w-0 sm:flex-1 sm:basis-72">
            {title && (
              <h2 className="truncate text-xl font-bold tracking-tight text-ink sm:text-2xl" title={title}>{title}</h2>
            )}
            {subtitle && <p className="max-w-4xl text-pretty text-sm text-muted">{subtitle}</p>}
          </div>
          {children && <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-3">{children}</div>}
        </div>
      )}
    </div>
  );
}
