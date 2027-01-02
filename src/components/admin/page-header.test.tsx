// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BackLink } from './back-link';
import { PageHeader } from './page-header';

afterEach(cleanup);

describe('BackLink', () => {
  it('เป็นลิงก์ไปหน้าที่ระบุ ชื่อเริ่มต้นคือ "กลับไปรายการ"', () => {
    render(<BackLink href="/admin/friends" />);
    expect(screen.getByRole('link', { name: 'กลับไปรายการ' })).toHaveAttribute('href', '/admin/friends');
  });

  it('ตั้งชื่อปลายทางเองได้', () => {
    render(<BackLink href="/admin/reports">กลับไปหน้าจัดการเรื่อง</BackLink>);
    expect(screen.getByRole('link', { name: 'กลับไปหน้าจัดการเรื่อง' })).toBeInTheDocument();
  });
});

describe('PageHeader', () => {
  it('แสดงคำอธิบายเต็ม ไม่ตัดท้าย — จอสัมผัสไม่มี hover ให้อ่านส่วนที่หาย', () => {
    render(<PageHeader subtitle="คำอธิบายหน้าที่ยาวมาก" />);
    expect(screen.getByText('คำอธิบายหน้าที่ยาวมาก').className).not.toContain('truncate');
  });

  it('มี back = ปุ่มกลับอยู่ก่อนชื่อและปุ่มของหน้า', () => {
    render(
      <PageHeader title="ชื่อเมนู" back={{ href: '/admin/x' }}>
        <button type="button">บันทึก</button>
      </PageHeader>,
    );
    const back = screen.getByRole('link', { name: 'กลับไปรายการ' });
    const title = screen.getByRole('heading', { level: 2, name: 'ชื่อเมนู' });
    const action = screen.getByRole('button', { name: 'บันทึก' });
    expect(back.compareDocumentPosition(title)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(title.compareDocumentPosition(action)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
