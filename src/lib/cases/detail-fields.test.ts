import { describe, expect, it } from 'vitest';
import { changedDetailFields, UNASSIGNED_VALUE, type CaseDetailValues } from './detail-fields';

const CURRENT: CaseDetailValues = {
  officerId: 'off-1',
  departmentId: 'dept-1',
  priority: 'normal',
  budgetStatus: 'unspecified',
  budgetAmount: '50000',
  actionDetails: 'เทคอนกรีตแล้ว',
};

describe('changedDetailFields', () => {
  it('ไม่ได้แตะช่องไหนเลย ไม่มีช่องที่ต้องส่ง', () => {
    expect(changedDetailFields(CURRENT, {})).toEqual([]);
  });

  it('คืนเฉพาะช่องที่ค่าต่างจากปัจจุบัน', () => {
    expect(
      changedDetailFields(CURRENT, { officerId: UNASSIGNED_VALUE, priority: 'normal' }),
    ).toEqual([{ field: 'officerId', value: UNASSIGNED_VALUE }]);
  });

  it('แก้แล้วแก้กลับ ไม่นับว่าเปลี่ยน', () => {
    expect(changedDetailFields(CURRENT, { budgetAmount: '50000', actionDetails: 'เทคอนกรีตแล้ว' })).toEqual([]);
  });

  it('ช่องว่างหัวท้ายและเลขศูนย์นำหน้าไม่นับว่าเปลี่ยน เพราะ server จะปฏิเสธว่าเป็นค่าเดิม', () => {
    expect(changedDetailFields(CURRENT, { budgetAmount: '050000 ', actionDetails: ' เทคอนกรีตแล้ว\n' })).toEqual([]);
  });

  it('ล้างค่าส่งเป็นข้อความว่าง ไม่ใช่ตัดช่องทิ้ง', () => {
    expect(changedDetailFields(CURRENT, { budgetAmount: '', actionDetails: '' })).toEqual([
      { field: 'budgetAmount', value: '' },
      { field: 'actionDetails', value: '' },
    ]);
  });
});
