import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return path.endsWith('.tsx') || (path.endsWith('.ts') && !path.endsWith('.d.ts')) ? [path] : [];
  });
}

/** บรรทัดที่เป็นโค้ดจริง — comment อ้างชื่อ class เก่าเพื่ออธิบายเหตุผลได้ */
function codeLines(path: string): { at: string; line: string }[] {
  return readFileSync(path, 'utf8')
    .split(/\r?\n/)
    .map((line, i) => ({ at: `${path.slice(ROOT.length + 1).replaceAll('\\', '/')}:${i + 1}`, line }))
    .filter(({ line }) => !/^\s*(\*|\/\/|\/\*|\{\/\*)/.test(line));
}

const lines = sourceFiles(ROOT)
  .filter((path) => !/\.test\.tsx?$/.test(path))
  .flatMap(codeLines);

/**
 * § สีสถานะตัวเต็ม (success/warning/danger) อ่านไม่ออกเมื่อเป็นสีข้อความบนพื้นสว่าง
 * (warning ได้แค่ราว 1.5:1) เคยแก้ที่ badge แล้วแต่หน้าอื่นยังใช้อยู่ 70 กว่าจุดเพราะไม่มีอะไรห้าม
 */
describe('สีข้อความสถานะ', () => {
  it('ใช้ text-*-ink เท่านั้น ไม่ใช้สีเต็มเป็นสีข้อความ', () => {
    const bad = lines.filter(({ line }) => /(?<![\w-])text-(success|warning|danger)(?![-\w])/.test(line));
    expect(bad.map(({ at }) => at)).toEqual([]);
  });

  it('class สีแบบ *-soft และ *-ink ทุกตัวมี token จริง — ชื่อที่ไม่มีจะเงียบหาย ไม่มี error', () => {
    const css = readFileSync(join(ROOT, 'styles', 'tokens.css'), 'utf8');
    const defined = new Set([...css.matchAll(/--color-([a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    const bad = lines.flatMap(({ at, line }) =>
      [...line.matchAll(/(?<![\w-])(?:bg|text|border|ring|fill|stroke)-([a-z]+(?:-[a-z]+)*-(?:soft|ink))(?![\w-])/g)]
        .filter((m) => !defined.has(m[1]!))
        .map((m) => `${at} ${m[0]}`),
    );
    expect(bad).toEqual([]);
  });
});
