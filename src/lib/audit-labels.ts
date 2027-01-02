import type { AuditAction } from '@/lib/audit';

/**
 * ชื่อไทยของการกระทำในประวัติ — ใช้ทั้งรายการและตัวกรองของ /admin/audit
 *
 * § เป็น Record ของ AuditAction ทั้งชุดโดยตั้งใจ: เพิ่ม action ใหม่ใน AUDIT_ACTIONS แล้วลืมใส่ชื่อไทย
 * typecheck จะล้มทันที ไม่ปล่อยให้ชื่อดิบอย่าง `update_case_status` หลุดไปบนหน้าจอ
 */
export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  access_denied: 'ถูกปฏิเสธการเข้าถึง',
  login_success: 'เข้าสู่ระบบ',
  login_failure: 'เข้าสู่ระบบไม่สำเร็จ',
  logout: 'ออกจากระบบ',
  liff_login: 'เข้าสู่ระบบผ่าน LINE',
  submit_case: 'แจ้งเรื่องใหม่',
  view_case: 'เปิดดูเรื่อง',
  update_case_status: 'เปลี่ยนสถานะเรื่อง',
  assign_case: 'มอบหมายเรื่อง',
  change_case_department: 'เปลี่ยนหน่วยงานของเรื่อง',
  update_case_priority: 'เปลี่ยนความเร่งด่วน',
  update_case_budget: 'เปลี่ยนสถานะงบประมาณ',
  update_case_budget_amount: 'แก้ไขวงเงินงบประมาณ',
  update_case_action_details: 'แก้ไขผลการดำเนินการ',
  add_case_comment: 'เพิ่มบันทึกในเรื่อง',
  create_user: 'สร้างบัญชีผู้ใช้',
  update_user_role: 'เปลี่ยนบทบาทผู้ใช้',
  role_tier_update: 'แก้ไขสิทธิ์ตามระดับ',
  reset_user_password: 'ตั้งรหัสผ่านใหม่ให้ผู้ใช้',
  profile_update: 'แก้ไขโปรไฟล์',
  password_change: 'เปลี่ยนรหัสผ่าน',
  password_change_failure: 'เปลี่ยนรหัสผ่านไม่สำเร็จ',
  password_reset_requested: 'ขอรีเซ็ตรหัสผ่าน',
  password_reset_failure: 'รีเซ็ตรหัสผ่านไม่สำเร็จ',
  password_reset_success: 'รีเซ็ตรหัสผ่านสำเร็จ',
  consent_withdrawn: 'ถอนความยินยอม',
  consent_withdraw_denied: 'ถอนความยินยอมไม่สำเร็จ',
  department_create: 'เพิ่มหน่วยงาน',
  department_update: 'แก้ไขหน่วยงาน',
  department_activate: 'เปิดใช้งานหน่วยงาน',
  department_deactivate: 'ปิดใช้งานหน่วยงาน',
  department_delete: 'ลบหน่วยงาน',
  category_create: 'เพิ่มหมวดหมู่',
  category_update: 'แก้ไขหมวดหมู่',
  category_activate: 'เปิดใช้งานหมวดหมู่',
  category_deactivate: 'ปิดใช้งานหมวดหมู่',
  activate_user: 'เปิดใช้งานบัญชีผู้ใช้',
  deactivate_user: 'ระงับบัญชีผู้ใช้',
  citizen_update: 'แก้ไขข้อมูลประชาชน',
  citizen_activate: 'เปิดใช้งานบัญชีประชาชน',
  citizen_deactivate: 'ระงับบัญชีประชาชน',
  citizen_set_cid: 'ผูกเลขบัตรประชาชน',
  citizen_unlink_line: 'ถอดการผูก LINE ของประชาชน',
  citizen_delete: 'ลบบัญชีประชาชน',
  responsible_create: 'เพิ่มการจับคู่ผู้รับผิดชอบ',
  responsible_update: 'แก้ไขการจับคู่ผู้รับผิดชอบ',
  responsible_activate: 'เปิดใช้งานการจับคู่ผู้รับผิดชอบ',
  responsible_deactivate: 'ปิดใช้งานการจับคู่ผู้รับผิดชอบ',
  responsible_delete: 'ลบการจับคู่ผู้รับผิดชอบ',
  chatbot_settings_update: 'แก้ไขการตั้งค่าบอท',
  system_setting_update: 'แก้ไขการตั้งค่าระบบ',
  api_connection_update: 'ตรวจการเชื่อมต่อภายนอก',
  mcp_tool_call: 'เรียกใช้เครื่องมือผ่าน MCP',
  faq_create: 'เพิ่ม FAQ',
  faq_update: 'แก้ไข FAQ',
  faq_delete: 'ปิดใช้งาน FAQ',
  intent_create: 'เพิ่มหมวดเจตนา',
  intent_update: 'แก้ไขหมวดเจตนา',
  intent_delete: 'ลบหมวดเจตนา',
  reply_object_create: 'สร้างรูปแบบคำตอบ',
  reply_object_update: 'แก้ไขรูปแบบคำตอบ',
  reply_object_delete: 'ลบรูปแบบคำตอบ',
  broadcast_create: 'สร้างประกาศ',
  broadcast_view: 'เปิดดูประกาศ',
  broadcast_send: 'ส่งประกาศ',
  broadcast_delete: 'ยกเลิกประกาศ',
  rich_menu_create: 'สร้างริชเมนู',
  rich_menu_sync: 'ซิงค์ริชเมนู',
  rich_menu_publish: 'ตั้งเป็นเมนูหลัก',
  rich_menu_image_upload: 'อัปโหลดรูปริชเมนู',
  rich_menu_alias_update: 'แก้ไขนามแฝงริชเมนู',
  rich_menu_update: 'แก้ไขริชเมนู',
  rich_menu_assign: 'กำหนดริชเมนูรายคน',
  rich_menu_unassign: 'ปลดริชเมนูรายคน',
  rich_menu_delete: 'ลบริชเมนู',
  canned_create: 'เพิ่มข้อความสำเร็จรูป',
  canned_update: 'แก้ไขข้อความสำเร็จรูป',
  canned_delete: 'ลบข้อความสำเร็จรูป',
  media_upload: 'อัปโหลดไฟล์สื่อ',
  media_delete: 'ลบไฟล์สื่อ',
  import_case: 'นำเข้าเรื่องย้อนหลัง',
  queue_booking_create: 'จองคิว',
  queue_booking_update: 'แก้ไขคิว',
  case_export_csv: 'ส่งออกเรื่องเป็น CSV',
};

/** ประเภทข้อมูลที่ถูกกระทำ — ตัวกรองและการตรวจค่าจาก URL อ่านจากชุดนี้ที่เดียว */
export const AUDIT_RESOURCE_LABELS: Record<string, string> = {
  cases: 'เรื่องร้องเรียน',
  users: 'บัญชีผู้ใช้',
  auth: 'การเข้าสู่ระบบ',
  departments: 'หน่วยงาน',
  categories: 'หมวดหมู่',
  consent: 'ความยินยอม',
  queue_bookings: 'คิวนัดหมาย',
  legacy_responsible_map: 'ผู้รับผิดชอบย้อนหลัง',
  tier_roles: 'สิทธิ์ตามระดับ',
  system_settings: 'ตั้งค่าระบบ',
  api_connections: 'การเชื่อมต่อภายนอก',
  chat_settings: 'ตั้งค่าบอท',
  chat_faq: 'FAQ',
  chat_intents: 'หมวดเจตนา',
  chat_reply_objects: 'รูปแบบคำตอบ',
  chat_canned_responses: 'ข้อความสำเร็จรูป',
  chat_broadcasts: 'ประกาศ',
  rich_menus: 'ริชเมนู',
  rich_menu_aliases: 'นามแฝงริชเมนู',
  line_users: 'เพื่อน LINE',
  media_files: 'ไฟล์สื่อ',
  mcp_tool: 'เครื่องมือ MCP',
};

function labelOf(labels: Record<string, string>, key: string): string {
  return Object.hasOwn(labels, key) ? labels[key]! : key;
}

/** ค่าที่ไม่รู้จัก (แถวเก่าก่อนเปลี่ยนชื่อ) คืนชื่อดิบ — ประวัติต้องไม่มีแถวที่อ่านไม่ออกว่าเกิดอะไร */
export function auditActionLabel(action: string): string {
  return labelOf(AUDIT_ACTION_LABELS, action);
}

export function auditResourceLabel(resource: string): string {
  return labelOf(AUDIT_RESOURCE_LABELS, resource);
}

export function isAuditResource(resource: string): boolean {
  return Object.hasOwn(AUDIT_RESOURCE_LABELS, resource);
}
