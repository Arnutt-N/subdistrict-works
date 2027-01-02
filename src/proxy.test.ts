import { NextRequest, type NextFetchEvent } from 'next/server';
import { encode } from 'next-auth/jwt';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

/**
 * สัญญาของ proxy กับ Auth.js ตัวติดตั้งจริง: proxy อ่าน session ได้ ล้างได้ แต่ห้ามต่ออายุ
 *
 * § ถ้า proxy ส่ง session cookie กลับไป คำขอที่ค้างอยู่ตอนกดออกจากระบบจะเขียน cookie คืน
 * ผู้ใช้เห็นหน้า login แล้วแต่ยังเปิด /admin ได้
 */

const SECRET = 'synthetic-proxy-secret-only-never-a-real-deploy-secret';
const HOUR = 60 * 60;

let proxy: typeof import('@/proxy').default;

beforeAll(async () => {
  vi.stubEnv('AUTH_SECRET', SECRET);
  vi.stubEnv('AUTH_URL', undefined);
  vi.stubEnv('NEXTAUTH_URL', undefined);
  proxy = (await import('@/proxy')).default;
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const PROTOCOLS = [
  { protocol: 'http', cookieName: 'authjs.session-token' },
  { protocol: 'https', cookieName: '__Secure-authjs.session-token' },
];

async function sessionToken(
  cookieName: string,
  expiresInSeconds: number,
  name = 'เจ้าหน้าที่ทดสอบ'
): Promise<string> {
  return encode({
    secret: SECRET,
    salt: cookieName,
    maxAge: 30 * 24 * HOUR,
    token: {
      sub: 'synthetic-user',
      name,
      email: 'proof@example.invalid',
      userId: 'synthetic-user',
      role: 'superadmin',
      expiresAt: Math.floor(Date.now() / 1000) + expiresInSeconds,
    },
  });
}

async function visit(protocol: string, path: string, cookie?: string): Promise<Response> {
  const request = new NextRequest(`${protocol}://proof.invalid${path}`, {
    headers: {
      host: 'proof.invalid',
      'x-forwarded-proto': protocol,
      ...(cookie ? { cookie } : {}),
    },
  });
  return proxy(request, {} as NextFetchEvent);
}

function sessionCookies(response: Response): string[] {
  return response.headers.getSetCookie().filter((c) => c.includes('authjs.session-token'));
}

describe.each(PROTOCOLS)('proxy บน $protocol', ({ protocol, cookieName }) => {
  it('session ใช้ได้ → ผ่านเข้า /admin โดยไม่ส่ง session cookie กลับไป', async () => {
    const token = await sessionToken(cookieName, HOUR);

    const response = await visit(protocol, '/admin/reports', `${cookieName}=${token}`);

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(sessionCookies(response)).toEqual([]);
  });

  it('token ยาวจนถูกแบ่งหลาย cookie → ไม่ส่งชิ้นไหนกลับไปเลย', async () => {
    const token = await sessionToken(cookieName, HOUR, 'x'.repeat(4000));
    const half = Math.ceil(token.length / 2);
    const cookie = `${cookieName}.0=${token.slice(0, half)}; ${cookieName}.1=${token.slice(half)}`;

    const response = await visit(protocol, '/admin/reports', cookie);

    expect(response.headers.get('x-middleware-next')).toBe('1');
    expect(sessionCookies(response)).toEqual([]);
  });

  it('ล็อกอินอยู่แล้วเปิดหน้า login → ไป /admin โดยไม่ส่ง session cookie กลับไป', async () => {
    const token = await sessionToken(cookieName, HOUR);

    const response = await visit(protocol, '/admin/login', `${cookieName}=${token}`);

    expect(response.status).toBe(302);
    expect(new URL(response.headers.get('location')!).pathname).toBe('/admin');
    expect(sessionCookies(response)).toEqual([]);
  });

  it('session หมดอายุ → ไปหน้า login และล้าง cookie ทิ้ง (กัน redirect วน)', async () => {
    const token = await sessionToken(cookieName, -1);

    const response = await visit(protocol, '/admin', `${cookieName}=${token}`);

    expect(new URL(response.headers.get('location')!).pathname).toBe('/admin/login');
    const cleared = sessionCookies(response);
    expect(cleared).toHaveLength(1);
    expect(cleared[0]).toMatch(new RegExp(`^${cookieName}=;.*Max-Age=0`));
  });

  it('ไม่มี session → ไปหน้า login', async () => {
    const response = await visit(protocol, '/admin');

    expect(new URL(response.headers.get('location')!).pathname).toBe('/admin/login');
    expect(sessionCookies(response)).toEqual([]);
  });
});
