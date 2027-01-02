// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { FeedbackNotice, Notice } from './notice';

afterEach(cleanup);

describe('Notice', () => {
  it('ข้อผิดพลาดเป็น alert ส่วนสำเร็จเป็น status', () => {
    const { rerender } = render(<Notice tone="danger">บันทึกไม่ได้</Notice>);
    expect(screen.getByRole('alert')).toHaveTextContent('บันทึกไม่ได้');
    rerender(<Notice tone="success">บันทึกแล้ว</Notice>);
    expect(screen.getByRole('status')).toHaveTextContent('บันทึกแล้ว');
  });

  it('คำเตือนที่ค้างอยู่บนหน้าไม่ประกาศซ้ำ', () => {
    render(<Notice tone="warning">ยังไม่ได้ตั้งค่า</Notice>);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByText('ยังไม่ได้ตั้งค่า')).toBeInTheDocument();
  });
});

describe('FeedbackNotice', () => {
  it('ไม่มีผลให้แจ้ง = ไม่แสดงอะไร', () => {
    const { container } = render(<FeedbackNotice feedback={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('แจ้งผลจาก useResource ด้วย role="status" ทั้งสำเร็จและไม่สำเร็จ', () => {
    const { rerender } = render(<FeedbackNotice feedback={{ type: 'success', msg: 'ลบแล้ว' }} />);
    expect(screen.getByRole('status')).toHaveTextContent('ลบแล้ว');
    rerender(<FeedbackNotice feedback={{ type: 'error', msg: 'ลบไม่ได้' }} />);
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('ลบไม่ได้');
    expect(notice.className).toContain('bg-danger-soft');
  });
});
