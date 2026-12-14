export const MODULES = [
    {
        id: 'travel-log',
        name: '旅遊',
        desc: '出旅足跡、行程時間軸、地點與隨手記事',
        icon: '🗺️',
        enabled: true,
        entry: '../modules/travel-log/index.js'
    },
    {
        id: 'invoice-log',
        name: '發票',
        desc: '發票號碼辨識、拍照紀錄與日期歸檔',
        icon: '🧾',
        enabled: true,
        entry: '../modules/invoice-log/index.js'
    }
];