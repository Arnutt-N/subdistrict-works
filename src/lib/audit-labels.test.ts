import { describe, expect, it } from 'vitest';
import { AUDIT_ACTION_LABELS, AUDIT_RESOURCE_LABELS, auditActionLabel, auditResourceLabel, isAuditResource } from './audit-labels';

describe('ชื่อไทยของประวัติการกระทำ', () => {
  it('ชื่อไม่ซ้ำกัน — ตัวกรองต้องแยกแต่ละรายการออก', () => {
    const actions = Object.values(AUDIT_ACTION_LABELS);
    const resources = Object.values(AUDIT_RESOURCE_LABELS);
    expect(new Set(actions).size).toBe(actions.length);
    expect(new Set(resources).size).toBe(resources.length);
  });

  it('ค่าที่ไม่รู้จักคืนชื่อดิบ', () => {
    expect(auditActionLabel('update_case_status')).toBe('เปลี่ยนสถานะเรื่อง');
    expect(auditActionLabel('old_action')).toBe('old_action');
    expect(auditResourceLabel('constructor')).toBe('constructor');
  });

  it('ตรวจค่า resource จาก URL ไม่ผ่าน prototype', () => {
    expect(isAuditResource('cases')).toBe(true);
    expect(isAuditResource('toString')).toBe(false);
  });
});
