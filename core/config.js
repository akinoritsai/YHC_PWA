export const MODULES = [
    {
        id: 'travel-log',
        name: '旅遊拍照日誌',
        desc: '按日期排序照片、物件框選與重點備忘',
        icon: '📸',
        enabled: true,
        entry: '../modules/travel-log/index.js'
    },
    {
        id: 'vendor-upload',
        name: '廠商拍照與重量回報',
        desc: '（預留模組）未來呼叫同一個框選相機上傳 API',
        icon: '📦',
        enabled: false,
        entry: '../modules/vendor-upload/index.js'
    }
];