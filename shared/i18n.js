// สลับภาษา ไทย/English ทั้งเว็บ
// โค้ดต้นฉบับเขียนเป็นภาษาไทย โหมด EN จะแปลข้อความที่ตรงกับพจนานุกรมด้านล่างตอนแสดงผล
// (ข้อความในหน้า, placeholder, aria-label, title, confirm/alert) ข้อความที่ไม่มีในพจนานุกรมจะแสดงเป็นไทยตามเดิม
// เปลี่ยนภาษาแล้วโหลดหน้าใหม่ โหลดไฟล์นี้เป็นสคริปต์ปกติใน <head> ก่อน app.js
(function () {
  const KEY = 'lang';
  let lang = 'th';
  try { if (localStorage.getItem(KEY) === 'en') lang = 'en'; } catch (e) { /* ใช้ค่าเริ่มต้น */ }
  const THAI = /[ก-ฺเ-๙]/; // ตัวอักษรไทย (ไม่รวมสัญลักษณ์ ฿)
  const TRIP = /trip-planner/.test(location.pathname);

  const D = new Map(Object.entries({
    // ---- หน้าแรก ----
    'แอปของฉัน': 'My Apps',
    'วันนี้อยากทำอะไรดี?': 'What would you like to do today?',
    'รายรับรายจ่าย': 'Income & Expenses',
    'บันทึกรายรับรายจ่าย ดูสรุปและกราฟรายเดือน ตั้งงบรายหมวด และรายการประจำอัตโนมัติ': 'Track income and expenses, view monthly summaries and charts, set category budgets and automatic recurring entries',
    'เปิดแอป': 'Open app',
    'วางแผนทริป': 'Trip Planner',
    'วางงบประมาณและจัดแผนเที่ยวรายวัน ไว้ดูได้ทั้งบนมือถือและคอมพิวเตอร์': 'Plan your budget and daily itinerary, viewable on both phone and computer',
    '💡 ติดตั้งลงหน้าจอหลักได้ทั้งสองแอป — มือถือ: เมนูเบราว์เซอร์ → Add to Home Screen / Install app': '💡 Both apps can be installed to your home screen — on mobile: browser menu → Add to Home Screen / Install app',

    // ---- ซิงก์ / เข้าสู่ระบบ ----
    'ยังไม่ได้ตั้งค่า Firebase': 'Firebase is not configured',
    'กำลังเชื่อมต่อ…': 'Connecting…',
    'ออฟไลน์ — จะซิงก์เมื่อต่ออินเทอร์เน็ต': 'Offline — will sync when back online',
    'ยังไม่ได้เข้าสู่ระบบ ข้อมูลอยู่ในเครื่องนี้เท่านั้น': 'Not signed in. Data stays on this device only',
    '🔄 กำลังซิงก์…': '🔄 Syncing…',
    '✅ ซิงก์แล้ว': '✅ Synced',
    '⚠️ ไม่มีสิทธิ์เข้าถึงข้อมูล ตรวจ Firestore Rules': '⚠️ No permission to access data. Check Firestore Rules',
    '⚠️ ใช้โควตาฟรีของวันนี้ครบแล้ว': '⚠️ Today\'s free quota is used up',
    '⚠️ ยังไม่ได้เพิ่มโดเมนนี้ใน Firebase Authentication': '⚠️ This domain has not been added in Firebase Authentication',
    '⚠️ เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ': '⚠️ The browser blocked the sign-in window',
    '⚠️ ยังไม่ได้เปิด Google login ใน Firebase': '⚠️ Google sign-in is not enabled in Firebase',
    'ออกจากระบบ': 'Sign out',
    '🏠 หน้าหลัก': '🏠 Home',
    'เข้าสู่ระบบด้วย Google': 'Sign in with Google',
    'เข้าสู่ระบบแล้ว': 'Signed in',
    'กรุณาเข้าสู่ระบบ': 'Please sign in',
    'เข้าสู่ระบบเพื่อเริ่มใช้งาน': 'Sign in to get started',
    '☁️ ข้อมูลสำรองไว้บนคลาวด์อัตโนมัติ': '☁️ Your data is backed up to the cloud automatically',
    '🔄 ซิงก์ตรงกันทุกเครื่อง มือถือและคอมพิวเตอร์': '🔄 Stays in sync on every phone and computer',
    '🔒 เห็นเฉพาะข้อมูลของบัญชีคุณเท่านั้น': '🔒 Only you can see your account\'s data',
    'บัญชีนี้ไม่ใช่บัญชีที่เคยซิงก์กับเครื่องนี้ ข้อมูลในเครื่องจะถูกรวมเข้ากับบัญชีใหม่ ดำเนินการต่อ?': 'This is not the account previously synced with this device. Local data will be merged into the new account. Continue?',
    'ซิงก์ข้ามเครื่อง': 'Sync across devices',
    'เข้าสู่ระบบบัญชีเดียวกันทุกเครื่อง เพื่อให้ข้อมูลตรงกันอัตโนมัติ': 'Sign in to the same account on every device to keep data in sync automatically',

    // ---- รายรับรายจ่าย: หน้าจอ ----
    'เดือนก่อน': 'Previous month',
    'เดือนถัดไป': 'Next month',
    'คงเหลือ': 'Balance',
    'รายรับ': 'Income',
    'รายจ่าย': 'Expenses',
    'สำรองเลย': 'Back up now',
    'ไว้ทีหลัง': 'Later',
    '⚡ ปุ่มลัด': '⚡ Shortcuts',
    'ค้นหาโน้ตหรือหมวดหมู่': 'Search notes or categories',
    'ทั้งหมด': 'All',
    '📅 ช่วงวันที่': '📅 Date range',
    'จาก': 'From',
    'ถึง': 'To',
    'ล้าง': 'Clear',
    'รายจ่ายตามหมวดหมู่': 'Expenses by category',
    'รายจ่ายรายวัน': 'Daily expenses',
    'งบประมาณประจำเดือน': 'Monthly budget',
    'งบประมาณรายหมวด (บาท/เดือน)': 'Budget per category (THB/month)',
    'เว้นว่างไว้ถ้าไม่ต้องการตั้งงบ': 'Leave blank for no budget',
    'หมวดหมู่': 'Categories',
    'เพิ่ม แก้ไข ซ่อน หรือจัดลำดับหมวดได้ หมวดที่มีรายการใช้อยู่ลบไม่ได้ ให้ใช้ซ่อนแทน': 'Add, edit, hide or reorder categories. A category in use cannot be deleted — hide it instead',
    '＋ เพิ่มหมวดรายจ่าย': '＋ Add expense category',
    '＋ เพิ่มหมวดรายรับ': '＋ Add income category',
    'ปุ่มลัด': 'Shortcuts',
    'กดครั้งเดียวบันทึกรายการวันนี้ทันที สร้างได้ตอนเพิ่มรายการ โดยติ๊ก "บันทึกเป็นปุ่มลัด"': 'One tap records an entry for today. Create one when adding a transaction by ticking "Save as shortcut"',
    'รายการประจำ': 'Recurring',
    'ระบบจะเพิ่มรายการให้อัตโนมัติทุกเดือนเมื่อถึงวันที่กำหนด (ตอนเปิดแอป) การแก้ไขมีผลกับรายการที่จะสร้างต่อไปเท่านั้น': 'Entries are added automatically every month on the set day (when the app is opened). Edits only affect entries created from now on',
    '＋ เพิ่มรายการประจำ': '＋ Add recurring item',
    'สำรองและกู้คืนข้อมูล': 'Backup & restore',
    'ควรสำรองข้อมูลเป็นไฟล์ไว้เป็นระยะ': 'Back up your data to a file from time to time',
    '⬇ สำรองข้อมูล (JSON)': '⬇ Back up data (JSON)',
    '⬇ ส่งออก CSV (เปิดใน Excel)': '⬇ Export CSV (open in Excel)',
    '⬆ นำเข้าจากไฟล์ JSON': '⬆ Import from JSON file',
    'เพิ่มรายการ': 'Add transaction',
    'เพิ่มรายการ (กดปุ่ม N)': 'Add transaction (press N)',
    'รายการ': 'Transactions',
    'สรุป': 'Summary',
    'ตั้งค่า': 'Settings',
    'ปิด': 'Close',
    'วันที่': 'Date',
    'โน้ต': 'Note',
    'ไม่บังคับ': 'Optional',
    'บันทึกเป็นปุ่มลัด': 'Save as shortcut',
    'ลบ': 'Delete',
    'บันทึก': 'Save',
    'ยกเลิก': 'Cancel',
    'ทุกวันที่ (1–31)': 'Every day of the month (1–31)',
    'เริ่มตั้งแต่': 'Starting from',
    'เช่น ค่าเน็ต, ค่าเช่าห้อง': 'e.g. Internet, Rent',
    'เดือนที่มีวันน้อยกว่านี้ (เช่น 31 ใน ก.พ.) จะใช้วันสุดท้ายของเดือนแทน': 'Months with fewer days (e.g. 31 in Feb) will use the last day of the month instead',
    'เพิ่มหมวดหมู่': 'Add category',
    'ไอคอน (อิโมจิ)': 'Icon (emoji)',
    'ชื่อหมวด': 'Category name',
    'สี': 'Color',
    '⭐ หมวดที่ใช้บ่อย (แสดงไว้บนสุดตอนเลือกหมวด)': '⭐ Favorite category (shown at the top when choosing)',
    'ซ่อนหมวดนี้ (ไม่แสดงตอนเพิ่มรายการ)': 'Hide this category (not shown when adding)',

    '📷 อ่านจากภาพ/สลิป': '📷 Read from photo/slip',
    'กำลังโหลดตัวอ่านภาษาไทย (ครั้งแรกอาจใช้เวลาสักครู่)…': 'Loading the Thai text reader (the first time may take a moment)…',
    'อ่านไม่เจอยอดเงินหรือวันที่ ลองถ่ายให้ชัดขึ้นหรือกรอกเอง': 'Could not find an amount or date. Try a clearer photo or enter it yourself',
    'อ่านแล้ว ตรวจสอบความถูกต้องก่อนบันทึก': 'Read. Please check it is correct before saving',
    'อ่านภาพไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือกรอกเอง': 'Could not read the image. Check your connection and try again, or enter it yourself',
    'โอนให้': 'Transfer to',

    // ---- รายรับรายจ่าย: หมวดหมู่เริ่มต้น ----
    'อาหาร': 'Food',
    'เครื่องดื่ม': 'Drinks',
    'ขนม/ของหวาน': 'Snacks/Sweets',
    'ของสด/ซูเปอร์': 'Groceries',
    'เดินทาง': 'Transport',
    'น้ำมัน/ทางด่วน': 'Fuel/Tolls',
    'ช้อปปิ้ง': 'Shopping',
    'เสื้อผ้า': 'Clothes',
    'บิล/สาธารณูปโภค': 'Bills/Utilities',
    'โทรศัพท์/เน็ต': 'Phone/Internet',
    'ที่พัก': 'Housing / Lodging',
    'สุขภาพ': 'Health',
    'บันเทิง': 'Entertainment',
    'เติมเกม': 'Game top-up',
    'ซื้อ goods': 'Buy goods',
    'การเรียน/หนังสือ': 'Education/Books',
    'ของขวัญ/ทำบุญ': 'Gifts/Donations',
    'อื่นๆ': 'Other',
    'เงินเดือน': 'Salary',
    'โบนัส': 'Bonus',
    'งานเสริม/ฟรีแลนซ์': 'Side job/Freelance',
    'ขายของ': 'Sales',
    'ดอกเบี้ย/ปันผล': 'Interest/Dividends',

    // ---- รายรับรายจ่าย: ข้อความจากโค้ด ----
    'ไม่พบรายการที่ตรงกับตัวกรอง': 'No transactions match the filter',
    'ยังไม่มีรายการในเดือนนี้\nกดปุ่ม + เพื่อเพิ่มรายการแรก': 'No transactions this month\nPress + to add your first one',
    '🔁 ประจำ': '🔁 Recurring',
    'สัดส่วนรายจ่ายตามหมวดหมู่': 'Expense share by category',
    'รวม': 'Total',
    'ยังไม่มีรายจ่ายในช่วงนี้': 'No expenses in this period',
    'ยังไม่ได้ตั้งงบ — ไปที่แท็บ "ตั้งค่า"': 'No budget set — go to the "Settings" tab',
    'ยังไม่เคยสำรองข้อมูล': 'Never backed up',
    '🔒 เบราว์เซอร์รับประกันว่าจะไม่ลบข้อมูลอัตโนมัติ': '🔒 The browser guarantees data will not be deleted automatically',
    '⚠️ เบราว์เซอร์อาจลบข้อมูลเองเมื่อพื้นที่เครื่องเต็ม — ติดตั้งแอปลงหน้าจอหลักและสำรองข้อมูลไว้เสมอ': '⚠️ The browser may delete data on its own when storage is full — install the app to your home screen and always keep backups',
    'ไม่จำกัด': 'Unlimited',
    'ซ่อนอยู่': 'Hidden',
    'เอาออกจากหมวดที่ใช้บ่อย': 'Remove from favorites',
    'ตั้งเป็นหมวดที่ใช้บ่อย': 'Set as favorite',
    'เลื่อนขึ้น': 'Move up',
    'เลื่อนลง': 'Move down',
    'แก้ไขหมวดหมู่': 'Edit category',
    'เพิ่มหมวดรายจ่าย': 'Add expense category',
    'เพิ่มหมวดรายรับ': 'Add income category',
    'ยังไม่มีรายการประจำ': 'No recurring items yet',
    'หยุดชั่วคราว': 'Paused',
    'เปิดใช้งานต่อ': 'Resume',
    'เปิดใช้งานแล้ว (เริ่มสร้างตั้งแต่เดือนหน้า)': 'Resumed (entries will be created from next month)',
    'หยุดชั่วคราวแล้ว': 'Paused',
    'แก้ไขรายการประจำ': 'Edit recurring item',
    'เพิ่มรายการประจำ': 'Add recurring item',
    'เลิกทำ': 'Undo',
    'ยังไม่มีปุ่มลัด': 'No shortcuts yet',
    'ลบปุ่มลัด': 'Delete shortcut',
    'ลบปุ่มลัดแล้ว': 'Shortcut deleted',
    'สำรองข้อมูลแล้ว': 'Backup saved',
    'ประเภท': 'Type',
    'จำนวนเงิน': 'Amount',
    'ส่งออก CSV แล้ว': 'CSV exported',
    'ไฟล์ใหญ่เกินไป': 'File is too large',
    'ไฟล์ไม่ใช่ JSON ที่ถูกต้อง': 'Not a valid JSON file',
    'ไม่พบข้อมูลรายการในไฟล์': 'No transaction data found in the file',
    'ไม่มีรายการที่นำเข้าได้': 'Nothing to import',
    '⭐ ใช้บ่อย': '⭐ Favorites',
    'หมวดอื่น': 'Other categories',
    'แก้ไขรายการ': 'Edit transaction',
    'กรุณาใส่จำนวนเงินให้ถูกต้อง': 'Please enter a valid amount',
    'บันทึกแล้ว': 'Saved',
    'ลบรายการนี้?': 'Delete this transaction?',
    'ลบแล้ว': 'Deleted',
    'กรุณาใส่ไอคอนและชื่อหมวด': 'Please enter an icon and a category name',
    'ต้องมีหมวดที่แสดงอยู่อย่างน้อย 1 หมวด': 'At least 1 category must stay visible',
    'มีหมวดชื่อนี้อยู่แล้ว ต้องการใช้ชื่อซ้ำหรือไม่?': 'A category with this name already exists. Use the same name anyway?',
    'บันทึกหมวดหมู่แล้ว': 'Category saved',
    'ลบไม่ได้ เพราะมีรายการใช้หมวดนี้อยู่ — ใช้ซ่อนแทนได้': 'Cannot delete: transactions use this category — hide it instead',
    'ลบหมวดหมู่นี้?': 'Delete this category?',
    'ลบหมวดหมู่แล้ว': 'Category deleted',
    'วันที่ต้องอยู่ระหว่าง 1–31': 'The day must be between 1–31',
    'วันที่เริ่มเป็นวันที่ผ่านมาแล้ว ระบบจะสร้างรายการย้อนหลังให้ตั้งแต่วันที่เริ่ม ต้องการดำเนินการต่อ?': 'The start date is in the past. Entries will be created retroactively from the start date. Continue?',
    'บันทึกรายการประจำแล้ว': 'Recurring item saved',
    'ลบรายการประจำนี้?\n(รายการที่สร้างไปแล้วจะไม่ถูกลบ)': 'Delete this recurring item?\n(Entries already created will not be deleted)',
    'ลบรายการประจำแล้ว': 'Recurring item deleted',
    'นำเข้าไม่สำเร็จ': 'Import failed',
    'เปิดฐานข้อมูลไม่ได้': 'Could not open the database',

    // ---- วางแผนทริป ----
    'ทริปของฉัน': 'My Trips',
    'กลับ': 'Back',
    'ยังไม่มีทริป กด + เพื่อเพิ่ม': 'No trips yet — press + to add one',
    'ในประเทศ': 'Domestic',
    'จบแล้ว': 'Finished',
    'กำลังเดินทาง': 'Traveling',
    'พรุ่งนี้': 'Tomorrow',
    'ทริปที่กำลังจะมาถึง': 'Upcoming trips',
    'ทริปที่จบแล้ว': 'Finished trips',
    'ต่างประเทศ': 'International',
    'งบประมาณ': 'Budget',
    'แผนรายวัน': 'Daily plan',
    'ไม่ระบุวัน': 'No date',
    'ยังไม่มีแผน — กด + เพื่อเพิ่ม': 'No plans yet — press + to add one',
    'เวลา': 'Time',
    'กิจกรรม': 'Activity',
    'สถานที่': 'Place',
    'หมายเหตุ': 'Notes',
    'แก้ไขแผน': 'Edit plan',
    'เพิ่มแผน': 'Add plan',
    'จ่ายแล้ว': 'Paid',
    'ประมาณการรวม': 'Estimated total',
    'เหลือในเพดาน': 'Left under ceiling',
    'เกินเพดาน': 'Over ceiling',
    'บันทึก / เช็กลิสต์': 'Notes / Checklist',
    'แก้ไขทริป': 'Edit trip',
    'ลบทริป': 'Delete trip',
    'ยังไม่จ่าย / ประมาณการ': 'Unpaid / Estimated',
    'สลับสถานะจ่ายแล้ว': 'Toggle paid status',
    'เพิ่ม': 'Add',
    'สกุลเงิน': 'Currency',
    'บาท (฿)': 'Baht (฿)',
    'เยน (¥)': 'Yen (¥)',
    'หมวด': 'Category',
    'สถานะ': 'Status',
    'ชื่อทริป': 'Trip name',
    'จุดหมาย': 'Destination',
    'วันไป': 'Departure date',
    'วันกลับ': 'Return date',
    'เพดานงบ (บาท)': 'Budget ceiling (THB)',
    'เรท ¥1 = ฿ (ต่างประเทศ)': 'Rate ¥1 = ฿ (international)',
    'เพิ่มทริป': 'Add trip',
    'สำรองข้อมูล': 'Back up',
    'นำเข้า': 'Import',
    'นำเข้าจะแทนที่ข้อมูลปัจจุบันทั้งหมด ดำเนินการต่อ?': 'Importing will replace all current data. Continue?',
    'ไฟล์ไม่ถูกต้อง': 'Invalid file',
    'นำเข้าทริปจาก Markdown (.md)': 'Import trip from Markdown (.md)',
    'ไม่พบตารางงบประมาณในไฟล์ Markdown (ดูรูปแบบใน data/TEMPLATE.md)': 'No budget table found in the Markdown file (see the format in data/TEMPLATE.md)',
    'ตั๋ว/แพ็กเกจ': 'Tickets/Packages',
    'ของใช้': 'Supplies',
    'สื่อสาร': 'Communication',
    'กิน/ช้อปปิ้ง': 'Food/Shopping',
    'โตเกียว': 'Tokyo',
  }));

  // ชื่อที่ซ้ำกันแต่ความหมายต่างกันในแต่ละแอป
  if (TRIP) {
    D.set('รายการ', 'Item');
    D.set('แก้ไขรายการ', 'Edit item');
    D.set('เพิ่มรายการ', 'Add item');
  }

  // ข้อความที่มีตัวเลข/ชื่อแทรก: ตรงทั้งข้อความ (คืนค่าทันทีที่ตรง)
  const FULL = [
    [/^เกินงบ (฿[\d.,]+)$/, (m) => `Over budget by ${m[1]}`],
    [/^⚠️ เกินงบ "(.+)" แล้ว$/, (m) => `⚠️ Over the "${t(m[1])}" budget`],
    [/^⚠️ ใช้งบ "(.+)" ไปแล้ว (\d+)%$/, (m) => `⚠️ Used ${m[2]}% of the "${t(m[1])}" budget`],
    [/^⚠️ ยังไม่ได้สำรองข้อมูลมา (\d+) วันแล้ว$/, (m) => `⚠️ No backup for ${m[1]} days`],
    [/^⚠️ ยังไม่เคยสำรองข้อมูล \(ใช้งานมา (\d+) วัน\)$/, (m) => `⚠️ Never backed up (in use for ${m[1]} days)`],
    [/^สำรองล่าสุด: (.*)$/, (m) => `Last backup: ${m[1]}`],
    [/^ตั้งงบ (.+) แล้ว$/, (m) => `Budget set for ${t(m[1])}`],
    [/^⭐ ตั้ง "(.+)" เป็นหมวดที่ใช้บ่อยแล้ว$/, (m) => `⭐ "${t(m[1])}" set as a favorite category`],
    [/^เอา "(.+)" ออกจากหมวดที่ใช้บ่อยแล้ว$/, (m) => `"${t(m[1])}" removed from favorites`],
    [/^ทุกวันที่ (\d+) · (.+)$/, (m) => `Every day ${m[1]} · ${t(m[2])}`],
    [/^เพิ่ม (.+) (฿[\d.,]+) แล้ว$/, (m) => `Added ${t(m[1])} ${m[2]}`],
    [/^นำเข้าแล้ว (\d+) รายการ$/, (m) => `Imported ${m[1]} items`],
    [/^เพิ่มรายการประจำ (\d+) รายการ$/, (m) => `Added ${m[1]} recurring items`],
    [/^บันทึกแล้ว และเพิ่มรายการ (\d+) รายการ$/, (m) => `Saved, and added ${m[1]} items`],
    [/^บันทึกแล้ว( .*)$/, (m) => 'Saved' + { ' (มีปุ่มลัดนี้แล้ว)': ' (this shortcut already exists)', ' (ปุ่มลัดเต็ม 20 ปุ่ม)': ' (shortcuts full: 20)', ' และเพิ่มปุ่มลัดแล้ว': ' and a shortcut was added' }[m[1]] ?? m[1] ],
    [/^⚠️ ซิงก์ไม่สำเร็จ \((.*)\)$/, (m) => `⚠️ Sync failed (${m[1]})`],
    [/^⚠️ เข้าสู่ระบบไม่สำเร็จ \((.*)\)$/, (m) => `⚠️ Sign-in failed (${m[1]})`],
    [/^฿([\d,]+) จ่ายแล้ว · ฿([\d,]+) \/ ฿([\d,]+)$/, (m) => `฿${m[1]} paid · ฿${m[2]} / ฿${m[3]}`],
    [/^เพดาน ฿([\d,]+)( · ¥1 ≈ ฿[\d.]+)?$/, (m) => `Ceiling ฿${m[1]}${m[2] || ''}`],
    [/^เพิ่มทริป "(.+)" \((\d+) รายการ\) จากไฟล์ Markdown\?$/, (m) => `Add trip "${m[1]}" (${m[2]} items) from the Markdown file?`],
    [/^อ่านภาพไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือกรอกเอง \((.*)\)$/, (m) => `Could not read the image. Check your connection and try again, or enter it yourself (${m[1]})`],
    [/^กำลังอ่านภาพ… (\d+)%$/, (m) => `Reading the image… ${m[1]}%`],
    [/^อีก (\d+) วัน$/, (m) => `In ${m[1]} days`],
    [/^ลบทริป "(.+)" \?$/, (m) => `Delete trip "${m[1]}"?`],
  ];
  // ส่วนย่อยที่แทรกอยู่ในข้อความยาว (เช่น ข้อความยืนยันนำเข้า)
  const PART = [
    [/นำเข้า (\d+) รายการ \(ใหม่ (\d+), ทับของเดิม (\d+)\)/g, (m) => `Import ${m[1]} items (${m[2]} new, ${m[3]} overwriting existing)`],
    [/, ข้าม (\d+) รายการที่ข้อมูลไม่ถูกต้อง/g, (m) => `, skipping ${m[1]} invalid items`],
    [/\nและ /g, () => '\nand '],
    [/งบประมาณ (\d+) หมวด/g, (m) => `${m[1]} budgets`],
    [/รายการประจำ (\d+) รายการ/g, (m) => `${m[1]} recurring items`],
    [/หมวดหมู่ (\d+) หมวด/g, (m) => `${m[1]} categories`],
    [/ปุ่มลัด (\d+) ปุ่ม/g, (m) => `${m[1]} shortcuts`],
    [/ยืนยัน\?/g, () => 'Confirm?'],
    [/ไม่ระบุวัน/g, () => 'No date'],
  ];

  function t(s) {
    if (lang !== 'en' || typeof s !== 'string' || !THAI.test(s)) return s;
    const core = s.trim();
    const lead = s.slice(0, s.indexOf(core));
    const tail = s.slice(lead.length + core.length);
    let hit = D.get(core) ?? D.get(core.replace(/\s+/g, ' '));
    if (hit !== undefined) return lead + hit + tail;
    for (const [re, fn] of FULL) {
      const m = core.match(re);
      if (m) return lead + fn(m) + tail;
    }
    let out = core;
    for (const [re, fn] of PART) out = out.replace(re, (...a) => fn(a));
    if (THAI.test(out) && out.includes('\n')) out = out.split('\n').map((l) => D.get(l.trim()) ?? l).join('\n');
    return lead + out + tail;
  }

  function locale() { return lang === 'en' ? 'en-US' : 'th-TH'; }

  function setLang(l) {
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignore */ }
    location.reload();
  }

  // ปุ่มสลับภาษา (ไทย | EN) ใช้ซ้ำได้หลายที่
  // บนจอสัมผัส (pointer: coarse) ปุ่มสูงอย่างน้อย 44px ตามหลักพื้นที่แตะ
  let styled = false;
  function addStyle() {
    if (styled) return;
    styled = true;
    const st = document.createElement('style');
    st.textContent = '.lang-sw{display:inline-flex;border-radius:999px;overflow:hidden;font-size:12px}' +
      '.lang-sw button{border:0;padding:3px 10px;font:inherit;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
      '@media (pointer:coarse){.lang-sw{font-size:14px}.lang-sw button{min-height:44px;min-width:48px;padding:0 14px}}';
    document.head.append(st);
  }
  function switcher(dark) {
    addStyle();
    const box = document.createElement('span');
    box.className = 'lang-sw';
    box.style.border = '1px solid ' + (dark ? 'rgba(255,255,255,.35)' : '#cbd2d9');
    for (const [code, label] of [['th', 'ไทย'], ['en', 'EN']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.setAttribute('aria-pressed', String(lang === code));
      const on = lang === code;
      b.style.cssText = (on
        ? 'background:' + (dark ? '#fff' : '#1f2933') + ';color:' + (dark ? '#0b1f2a' : '#fff') + ';font-weight:700'
        : 'background:transparent;color:inherit');
      b.onclick = () => { if (!on) setLang(code); };
      box.append(b);
    }
    return box;
  }

  window.I18N = { get lang() { return lang; }, locale: locale(), t, setLang, switcher };
  document.documentElement.lang = lang;
  if (lang !== 'en') return;

  // ---- โหมด English: แปล DOM + confirm/alert/prompt ----
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
  function fixText(n) {
    const v = n.nodeValue;
    if (v && THAI.test(v)) { const r = t(v); if (r !== v) n.nodeValue = r; }
  }
  function fixAttrs(el) {
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && THAI.test(v)) { const r = t(v); if (r !== v) el.setAttribute(a, r); }
    }
  }
  function walk(node) {
    if (node.nodeType === 3) { if (!node.parentNode || !SKIP.has(node.parentNode.nodeName)) fixText(node); return; }
    if (node.nodeType !== 1 || SKIP.has(node.nodeName)) return;
    fixAttrs(node);
    for (let c = node.firstChild; c; c = c.nextSibling) walk(c);
  }
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(walk);
      else if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') fixAttrs(m.target);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener('DOMContentLoaded', () => walk(document.documentElement));

  for (const fn of ['alert', 'confirm', 'prompt']) {
    const orig = window[fn].bind(window);
    window[fn] = (msg, ...rest) => orig(t(String(msg)), ...rest);
  }
})();
