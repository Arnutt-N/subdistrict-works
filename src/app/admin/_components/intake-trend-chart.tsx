'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Calendar, ChevronRight, TrendingUp } from 'lucide-react';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { cn } from '@/lib/cn';
import type { DailyTrendPoint } from './admin-dashboard-types';
import { TrendPlot } from './trend-plot';

export interface IntakeTrendChartProps {
  points: DailyTrendPoint[];
}

const RANGE_OPTIONS = [7, 30, 90] as const;
type RangeOption = (typeof RANGE_OPTIONS)[number];

function sumOf(points: DailyTrendPoint[], field: 'received' | 'closed'): number {
  return points.reduce((total, point) => total + point[field], 0);
}

export function IntakeTrendChart({ points }: IntakeTrendChartProps) {
  const [range, setRange] = useState<RangeOption>(30);
  // null = ยังไม่ได้เลือกวัน ใช้วันล่าสุด แถบรายละเอียดใต้กราฟจึงมีตลอด ไม่โผล่มาดันหน้าเวลาเมาส์ผ่าน
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const visiblePoints = points.slice(-range);
  const totalReceived = sumOf(visiblePoints, 'received');
  const totalClosed = sumOf(visiblePoints, 'closed');
  const activeIndex = selectedIndex ?? visiblePoints.length - 1;
  const activePoint = visiblePoints[activeIndex];

  function changeRange(next: RangeOption) {
    setRange(next);
    setSelectedIndex(null);
  }

  return (
    <AdminCard>
      <AdminCardTitle
        icon={<TrendingUp className="h-4 w-4" aria-hidden="true" />}
        action={<RangeSwitch range={range} onChange={changeRange} />}
        className="mb-2"
      >
        แนวโน้มการรับเรื่องและการแก้ไข
      </AdminCardTitle>

      <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <SeriesTotal label="รับเข้า" total={totalReceived} swatch="h-2.5 w-2.5 rounded-full bg-accent-strong" />
        <SeriesTotal label="ปิดสำเร็จ" total={totalClosed} swatch="h-0.5 w-4 rounded-full bg-success" />
      </dl>

      {activePoint ? (
        <>
          <div className="mt-3">
            <TrendPlot
              points={visiblePoints}
              activeIndex={activeIndex}
              onActiveChange={setSelectedIndex}
              label={`กราฟแนวโน้ม ${range} วัน รับเข้าทั้งหมด ${totalReceived} เรื่อง ปิดสำเร็จ ${totalClosed} เรื่อง`}
            />
          </div>
          <DayDetail point={activePoint} />
          <TrendDataTable points={visiblePoints} />
        </>
      ) : (
        <p className="flex h-48 items-center justify-center text-sm text-muted">
          ยังไม่มีข้อมูลแนวโน้มในช่วงเวลานี้
        </p>
      )}
    </AdminCard>
  );
}

function RangeSwitch({ range, onChange }: { range: RangeOption; onChange: (range: RangeOption) => void }) {
  return (
    <div
      role="group"
      aria-label="เลือกช่วงเวลาแนวโน้ม"
      className="flex items-center gap-1 rounded-lg border border-border bg-surface-sunken p-1"
    >
      {RANGE_OPTIONS.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={range === option}
          onClick={() => onChange(option)}
          className={cn(
            'rounded-md px-3 py-1 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-strong',
            range === option ? 'bg-surface-raised text-accent-strong shadow-sm' : 'text-muted hover:text-ink',
          )}
        >
          {option} วัน
        </button>
      ))}
    </div>
  );
}

function SeriesTotal({ label, total, swatch }: { label: string; total: number; swatch: string }) {
  return (
    <div className="inline-flex items-center gap-2">
      <dt className="inline-flex items-center gap-2 text-muted">
        <span className={swatch} aria-hidden="true" />
        {label}
      </dt>
      <dd className="font-bold tabular-nums text-ink">{total.toLocaleString('th-TH')} เรื่อง</dd>
    </div>
  );
}

function DayDetail({ point }: { point: DailyTrendPoint }) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-lg bg-surface-sunken/60 px-4 py-2 text-xs">
      <p aria-live="polite" className="flex flex-wrap items-center gap-x-6 gap-y-1">
        <span className="inline-flex items-center gap-2 font-semibold text-ink">
          <Calendar className="h-4 w-4 text-muted" aria-hidden="true" />
          {point.label}
        </span>
        <span className="text-accent-strong">
          รับเข้า <strong className="tabular-nums">{point.received}</strong> เรื่อง
        </span>
        <span className="text-success-ink">
          ปิดสำเร็จ <strong className="tabular-nums">{point.closed}</strong> เรื่อง
        </span>
      </p>
      <Link
        href={`/admin/reports?from=${point.date}&to=${point.date}`}
        className="inline-flex items-center gap-1 font-semibold text-accent-strong hover:underline"
      >
        ดูเรื่องของวันที่ {point.label}
        <ChevronRight className="h-3 w-3" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** ข้อมูลชุดเดียวกับกราฟในรูปตาราง สำหรับโปรแกรมอ่านจอ */
function TrendDataTable({ points }: { points: DailyTrendPoint[] }) {
  return (
    <div className="relative">
      <table className="sr-only">
        <caption>สถิติแนวโน้มการรับเรื่องและปิดงานรายวัน</caption>
        <thead>
          <tr>
            <th scope="col">วันที่</th>
            <th scope="col">รับเข้า (เรื่อง)</th>
            <th scope="col">ปิดสำเร็จ (เรื่อง)</th>
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.date}>
              <th scope="row">{point.label}</th>
              <td>{point.received}</td>
              <td>{point.closed}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
