# ตรวจรูปใบปลดสาย (แอปแยก)

- หน้าเว็บ: https://spyclul3.github.io/work/slip/ · วิธีตั้งค่า: setup.html
- เซิร์ฟเวอร์: `apps-script/Code.gs` (Google Sheet + Apps Script ของแอปนี้เอง) — ส่งขึ้นอัตโนมัติจาก work-src (`tools/deploy_slip.js`, workflow `deploy-slip.yml` ทุกชั่วโมง)
- รหัสลับอยู่ใน Script Properties เท่านั้น (`TEAM_KEY` `GEMINI_KEY` `LINE_TOKEN`) · `NEW_KEYS` ในไฟล์ต้องว่าง
- ทดสอบ: `node slip/tests/server_test.js` และ `node slip/tests/page_test.js`

## วิธีใช้ (ตั้งแต่ 12/12/2569)
- เจ้าของงานบันทึกรูปจาก LINE ลงโฟลเดอร์ในคอมเอง → แท็บ **📁 จัดรูปในคอม** (Chrome/Edge บนคอม, File System Access API) อ่านเลขด้วย AI (`readPhoto` — ไม่เก็บรูป ไม่ลงชีต) แล้วเปลี่ยนชื่อไฟล์ในโฟลเดอร์เดิม `55190084 12-12-2569 ปลด1 ทริป 500 บาส.jpg` · ชื่อเดิมจดใน `_ชื่อเดิม (แอปตรวจใบปลด).txt`
- **🔎 ตรวจใบปลด 2** เทียบกับชื่อไฟล์ในโฟลเดอร์ (เฉพาะ ปลด1 ที่ตั้งชื่อแล้ว) · ส่งออก CSV
- บอท LINE เก็บรูป **ปิดอยู่** (เปิดอีกครั้ง: Script Property `LINE_PHOTOS` = `1`) · ฟังก์ชัน Drive/ชีตเดิม (add/list/check) ยังอยู่ในเซิร์ฟเวอร์แต่หน้าเว็บไม่ใช้แล้ว
