# 人員與權限 / 重設密碼

開發版，請先在測試專案驗收。只適用 mrmajong.local 內部帳號。
先核對專案與 GitHub Pages 來源。正式前端使用 asia-east1 的 resetStaffPassword，CSP 和函式 CORS 只列指定來源。測試環境須同步換成測試 Firebase 設定、網址和允許的網頁來源。
使用 Node 22，在 functions 執行 npm ci，回專案根目錄執行 node tests/staff-reset.test.js。使用有權限的 Firebase CLI 執行 firebase deploy --only functions:staff-auth --project mr-majong 。這一步只在核准上線且確認計費方案後執行，先部署後端再更新前端。不要上傳服務帳號金鑰。執行身分需要 Firebase Auth 使用者管理和 Firestore 讀寫權限。
確認 Firestore 規則禁止用戶端直接存取 staff_password_audit 與 staff_password_limits，且僅最高管理員能管理 mr_mahjong_users。
以測試帳號驗證舊密碼失效、新密碼可登入、UID 和角色不變。已發出短效 ID token 可能仍有效到到期。
每名操作人 30 秒一次。紀錄包含 actor、uid、at、status。complete 完成，mismatch 不符，pending 或 updating 待核對，check 查驗失敗，changed 已改但需確認撤銷，revoked 已撤銷但最終記錄待核對。未確認時先查 Firebase Auth 和稽核紀錄，避免重送。
