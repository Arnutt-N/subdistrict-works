/** จำนวนช่องบนแกนตั้งที่อ่านสบาย */
const TARGET_TICK_COUNT = 4;

/**
 * ค่าบนแกนตั้ง เป็นจำนวนเต็มห่างเท่ากันเสมอ ค่าสุดท้ายคือเพดานของกราฟ
 *
 * § เดิมแบ่งสัดส่วน 0/33/66/100% แล้วปัดเลข ป้าย "3" จึงไปอยู่ตรงค่า 3.3 และจุดข้อมูลจริง
 * ที่เท่ากับ 3 ดูต่ำกว่าเส้นของตัวเอง
 */
export function axisTicks(maxValue: number): number[] {
  const step = Math.max(1, Math.ceil(maxValue / TARGET_TICK_COUNT));
  const count = Math.max(1, Math.ceil(maxValue / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/**
 * ตำแหน่งของป้ายวันที่ที่จะแสดง — ห่างเท่ากันโดยนับถอยจากวันล่าสุด
 *
 * § นับจากท้ายเพราะวันล่าสุดต้องมีป้ายเสมอ ถ้านับจากหัวแล้วเติมวันสุดท้ายทีหลัง
 * ป้ายสองอันท้ายจะทับกันเมื่อช่วงหารไม่ลงตัว
 */
export function labelIndices(count: number, maxLabels: number): number[] {
  if (count <= 0) return [];
  const step = Math.max(1, Math.ceil((count - 1) / Math.max(1, maxLabels - 1)));
  const indices: number[] = [];
  for (let i = count - 1; i >= 0; i -= step) indices.unshift(i);
  return indices;
}
