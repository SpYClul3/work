# ตรวจรูปใบปลดสาย (แอปแยก)

- หน้าเว็บ: https://spyclul3.github.io/work/slip/ · วิธีตั้งค่า: setup.html
- เซิร์ฟเวอร์: `apps-script/Code.gs` (Google Sheet + Apps Script ของแอปนี้เอง) — ส่งขึ้นอัตโนมัติจาก work-src (`tools/deploy_slip.js`, workflow `deploy-slip.yml` ทุกชั่วโมง)
- รหัสลับอยู่ใน Script Properties เท่านั้น (`TEAM_KEY` `GEMINI_KEY` `LINE_TOKEN`) · `NEW_KEYS` ในไฟล์ต้องว่าง
- ทดสอบ: `node slip/tests/server_test.js` และ `node slip/tests/page_test.js`
