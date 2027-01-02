// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ActiveBadge, StatusPill } from './status-pill';

afterEach(cleanup);

describe('StatusPill', () => {
  it('แสดงข้อความและใช้สีตามโทน', () => {
    render(<StatusPill tone="danger">ล้มเหลว</StatusPill>);
    const pill = screen.getByText('ล้มเหลว');
    expect(pill.className).toContain('bg-danger-soft');
    expect(pill.className).toContain('text-danger-ink');
  });

  it('ไม่ระบุโทน = โทนกลาง', () => {
    render(<StatusPill>ร่าง</StatusPill>);
    expect(screen.getByText('ร่าง').className).toContain('bg-ink/5');
  });

  it('ส่ง title ต่อให้ hover อ่านคำเต็มได้', () => {
    render(<StatusPill title="case.update">แก้ไขเรื่อง</StatusPill>);
    expect(screen.getByText('แก้ไขเรื่อง')).toHaveAttribute('title', 'case.update');
  });
});

describe('ActiveBadge', () => {
  it('ใช้งาน = เขียว, ปิดใช้งาน = เทา ไม่ใช่แดง (ปิดไว้ไม่ใช่ข้อผิดพลาด)', () => {
    const { rerender } = render(<ActiveBadge isActive />);
    expect(screen.getByText('ใช้งาน').className).toContain('bg-success-soft');
    rerender(<ActiveBadge isActive={false} />);
    expect(screen.getByText('ปิดใช้งาน').className).toContain('bg-ink/5');
  });
});
