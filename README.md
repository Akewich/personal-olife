# personal-olife

เว็บจัดการงาน เป้าหมาย และรายรับ–รายจ่ายส่วนตัว ดูขอบเขตใน [แผน MVP](docs/superpowers/plans/2026-12-12-personal-olife-mvp.md)

## โครงสร้าง

| ตำแหน่ง | หน้าที่ |
| --- | --- |
| `apps/web` | Next.js App Router, หน้าเว็บ และ Server Actions ที่เรียก Django |
| `apps/api` | Django 5.2 และ Django REST Framework แยก `authen`, `work` และ `finance` |
| `apps/api/*/services.py` | เขียนข้อมูลด้วย Django ORM จัดการ transaction, version และคำขอซ้ำ |

## รันในเครื่อง

ใช้ Node.js 24, pnpm, Python 3.13 ขึ้นไป, uv และ PostgreSQL สร้างฐานข้อมูลสำหรับโปรเจกต์หากยังไม่มี

```sh
createuser --pwprompt olife
createdb --owner=olife personal_olife
cp .env.example .env.local
```

ตั้ง `DATABASE_URL`, รหัสเว็บ `OLIFE_OWNER_PASSWORD` อย่างน้อย 16 ตัวอักษร และ `OLIFE_SESSION_SECRET` อย่างน้อย 32 ตัวอักษรใน `.env.local` ที่ root เครื่องที่เคยใช้แอปแล้วให้ใช้ค่ากับฐานข้อมูลเดิม

```sh
pnpm install
uv sync --project apps/api
uv run --project apps/api python apps/api/manage.py migrate --fake-initial
```

คำสั่ง migration จะสร้างตารางสำหรับฐานข้อมูลใหม่ หรือบันทึก initial migration สำหรับตารางที่แอปรุ่นเดิมสร้างไว้ครบแล้ว โดย Django ใช้ข้อมูลเดิมในตารางเหล่านั้น

เปิด `pnpm dev:api` และ `pnpm dev` ในคนละเทอร์มินัล แล้วเข้า [หน้าเว็บ](http://localhost:3000) Django ฟังที่ `127.0.0.1:8000` โดยค่าเริ่มต้น หาก API ใช้ URL อื่น ให้ตั้ง `OLIFE_API_URL` ใน `apps/web/.env.local`

เปิด [Django Admin](http://127.0.0.1:8000/admin/) ด้วยบัญชี Django superuser สำหรับฐานข้อมูลใหม่ให้สร้างบัญชีด้วย `uv run --project apps/api python apps/api/manage.py createsuperuser` หลังรัน migration แล้ว ข้อมูลงาน เป้าหมาย และรายการเงินใน Admin เปิดดูได้ ส่วนการแก้ไขทำผ่านหน้าเว็บเพื่อให้ผ่านการตรวจ version ของรายการ

```sh
pnpm check
pnpm build
uv run --project apps/api python apps/api/manage.py check
```
