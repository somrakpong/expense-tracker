# ตั้งค่าซิงก์ด้วย Firebase (ทำครั้งเดียว)

ที่ https://console.firebase.google.com (ใช้แพ็กเกจฟรี Spark)

1. **สร้างโปรเจกต์**: Create a project ปิด Google Analytics ได้
2. **เปิด Google login**: Authentication → Get started → Sign-in method → Google → Enable → Save
3. **อนุญาตโดเมนเว็บ**: Authentication → Settings → Authorized domains → Add domain → `somrakpong.github.io`
4. **สร้างฐานข้อมูล**: Firestore Database → Create database → Standard edition → location `asia-southeast1` (Singapore) → **production mode** (location เปลี่ยนทีหลังไม่ได้)
5. **ตั้งสิทธิ์**: Firestore Database → Rules → ลบของเดิม วางเนื้อหาจาก [firestore.rules](firestore.rules) → Publish
6. **ลงทะเบียนเว็บแอป**: Project settings (รูปเฟือง) → Your apps → ไอคอน `</>` → ตั้งชื่อ → Register (ไม่ต้องติ๊ก Hosting)
7. คัดลอก `firebaseConfig` ไปวางใน [shared/firebase-config.js](shared/firebase-config.js) แทน `null`:

   ```js
   export default {
     apiKey: '...',
     authDomain: '...',
     projectId: '...',
     appId: '...',
   };
   ```

ค่านี้เปิดเผยได้ เพราะเป็นแค่ตัวระบุโปรเจกต์ สิทธิ์เข้าถึงข้อมูลคุมด้วย Rules ในข้อ 5 (อย่านำไฟล์ service account / private key มาใส่)

## เผยแพร่เว็บบน Firebase Hosting

ต้องโฮสต์เว็บที่โดเมนเดียวกับหน้า login ของ Firebase (`expense-tracker-11c9b.firebaseapp.com`) ไม่เช่นนั้น Safari บน iPhone จะขึ้น "missing initial state" ตอน login

```
npx firebase-tools login
npx firebase-tools deploy --only hosting
```

หลัง deploy เปิดใช้งานที่ https://expense-tracker-11c9b.firebaseapp.com (โดเมนนี้ถูกอนุญาตใน Authorized domains อยู่แล้วโดยอัตโนมัติ)

## ทดสอบโค้ดซิงก์

```
node --test tests/sync.test.mjs
```
