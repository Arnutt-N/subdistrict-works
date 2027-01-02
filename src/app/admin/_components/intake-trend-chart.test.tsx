// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { DailyTrendPoint } from './admin-dashboard-types';
import { IntakeTrendChart } from './intake-trend-chart';

afterEach(cleanup);

/** 40 วัน รับเข้าวันละ 1 เรื่อง ป้ายวันเป็นลำดับ วันล่าสุดคือ "วัน 40" */
const POINTS: DailyTrendPoint[] = Array.from({ length: 40 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  label: `วัน ${i + 1}`,
  received: 1,
  closed: 0,
}));

const plot = () => screen.getByRole('group', { name: /กราฟแนวโน้ม/ });
const dayLink = () => screen.getByRole('link', { name: /ดูเรื่องของวันที่/ });

describe('IntakeTrendChart', () => {
  it('เริ่มที่วันล่าสุด และเลื่อนวันด้วยแป้นพิมพ์โดยไม่เกินขอบ', () => {
    render(<IntakeTrendChart points={POINTS} />);
    expect(dayLink()).toHaveTextContent('วัน 40');

    fireEvent.keyDown(plot(), { key: 'ArrowRight' });
    expect(dayLink()).toHaveTextContent('วัน 40');

    fireEvent.keyDown(plot(), { key: 'ArrowLeft' });
    expect(dayLink()).toHaveTextContent('วัน 39');
    expect(dayLink()).toHaveAttribute('href', '/admin/reports?from=2026-02-08&to=2026-02-08');

    // ช่วงเริ่มต้นคือ 30 วันล่าสุด วันแรกของช่วงจึงเป็นวันที่ 11
    fireEvent.keyDown(plot(), { key: 'Home' });
    expect(dayLink()).toHaveTextContent('วัน 11');
  });

  it('เปลี่ยนช่วงเวลาแล้วยอดรวมกับตารางสำรองเปลี่ยนตาม และกลับไปวันล่าสุด', () => {
    render(<IntakeTrendChart points={POINTS} />);
    fireEvent.keyDown(plot(), { key: 'Home' });

    fireEvent.click(screen.getByRole('button', { name: '7 วัน' }));

    expect(screen.getByRole('button', { name: '7 วัน' })).toHaveAttribute('aria-pressed', 'true');
    expect(plot()).toHaveAccessibleName(/7 วัน รับเข้าทั้งหมด 7 เรื่อง/);
    expect(dayLink()).toHaveTextContent('วัน 40');
    const table = screen.getByRole('table', { name: /สถิติแนวโน้มการรับเรื่องและปิดงานรายวัน/ });
    expect(within(table).getAllByRole('rowheader')).toHaveLength(7);
  });

  it('ไม่มีข้อมูล แจ้งตรง ๆ และไม่มีตารางเปล่าให้โปรแกรมอ่านจออ่าน', () => {
    render(<IntakeTrendChart points={[]} />);
    expect(screen.getByText('ยังไม่มีข้อมูลแนวโน้มในช่วงเวลานี้')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
