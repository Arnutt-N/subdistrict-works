/**
 * demo-content.ts — เนื้อหาสมมติสำหรับเดโม (pure data ไม่ต่อ DB)
 *
 * § ทุกอย่างในไฟล์นี้แต่งขึ้น: ไม่มีชื่อคน เบอร์โทร หมู่บ้าน หรือเหตุการณ์จริง
 *   เบอร์โทรใช้ช่วง 080-000-00xx และรหัสจังหวัด 99 ซึ่งไม่มีอยู่จริง
 */

export const DEMO_AREA = {
  province: { id: 99, code: '99', nameTh: 'เดโมบุรี', nameEn: 'Demo Buri' },
  district: { id: 9901, code: '01', districtCode: '9901', nameTh: 'เมืองเดโม', nameEn: 'Mueang Demo' },
  subDistrict: { id: 990101, code: '01', subDistrictCode: '990101', nameTh: 'เดโม', nameEn: 'Demo', postalCode: '00000' },
} as const;

export interface DemoStaff {
  email: string;
  fullName: string;
  role: 'officer' | 'chief' | 'head';
  departmentSlug: string;
}

export const DEMO_STAFF: readonly DemoStaff[] = [
  { email: 'head@sw.demo', fullName: 'วิภา ตัวอย่างดี', role: 'head', departmentSlug: 'clerk-office' },
  { email: 'chief@sw.demo', fullName: 'ธนา สาธิตกิจ', role: 'chief', departmentSlug: 'public-works' },
  { email: 'officer1@sw.demo', fullName: 'กิตติ ทดลองงาน', role: 'officer', departmentSlug: 'public-works' },
  { email: 'officer2@sw.demo', fullName: 'พิมพ์ใจ จำลองสุข', role: 'officer', departmentSlug: 'public-works' },
  { email: 'officer3@sw.demo', fullName: 'อรุณ ต้นแบบ', role: 'officer', departmentSlug: 'clerk-office' },
];

export const DEMO_CITIZENS: readonly string[] = [
  'สมชาย ใจดี', 'มาลี รักดี', 'ประเสริฐ สมมติ', 'จันทร์เพ็ญ ตัวอย่าง', 'บุญมี ทดสอบ', 'สุดา จำลอง',
  'วิชัย สาธิต', 'นงลักษณ์ ต้นแบบ', 'ทองดี ลองใช้', 'อำไพ เดโม', 'สมปอง ตัวอย่างงาน', 'รัตนา ทดลอง',
  'เกษม สมมติสุข', 'ละออ จำลองดี', 'ชูชัย สาธิตผล', 'พรทิพย์ ตัวอย่างใจ', 'สนิท ทดสอบดี', 'กัลยา ต้นแบบงาม',
];

export interface DemoCaseTemplate {
  categorySlug: string;
  departmentSlug: string;
  title: string;
  description: string;
  spot: string;
  urgent?: boolean;
  /** งบประมาณโดยประมาณ (บาท) — มีเฉพาะงานที่ต้องใช้งบ */
  budget?: number;
}

export const DEMO_CASE_TEMPLATES: readonly DemoCaseTemplate[] = [
  { categorySlug: 'roads-sidewalks', departmentSlug: 'public-works', title: 'ถนนเป็นหลุมบ่อ รถสัญจรลำบาก', description: 'ผิวถนนชำรุดเป็นหลุมลึกหลายจุด ช่วงฝนตกมีน้ำขังมองไม่เห็นหลุม รถจักรยานยนต์เสียหลักบ่อย', spot: 'ถนนสายหลักหน้าศาลากลางบ้าน', budget: 85000 },
  { categorySlug: 'roads-sidewalks', departmentSlug: 'public-works', title: 'ขอลูกรังซ่อมทางเข้าพื้นที่เกษตร', description: 'ทางเข้าแปลงนาทรุดตัวหลังฝนตกหนัก รถขนผลผลิตผ่านไม่ได้', spot: 'ทางเข้าแปลงนาด้านทิศเหนือ', budget: 42000 },
  { categorySlug: 'electricity-lighting', departmentSlug: 'public-works', title: 'ไฟส่องสว่างดับหลายดวง', description: 'ไฟถนนดับต่อเนื่องกัน 4 ต้น ทำให้ช่วงกลางคืนมืดและไม่ปลอดภัย', spot: 'ทางเข้าหมู่บ้านถึงสามแยก', urgent: true },
  { categorySlug: 'electricity-lighting', departmentSlug: 'public-works', title: 'ขอติดตั้งไฟส่องสว่างเพิ่ม', description: 'จุดเลี้ยวไม่มีไฟส่องสว่าง อยากให้ติดตั้งเพิ่มเพื่อความปลอดภัยของเด็กนักเรียน', spot: 'ทางโค้งหน้าโรงเรียน', budget: 36000 },
  { categorySlug: 'water-supply', departmentSlug: 'public-works', title: 'น้ำประปาไหลอ่อนช่วงเช้า', description: 'น้ำประปาไหลอ่อนมากช่วง 06.00 ถึง 08.00 น. ติดต่อกันหลายวัน', spot: 'ซอย 3 ท้ายหมู่บ้าน' },
  { categorySlug: 'water-supply', departmentSlug: 'public-works', title: 'ท่อประปาแตก น้ำรั่วตลอดเวลา', description: 'ท่อเมนแตกใต้ดิน น้ำไหลออกมาบนผิวถนนตลอดทั้งวัน', spot: 'ข้างประปาหมู่บ้าน', urgent: true },
  { categorySlug: 'drainage', departmentSlug: 'public-works', title: 'ท่อระบายน้ำอุดตัน น้ำท่วมขัง', description: 'เศษใบไม้และดินอุดตันฝาท่อ ฝนตกแล้วน้ำท่วมขังหน้าบ้านหลายหลัง', spot: 'หน้าตลาดชุมชน', urgent: true },
  { categorySlug: 'drainage', departmentSlug: 'public-works', title: 'ฝาท่อระบายน้ำชำรุด', description: 'ฝาท่อแตกเป็นช่องกว้าง เกรงว่าเด็กหรือผู้สูงอายุจะตกลงไป', spot: 'ทางเท้าหน้าศูนย์พัฒนาเด็กเล็ก', budget: 12000 },
  { categorySlug: 'waste-management', departmentSlug: 'clerk-office', title: 'ขยะตกค้าง ยังไม่มีรถมาเก็บ', description: 'ขยะกองสะสมที่จุดทิ้งรวมเกินรอบเก็บปกติ เริ่มส่งกลิ่น', spot: 'จุดทิ้งขยะรวมปากซอย' },
  { categorySlug: 'environment', departmentSlug: 'clerk-office', title: 'มีการเผาหญ้าริมทาง ควันรบกวน', description: 'มีการเผาหญ้าช่วงเย็นเกือบทุกวัน ควันเข้าบ้านผู้ป่วยทางเดินหายใจ', spot: 'ริมคลองส่งน้ำ' },
  { categorySlug: 'health-sanitation', departmentSlug: 'clerk-office', title: 'ขอพ่นหมอกควันกำจัดยุงลาย', description: 'ยุงชุกชุมหลังน้ำท่วมขัง ขอให้เจ้าหน้าที่ลงพื้นที่พ่นหมอกควัน', spot: 'รอบวัดและโรงเรียน' },
  { categorySlug: 'stray-animals', departmentSlug: 'clerk-office', title: 'สุนัขจรจัดรวมฝูงหน้าโรงเรียน', description: 'สุนัขจรจัดประมาณ 6 ตัวรวมฝูงช่วงเช้า เด็กนักเรียนกลัวเดินผ่าน', spot: 'หน้าประตูโรงเรียน' },
  { categorySlug: 'parks', departmentSlug: 'public-works', title: 'เครื่องออกกำลังกายชำรุด', description: 'เครื่องออกกำลังกายกลางแจ้งหักและมีส่วนแหลมคม', spot: 'ลานกีฬาหมู่บ้าน', budget: 18000 },
  { categorySlug: 'traffic', departmentSlug: 'public-works', title: 'กระจกโค้งแตก มองไม่เห็นรถสวน', description: 'กระจกโค้งบริเวณสามแยกแตก รถสวนกันเกือบเฉี่ยวชนหลายครั้ง', spot: 'สามแยกกลางหมู่บ้าน', budget: 6500 },
  { categorySlug: 'social-welfare', departmentSlug: 'clerk-office', title: 'สอบถามการลงทะเบียนเบี้ยผู้สูงอายุ', description: 'ผู้สูงอายุในบ้านเพิ่งอายุครบ 60 ปี ต้องการทราบเอกสารที่ต้องเตรียม', spot: 'บ้านเลขที่สมมติ 99' },
];

export const DEMO_FEEDBACK: readonly { rating: number; comment: string | null }[] = [
  { rating: 5, comment: 'เจ้าหน้าที่มาเร็วมาก ขอบคุณครับ' },
  { rating: 5, comment: 'ติดตามเรื่องได้ตลอด สะดวกดี' },
  { rating: 4, comment: 'งานเรียบร้อยดี รอนานกว่าที่คิดเล็กน้อย' },
  { rating: 5, comment: null },
  { rating: 4, comment: 'แจ้งผ่าน LINE ง่ายดี' },
  { rating: 3, comment: 'อยากให้แจ้งวันที่จะเข้าซ่อมล่วงหน้า' },
];

export const DEMO_QUEUE: readonly { category: 'technician' | 'government'; serviceType: string; note: string | null }[] = [
  { category: 'technician', serviceType: 'ตรวจสอบไฟส่องสว่างหน้าบ้าน', note: 'สะดวกช่วงเช้า' },
  { category: 'government', serviceType: 'ชำระภาษีที่ดินและสิ่งปลูกสร้าง', note: null },
  { category: 'technician', serviceType: 'ขอรังวัดแนวท่อระบายน้ำ', note: 'มีท่อเดิมอยู่แล้ว' },
  { category: 'government', serviceType: 'ลงทะเบียนเบี้ยยังชีพผู้สูงอายุ', note: 'มากับญาติ' },
  { category: 'technician', serviceType: 'ตรวจจุดน้ำประปารั่ว', note: null },
  { category: 'government', serviceType: 'ยื่นขออนุญาตก่อสร้าง', note: 'เตรียมแบบบ้านมาแล้ว' },
];

export interface DemoChat {
  displayName: string;
  mode: 'bot_active' | 'waiting_handoff' | 'human_active' | 'resolved';
  /** [ผู้ส่ง, ข้อความ] เรียงตามเวลา */
  messages: readonly (readonly ['user' | 'bot' | 'admin', string])[];
  csat?: number;
}

export const DEMO_CHATS: readonly DemoChat[] = [
  {
    displayName: 'มาลี (เดโม)', mode: 'waiting_handoff',
    messages: [
      ['user', 'สวัสดีค่ะ ไฟหน้าบ้านดับมา 3 วันแล้ว'],
      ['bot', 'สวัสดีครับ ต้องการแจ้งเรื่องใหม่หรือติดต่อเจ้าหน้าที่ครับ'],
      ['user', 'ขอคุยกับเจ้าหน้าที่ค่ะ'],
    ],
  },
  {
    displayName: 'บุญมี (เดโม)', mode: 'human_active',
    messages: [
      ['user', 'ช่างจะเข้ามาวันไหนครับ'],
      ['admin', 'ช่างนัดเข้าพื้นที่พรุ่งนี้ช่วงเช้าครับ'],
      ['user', 'ขอบคุณครับ จะรออยู่บ้าน'],
    ],
  },
  {
    displayName: 'สุดา (เดโม)', mode: 'resolved', csat: 5,
    messages: [
      ['user', 'ท่อหน้าบ้านซ่อมเรียบร้อยแล้วนะคะ'],
      ['admin', 'ขอบคุณที่แจ้งครับ ขอปิดการสนทนานะครับ'],
    ],
  },
  {
    displayName: 'วิชัย (เดโม)', mode: 'bot_active',
    messages: [
      ['user', 'เปิดทำการกี่โมง'],
      ['bot', 'เปิดทำการวันจันทร์ถึงศุกร์ เวลา 08:30 ถึง 16:30 น. ครับ'],
    ],
  },
  {
    displayName: 'รัตนา (เดโม)', mode: 'resolved', csat: 4,
    messages: [
      ['user', 'อยากทราบขั้นตอนขออนุญาตก่อสร้างค่ะ'],
      ['admin', 'จองคิวนัดหมายผ่านเว็บแล้วนำแบบบ้านมาด้วยได้เลยครับ'],
    ],
  },
];

export const DEMO_REPLY_OBJECTS: readonly { objectId: string; name: string; category: string; text: string }[] = [
  { objectId: 'demo-office-hours', name: 'เวลาทำการ', category: 'ข้อมูลทั่วไป', text: 'เปิดทำการวันจันทร์ถึงศุกร์ เวลา 08:30 ถึง 16:30 น. หยุดวันหยุดราชการ' },
  { objectId: 'demo-elder-docs', name: 'เอกสารเบี้ยผู้สูงอายุ', category: 'สวัสดิการ', text: 'เตรียมบัตรประชาชน ทะเบียนบ้าน และสมุดบัญชีธนาคารของผู้มีสิทธิ' },
  { objectId: 'demo-water-outage', name: 'แจ้งน้ำไม่ไหล', category: 'สาธารณูปโภค', text: 'หากน้ำไม่ไหลเกิน 2 ชั่วโมง กรุณาแจ้งหมู่บ้านและจุดสังเกต เจ้าหน้าที่จะตรวจสอบให้' },
];

export const DEMO_INTENTS: readonly { name: string; description: string; keywords: readonly string[]; objectId: string }[] = [
  { name: 'ถามเวลาทำการ', description: 'ตอบวันและเวลาเปิดทำการ', keywords: ['เวลาทำการ', 'เปิดวันไหน', 'เปิดกี่โมง'], objectId: 'demo-office-hours' },
  { name: 'เบี้ยผู้สูงอายุ', description: 'ตอบเอกสารที่ต้องใช้ลงทะเบียน', keywords: ['เบี้ยผู้สูงอายุ', 'เบี้ยยังชีพ', 'ลงทะเบียนผู้สูงอายุ'], objectId: 'demo-elder-docs' },
  { name: 'น้ำไม่ไหล', description: 'แนะนำวิธีแจ้งเหตุประปา', keywords: ['น้ำไม่ไหล', 'น้ำไหลอ่อน', 'ประปาดับ'], objectId: 'demo-water-outage' },
];

/** § มีเฉพาะ sent กับ draft — ห้ามใส่ scheduled เพราะ cron broadcast-send จะหยิบไปส่งจริง */
export const DEMO_BROADCASTS: readonly { title: string; text: string; status: 'sent' | 'draft'; daysAgo: number; recipients: number; failed: number }[] = [
  { title: 'แจ้งปิดซ่อมท่อประปา', text: 'พรุ่งนี้ 09:00 ถึง 12:00 น. น้ำประปาหยุดจ่ายชั่วคราวเพื่อซ่อมท่อ กรุณาสำรองน้ำไว้ใช้', status: 'sent', daysAgo: 4, recipients: 486, failed: 3 },
  { title: 'เชิญร่วมประชุมประชาคม', text: 'ขอเชิญร่วมประชุมประชาคมวันเสาร์นี้ เวลา 09:00 น. ที่ศาลาประชาคม', status: 'sent', daysAgo: 12, recipients: 471, failed: 1 },
  { title: 'วันพ่นหมอกควันกำจัดยุง', text: 'สัปดาห์หน้าเจ้าหน้าที่จะพ่นหมอกควันตามหมู่บ้าน กรุณาปิดภาชนะใส่อาหารและน้ำดื่ม', status: 'draft', daysAgo: 0, recipients: 0, failed: 0 },
];
