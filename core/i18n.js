// core/i18n.js - 多語系字典（繁中 / 英文 / 日文）
const DICT = {
    'zh-TW': {
        'module.travel-log': '旅遊',
        'module.invoice-log': '發票',
        'module.settings': '設定',
        'moduleDesc.travel-log': '出旅足跡、行程時間軸、地點與隨手記事',
        'moduleDesc.invoice-log': '讀取電子發票／傳統發票號碼、拍照與本機存檔',
        'moduleDesc.settings': '字體大小、語系、模組名稱、App 圖示與登入方式',
        'drawer.title': '切換 {appName} 功能模組',
        'nav.modules': '模組',

        'settings.title': '系統設定',
        'settings.sec.display': '顯示與語系',
        'settings.fontSize': '字體大小',
        'settings.fontSize.preview': '預覽文字：出旅足跡與發票紀錄清楚易讀 123,456',
        'settings.fontSize.hint': '拖曳滑桿即時預覽，放開後自動儲存。',
        'settings.fontSize.sm': '偏小',
        'settings.fontSize.md': '標準',
        'settings.fontSize.lg': '偏大',
        'settings.fontSize.xl': '特大',
        'settings.language': '介面語系',

        'settings.sec.branding': 'App 名稱與圖示',
        'settings.appName': 'App 顯示名稱',
        'settings.appIcon': 'App 圖示',
        'settings.appIcon.upload': '選擇圖片（自動轉 192×192 PNG）',
        'settings.appIcon.reset': '恢復預設圖示',
        'settings.appIcon.hint': '會立即更新 App 內標題、抽屜與分頁圖示；已加入主畫面的桌面圖示與名稱受 iOS / Android 限制，需更新檔案並重新加入主畫面。',

        'settings.sec.modules': '模組名稱自訂',
        'settings.modules.hint': '留空則自動跟隨上方語系顯示預設名稱。',
        'settings.modules.placeholder': '留空跟隨語系',
        'settings.clear': '重設',

        'settings.sec.auth': '登入方式（預留擴充）',
        'settings.auth.mode': '驗證模式',
        'settings.auth.local': '個人離線模式（免登入）',
        'settings.auth.hr_id': '人事代號／SQL 帳號（需後端 API）',
        'settings.auth.ad': '企業 AD 網域帳號（需後端 API）',
        'settings.auth.sso': 'SSO / OIDC（預留）',
        'settings.auth.apiUrl': '後端 API 網址',
        'settings.auth.graceDays': '離線寬限天數',
        'settings.auth.pin': '預留本機 PIN 鎖（日後啟用）',
        'settings.auth.note': '前端不會儲存密碼或直連 SQL Server / AD。未來上線企業版時，應改由後端 API 強制決定驗證模式，避免前端自行切回離線模式。',

        'settings.sec.data': '設定備份與還原',
        'settings.export': '匯出設定 JSON',
        'settings.import': '匯入設定 JSON',
        'settings.resetAll': '全部恢復預設值',
        'settings.saved': '設定已儲存',
        'settings.saveErr': '儲存失敗：',
        'settings.resetConfirm': '確定恢復所有設定預設值？（不會刪除旅遊、行程與發票資料）'
    },
    'en': {
        'module.travel-log': 'Travel',
        'module.invoice-log': 'Invoices',
        'module.settings': 'Settings',
        'moduleDesc.travel-log': 'Travel timeline, trips, stops, and photo notes',
        'moduleDesc.invoice-log': 'Scan e-invoices / paper invoices and save locally',
        'moduleDesc.settings': 'Font size, language, module names, icon, and sign-in',
        'drawer.title': 'Switch {appName} Modules',
        'nav.modules': 'Modules',

        'settings.title': 'Settings',
        'settings.sec.display': 'Display & Language',
        'settings.fontSize': 'Font Size',
        'settings.fontSize.preview': 'Preview: Clear travel and invoice records 123,456',
        'settings.fontSize.hint': 'Drag to preview live; saves automatically on release.',
        'settings.fontSize.sm': 'Small',
        'settings.fontSize.md': 'Normal',
        'settings.fontSize.lg': 'Large',
        'settings.fontSize.xl': 'Extra Large',
        'settings.language': 'Language',

        'settings.sec.branding': 'App Name & Icon',
        'settings.appName': 'App Display Name',
        'settings.appIcon': 'App Icon',
        'settings.appIcon.upload': 'Choose Image (Auto 192×192 PNG)',
        'settings.appIcon.reset': 'Reset Default Icon',
        'settings.appIcon.hint': 'Updates in-app title, drawer, and favicon right away. Home-screen icons/names require updating server files and re-adding the app due to OS limits.',

        'settings.sec.modules': 'Custom Module Names',
        'settings.modules.hint': 'Leave blank to follow the selected language.',
        'settings.modules.placeholder': 'Follow language',
        'settings.clear': 'Reset',

        'settings.sec.auth': 'Sign-In Mode (Reserved)',
        'settings.auth.mode': 'Authentication Provider',
        'settings.auth.local': 'Personal Offline (No Sign-In)',
        'settings.auth.hr_id': 'Employee ID / SQL Account (Backend API)',
        'settings.auth.ad': 'Active Directory Account (Backend API)',
        'settings.auth.sso': 'SSO / OIDC (Reserved)',
        'settings.auth.apiUrl': 'Backend API Base URL',
        'settings.auth.graceDays': 'Offline Grace Period (Days)',
        'settings.auth.pin': 'Reserve Local PIN Lock (Future)',
        'settings.auth.note': 'Passwords are not stored client-side and PWA does not connect directly to SQL Server or AD. Enterprise IIS deployments should enforce auth mode server-side.',

        'settings.sec.data': 'Backup & Restore',
        'settings.export': 'Export JSON',
        'settings.import': 'Import JSON',
        'settings.resetAll': 'Reset All',
        'settings.saved': 'Settings saved',
        'settings.saveErr': 'Save failed: ',
        'settings.resetConfirm': 'Reset all settings to defaults? (Your travel and invoice records will be kept.)'
    },
    'ja': {
        'module.travel-log': '旅行',
        'module.invoice-log': '領収書',
        'module.settings': '設定',
        'moduleDesc.travel-log': '旅の記録、行程タイムライン、写真メモ',
        'moduleDesc.invoice-log': '電子／紙の領収書読み取り・写真・端末保存',
        'moduleDesc.settings': '文字サイズ、言語、モジュール名、アイコン、ログイン方式',
        'drawer.title': '{appName} モジュール切替',
        'nav.modules': 'モジュール',

        'settings.title': 'システム設定',
        'settings.sec.display': '表示と言語',
        'settings.fontSize': '文字サイズ',
        'settings.fontSize.preview': 'プレビュー：旅行や領収書の記録を見やすく表示 123,456',
        'settings.fontSize.hint': 'スライダーで即時プレビュー、離すと自動保存されます。',
        'settings.fontSize.sm': '小',
        'settings.fontSize.md': '標準',
        'settings.fontSize.lg': '大',
        'settings.fontSize.xl': '特大',
        'settings.language': '表示言語',

        'settings.sec.branding': 'アプリ名とアイコン',
        'settings.appName': 'アプリ表示名',
        'settings.appIcon': 'アプリアイコン',
        'settings.appIcon.upload': '画像を選択（192×192 PNG 変換）',
        'settings.appIcon.reset': '既定に戻す',
        'settings.appIcon.hint': 'アプリ内タイトルとタブに即時反映されます。ホーム画面のアイコン・名前は OS 制限のため、サーバー更新後に再追加が必要です。',

        'settings.sec.modules': 'モジュール名の変更',
        'settings.modules.hint': '空欄にすると選択言語の既定名が適用されます。',
        'settings.modules.placeholder': '言語設定に従う',
        'settings.clear': '戻す',

        'settings.sec.auth': 'ログイン方式（拡張予約）',
        'settings.auth.mode': '認証プロバイダー',
        'settings.auth.local': '個人オフライン（ログイン不要）',
        'settings.auth.hr_id': '社員番号／SQLアカウント（API 必要）',
        'settings.auth.ad': '企業 AD アカウント（API 必要）',
        'settings.auth.sso': 'SSO / OIDC（予約）',
        'settings.auth.apiUrl': 'バックエンド API URL',
        'settings.auth.graceDays': 'オフライン猶予日数',
        'settings.auth.pin': 'ローカル PIN ロックを予約（将来対応）',
        'settings.auth.note': 'パスワードは端末に保存せず、SQL Server / AD へ直接接続しません。企業導入時はサーバー側で認証方式を強制してください。',

        'settings.sec.data': '設定バックアップ',
        'settings.export': '設定 JSON を書き出す',
        'settings.import': '設定 JSON を読み込む',
        'settings.resetAll': '初期値に戻す',
        'settings.saved': '設定を保存しました',
        'settings.saveErr': '保存に失敗しました：',
        'settings.resetConfirm': '設定を初期値に戻しますか？（旅行・領収書データは削除されません）'
    }
};

let currentLang = 'zh-TW';

export function setLanguage(lang) {
    currentLang = DICT[lang] ? lang : 'zh-TW';
}

export function getLanguage() {
    return currentLang;
}

export function t(key, fallback = key, vars = null) {
    const raw = (DICT[currentLang] && DICT[currentLang][key] !== undefined)
        ? DICT[currentLang][key]
        : (DICT['zh-TW'][key] !== undefined ? DICT['zh-TW'][key] : fallback);
    if (!vars) return raw;
    return String(raw).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''));
}