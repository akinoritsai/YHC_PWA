import { mount as mountTravelLog } from '../modules/travel-log/index.js';
import { mount as mountInvoiceLog } from '../modules/invoice-log/index.js';

const MODULES = [
    {
        id: 'travel-log',
        name: '旅記',
        icon: '📷',
        desc: '按日期排序照片、框選區域與重點備忘',
        enabled: true,
        mount: mountTravelLog
    },
    {
        id: 'invoice-log',
        name: '發票號碼辨識',
        icon: '🧾',
        desc: '讀取電子發票／傳統發票號碼、拍照與本機存檔',
        enabled: true,
        mount: mountInvoiceLog
    }
];

const appRoot = document.getElementById('appRoot');
const drawer = document.getElementById('moduleDrawer');
const moduleList = document.getElementById('moduleList');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');

let currentModuleId = localStorage.getItem('yhc_active_module') || 'travel-log';

function openDrawer() {
    renderModuleList();
    drawer.classList.add('open');
}

function closeDrawer() {
    drawer.classList.remove('open');
}

function renderModuleList() {
    moduleList.innerHTML = '';
    MODULES.forEach((mod) => {
        const card = document.createElement('div');
        card.className = `mod-card${mod.id === currentModuleId ? ' active' : ''}${mod.enabled ? '' : ' disabled'}`;
        card.innerHTML = `
      <div class="mod-ico">${mod.icon}</div>
      <div>
        <div class="mod-name">${mod.name}</div>
        <div class="mod-desc">${mod.desc}</div>
      </div>
    `;
        card.addEventListener('click', async () => {
            if (!mod.enabled) return;
            currentModuleId = mod.id;
            localStorage.setItem('yhc_active_module', mod.id);
            closeDrawer();
            await loadModule(mod.id);
        });
        moduleList.appendChild(card);
    });
}

async function loadModule(modId) {
    const target = MODULES.find((m) => m.id === modId) || MODULES[0];
    currentModuleId = target.id;
    localStorage.setItem('yhc_active_module', target.id);
    appRoot.innerHTML = '';
    await target.mount(appRoot, { openModuleSwitcher: openDrawer });
}

btnCloseDrawer.addEventListener('click', closeDrawer);
drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { });
    });
}

loadModule(currentModuleId);