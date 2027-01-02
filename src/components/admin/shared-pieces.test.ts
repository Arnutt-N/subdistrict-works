import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ADMIN_DIR = join(process.cwd(), 'src', 'app', 'admin');

interface Rule {
  name: string;
  use: string;
  pattern: RegExp;
  /** ไฟล์ที่เขียนเองได้ เพราะเป็นของคนละอย่างกับชิ้นส่วนกลาง */
  allow?: string[];
}

const RULES: Rule[] = [
  {
    name: 'ตาราง',
    use: 'DataTable',
    // sr-only คือตารางสำรองของกราฟสำหรับโปรแกรมอ่านหน้าจอ ไม่มีหน้าตาให้คุม
    pattern: /<table(?! className="sr-only")[\s>]/,
  },
  {
    name: 'แถบแจ้งผล',
    use: 'Notice หรือ FeedbackNotice',
    pattern: /rounded-(?:md|lg)[^"'`]*px-\d[^"'`]*(?:bg-(?:success|danger)-soft|\$\{feedback)|feedback\.type === 'success'\s*\?\s*'bg-/,
  },
  {
    name: 'ป้ายสถานะ',
    use: 'StatusPill หรือ ActiveBadge',
    pattern: /<span\s[^>]*rounded-(?:pill|full)[^"'`>]*\bpy-[^"'`>]*bg-(?:success|warning|danger|accent)-(?:soft|sunken)|<span\s[^>]*rounded-(?:pill|full)[^"'`>]*bg-(?:success|warning|danger|accent)-(?:soft|sunken)[^"'`>]*\bpy-/,
  },
  {
    name: 'ปุ่มกลับ',
    use: 'BackLink หรือ PageHeader back',
    // (?!:) กันชื่อปุ่มลูกศรบนแป้นพิมพ์ เช่น { ArrowLeft: index - 1 } ซึ่งไม่ใช่ไอคอน
    pattern: /\bArrowLeft\b(?!:)/,
    allow: [
      'chat/_components/chat-header.tsx', // กลับไปรายการสนทนาในหน้าเดียวกัน
      'chatbot/broadcast/new/broadcast-wizard-client.tsx', // ย้อนขั้นตอน
      'forgot-password/page.tsx', // หน้าก่อนเข้าสู่ระบบ ไม่มีกรอบแอดมิน
      'login/page.tsx',
      'reset-password/page.tsx',
    ],
  },
  { name: 'ตัวแบ่งหน้า', use: 'Pagination', pattern: /หน้าก่อนหน้า/ },
];

function adminFiles(): { path: string; source: string }[] {
  return readdirSync(ADMIN_DIR, { recursive: true, encoding: 'utf8' })
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.tsx') && !path.endsWith('.test.tsx'))
    .map((path) => ({
      path,
      source: readFileSync(join(ADMIN_DIR, path), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, ''),
    }));
}

describe('หน้าแอดมินใช้ชิ้นส่วนกลางจาก src/components/admin', () => {
  const files = adminFiles();

  it('อ่านไฟล์หน้าแอดมินเจอจริง', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it.each(RULES)('$name ต้องใช้ $use', ({ pattern, allow = [] }) => {
    const offenders = files
      .filter(({ path, source }) => !allow.includes(path) && pattern.test(source))
      .map(({ path }) => path);

    expect(offenders).toEqual([]);
  });
});
