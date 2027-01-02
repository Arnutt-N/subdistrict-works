import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

/** ปุ่มกลับหน้าเดียวกันทั้งแอดมิน — วางเป็นสิ่งแรกของเนื้อหา ชื่อบอกปลายทางเสมอ ไม่ใช้ "กลับ" เฉย ๆ */
export function BackLink({ href, children = 'กลับไปรายการ' }: { href: string; children?: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-touch items-center gap-1.5 whitespace-nowrap rounded-md text-sm font-semibold text-accent-strong hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      {children}
    </Link>
  );
}
