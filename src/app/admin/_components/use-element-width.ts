'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * ความกว้างจริงของกล่อง ใช้วาด SVG ให้ 1 หน่วยเท่ากับ 1 พิกเซล
 * § กราฟที่ล็อกสัดส่วน viewBox จะเหลือขอบว่างบนจอกว้าง และตัวหนังสือเล็กจนอ่านไม่ออกบนมือถือ
 */
export function useElementWidth<T extends HTMLElement>(fallback: number): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry?.contentRect.width ?? 0);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}
