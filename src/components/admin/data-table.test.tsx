// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { DataTable } from './data-table';

afterEach(cleanup);

const rows = (
  <tbody>
    <tr>
      <td>ก</td>
    </tr>
  </tbody>
);

describe('DataTable', () => {
  it('เป็น <table> จริง อยู่ในกล่องที่เลื่อนแนวนอนได้เมื่อจอแคบ', () => {
    render(<DataTable minWidth="min-w-180">{rows}</DataTable>);
    const table = screen.getByRole('table');
    expect(table.className).toContain('data-table');
    expect(table.className).toContain('min-w-180');
    expect(table.parentElement?.className).toContain('overflow-x-auto');
    // ไม่มี relative แล้วข้อความ sr-only ในหัวตารางดันหน้าให้กว้างเกินจอมือถือ
    expect(table.parentElement).toHaveClass('relative');
  });

  it('framed = มีกรอบการ์ดของตัวเอง ใช้เมื่อตารางไม่ได้อยู่ในการ์ดอื่น', () => {
    render(<DataTable framed>{rows}</DataTable>);
    expect(screen.getByRole('table').parentElement?.className).toContain('glass-panel');
  });

  it('compact = ลดช่องไฟสำหรับตารางในการ์ดแคบ', () => {
    render(<DataTable compact>{rows}</DataTable>);
    expect(screen.getByRole('table')).toHaveAttribute('data-compact');
  });
});
