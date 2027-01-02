import NextAuth from 'next-auth';
import type { NextFetchEvent, NextRequest } from 'next/server';
import { authConfig } from '@/auth.config';

/**
 * Proxy (Next.js 16 เปลี่ยนชื่อจาก middleware.ts → proxy.ts)
 *
 * คุมเฉพาะ /admin/* — หน้าอื่น (/, /intake, /track) ไม่แตะ auth session เลย
 *
 * § ต้องใช้ NextAuth(authConfig).auth (edge-safe config เท่านั้น) ไม่ใช่ `auth` จาก
 * src/auth.ts — เพราะอันนั้น import bcrypt + postgres-js (Node-only) ที่ไม่ทำงานใน edge
 * runtime ของ proxy ทำให้ proxy ไม่สามารถ decode session cookie เป็น `auth` object ได้
 * ผลคือ authorized callback เห็น auth เป็น null เสมอ = redirect loop (login แล้วเตะกลับ)
 *
 * authorized callback (ใน src/auth.config.ts) เป็นคนตัดสินใจ redirect เอง
 * ไม่ทำ role/isActive check ที่นี่ (ต้องคิว DB, proxy ควรเร็ว/ไม่แตะ DB)
 * role/isActive ตัดสินที่ authorize() (ไม่ออก JWT ให้ citizen/บัญชีระงับ) และ
 * requireStaff/requireStaffApi (re-fetch DB ทุก request)
 *
 * Next.js 16 deprecate middleware.ts แล้ว — ไฟล์ต้องชื่อ proxy.ts ถึงจะถูก invoke
 * ทุก request (ที่ match matcher) ไม่งั้น authorized callback ไม่ทำงาน = redirect หาย
 */
// § type ของ `auth` ไม่มี overload แบบ proxy ทั้งที่ Auth.js รองรับจริง จึงต้อง cast
const authGate = NextAuth(authConfig).auth as unknown as (
  request: NextRequest,
  event: NextFetchEvent
) => Promise<Response>;

export default async function proxy(request: NextRequest, event: NextFetchEvent): Promise<Response> {
  return withoutSessionRefresh(await authGate(request, event));
}

// ชื่อจริงต่างกันตาม http/https และมี .0 .1 ต่อท้ายเมื่อ token ยาวจนต้องแบ่งหลาย cookie
const SESSION_COOKIE = /^(?:__Secure-)?authjs\.session-token(?:\.\d+)?=(?<value>[^;]*)/;

/**
 * § Auth.js แนบ session cookie ชุดใหม่กลับไปทุก response — คำขอที่ค้างอยู่ตอนกดออกจากระบบ
 * (เช่น prefetch ของเมนู) จึงตอบกลับทีหลังแล้วเขียน cookie คืน ผู้ใช้เห็นหน้า login แล้ว
 * แต่ยังเปิด /admin ได้ ตัดทิ้งได้เพราะอายุ session ตายตัวที่ expiresAt ตั้งแต่ตอน login
 *
 * ถ้าเป็นการล้าง (ค่าว่าง) ต้องปล่อยผ่าน ไม่งั้น session หมดอายุจะ redirect วนไม่จบ
 */
function withoutSessionRefresh(response: Response): Response {
  const cookies = response.headers.getSetCookie();
  const isRefresh = cookies.some((cookie) => SESSION_COOKIE.exec(cookie)?.groups?.value);
  if (!isRefresh) return response;

  const headers = new Headers(response.headers);
  headers.delete('set-cookie');
  for (const cookie of cookies) {
    if (!SESSION_COOKIE.test(cookie)) headers.append('set-cookie', cookie);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export const config = {
  matcher: ['/admin/:path*'],
};
