# 人員與權限 / Cloudflare 版本
網站以 HTTPS 連到 mrmj-staff-auth 的 /resetStaffPassword，先 GET 確認服務開啟，再要求最高管理員驗證。GET 成功僅代表開關與憑證存在，不能代替 Firebase 實測。
Worker 原始碼及測試在 cloudflare-staff。使用 Node 22 以上，在該目錄執行 npm ci 及 node test.mjs。前端模擬測試在專案根目錄安裝 jsdom@26 後執行 node tests/staff-cloudflare.cjs。
先前 functions 目錄為未使用的 Firebase Functions 方案，請勿部署。Cloudflare 用 GOOGLE_SA 加密設定，GUARD 記錄操作及限速，RESET_ENABLED 預設 no。不得將憑證提交至版本庫。僅允許 https://mrmj888.github.io 來源。
上線前核對 mr_mahjong_users 權限，使用隔離測試帳號驗證密碼變更、拒絕越權、UID 及角色不變與稽核結果。遇到不明結果不要重送。舊版短效登入憑證可能持續有效至到期。
