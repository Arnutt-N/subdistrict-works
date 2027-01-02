import Link from 'next/link';
import { cn } from '@/lib/cn';
import {
  buildQueueHref,
  type QueueCategoryFilter,
  type QueueListParams,
  type QueueRangeFilter,
} from './queue-list';

const CATEGORY_OPTIONS: { id: QueueCategoryFilter; label: string }[] = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'technician', label: 'งานช่างและสาธารณูปโภค' },
  { id: 'government', label: 'งานติดต่อราชการทั่วไป' },
];

const RANGE_OPTIONS: { id: QueueRangeFilter; label: string }[] = [
  { id: 'upcoming', label: 'กำลังจะถึง' },
  { id: 'today', label: 'วันนี้' },
  { id: 'past', label: 'ย้อนหลัง' },
  { id: 'all', label: 'ทั้งหมด' },
];

/** ตัวกรองคิว — อยู่บรรทัดเดียวกันเมื่อจอกว้างพอ */
export function QueueFilters({ params }: { params: QueueListParams }) {
  return (
    <div className="flex flex-wrap gap-x-8 gap-y-3">
      <FilterLinks
        label="หมวดงาน"
        options={CATEGORY_OPTIONS}
        active={params.category}
        hrefFor={(category) => buildQueueHref(params, { category })}
      />
      <FilterLinks
        label="ช่วงเวลา"
        options={RANGE_OPTIONS}
        active={params.range}
        hrefFor={(range) => buildQueueHref(params, { range })}
      />
    </div>
  );
}

function FilterLinks<TId extends string>({
  label,
  options,
  active,
  hrefFor,
}: {
  label: string;
  options: { id: TId; label: string }[];
  active: TId;
  hrefFor: (id: TId) => string;
}) {
  return (
    <nav aria-label={`กรองตาม${label}`} className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-muted">{label}:</span>
      {options.map((option) => (
        <Link
          key={option.id}
          href={hrefFor(option.id)}
          aria-current={active === option.id ? 'true' : undefined}
          className={cn(
            'inline-flex min-h-touch items-center rounded-lg px-3 py-1 text-xs font-medium transition-colors',
            active === option.id
              ? 'bg-accent-strong text-on-accent'
              : 'border border-border bg-surface-raised text-ink hover:bg-accent-sunken',
          )}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
