import { openCamera } from '../../core/camera.js';
import {
    getRecordsByModule,
    saveRecord,
    deleteRecord,
    deleteMultipleRecords,
    markRecordsSavedToPhone,
    getStorageStatus
} from '../../core/storage.js';

const MODULE_ID = 'travel-log';
const BATCH_SIZE = 15;
const FONT_MODES = [
    { cls: '', label: '字：標準' },
    { cls: 'font-lg', label: '字：大' },
    { cls: 'font-xl', label: '字：特大' }
];
const WEEKDAYS = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const pad = (n) => String(n).padStart(2, '0');

function toDateStr(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function toDateTimeLocal(d) {
    return `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function formatDayHeader(isoDate) {
    const [y, m, d] = isoDate.split('-').map(Number);
    return `${y}年${m}月${d}日 (${WEEKDAYS[new Date(y, m - 1, d).getDay()]})`;
}
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function dataUrlToFile(dataUrl, filename) {
    const [meta, base64] = dataUrl.split(',');
    const mime = (meta.match(/:(.*?);/) || [])[1] || 'image/jpeg';
    const bin = atob(base64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new File([arr], filename, { type: mime });
}

function detectLocationText() {
    return new Promise((resolve) => {
        if (!navigator.geolocation) return resolve('');
        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const { latitude, longitude } = pos.coords;
                const coordStr = `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`;
                if (!navigator.onLine) return resolve(`GPS: ${coordStr}`);
                try {
                    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&accept-language=zh-TW`;
                    const res = await fetch(url);
                    if (!res.ok) return resolve(`GPS: ${coordStr}`);
                    const data = await res.json();
                    const a = data.address || {};
                    const parts = [a.city || a.county, a.suburb || a.town || a.city_district, a.road || a.attraction].filter(Boolean);
                    resolve(parts.length ? parts.join(' ') : `GPS: ${coordStr}`);
                } catch {
                    resolve(`GPS: ${coordStr}`);
                }
            },
            () => resolve(''),
            { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
        );
    });
}

async function exportPhotosToDevice(items) {
    const validItems = items.filter((r) => r && r.photo);
    if (!validItems.length) {
        alert('沒有可匯出的照片');
        return false;
    }

    const files = validItems.map((r, idx) => {
        const ts = (r.timestamp || toDateTimeLocal(new Date())).replace(/[:T-]/g, '');
        return dataUrlToFile(r.photo, `YHC_${ts}_${idx + 1}.jpg`);
    });

    if (navigator.canShare && navigator.canShare({ files })) {
        try {
            await navigator.share({ files, title: `旅記照片 (${files.length} 張)` });
            return true;
        } catch (err) {
            if (err.name === 'AbortError') return false;
        }
    }

    for (let i = 0; i < files.length; i++) {
        const a = document.createElement('a');
        a.href = validItems[i].photo;
        a.download = files[i].name;
        a.click();
        if (files.length > 1) await new Promise((r) => setTimeout(r, 300));
    }
    return true;
}

export async function mount(container, { openModuleSwitcher }) {
    container.innerHTML = `
    <section id="tlListView" class="view active">
      <header class="topbar">
        <button class="icon-btn" id="tlMenu" title="切換功能模組">☰</button>
        <div class="topbar-title">旅記</div>
        <div class="topbar-right">
          <button class="icon-btn" id="tlFontBtn" title="切換字體大小" style="font-size:0.875rem;font-weight:700;width:auto;padding:0 0.5rem;">Aa</button>
          <button class="icon-btn" id="tlSearchBtn" title="搜尋">🔍</button>
        </div>
      </header>

      <div id="tlStorageAlert" class="storage-alert">
        <span id="tlStorageAlertMsg">⚠️ 儲存空間即將用盡</span>
        <button type="button" id="tlAlertCleanBtn">立即清理</button>
      </div>

      <div id="tlBatchBar" class="batch-bar">
        <span id="tlBatchCount">已選 0 筆</span>
        <div style="display:flex;gap:0.375rem;">
          <button type="button" id="tlBatchAll" style="background:#374151;color:#fff;">全選</button>
          <button type="button" id="tlBatchSave" style="background:#2563eb;color:#fff;">存入手機</button>
          <button type="button" id="tlBatchDel" style="background:#dc2626;color:#fff;">刪除</button>
          <button type="button" id="tlBatchCancel" style="background:#6b7280;color:#fff;">完成</button>
        </div>
      </div>

      <div id="tlSearchBar" class="search-bar">
        <input type="search" id="tlSearchInput" placeholder="搜尋地點、標題或重點備忘錄..." />
      </div>

      <div class="summary-card">
        <div class="summary-head">
          <h2>旅記總結</h2>
          <span class="tag" id="tlMonthTag"></span>
        </div>
        <div class="summary-sub" id="tlRange"></div>
        <div class="summary-row"><span>拍攝天數</span><strong id="tlStatDays">0 天</strong></div>
        <div class="summary-row"><span>拍攝張數</span><strong id="tlStatPhotos">0 張</strong></div>
        <div class="summary-row" style="align-items:flex-start;gap:0.75rem;">
          <span style="flex-shrink:0;">類別分佈</span>
          <strong id="tlStatCatDist" style="text-align:right;line-height:1.4;">-</strong>
        </div>
        <div class="storage-meter">
          <span id="tlStorageInfo">本機空間偵測中...</span>
          <div style="display:flex;gap:0.375rem;">
            <button type="button" id="tlOpenExport" class="clean-link">📥 匯出</button>
            <button type="button" id="tlToggleBatch" class="clean-link">🧹 整理</button>
          </div>
        </div>
      </div>

      <div class="date-nav">
        <button id="tlPrev" title="往前一天或一個月">◀</button>
        <button id="tlOpenCal" title="開啟日曆選擇特定日期">📅 日曆</button>
        <button id="tlDayBtn">單日</button>
        <button id="tlAll" class="active">本月全部</button>
        <button id="tlNext" title="往後一天或一個月">▶</button>
      </div>

      <main id="tlTimeline" class="timeline"></main>

      <nav class="bottom-bar">
        <button class="nav-item" id="tlNavMenu"><span class="ico">🗂️</span><span>模組</span></button>
        <button class="nav-item" id="tlNavAll"><span class="ico">🖼️</span><span>本月</span></button>
        <button class="nav-item primary" id="tlNavAdd"><span class="ico">＋</span><span>新增</span></button>
        <button class="nav-item" id="tlNavToday"><span class="ico">📅</span><span>今天</span></button>
        <button class="nav-item" id="tlNavSearch"><span class="ico">🔍</span><span>搜尋</span></button>
      </nav>
    </section>

    <div id="tlCalModal" class="cal-modal">
      <div class="cal-card">
        <div class="cal-head">
          <button type="button" class="cal-nav-btn" id="tlCalPrev">◀</button>
          <strong id="tlCalTitle">2026年12月</strong>
          <button type="button" class="cal-nav-btn" id="tlCalNext">▶</button>
        </div>
        <div class="cal-weekdays">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div id="tlCalGrid" class="cal-grid"></div>
        <div class="cal-foot">
          <span>🔵 藍點代表該日有照片</span>
          <button type="button" class="cal-nav-btn" id="tlCalClose">關閉</button>
        </div>
      </div>
    </div>

    <div id="tlExportModal" class="export-modal">
      <div class="export-sheet">
        <div class="export-head">
          <h3>📥 匯出照片至手機相簿</h3>
          <button type="button" id="tlCloseExport" style="border:none;background:#f3f4f6;border-radius:999px;width:2rem;height:2rem;font-size:1rem;cursor:pointer;">✕</button>
        </div>
        <div class="export-tabs">
          <button type="button" data-scope="month" class="active">本月照片</button>
          <button type="button" data-scope="range">自訂期間</button>
          <button type="button" data-scope="all">全部照片</button>
        </div>
        <div id="tlExportRange" class="export-range">
          <label>開始日期<input type="date" id="tlExpStart" /></label>
          <label>結束日期<input type="date" id="tlExpEnd" /></label>
        </div>
        <label class="export-opt">
          <input type="checkbox" id="tlExpOnlyUnsaved" checked />
          <span>只匯出「尚未存入手機」的照片（避免重複）</span>
        </label>
        <div id="tlExpSummary" class="export-summary"></div>
        <div id="tlExpBatchList" class="export-batch-list"></div>
      </div>
    </div>

    <section id="tlFormView" class="view">
      <header class="topbar">
        <button class="icon-btn" id="tlCancel">✕</button>
        <div class="seg-toggle">
          <button type="button" id="tlModeNormal">一般</button>
          <button type="button" id="tlModeBox" class="active">框選</button>
        </div>
        <button class="pill-btn" id="tlSave">儲存</button>
      </header>

      <div class="form-wrap">
        <div class="focus-row">
          <span>📌</span>
          <input type="text" id="tlTitle" class="focus-input" placeholder="輸入重點標題" />
        </div>
        <div class="form-row">
          <label for="tlLocation">地點 / 景點</label>
          <div style="display:flex;gap:0.375rem;flex:1;min-width:0;">
            <input type="text" id="tlLocation" placeholder="自動偵測中或手動輸入..." style="flex:1;min-width:0;" />
            <button type="button" id="tlDetectLoc" title="重新偵測地點" style="border:1px solid var(--border);background:#f8fafc;border-radius:0.5rem;padding:0 0.625rem;cursor:pointer;">📍</button>
          </div>
        </div>
        <div class="form-row">
          <label for="tlDateTime">拍攝時間</label>
          <input type="datetime-local" id="tlDateTime" />
        </div>
        <div class="form-row">
          <label for="tlTrip">行程 / 相簿</label>
          <input type="text" id="tlTrip" placeholder="例如：2027 春節出遊" />
        </div>
        <div class="form-row">
          <label for="tlCategory">類別</label>
          <select id="tlCategory">
            <option value="景點">景點</option>
            <option value="美食">美食</option>
            <option value="交通">交通</option>
            <option value="街景">街景</option>
            <option value="工作/測試">工作/測試</option>
          </select>
        </div>
        <div class="memo-box">
          <textarea id="tlMemo" placeholder="備忘錄：記錄當下重點或心得..."></textarea>
        </div>
        <div class="photo-section">
          <div class="photo-section-label">照片預覽（點擊下方相機按鈕拍攝）</div>
          <img id="tlPhotoPreview" class="photo-preview" alt="預覽" />
          <button type="button" id="tlSaveToPhone" style="display:none;margin-top:0.625rem;width:100%;padding:0.6875rem;border:1px solid #bfdbfe;background:#eff6ff;color:#1d4ed8;border-radius:0.625rem;font-size:0.9375rem;font-weight:700;cursor:pointer;">📲 存入手機相簿</button>
        </div>
        <div class="form-actions" id="tlDeleteWrap" style="display:none;">
          <button type="button" class="danger-btn" id="tlDelete">刪除此筆紀錄</button>
        </div>
      </div>

      <div class="cam-fab-bar">
        <button type="button" class="cam-fab" id="tlOpenCam" title="開啟相機">📷</button>
      </div>
    </section>
  `;

    const $ = (id) => container.querySelector(`#${id}`);
    let viewDate = new Date();
    let selectedDate = new Date();
    let calDate = new Date();
    let filterMode = 'month';
    let searchQuery = '';
    let editingId = null;
    let editingSavedToPhone = false;
    let currentPhoto = '';
    let preferBox = true;

    let batchMode = false;
    let selectedIds = new Set();
    let currentVisibleIds = [];
    let cachedRecords = [];
    let exportScope = 'month';

    let fontIdx = Number(localStorage.getItem('yhc_font_idx') || 0) % FONT_MODES.length;
    function applyFontMode() {
        document.body.classList.remove('font-lg', 'font-xl');
        const mode = FONT_MODES[fontIdx];
        if (mode.cls) document.body.classList.add(mode.cls);
        $('tlFontBtn').textContent = mode.label;
        localStorage.setItem('yhc_font_idx', String(fontIdx));
    }
    applyFontMode();
    $('tlFontBtn').addEventListener('click', () => {
        fontIdx = (fontIdx + 1) % FONT_MODES.length;
        applyFontMode();
    });

    async function updateStorageUI() {
        const st = await getStorageStatus();
        const offlineTag = navigator.onLine ? '' : ' · 離線';
        if (!st.supported) {
            $('tlStorageInfo').textContent = `本機儲存${offlineTag}`;
            return;
        }
        $('tlStorageInfo').textContent = `已用 ${st.usageMB} MB (${st.percent}%)${offlineTag}`;
        const alertEl = $('tlStorageAlert');
        if (st.isLow) {
            $('tlStorageAlertMsg').textContent = `⚠️ 空間即將用盡（剩餘 ${st.freeMB} MB）`;
            alertEl.classList.add('show');
        } else {
            alertEl.classList.remove('show');
        }
    }

    function setBatchMode(enabled) {
        batchMode = enabled;
        selectedIds.clear();
        $('tlBatchBar').classList.toggle('show', batchMode);
        $('tlBatchCount').textContent = '已選 0 筆';
        refresh();
    }

    function updateNavButtons() {
        const todayStr = toDateStr(new Date());
        const selStr = toDateStr(selectedDate);
        $('tlDayBtn').textContent = selStr === todayStr ? '今天' : `${selectedDate.getMonth() + 1}/${selectedDate.getDate()}`;
        $('tlDayBtn').classList.toggle('active', filterMode === 'day');
        $('tlAll').classList.toggle('active', filterMode === 'month');
    }

    async function refresh() {
        await updateStorageUI();
        updateNavButtons();
        const records = await getRecordsByModule(MODULE_ID);
        records.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        cachedRecords = records;

        const y = viewDate.getFullYear(), m = viewDate.getMonth();
        const selStr = toDateStr(selectedDate);
        const monthRecs = records.filter((r) => {
            const d = new Date(r.timestamp);
            return d.getFullYear() === y && d.getMonth() === m;
        });

        const scopeRecs = filterMode === 'day'
            ? records.filter((r) => (r.timestamp || '').startsWith(selStr))
            : monthRecs;
        const photoRecs = scopeRecs.filter((r) => Boolean(r.photo));

        $('tlMonthTag').textContent = filterMode === 'day' ? selStr : `${y}/${pad(m + 1)}`;
        $('tlRange').textContent = filterMode === 'day'
            ? formatDayHeader(selStr)
            : `${y}年${m + 1}月1日 - ${y}年${m + 1}月${new Date(y, m + 1, 0).getDate()}日`;
        $('tlStatDays').textContent = `${new Set(scopeRecs.map((r) => r.timestamp.slice(0, 10))).size} 天`;
        $('tlStatPhotos').textContent = `${photoRecs.length} 張`;

        const catCount = {};
        scopeRecs.forEach((r) => {
            const cat = r.category || '未分類';
            catCount[cat] = (catCount[cat] || 0) + 1;
        });
        const distList = Object.entries(catCount).sort((a, b) => b[1] - a[1]);
        $('tlStatCatDist').textContent = distList.length
            ? distList.map(([cat, cnt]) => `${cat} ${cnt}`).join(' · ')
            : '-';

        let list = scopeRecs;
        if (searchQuery.trim()) {
            const q = searchQuery.trim().toLowerCase();
            list = records.filter((r) =>
                (r.title || '').toLowerCase().includes(q) ||
                (r.location || '').toLowerCase().includes(q) ||
                (r.memo || '').toLowerCase().includes(q)
            );
        }

        currentVisibleIds = list.map((r) => r.id);
        const tl = $('tlTimeline');
        if (list.length === 0) {
            const emptyMsg = filterMode === 'day' ? `${formatDayHeader(selStr)} 沒有拍照紀錄` : '目前沒有拍照紀錄';
            tl.innerHTML = `<div class="empty-state">${emptyMsg}<br>點擊下方「＋新增」開始拍照</div>`;
            return;
        }

        const groups = new Map();
        list.forEach((r) => {
            const day = r.timestamp.slice(0, 10);
            if (!groups.has(day)) groups.set(day, []);
            groups.get(day).push(r);
        });

        tl.innerHTML = '';
        groups.forEach((items, day) => {
            const header = document.createElement('div');
            header.className = 'day-header';
            header.innerHTML = `<span>${formatDayHeader(day)}</span><span class="day-badge">${items.length} 張</span>`;
            tl.appendChild(header);

            items.forEach((item) => {
                const row = document.createElement('div');
                row.className = 'record-item';
                const checked = selectedIds.has(item.id) ? 'checked' : '';
                const savedTag = item.savedToPhone ? `<span class="saved-badge">✓已存</span>` : '';
                row.innerHTML = `
          ${batchMode ? `<input type="checkbox" class="batch-check" ${checked} />` : ''}
          ${item.photo ? `<img class="record-thumb" src="${item.photo}" alt="縮圖" />` : `<div class="record-thumb">📷</div>`}
          <div class="record-body">
            <div class="record-title">${escapeHtml(item.title || item.location || '未命名紀錄')}${savedTag}</div>
            <div class="record-meta">${escapeHtml(item.location || '')}${item.memo ? ' · ' + escapeHtml(item.memo) : ''}</div>
          </div>
          <div class="record-right">
            <div class="record-time">${item.timestamp.slice(11, 16)}</div>
            <div class="record-cat">${escapeHtml(item.category || '')}</div>
          </div>
        `;
                row.addEventListener('click', (e) => {
                    if (batchMode) {
                        if (selectedIds.has(item.id)) selectedIds.delete(item.id);
                        else selectedIds.add(item.id);
                        const cb = row.querySelector('.batch-check');
                        if (cb && e.target !== cb) cb.checked = selectedIds.has(item.id);
                        $('tlBatchCount').textContent = `已選 ${selectedIds.size} 筆`;
                    } else {
                        openForm(item);
                    }
                });
                tl.appendChild(row);
            });
        });
    }

    function renderCalendar() {
        const y = calDate.getFullYear(), m = calDate.getMonth();
        $('tlCalTitle').textContent = `${y}年${m + 1}月`;

        const photoDays = new Set(cachedRecords.map((r) => (r.timestamp || '').slice(0, 10)));
        const todayStr = toDateStr(new Date());
        const selStr = filterMode === 'day' ? toDateStr(selectedDate) : '';
        const firstWeekday = new Date(y, m, 1).getDay();
        const daysInMonth = new Date(y, m + 1, 0).getDate();

        const grid = $('tlCalGrid');
        grid.innerHTML = '';
        for (let i = 0; i < firstWeekday; i++) {
            grid.appendChild(document.createElement('div'));
        }
        for (let d = 1; d <= daysInMonth; d++) {
            const iso = `${y}-${pad(m + 1)}-${pad(d)}`;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cal-day';
            btn.textContent = d;
            if (iso === todayStr) btn.classList.add('is-today');
            if (photoDays.has(iso)) btn.classList.add('has-photo');
            if (iso === selStr) btn.classList.add('is-selected');
            btn.addEventListener('click', () => {
                selectedDate = new Date(y, m, d);
                viewDate = new Date(y, m, 1);
                filterMode = 'day';
                $('tlCalModal').classList.remove('open');
                refresh();
            });
            grid.appendChild(btn);
        }
    }

    function renderExportModal() {
        const y = viewDate.getFullYear(), m = viewDate.getMonth();
        const startStr = $('tlExpStart').value;
        const endStr = $('tlExpEnd').value;
        const onlyUnsaved = $('tlExpOnlyUnsaved').checked;

        let pool = cachedRecords.filter((r) => Boolean(r.photo));
        if (exportScope === 'month') {
            pool = pool.filter((r) => {
                const d = new Date(r.timestamp);
                return d.getFullYear() === y && d.getMonth() === m;
            });
        } else if (exportScope === 'range') {
            pool = pool.filter((r) => {
                const day = (r.timestamp || '').slice(0, 10);
                return (!startStr || day >= startStr) && (!endStr || day <= endStr);
            });
        }

        const totalInScope = pool.length;
        const targets = onlyUnsaved ? pool.filter((r) => !r.savedToPhone) : pool;

        $('tlExpSummary').textContent = onlyUnsaved
            ? `此範圍共 ${totalInScope} 張，尚有 ${targets.length} 張未存入手機`
            : `此範圍共可匯出 ${targets.length} 張照片`;

        const listEl = $('tlExpBatchList');
        listEl.innerHTML = '';

        if (targets.length === 0) {
            listEl.innerHTML = `<div style="text-align:center;color:#6b7280;padding:1rem 0;">目前沒有需要匯出的照片</div>`;
            return;
        }

        const totalBatches = Math.ceil(targets.length / BATCH_SIZE);
        for (let i = 0; i < totalBatches; i++) {
            const start = i * BATCH_SIZE;
            const chunk = targets.slice(start, start + BATCH_SIZE);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'export-batch-btn';
            btn.textContent = totalBatches === 1
                ? `📲 立即匯出這 ${chunk.length} 張照片`
                : `📲 匯出第 ${i + 1} 批（第 ${start + 1}～${start + chunk.length} 張）`;

            btn.addEventListener('click', async () => {
                const ok = await exportPhotosToDevice(chunk);
                if (ok) {
                    await markRecordsSavedToPhone(chunk.map((r) => r.id));
                    btn.classList.add('done');
                    btn.textContent = totalBatches === 1
                        ? `✓ 已完成匯出 (${chunk.length} 張)`
                        : `✓ 第 ${i + 1} 批已完成 (${chunk.length} 張)`;
                    await refresh();
                }
            });
            listEl.appendChild(btn);
        }
    }

    async function autoFillLocation() {
        const locInput = $('tlLocation');
        locInput.placeholder = '正在偵測目前位置...';
        const detected = await detectLocationText();
        if (detected && !locInput.value.trim()) {
            locInput.value = detected;
        }
        locInput.placeholder = '例如：礁溪、台北101';
    }

    function openForm(rec = null) {
        const now = new Date();
        editingId = rec ? rec.id : null;
        editingSavedToPhone = rec ? Boolean(rec.savedToPhone) : false;
        $('tlTitle').value = rec ? rec.title : '';
        $('tlLocation').value = rec ? rec.location : '';
        $('tlDateTime').value = rec ? rec.timestamp.slice(0, 16) : toDateTimeLocal(now);
        const defaultTrip = localStorage.getItem('yhc_last_trip') || `${now.getFullYear()}年${now.getMonth() + 1}月 旅記`;
        $('tlTrip').value = rec ? rec.trip : defaultTrip;
        $('tlCategory').value = rec ? rec.category : '景點';
        $('tlMemo').value = rec ? rec.memo : '';
        currentPhoto = rec ? (rec.photo || '') : '';
        $('tlPhotoPreview').src = currentPhoto;
        $('tlPhotoPreview').style.display = currentPhoto ? 'block' : 'none';
        $('tlSaveToPhone').style.display = currentPhoto ? 'block' : 'none';
        $('tlSaveToPhone').textContent = editingSavedToPhone ? '✓ 已存入手機（點此可再次存入）' : '📲 存入手機相簿';
        $('tlDeleteWrap').style.display = rec ? 'flex' : 'none';
        $('tlListView').classList.remove('active');
        $('tlFormView').classList.add('active');

        if (!rec) autoFillLocation();
    }

    function closeForm() {
        $('tlFormView').classList.remove('active');
        $('tlListView').classList.add('active');
    }

    $('tlMenu').addEventListener('click', openModuleSwitcher);
    $('tlNavMenu').addEventListener('click', openModuleSwitcher);
    $('tlNavAdd').addEventListener('click', () => openForm(null));
    $('tlCancel').addEventListener('click', closeForm);
    $('tlDetectLoc').addEventListener('click', () => {
        $('tlLocation').value = '';
        autoFillLocation();
    });

    $('tlOpenCal').addEventListener('click', () => {
        calDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
        renderCalendar();
        $('tlCalModal').classList.add('open');
    });
    $('tlCalPrev').addEventListener('click', () => { calDate.setMonth(calDate.getMonth() - 1); renderCalendar(); });
    $('tlCalNext').addEventListener('click', () => { calDate.setMonth(calDate.getMonth() + 1); renderCalendar(); });
    $('tlCalClose').addEventListener('click', () => $('tlCalModal').classList.remove('open'));
    $('tlCalModal').addEventListener('click', (e) => {
        if (e.target.id === 'tlCalModal') $('tlCalModal').classList.remove('open');
    });

    $('tlOpenExport').addEventListener('click', () => {
        const today = toDateStr(new Date());
        if (!$('tlExpStart').value) $('tlExpStart').value = today.slice(0, 8) + '01';
        if (!$('tlExpEnd').value) $('tlExpEnd').value = today;
        renderExportModal();
        $('tlExportModal').classList.add('open');
    });
    $('tlCloseExport').addEventListener('click', () => $('tlExportModal').classList.remove('open'));
    $('tlExportModal').addEventListener('click', (e) => {
        if (e.target.id === 'tlExportModal') $('tlExportModal').classList.remove('open');
    });
    container.querySelectorAll('.export-tabs button').forEach((btn) => {
        btn.addEventListener('click', () => {
            exportScope = btn.dataset.scope;
            container.querySelectorAll('.export-tabs button').forEach((b) => b.classList.toggle('active', b === btn));
            $('tlExportRange').classList.toggle('show', exportScope === 'range');
            renderExportModal();
        });
    });
    $('tlExpStart').addEventListener('change', renderExportModal);
    $('tlExpEnd').addEventListener('change', renderExportModal);
    $('tlExpOnlyUnsaved').addEventListener('change', renderExportModal);

    $('tlToggleBatch').addEventListener('click', () => setBatchMode(!batchMode));
    $('tlAlertCleanBtn').addEventListener('click', () => setBatchMode(true));
    $('tlBatchCancel').addEventListener('click', () => setBatchMode(false));
    $('tlBatchAll').addEventListener('click', () => {
        if (selectedIds.size === currentVisibleIds.length) selectedIds.clear();
        else currentVisibleIds.forEach((id) => selectedIds.add(id));
        $('tlBatchCount').textContent = `已選 ${selectedIds.size} 筆`;
        refresh();
    });
    $('tlBatchSave').addEventListener('click', async () => {
        if (selectedIds.size === 0) return alert('請先勾選要存入的照片紀錄');
        const targets = cachedRecords.filter((r) => selectedIds.has(r.id));
        const ok = await exportPhotosToDevice(targets);
        if (ok) {
            await markRecordsSavedToPhone(targets.map((r) => r.id));
            setBatchMode(false);
        }
    });
    $('tlBatchDel').addEventListener('click', async () => {
        if (selectedIds.size === 0) return alert('請先勾選要刪除的紀錄');
        if (confirm(`確定要刪除已勾選的 ${selectedIds.size} 筆紀錄？`)) {
            await deleteMultipleRecords([...selectedIds]);
            setBatchMode(false);
        }
    });

    $('tlModeNormal').addEventListener('click', () => {
        preferBox = false;
        $('tlModeNormal').classList.add('active');
        $('tlModeBox').classList.remove('active');
    });
    $('tlModeBox').addEventListener('click', () => {
        preferBox = true;
        $('tlModeBox').classList.add('active');
        $('tlModeNormal').classList.remove('active');
    });
    $('tlOpenCam').addEventListener('click', async () => {
        const result = await openCamera({ boxEnabled: preferBox });
        if (result) {
            currentPhoto = result.dataUrl;
            editingSavedToPhone = false;
            $('tlPhotoPreview').src = currentPhoto;
            $('tlPhotoPreview').style.display = 'block';
            $('tlSaveToPhone').style.display = 'block';
            $('tlSaveToPhone').textContent = '📲 存入手機相簿';
            $('tlDateTime').value = toDateTimeLocal(result.date);
        }
    });
    $('tlSaveToPhone').addEventListener('click', async () => {
        if (!currentPhoto) return;
        const ok = await exportPhotosToDevice([{
            photo: currentPhoto,
            timestamp: $('tlDateTime').value || toDateTimeLocal(new Date())
        }]);
        if (ok) {
            editingSavedToPhone = true;
            $('tlSaveToPhone').textContent = '✓ 已存入手機（點此可再次存入）';
            if (editingId) {
                await markRecordsSavedToPhone([editingId]);
                await refresh();
            }
        }
    });

    $('tlSave').addEventListener('click', async () => {
        const title = $('tlTitle').value.trim();
        const location = $('tlLocation').value.trim();
        const trip = $('tlTrip').value.trim();
        if (trip) localStorage.setItem('yhc_last_trip', trip);
        try {
            await saveRecord(MODULE_ID, {
                id: editingId || `rec_${Date.now()}`,
                title: title || location || '旅記拍照',
                location,
                timestamp: $('tlDateTime').value || toDateTimeLocal(new Date()),
                trip,
                category: $('tlCategory').value,
                memo: $('tlMemo').value.trim(),
                photo: currentPhoto,
                savedToPhone: editingSavedToPhone
            });
            closeForm();
            await refresh();
        } catch (err) {
            if (err && err.name === 'QuotaExceededError') {
                alert('手機儲存空間已滿，無法儲存！將為您開啟批次清理模式，請先刪除舊照片。');
                closeForm();
                setBatchMode(true);
            } else {
                alert('儲存失敗：' + (err?.message || err));
            }
        }
    });

    $('tlDelete').addEventListener('click', async () => {
        if (editingId && confirm('確定要刪除此筆紀錄？')) {
            await deleteRecord(editingId);
            closeForm();
            await refresh();
        }
    });

    $('tlPrev').addEventListener('click', () => {
        if (filterMode === 'day') {
            selectedDate.setDate(selectedDate.getDate() - 1);
            viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        } else {
            viewDate.setMonth(viewDate.getMonth() - 1);
        }
        refresh();
    });
    $('tlNext').addEventListener('click', () => {
        if (filterMode === 'day') {
            selectedDate.setDate(selectedDate.getDate() + 1);
            viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        } else {
            viewDate.setMonth(viewDate.getMonth() + 1);
        }
        refresh();
    });
    $('tlDayBtn').addEventListener('click', () => {
        filterMode = 'day';
        refresh();
    });
    $('tlAll').addEventListener('click', () => {
        filterMode = 'month';
        refresh();
    });
    $('tlNavToday').addEventListener('click', () => {
        selectedDate = new Date();
        viewDate = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
        filterMode = 'day';
        refresh();
    });
    $('tlNavAll').addEventListener('click', () => $('tlAll').click());

    const toggleSearch = () => {
        $('tlSearchBar').classList.toggle('open');
        if ($('tlSearchBar').classList.contains('open')) $('tlSearchInput').focus();
    };
    $('tlSearchBtn').addEventListener('click', toggleSearch);
    $('tlNavSearch').addEventListener('click', toggleSearch);
    $('tlSearchInput').addEventListener('input', (e) => { searchQuery = e.target.value; refresh(); });

    window.addEventListener('online', updateStorageUI);
    window.addEventListener('offline', updateStorageUI);

    await refresh();
}