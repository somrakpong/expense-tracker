# รายรับรายจ่าย (PWA)

แอปบันทึกรายรับรายจ่ายส่วนตัว ใช้บนมือถือได้ ทำงานออฟไลน์ ข้อมูลเก็บในเบราว์เซอร์ของเครื่อง (IndexedDB) ไม่ส่งขึ้นเซิร์ฟเวอร์

ฟีเจอร์: บันทึกรายการ, สรุปรายเดือน, กราฟ, งบประมาณรายหมวด, รายการประจำ, ค้นหา/กรอง, สำรองและนำเข้า JSON, ส่งออก CSV

## รันในเครื่อง

```
python -m http.server 8080
```

เปิด http://localhost:8080 (ต้องเปิดผ่านเซิร์ฟเวอร์ ไม่ใช่ดับเบิลคลิกไฟล์ เพื่อให้ service worker ทำงาน)

## ฝากบน GitHub Pages

1. สร้าง repository ใหม่บน GitHub (เช่นชื่อ `expense-tracker`)
2. ในโฟลเดอร์นี้รัน:
   ```
   git init -b main
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/<ชื่อผู้ใช้>/expense-tracker.git
   git push -u origin main
   ```
3. บน GitHub ไปที่ **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: **main** / folder **/ (root)** → Save
4. รอ 1–2 นาที ลิงก์จะเป็น `https://<ชื่อผู้ใช้>.github.io/expense-tracker/`

> ถ้า git repository อยู่ที่โฟลเดอร์แม่ (แอปอยู่ในโฟลเดอร์ย่อย `expense-tracker/`) ให้ใช้ workflow ที่ `.github/workflows/pages.yml` แทน และตั้ง Settings → Pages → Source เป็น **GitHub Actions**

ทุกไฟล์ใช้ path แบบ relative จึงทำงานได้ใน sub-path ของ GitHub Pages โดยไม่ต้องแก้อะไร

## ติดตั้งเป็นแอปบนมือถือ

- **Android (Chrome):** เมนู ⋮ → Add to Home screen / Install app
- **iPhone (Safari):** ปุ่มแชร์ → Add to Home Screen

## อัปเดตแอป

แก้โค้ด แล้ว `git add . && git commit -m "..." && git push` และเปลี่ยนเลขเวอร์ชันของ `CACHE` ใน `sw.js` (เช่น `v3` → `v4`) เพื่อให้เครื่องที่ติดตั้งไว้ได้ไฟล์ใหม่

## ข้อมูลและความเป็นส่วนตัว

- ข้อมูลอยู่ในเบราว์เซอร์ของแต่ละเครื่อง ไม่ซิงก์ข้ามเครื่อง
- ย้ายเครื่อง/สำรอง: แท็บ ตั้งค่า → สำรองข้อมูล (JSON) แล้วนำเข้าที่เครื่องใหม่
- repository นี้ไม่มีข้อมูลส่วนตัวของคุณ แต่ไฟล์สำรอง `expense-backup-*.json` ถูกใส่ใน `.gitignore` ไว้แล้ว เพื่อกันไม่ให้ขึ้น GitHub โดยไม่ตั้งใจ
