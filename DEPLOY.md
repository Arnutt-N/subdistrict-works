# คู่มือ Deploy สำหรับผู้ดูแลระบบ (Non-IT)

> **ระบบรับเรื่องร้องเรียน Subdistrict Works**
> คู่มือนี้เขียนให้ผู้ดูแลระบบสามารถทำตามได้ทีละขั้น ใช้เวลาประมาณ 1-2 ชั่วโมง
>
> เมื่อทำเสร็จ เว็บไซต์จะออนไลน์ให้ประชาชนใช้งานได้ผ่านลิงก์ เช่น `https://subdistrict-works.vercel.app`

---

## สิ่งที่คุณจะได้เรียนรู้ (ภาพรวม)

เว็บไซต์ของเราใช้บริการออนไลน์ทั้งหมด **5 ตัว**:

| ลำดับ | บริการ | หน้าที่ | ค่าใช้จ่าย |
|---|---|---|---|
| 1 | **GitHub** | เก็บไฟล์โค้ดของเว็บไซต์ | ฟรี |
| 2 | **Neon** | เก็บข้อมูล (ฐานข้อมูล PostgreSQL) | ฟรี |
| 3 | **Upstash** (Redis) | ช่วยป้องกันสแปม (Rate Limiting) และ Live Cache | ฟรี |
| 4 | **cron-job.org** | ตัวตั้งเวลาทำงานอัตโนมัติ (Cron 9 รายการ) | ฟรี |
| 5 | **Vercel** | นำเว็บไซต์ขึ้นออนไลน์สู่สาธารณะ | ฟรี |

> [หมายเหตุ] **ทำไมใช้ cron-job.org แทน Vercel Cron?** Vercel แบบฟรี (Hobby) จำกัดให้รัน Cron ได้เพียง **วันละ 1 ครั้ง** แต่ระบบรับเรื่องร้องเรียนจำเป็นต้องประมวลผลอัตโนมัติหลายส่วนตลอดวัน (ปิดเคสเก่า, ลบ hash ป้องกันสแปม, ลบ audit log ตามอายุ, สรุปสถิติ, ส่งบรอดแคสต์ LINE, สลับ Rich Menu, และ Health check) จึงใช้ cron-job.org ฟรีแทน

> [คำแนะนำ] ทำตามลำดับ 1 -> 2 -> 3 -> 4 -> 5 อย่าข้ามขั้น เพราะแต่ละขั้นจะสร้างรหัสผ่านหรือลิงก์ที่ต้องนำไปใช้ในขั้นถัดไป

---

## ก่อนเริ่ม: เตรียมข้อมูล

ให้เตรียมสิ่งเหล่านี้ให้พร้อม:

- [ ] **อีเมล** (แนะนำอีเมลหน่วยงาน เช่น `@sw.demo`) - ใช้สมัครบริการทั้งหมด
- [ ] **เบอร์โทรศัพท์** (บางบริการจำเป็นต้องยืนยันตัวตน)
- [ ] **เว็บเบราว์เซอร์** เช่น Google Chrome หรือ Microsoft Edge (เวอร์ชันล่าสุด)
- [ ] **ไฟล์โค้ด** - อยู่ในโฟลเดอร์โปรเจกต์นี้

> [คำเตือนสำคัญ] จดบันทึกรหัสผ่าน ลิงก์ และคีย์ทุกตัวที่ได้รับ ลงในโปรแกรมจดบันทึกเฉพาะ (เช่น Notepad) แยกไว้ต่างหาก

---

## ขั้นที่ 1: สมัคร GitHub และเตรียมที่เก็บโค้ด

GitHub คือที่เก็บไฟล์โค้ดบนคลาวด์สำหรับนำไปเชื่อมโยงกับ Vercel

### 1.1 สมัคร GitHub
1. เปิดเว็บ **https://github.com/signup**
2. ใส่ **อีเมล** -> **รหัสผ่าน** -> **ชื่อผู้ใช้** (username)
3. กดยืนยันตัวตนและยืนยันอีเมลตามลิงก์ที่ได้รับ

### 1.2 สร้าง Repository (ที่เก็บโค้ด)
1. หลังล็อกอิน คลิกเครื่องหมาย **+** มุมขวาบน -> เลือก **New repository**
2. ตั้งชื่อ เช่น `subdistrict-works`
3. เลือก **Private** (ส่วนตัว เพื่อความปลอดภัย)
4. คลิก **Create repository**

### 1.3 อัปโหลดไฟล์โค้ดขึ้น GitHub
ใช้โปรแกรม **GitHub Desktop** (https://desktop.github.com):
1. ติดตั้งแล้วล็อกอินด้วยบัญชี GitHub
2. คลิก **File -> Add local repository**
3. เลือกโฟลเดอร์โปรเจกต์
4. พิมพ์ข้อความในช่อง Summary เช่น `initial commit`
5. คลิก **Commit to main** แล้วคลิก **Push origin**

---

## ขั้นที่ 2: สมัคร Neon (ฐานข้อมูล PostgreSQL)

Neon ทำหน้าที่เก็บข้อมูลทั้งหมด (เรื่องร้องเรียน, ผู้ใช้, ภูมิศาสตร์, แชท)

### 2.1 สมัคร Neon และสร้าง Project
1. เปิดเว็บ **https://neon.com** แล้วล็อกอินด้วย GitHub
2. คลิก **New Project** ตั้งชื่อ เช่น `subdistrict-works`
3. เลือก Region: **AWS Asia Pacific (Singapore)**

### 2.2 คัดลอก Connection String (ที่อยู่ฐานข้อมูล)
กดปุ่ม **Connect** แล้วคัดลอกสองค่า:

| ตัวแปร | ตัวเลือก Connection pooling | ใช้กับ |
|---|---|---|
| `DATABASE_URL` | เปิด (ชื่อโฮสต์มีคำว่า `-pooler`) | เว็บไซต์บน Vercel |
| `DATABASE_URL_UNPOOLED` | ปิด | คำสั่งสร้างตารางจากเครื่องของคุณ |

### 2.3 ที่เก็บไฟล์ภาพ (ตัวเลือกเสริม)
การแนบภาพต้องมีที่เก็บไฟล์ที่ใช้โปรโตคอล S3 เช่น Cloudflare R2 หรือ Supabase Storage ตั้ง bucket เป็น **Private** เสมอ
ถ้าไม่ตั้งค่าเลย ระบบส่วนอื่นยังใช้ได้ตามปกติ แต่ถ้าตั้ง `S3_*` ไม่ครบ การ build จะถูกบล็อก

---

## ขั้นที่ 3: สมัคร Upstash Redis (สำหรับป้องกันสแปมและ Live Cache)

Upstash Redis ทำหน้าที่จำกัดอัตราการส่งเรื่อง (Rate Limiting) และซิงค์ Live Chat:

### 3.1 สมัคร Upstash
1. เปิดเว็บ **https://upstash.com**
2. คลิก **Login** -> **Login with GitHub**

### 3.2 สร้าง Redis Database
1. คลิก **Create Database**
2. ตั้งชื่อ: `sw-redis`
3. เลือก Region: **AWS ap-southeast-1 (Singapore)**
4. คลิก **Create**

### 3.3 คัดลอกข้อมูลการเชื่อมต่อ
ในหน้าแสดงข้อมูล Database ส่วน **REST API**:
1. คัดลอก **UPSTASH_REDIS_REST_URL** (รูปแบบ `https://...upstash.io`)
2. คัดลอก **UPSTASH_REDIS_REST_TOKEN** (ต้องยาว >= 16 ตัวอักษร)

---

## ขั้นที่ 4: สมัคร cron-job.org (ตัวตั้งเวลางานอัตโนมัติทั้ง 9 รายการ)

ระบบมีงานอัตโนมัติ 9 รายการที่ต้องตั้งเวลาให้ทำงานผ่าน https://cron-job.org:

### 4.1 สมัคร cron-job.org
1. เปิดเว็บ **https://cron-job.org/en/**
2. คลิก **REGISTER** -> กรอกอีเมลและรหัสผ่าน -> ยืนยันอีเมล

### 4.2 สิ่งที่ต้องเตรียม
- **URL เว็บไซต์:** `https://<ชื่อโปรเจกต์>.vercel.app` (ได้หลัง Deploy ในขั้นที่ 6)
- **CRON_SECRET:** สตริงสุ่มยาว >= 16 ตัวอักษร (สร้างในขั้นที่ 5)

### 4.3 สร้าง Cron Jobs ทั้ง 9 รายการ
ในแดชบอร์ด cron-job.org คลิก **CREATE CRONJOB** สำหรับแต่ละรายการ:

| # | ชื่อ Job | URL Path | Schedule | คำอธิบายงาน |
|---|---|---|---|---|
| 1 | `close-stale` | `/api/cron/close-stale` | `0 8 * * *` | ปิดเคสที่เสร็จสิ้น (done) เกิน 7 วัน (ทุกวัน เวลา 08:00) |
| 2 | `cleanup-hashes` | `/api/cron/cleanup-hashes` | `30 8 * * *` | ลบ hash ป้องกันสแปมที่หมดอายุ (ทุกวัน เวลา 08:30) |
| 3 | `cleanup-audit-logs` | `/api/cron/cleanup-audit-logs` | `0 2 * * *` | ลบประวัติ Audit Logs ที่เก่ากว่ากำหนด (ทุกวัน เวลา 02:00) |
| 4 | `stats-refresh` | `/api/cron/stats-refresh` | `0 9 * * *` | อัปเดตตารางสถิติสรุปรายวัน (ทุกวัน เวลา 09:00) |
| 5 | `broadcast-send` | `/api/cron/broadcast-send` | `*/30 * * * *` | ตรวจสอบและส่ง LINE Broadcast ที่ตั้งเวลาไว้ (ทุก 30 นาที) |
| 6 | `rich-menu-display` | `/api/cron/rich-menu-display` | `0 * * * *` | สลับเปิด/ปิด Rich Menu อัตโนมัติตามช่วงเวลา (ทุก 1 ชั่วโมง) |
| 7 | `case-notifications` | `/api/cron/case-notifications` | `*/5 * * * *` | ส่ง outbox แจ้งเตือนเรื่องใหม่ที่รอ retry (ทุก 5 นาที) |
| 8 | `queue-notify` | `/api/cron/queue-notify` | `*/5 * * * *` | ส่งแจ้งเตือน LINE ยืนยันการจองคิวที่ค้าง pending (ทุก 5 นาที) |
| 9 | `ping` | `/api/cron/ping` | `*/15 * * * *` | ตรวจสอบความพร้อม + ประมวลผล LINE recovery (ทุก 15 นาที) |

**การตั้งค่าในแต่ละ Job:**
1. **URL:** `https://<URL-เว็บของคุณ><URL Path>`
2. **Request Method:** ต้องเลือก **`GET`** เท่านั้น
3. **Request Headers:**
   - Name: `Authorization`
   - Value: `Bearer <CRON_SECRET-ของคุณ>` (มีคำว่า `Bearer ` นำหน้า)
4. **Schedule:** เลือกตามตารางด้านบน

---

## ขั้นที่ 5: สร้างรหัสลับความปลอดภัย 4 รายการ

สร้างสตริงสุ่มยาว ๆ แต่ละตัวไม่ซ้ำกัน (ห้ามใช้ค่าเดียวกัน):

### 5.1 AUTH_SECRET (เซ็น session และ JWT ของเจ้าหน้าที่)
- ความยาว: >= 32 ตัวอักษร
- สร้างผ่าน Terminal: `openssl rand -base64 32`

### 5.2 CID_HMAC_KEY (เข้ารหัสเลขบัตรประชาชน 13 หลัก ตาม PDPA)
- ความยาว: >= 32 ตัวอักษร
- สร้างผ่าน Terminal: `openssl rand -base64 32`

### 5.3 LINE_ID_HMAC_KEY (เข้ารหัสสร้างนามแฝง LINE ID ตาม PDPA)
- ความยาว: >= 32 ตัวอักษร (ห้ามใช้ค่าเดียวกับ CID_HMAC_KEY)
- สร้างผ่าน Terminal: `openssl rand -base64 32`

### 5.4 CRON_SECRET (ยืนยันตัวตนงานอัตโนมัติจาก cron-job.org)
- ความยาว: >= 16 ตัวอักษร
- สร้างผ่าน Terminal: `openssl rand -hex 16`

---

## ขั้นที่ 6: สมัคร Vercel และตั้งค่า Environment Variables

### 6.1 สมัคร Vercel
1. เปิดเว็บ **https://vercel.com** -> ล็อกอินด้วย GitHub
2. คลิก **Add New... -> Project** -> เลือก Import โปรเจกต์ `subdistrict-works`

### 6.2 กรอก Environment Variables ใน Vercel
ในหน้า Configure Project ขยายส่วน **Environment Variables** แล้วเพิ่มค่าทั้งหมด:

| Key | Value ตัวอย่าง | ที่มา |
|---|---|---|
| `DATABASE_URL` | connection string แบบ pooled จาก Neon | ขั้นที่ 2.2 |
| `UPSTASH_REDIS_REST_URL` | `https://xxx.upstash.io` | ขั้นที่ 3.3 |
| `UPSTASH_REDIS_REST_TOKEN` | สตริง token จาก Upstash | ขั้นที่ 3.3 |
| `AUTH_SECRET` | สตริงสุ่ม >= 32 ตัวอักษร | ขั้นที่ 5.1 |
| `CID_HMAC_KEY` | สตริงสุ่ม >= 32 ตัวอักษร | ขั้นที่ 5.2 |
| `LINE_ID_HMAC_KEY` | สตริงสุ่ม >= 32 ตัวอักษร | ขั้นที่ 5.3 |
| `CRON_SECRET` | สตริงสุ่ม >= 16 ตัวอักษร | ขั้นที่ 5.4 |
| `AUTH_URL` | `https://<ชื่อโปรเจกต์>.vercel.app` (หรือใส่ชั่วคราวก่อน) | ขั้นที่ 6 |
| `S3_ENDPOINT` | ที่อยู่ S3 ของผู้ให้บริการ | ตัวเลือกเสริม (ขั้นที่ 2.3) |
| `S3_REGION` | `auto` หรือชื่อ region | ตัวเลือกเสริม (ขั้นที่ 2.3) |
| `S3_BUCKET` | `media` | ตัวเลือกเสริม (ขั้นที่ 2.3) |
| `S3_ACCESS_KEY_ID` | Access key ของผู้ให้บริการ | ตัวเลือกเสริม (ขั้นที่ 2.3) |
| `S3_SECRET_ACCESS_KEY` | Secret key ของผู้ให้บริการ | ตัวเลือกเสริม (ขั้นที่ 2.3) |
| `LINE_CHANNEL_SECRET` | Channel secret จาก LINE Developers | ตัวเลือกเสริม (LINE OA) |
| `LINE_CHANNEL_ACCESS_TOKEN` | Access token จาก LINE Developers | ตัวเลือกเสริม (LINE OA) |
| `NEXT_PUBLIC_LIFF_ID` | LIFF ID จาก LINE Developers | ตัวเลือกเสริม (LINE LIFF) |
| `LINE_LOGIN_CHANNEL_ID` | Channel ID ของ LINE Login | ต้องตั้งคู่กับ `NEXT_PUBLIC_LIFF_ID` |

### 6.3 Deploy ครั้งแรก
1. คลิกปุ่ม **Deploy**
2. รอประมาณ 2-3 นาทีจนขึ้นข้อความสำเร็จ
3. จดบันทึกโดเมนที่ได้ เช่น `https://subdistrict-works.vercel.app`

---

## ขั้นที่ 7: อัปเดต AUTH_URL และเตรียมฐานข้อมูล (Migrate & Seed)

### 7.1 อัปเดต AUTH_URL ให้ตรงกับโดเมนจริง
1. ใน Vercel ไปที่ **Settings -> Environment Variables**
2. แก้ไข `AUTH_URL` เป็น URL เว็บจริง เช่น `https://subdistrict-works.vercel.app` (ห้ามมี `/` ปิดท้าย)
3. ไปที่แท็บ **Deployments** -> คลิกปุ่มจุด 3 จุด -> **Redeploy**

### 7.2 สร้างตารางในฐานข้อมูล
ใส่ `DATABASE_URL` และ `DATABASE_URL_UNPOOLED` ใน `.env.local` บนเครื่องของคุณ แล้วรัน:
```bash
npx drizzle-kit migrate
```

> ฐานข้อมูลเดโมรุ่นเก่าที่มีผู้ใช้ LINE อยู่แล้ว ต้องอ่านหัวข้อ "ความเสี่ยง" ใน [docs/demo/showcase-prd.md](docs/demo/showcase-prd.md) ก่อน

### 7.3 ใส่ข้อมูลตั้งต้นและข้อมูลสมมติ
ตั้ง `SEED_ADMIN_PASSWORD` (อย่างน้อย 12 ตัวอักษร) และ `LINE_ID_HMAC_KEY` (ค่าเดียวกับบน Vercel) ใน `.env.local` ก่อน:
```bash
# 1. หน่วยงาน หมวดหมู่เรื่อง และบัญชีผู้ดูแลระบบ
npx tsx scripts/seed.ts

# 2. จังหวัด อำเภอ และตำบล
npx tsx scripts/seed-geodata.ts

# 3. คำถามที่พบบ่อยของแชตบอท
npx tsx scripts/seed-faq.ts

# 4. ข้อมูลสมมติทั้งหมดของเดโม (ข้ามให้เองถ้าเคยเติมแล้ว)
DEMO_SEED=yes npx tsx scripts/seed-demo.ts
```

---

## ขั้นที่ 8: ตรวจสอบความพร้อมก่อนเปิดใช้งานจริง (Pre-Flight Verification)

ก่อนเปิดให้ประชาชนและเจ้าหน้าที่เข้าใช้งานจริง ให้รันเครื่องมือตรวจสอบอัตโนมัติ:

### 8.1 ตรวจสอบข้อมูลตั้งต้นในฐานข้อมูล
```bash
npx tsx scripts/verify-seed-data.ts
```
ผลลัพธ์ที่ถูกต้องควรขึ้นสถานะ `[PASS]` ครบทุกส่วน (Superadmin, Departments, Categories, Geodata, Villages)

### 8.2 ตรวจสอบความพร้อมของระบบภายนอก (Pre-Flight Check)
```bash
npx tsx scripts/verify-production.ts
```
สคริปต์จะทำการทดสอบ:
- สัญญาตัวแปรสภาพแวดล้อม (Environment Contract)
- การเชื่อมต่อ PostgreSQL และวัด Latency
- การเชื่อมต่อ Upstash Redis
- การเชื่อมต่อ S3 Storage
- การเชื่อมต่อ LINE Messaging API และสถานะ LIFF
- ตรวจสอบความปลอดภัยของ Cron Endpoints (ยิง ping สำเร็จ และ endpoints อื่นติด guard 401 ปลอดภัย)

---

## การแก้ปัญหาที่พบบ่อย (Troubleshooting)

### ปัญหา 1: Vercel Build Failed
- ตรวจสอบว่าไม่มีตัวแปรใดขึ้นต้นด้วย `CHANGE_ME_` หรือ `YOUR_`
- ตรวจสอบความยาวของ Secret: `AUTH_SECRET` (>= 32), `CID_HMAC_KEY` (>= 32), `LINE_ID_HMAC_KEY` (>= 32), `CRON_SECRET` (>= 16)
- ตรวจสอบ `AUTH_URL` ต้องขึ้นต้นด้วย `https://` และห้ามใช้ localhost

### ปัญหา 2: ล็อกอินเข้าแอดมินไม่ได้ (`/admin/login`)
- ตรวจสอบว่าได้รัน `npx tsx scripts/seed.ts` หรือยัง
- บัญชีผู้ดูแลคือ `admin@sw.demo` ใช้รหัสผ่านที่ตั้งไว้ใน `SEED_ADMIN_PASSWORD` ตอน seed ครั้งแรก ไม่มีรหัสผ่านเริ่มต้นในโค้ด

### ปัญหา 3: อัปโหลดภาพถ่ายไม่ผ่าน
- ตรวจสอบว่าสร้าง bucket ตามชื่อใน `S3_BUCKET` แล้ว
- ตรวจสอบ `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` ใน Vercel

---

## สรุปรายการคำสั่งสำหรับผู้ดูแลระบบ
```bash
# ตรวจสอบ Environment Variables
npx tsx scripts/verify-env.ts

# ตรวจสอบข้อมูล Master Data ในฐานข้อมูล
npx tsx scripts/verify-seed-data.ts

# ตรวจสอบความพร้อมก่อน Go-Live
npx tsx scripts/verify-production.ts

# รันชุดทดสอบระบบทั้งหมด
npx vitest run

# ตรวจสอบความถูกต้องของ Type
npx tsc --noEmit
```
