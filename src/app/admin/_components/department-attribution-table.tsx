'use client';

import { useMemo, useState } from 'react';
import { Building2, ArrowUpDown } from 'lucide-react';
import type { DepartmentBreakdownItem } from './admin-dashboard-types';
import { AdminCard, AdminCardTitle } from '@/components/admin/admin-card';
import { DataTable } from '@/components/admin/data-table';

export interface DepartmentAttributionTableProps {
  departments: DepartmentBreakdownItem[];
}

type SortColumn = 'name' | 'count';
type SortDirection = 'asc' | 'desc';

export function DepartmentAttributionTable({
  departments,
}: DepartmentAttributionTableProps) {
  const [sortCol, setSortCol] = useState<SortColumn>('count');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  const maxCount = useMemo(
    () => Math.max(1, ...departments.map((d) => d.count)),
    [departments],
  );

  const sortedDepts = useMemo(() => {
    return [...departments].sort((a, b) => {
      if (sortCol === 'name') {
        const cmp = a.name.localeCompare(b.name, 'th');
        return sortDir === 'asc' ? cmp : -cmp;
      }
      return sortDir === 'asc' ? a.count - b.count : b.count - a.count;
    });
  }, [departments, sortCol, sortDir]);

  const toggleSort = (col: SortColumn) => {
    if (sortCol === col) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortCol(col);
      setSortDir(col === 'count' ? 'desc' : 'asc');
    }
  };

  return (
    <AdminCard>
      <AdminCardTitle
        icon={<Building2 className="h-4 w-4" aria-hidden="true" />}
        action={<span className="text-xs text-muted">{departments.length} หน่วยงาน</span>}
      >
        ภาระงานตามหน่วยงานรับผิดชอบ
      </AdminCardTitle>

      {departments.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-sm text-muted">
          ยังไม่มีข้อมูลการมอบหมายหน่วยงาน
        </div>
      ) : (
        <DataTable minWidth="min-w-72" compact>
          <caption className="sr-only">ตารางสถิติเรื่องร้องเรียนแยกตามหน่วยงานรับผิดชอบ</caption>
          <thead>
            <tr>
              <th scope="col">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-strong rounded"
                  aria-label={`เรียงตามหน่วยงาน (${sortCol === 'name' ? (sortDir === 'asc' ? 'น้อยไปมาก' : 'มากไปน้อย') : 'ยังไม่ได้เรียง'})`}
                >
                  หน่วยงาน
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('count')}
                  className="inline-flex items-center gap-1 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-strong rounded"
                  aria-label={`เรียงตามจำนวนเรื่อง (${sortCol === 'count' ? (sortDir === 'asc' ? 'น้อยไปมาก' : 'มากไปน้อย') : 'ยังไม่ได้เรียง'})`}
                >
                  จำนวนเรื่อง
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th scope="col" className="w-1/2 text-right">
                สัดส่วน
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedDepts.map((item, idx) => (
              <tr key={item.id ?? `${item.name}-${idx}`}>
                <th scope="row" className="font-medium text-ink">
                  {item.name}
                </th>
                <td className="text-right font-bold tabular-nums text-ink">
                  {item.count.toLocaleString('th-TH')}
                </td>
                <td className="text-right tabular-nums text-muted">
                  <div className="flex items-center justify-end gap-3">
                    <span className="hidden h-2 flex-1 overflow-hidden rounded-pill bg-ink/10 sm:block" aria-hidden="true">
                      <span
                        className="block h-full rounded-pill bg-accent-strong"
                        style={{ width: `${(item.count / maxCount) * 100}%` }}
                      />
                    </span>
                    <span className="w-14">{item.percentage.toFixed(1)}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </AdminCard>
  );
}
