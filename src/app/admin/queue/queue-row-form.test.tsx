// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { QueueRowForm } from './queue-row-form';

vi.setConfig({ testTimeout: 30_000 });

vi.mock('@/app/admin/actions/queue', () => ({
  updateQueueBooking: vi.fn(async () => ({ error: null, success: 'บันทึกแล้ว' })),
}));

beforeEach(() => {
  window.HTMLElement.prototype.hasPointerCapture = vi.fn();
  window.HTMLElement.prototype.scrollIntoView = vi.fn();
});

afterEach(() => cleanup());

function sentStatus(container: HTMLElement): string | undefined {
  return container.querySelector<HTMLInputElement>('input[name="status"]')?.value;
}

describe('QueueRowForm', () => {
  it('หลังบันทึกแล้วสถานะขยับ ตัวเลือกต้องเลื่อนไปขั้นถัดไป ไม่ค้างค่าที่เลือกไม่ได้แล้ว', () => {
    const { container, rerender } = render(
      <QueueRowForm bookingId="b1" currentStatus="booked" currentNote={null} />,
    );
    expect(sentStatus(container)).toBe('confirmed');

    rerender(<QueueRowForm bookingId="b1" currentStatus="confirmed" currentNote={null} />);
    expect(sentStatus(container)).toBe('done');
    expect(screen.getByRole('combobox', { name: 'เปลี่ยนสถานะคิว' })).toHaveTextContent('เสร็จแล้ว');
  });

  it('เลือกยกเลิก → เตือนว่าจะแจ้งประชาชน', async () => {
    const user = userEvent.setup();
    const { container } = render(<QueueRowForm bookingId="b1" currentStatus="booked" currentNote={null} />);

    await user.click(screen.getByRole('combobox', { name: 'เปลี่ยนสถานะคิว' }));
    await user.click(await screen.findByRole('option', { name: 'ยกเลิกแล้ว' }));

    expect(sentStatus(container)).toBe('cancelled');
    expect(screen.getByText(/จะแจ้งประชาชนทาง LINE/)).toBeInTheDocument();
  });

  it('คิวที่จบแล้วไม่มีฟอร์มให้กด', () => {
    render(<QueueRowForm bookingId="b1" currentStatus="done" currentNote={null} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
