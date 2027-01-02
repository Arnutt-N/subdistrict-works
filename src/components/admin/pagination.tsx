import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

type PaginationProps = {
  /** หน้าปัจจุบัน เริ่มที่ 1 */
  currentPage: number;
  totalPages: number;
  /** ข้อความสรุปด้านซ้าย เช่น "ทั้งหมด 34 คน" — แสดงแม้มีหน้าเดียว */
  summary?: string;
} & (
  | {
      basePath: string;
      /** search params ปัจจุบัน เพื่อเก็บตัวกรองไว้ตอนเปลี่ยนหน้า */
      searchParams?: Record<string, string | string[] | undefined>;
    }
  | { onPageChange: (page: number) => void }
);

/**
 * ตัวแบ่งหน้าของทุกรายการ: ก่อนหน้า/ถัดไป + เลขหน้าใกล้เคียง
 *
 * เก็บเลขหน้าใน URL → ส่ง basePath (ได้ลิงก์ เปิดแท็บใหม่และแชร์ได้)
 * เก็บเลขหน้าใน state → ส่ง onPageChange (ได้ปุ่ม)
 */
export function Pagination(props: PaginationProps) {
  const { currentPage, totalPages, summary } = props;
  // § รวมกรณีรายการลดลงจนหน้าปัจจุบันไม่มีแล้ว ไม่งั้นผู้ใช้ค้างอยู่หน้าว่างโดยไม่มีปุ่มย้อน
  const hasOtherPages = totalPages > 1 || currentPage > 1;
  if (!hasOtherPages && !summary) return null;

  const targetOf = (page: number): PageTarget =>
    'onPageChange' in props
      ? { onSelect: () => props.onPageChange(page) }
      : { href: buildHref(props.basePath, props.searchParams, page) };

  // ช่วงเลขหน้าที่แสดง: ปัจจุบัน ± 2
  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, currentPage + 2);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div
      className={cn(
        'mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-3',
        summary && 'sm:justify-between',
      )}
    >
      {summary && <p className="text-sm tabular-nums text-muted">{summary}</p>}
      {hasOtherPages && (
        <nav className="flex items-center justify-center gap-1" aria-label="การแบ่งหน้า">
          <PageControl target={targetOf(Math.min(currentPage - 1, totalPages))} disabled={currentPage <= 1} ariaLabel="หน้าก่อนหน้า">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </PageControl>

          {start > 1 && (
            <>
              <PageControl target={targetOf(1)}>1</PageControl>
              {start > 2 && <span className="px-2 text-muted">…</span>}
            </>
          )}

          {pages.map((page) => (
            <PageControl key={page} target={targetOf(page)} active={page === currentPage}>
              {page}
            </PageControl>
          ))}

          {end < totalPages && (
            <>
              {end < totalPages - 1 && <span className="px-2 text-muted">…</span>}
              <PageControl target={targetOf(totalPages)}>{totalPages}</PageControl>
            </>
          )}

          <PageControl target={targetOf(currentPage + 1)} disabled={currentPage >= totalPages} ariaLabel="หน้าถัดไป">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </PageControl>
        </nav>
      )}
    </div>
  );
}

function buildHref(
  basePath: string,
  searchParams: Record<string, string | string[] | undefined> | undefined,
  page: number,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (key === 'page' || value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
  }
  params.set('page', String(page));
  return `${basePath}?${params.toString()}`;
}

type PageTarget = { href: string } | { onSelect: () => void };

function PageControl({
  target,
  children,
  active = false,
  disabled = false,
  ariaLabel,
}: {
  target: PageTarget;
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const className = cn(
    'flex min-h-touch min-w-touch items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-normal ease-out-expo',
    active
      ? 'bg-accent-strong text-on-accent shadow-sm'
      : 'glass-panel text-ink hover:bg-accent-sunken hover:text-accent-strong',
    disabled && 'cursor-not-allowed opacity-50',
  );
  const shared = { 'aria-label': ariaLabel, 'aria-current': active ? ('page' as const) : undefined, className };

  if ('onSelect' in target) {
    return (
      <button type="button" onClick={target.onSelect} disabled={disabled} {...shared}>
        {children}
      </button>
    );
  }
  if (disabled) {
    return (
      // § role="link" — span เปล่าใส่ aria-label/aria-disabled ไม่ได้ ตัวอ่านหน้าจอจะข้ามชื่อปุ่ม
      <span role="link" aria-disabled="true" {...shared}>
        {children}
      </span>
    );
  }
  return (
    <Link href={target.href} {...shared}>
      {children}
    </Link>
  );
}
