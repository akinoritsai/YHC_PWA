import { MODULES } from './config.js';
import { applySettings, getModuleName, getSettings } from './settings.js';
import { t } from './i18n.js';
import { mount as mountTravelLog } from '../modules/travel-log/index.js';
import { mount as mountInvoiceLog } from '../modules/invoice-log/index.js';
import { mount as mountSettings } from '../modules/settings/index.js';

const MOUNT_MAP = {
    'travel-log': mountTravelLog,
    'invoice-log': mountInvoiceLog,
    'settings': mountSettings
};

const appRoot = document.getElementById('appRoot');
const drawer = document.getElementById('moduleDrawer');
const drawerTitle = document.getElementById('drawerTitle');
const moduleList = document.getElementById('moduleList');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');

let currentModuleId = localStorage.getItem('yhc_active_module') || 'travel-log';
let currentCleanup = null;

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
}

function openDrawer() {
    renderModuleList();
    drawer.classList.add('open');
}

function closeDrawer() {
    drawer.classList.remove('open');
}

function renderModuleList() {
    if (drawerTitle) {
        drawerTitle.textContent = t('drawer.title', '切換 {appName} 功能模組', {
            appName: getSettings().appName
        });
    }
    moduleList.innerHTML = '';
    MODULES.forEach((mod) => {
        const displayName = getModuleName(mod.id, mod.name);
        const displayDesc = t(`moduleDesc.${mod.id}`, mod.desc);
        const card = document.createElement('div');
        card.className = `mod-card${mod.id === currentModuleId ? ' active' : ''}${mod.enabled ? '' : ' disabled'}`;
        card.innerHTML = `
            <div class="mod-ico">${esc(mod.icon)}</div>
            <div>
                <div class="mod-name">${esc(displayName)}</div>
                <div class="mod-desc">${esc(displayDesc)}</div>
            </div>
        `;
        card.addEventListener('click', async () => {
            if (!mod.enabled) return;
            closeDrawer();
            await loadModule(mod.id);
        });
        moduleList.appendChild(card);
    });
}

async function loadModule(modId) {
    if (typeof currentCleanup === 'function') {
        try { currentCleanup(); } catch { /* ignore */ }
        currentCleanup = null;
    }
    const target = MODULES.find((m) => m.id === modId) || MODULES[0];
    currentModuleId = target.id;
    localStorage.setItem('yhc_active_module', target.id);
    appRoot.innerHTML = '';
    const mountFn = MOUNT_MAP[target.id];
    const maybeCleanup = await mountFn(appRoot, { openModuleSwitcher: openDrawer });
    if (typeof maybeCleanup === 'function') currentCleanup = maybeCleanup;
}

btnCloseDrawer.addEventListener('click', closeDrawer);
drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
});
window.addEventListener('app:settings-changed', () => {
    renderModuleList();
});

if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => { });
    });
}

applySettings();
loadModule(currentModuleId);