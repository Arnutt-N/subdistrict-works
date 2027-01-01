import { eq } from 'drizzle-orm';
import { DEMO_VILLAGES } from '../../app/queue/villages';
import type { DbOrTx } from '../db';
import { districts, provinces, subDistricts, villages } from '../db/schema';
import { DEMO_AREA } from './demo-content';

/**
 * สร้างพื้นที่สมมติ (จังหวัดถึงหมู่บ้าน) ถ้ายังไม่มี แล้วคืนรายการหมู่บ้าน
 * § เรียกซ้ำได้ — seed-demo และ integration test ใช้ตัวเดียวกัน จึงไม่ต้องพึ่งลำดับการ seed
 */
export async function ensureDemoArea(db: DbOrTx): Promise<{ id: number; name: string }[]> {
  const { province, district, subDistrict } = DEMO_AREA;
  await db.insert(provinces).values(province).onConflictDoNothing();
  await db.insert(districts).values({ ...district, provinceId: province.id }).onConflictDoNothing();
  await db.insert(subDistricts).values({ ...subDistrict, districtId: district.id }).onConflictDoNothing();

  const columns = { id: villages.id, name: villages.nameTh };
  const existing = await db.select(columns).from(villages).where(eq(villages.subDistrictId, subDistrict.id));
  if (existing.length > 0) return existing;

  return db
    .insert(villages)
    .values(DEMO_VILLAGES.map((v) => ({ subDistrictId: subDistrict.id, code: v.id, nameTh: v.name })))
    .returning(columns);
}
