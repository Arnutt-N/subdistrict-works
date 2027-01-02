// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

afterEach(cleanup);

describe('Pagination แบบลิงก์ (หน้าที่เก็บเลขหน้าใน URL)', () => {
  it('เก็บตัวกรองเดิมไว้ในลิงก์ทุกหน้า', () => {
    render(
      <Pagination currentPage={2} totalPages={3} basePath="/admin/audit" searchParams={{ action: 'login', page: '2' }} />,
    );
    expect(screen.getByRole('link', { name: 'หน้าถัดไป' })).toHaveAttribute('href', '/admin/audit?action=login&page=3');
    expect(screen.getByRole('link', { name: '2' })).toHaveAttribute('aria-current', 'page');
  });

  it('มีหน้าเดียวและไม่มีสรุป = ไม่แสดง', () => {
    const { container } = render(<Pagination currentPage={1} totalPages={1} basePath="/admin/audit" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('Pagination แบบปุ่ม (หน้าที่เก็บเลขหน้าใน state)', () => {
  it('กดแล้วส่งเลขหน้าปลายทาง', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    render(<Pagination currentPage={2} totalPages={5} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'หน้าก่อนหน้า' }));
    await user.click(screen.getByRole('button', { name: 'หน้าถัดไป' }));
    await user.click(screen.getByRole('button', { name: '5' }));
    expect(onPageChange.mock.calls).toEqual([[1], [3], [5]]);
  });

  it('หน้าแรกกดก่อนหน้าไม่ได้ หน้าสุดท้ายกดถัดไปไม่ได้', () => {
    const { rerender } = render(<Pagination currentPage={1} totalPages={2} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'หน้าก่อนหน้า' })).toBeDisabled();
    rerender(<Pagination currentPage={2} totalPages={2} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'หน้าถัดไป' })).toBeDisabled();
  });

  it('มีหน้าเดียวยังบอกจำนวนรายการ แต่ไม่มีปุ่มเปลี่ยนหน้า', () => {
    render(<Pagination currentPage={1} totalPages={1} onPageChange={() => {}} summary="ทั้งหมด 4 คน" />);
    expect(screen.getByText('ทั้งหมด 4 คน')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('รายการลดจนหน้าปัจจุบันไม่มีแล้ว = ยังกดกลับหน้าที่มีได้ ไม่ค้างอยู่หน้าว่าง', async () => {
    const onPageChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(<Pagination currentPage={2} totalPages={1} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'หน้าก่อนหน้า' }));
    expect(onPageChange).toHaveBeenLastCalledWith(1);
    expect(screen.getByRole('button', { name: 'หน้าถัดไป' })).toBeDisabled();

    rerender(<Pagination currentPage={9} totalPages={3} onPageChange={onPageChange} />);
    await user.click(screen.getByRole('button', { name: 'หน้าก่อนหน้า' }));
    expect(onPageChange).toHaveBeenLastCalledWith(3);
  });
});
