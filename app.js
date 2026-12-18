const STORAGE_KEY = 'grimoire_app_v1';
const THEME_KEY = 'grimoire_theme';

let state = {
  platforms: [...(typeof DEFAULT_PLATFORMS !== 'undefined' ? DEFAULT_PLATFORMS : ['Midjourney', 'Gemini', 'Leonardo.ai'])],
  notes: [...(typeof DEFAULT_NOTES !== 'undefined' ? DEFAULT_NOTES : [])],
  catalogView: 'card',
  noteView: 'card',
  activeCategory: '全部',
  selectedTerms: [],
  dictPage: 1
};

let currentNoteImgData = '';

// ==================== 初始化與儲存 ====================
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state = Object.assign({}, state, parsed);
      if (!Array.isArray(state.platforms) || !state.platforms.length) {
        state.platforms = [...DEFAULT_PLATFORMS];
      }
      if (!Array.isArray(state.notes)) state.notes = [...DEFAULT_NOTES];
      if (!Array.isArray(state.selectedTerms)) state.selectedTerms = [];
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      platforms: state.platforms,
      notes: state.notes,
      catalogView: state.catalogView,
      noteView: state.noteView
    }));
  } catch (e) {
    showToast('本機空間已滿，建議改用圖片網址');
  }
}

function initTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem(THEME_KEY, document.documentElement.classList.contains('dark') ? 'dark' : 'light');
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

function openModal(id) {
  document.getElementById(id).classList.remove('hidden');
}
function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

// ==================== 分頁切換 ====================
function switchTab(tab) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  document.getElementById('tabBtn_catalog').classList.toggle('active', tab === 'catalog');
  document.getElementById('tabBtn_notes').classList.toggle('active', tab === 'notes');
  if (tab === 'catalog') renderCatalog();
  if (tab === 'notes') {
    populatePlatformSelects();
    renderNotes();
  }
}

// ==================== 圖鑑（詞庫） ====================
function renderCategoryChips() {
  const items = typeof PROMPT_ITEMS !== 'undefined' ? PROMPT_ITEMS : [];
  const cats = ['全部', ...new Set(items.map(i => i.cat))];
  const wrap = document.getElementById('categoryChips');
  wrap.innerHTML = cats.map(c => `
    <button class="cat-chip ${state.activeCategory === c ? 'active' : ''}" onclick="setCategory('${c}')">${c}</button>
  `).join('');
}

function setCategory(cat) {
  state.activeCategory = cat;
  renderCategoryChips();
  renderCatalog();
}

function setCatalogView(mode) {
  state.catalogView = mode;
  document.getElementById('catView_card').classList.toggle('active', mode === 'card');
  document.getElementById('catView_list').classList.toggle('active', mode === 'list');
  saveState();
  renderCatalog();
}

function toggleTerm(en) {
  const idx = state.selectedTerms.indexOf(en);
  if (idx === -1) state.selectedTerms.push(en);
  else state.selectedTerms.splice(idx, 1);
  updateSelectedUI();
  renderCatalog();
}

function updateSelectedUI() {
  const count = state.selectedTerms.length;
  const badge = document.getElementById('selectedBadge');
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);

  const box = document.getElementById('selectedPreviewBox');
  box.classList.toggle('hidden', count === 0);
  document.getElementById('selectedCountTop').textContent = count;
  document.getElementById('selectedPreviewText').textContent = state.selectedTerms.join(', ');
}

function renderCatalog() {
  const kw = (document.getElementById('catalogSearch')?.value || '').trim().toLowerCase();
  const items = typeof PROMPT_ITEMS !== 'undefined' ? PROMPT_ITEMS : [];

  const filtered = items.filter(i => {
    const matchCat = state.activeCategory === '全部' || i.cat === state.activeCategory;
    const matchKw = !kw || (i.zh + ' ' + i.en + ' ' + i.cat + ' ' + (i.sub || '')).toLowerCase().includes(kw);
    return matchCat && matchKw;
  });

  const container = document.getElementById('catalogContainer');
  if (!filtered.length) {
    container.innerHTML = `<div class="card p-6 text-center text-xs" style="color:var(--text-muted)">找不到符合的詞條</div>`;
    return;
  }

  if (state.catalogView === 'card') {
    container.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
      ${filtered.map(i => {
        const isSel = state.selectedTerms.includes(i.en);
        const safeEn = i.en.replace(/'/g, "\\'");
        return `
          <div class="card prompt-card p-3 flex flex-col justify-between gap-2 ${isSel ? 'selected' : ''}" onclick="toggleTerm('${safeEn}')">
            ${i.img ? `<img src="${i.img}" alt="${i.zh}" class="w-full h-24 object-cover rounded-lg mb-1" />` : ''}
            <div>
              <div class="bold text-sm leading-snug">${i.zh}</div>
              <div class="text-xs muted-text mt-0.5 break-words">${i.en}</div>
            </div>
            <div class="text-[10px] muted-text">${i.cat} · ${i.sub || ''}</div>
          </div>`;
      }).join('')}
    </div>`;
  } else {
    container.innerHTML = `<div class="card divide-y divide-zinc-200 dark:divide-zinc-800 overflow-hidden">
      ${filtered.map(i => {
        const isSel = state.selectedTerms.includes(i.en);
        const safeEn = i.en.replace(/'/g, "\\'");
        return `
          <div class="prompt-card px-4 py-2.5 flex items-center justify-between gap-3 ${isSel ? 'selected' : ''}" onclick="toggleTerm('${safeEn}')">
            <div class="min-w-0">
              <span class="bold text-sm">${i.zh}</span>
              <span class="text-xs muted-text ml-2">${i.en}</span>
            </div>
            <span class="text-[11px] muted-text shrink-0">${i.sub || i.cat}</span>
          </div>`;
      }).join('')}
    </div>`;
  }
}

// ==================== 底部浮動列動作 ====================
function clearSelected() {
  state.selectedTerms = [];
  updateSelectedUI();
  renderCatalog();
  showToast('已解除全部咒語');
}

function copySelected() {
  if (!state.selectedTerms.length) return showToast('請先點選詞條');
  navigator.clipboard.writeText(state.selectedTerms.join(', '));
  showToast('已抄錄 ' + state.selectedTerms.length + ' 條咒語');
}

function openInvokeModal() {
  document.getElementById('invokeTextarea').value = state.selectedTerms.join(', ');
  openModal('invokeModal');
}

function copyInvokeText() {
  const text = document.getElementById('invokeTextarea').value.trim();
  if (!text) return showToast('沒有可複製的內容');
  navigator.clipboard.writeText(text);
  showToast('已複製咒語');
}

function copyInvokeAsAIPrompt() {
  const text = document.getElementById('invokeTextarea').value.trim();
  const cmd = `請幫我把以下 AI 繪圖關鍵字潤飾並組合成一段流暢、具畫面感的英文 Prompt，同時提供繁體中文對照：\n${text}`;
  navigator.clipboard.writeText(cmd);
  showToast('已複製 AI 潤飾指令');
}

// ==================== 筆記 CRUD 與雙軌圖片壓縮 ====================
function populatePlatformSelects() {
  const filterSel = document.getElementById('notePlatformFilter');
  const formSel = document.getElementById('notePlatform');
  const curFilter = filterSel.value;

  filterSel.innerHTML = '<option value="">全部平台</option>' +
    state.platforms.map(p => `<option value="${p}">${p}</option>`).join('');
  filterSel.value = curFilter;

  formSel.innerHTML = state.platforms.map(p => `<option value="${p}">${p}</option>`).join('');
}

function setNoteView(mode) {
  state.noteView = mode;
  document.getElementById('noteView_card').classList.toggle('active', mode === 'card');
  document.getElementById('noteView_list').classList.toggle('active', mode === 'list');
  saveState();
  renderNotes();
}

function openNoteModal(id = null) {
  populatePlatformSelects();
  document.getElementById('noteEditId').value = id || '';
  document.getElementById('noteModalTitle').textContent = id ? '編輯符咒筆記' : '新增符咒筆記';
  clearNoteImg();

  if (id) {
    const n = state.notes.find(x => x.id === id);
    if (n) {
      document.getElementById('notePlatform').value = n.platform || state.platforms[0];
      document.getElementById('noteModel').value = n.model || '';
      document.getElementById('notePrompt').value = n.prompt || '';
      document.getElementById('noteNegative').value = n.negative || '';
      document.getElementById('noteSeed').value = n.seed || '';
      document.getElementById('noteSize').value = n.size || '';
      document.getElementById('noteTags').value = n.tags || '';
      if (n.img) {
        currentNoteImgData = n.img;
        if (!n.img.startsWith('data:')) document.getElementById('noteImgUrl').value = n.img;
        previewNoteImg(n.img);
      }
    }
  } else {
    document.getElementById('noteModel').value = '';
    document.getElementById('notePrompt').value = '';
    document.getElementById('noteNegative').value = '';
    document.getElementById('noteSeed').value = '';
    document.getElementById('noteSize').value = '';
    document.getElementById('noteTags').value = '';
  }
  openModal('noteModal');
}

function previewNoteImg(src) {
  const wrap = document.getElementById('noteImgPreviewWrap');
  const img = document.getElementById('noteImgPreview');
  if (src && src.trim()) {
    img.src = src.trim();
    currentNoteImgData = src.trim();
    wrap.classList.remove('hidden');
  } else {
    wrap.classList.add('hidden');
    currentNoteImgData = '';
  }
}

function clearNoteImg() {
  currentNoteImgData = '';
  document.getElementById('noteImgUrl').value = '';
  document.getElementById('noteImgPreview').src = '';
  document.getElementById('noteImgPreviewWrap').classList.add('hidden');
}

function compressImage(file, maxWidth = 900, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxWidth) { h = Math.round(h * maxWidth / w); w = maxWidth; }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function handleNoteImgFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const compressed = await compressImage(file);
  document.getElementById('noteImgUrl').value = '';
  previewNoteImg(compressed);
  showToast('圖片已壓縮載入');
}

// 支援在筆記彈窗中直接 Ctrl+V 貼上截圖
document.addEventListener('paste', async (e) => {
  if (document.getElementById('noteModal').classList.contains('hidden')) return;
  const items = (e.clipboardData || e.originalEvent?.clipboardData)?.items || [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) {
        const compressed = await compressImage(file);
        document.getElementById('noteImgUrl').value = '';
        previewNoteImg(compressed);
        showToast('已貼上並壓縮截圖');
      }
      break;
    }
  }
});

function saveNote() {
  const id = document.getElementById('noteEditId').value;
  const noteObj = {
    id: id || uid(),
    img: currentNoteImgData || document.getElementById('noteImgUrl').value.trim(),
    platform: document.getElementById('notePlatform').value,
    model: document.getElementById('noteModel').value.trim(),
    prompt: document.getElementById('notePrompt').value.trim(),
    negative: document.getElementById('noteNegative').value.trim(),
    seed: document.getElementById('noteSeed').value.trim(),
    size: document.getElementById('noteSize').value.trim(),
    tags: document.getElementById('noteTags').value.trim()
  };

  if (!noteObj.prompt) return showToast('請輸入正向咒語');

  if (id) {
    const idx = state.notes.findIndex(n => n.id === id);
    if (idx !== -1) state.notes[idx] = noteObj;
  } else {
    state.notes.unshift(noteObj);
  }
  saveState();
  closeModal('noteModal');
  renderNotes();
  showToast('筆記已儲存');
}

function deleteNote(id) {
  if (!confirm('確定刪除此筆記？')) return;
  state.notes = state.notes.filter(n => n.id !== id);
  saveState();
  renderNotes();
}

function copyNotePrompt(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  navigator.clipboard.writeText(n.prompt);
  showToast('已抄錄 Prompt');
}

function renderNotes() {
  const kw = (document.getElementById('noteSearch')?.value || '').trim().toLowerCase();
  const pf = document.getElementById('notePlatformFilter')?.value || '';

  const list = state.notes.filter(n => {
    const matchPf = !pf || n.platform === pf;
    const matchKw = !kw || (n.prompt + ' ' + (n.model || '') + ' ' + (n.tags || '') + ' ' + (n.platform || '')).toLowerCase().includes(kw);
    return matchPf && matchKw;
  });

  const container = document.getElementById('notesContainer');
  if (!list.length) {
    container.innerHTML = `<div class="card p-6 text-center text-xs" style="color:var(--text-muted)">尚無筆記，點右上角 ＋ 新增</div>`;
    return;
  }

  if (state.noteView === 'card') {
    container.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      ${list.map(n => `
        <div class="card p-3.5 flex flex-col justify-between gap-2.5">
          ${n.img ? `<img src="${n.img}" alt="ref" class="w-full max-h-52 object-cover rounded-xl bg-black/5" />` : ''}
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="badge">${n.platform || '未分類'}</span>
              <span class="truncate" style="color:var(--text-muted)">${n.model || ''}</span>
            </div>
            <p class="text-sm leading-relaxed break-words">${n.prompt}</p>
            ${n.negative ? `<p class="text-xs" style="color:var(--text-muted)">負面：${n.negative}</p>` : ''}
            ${(n.seed || n.size) ? `<p class="text-[11px] tabular" style="color:var(--text-muted)">${n.seed ? 'Seed ' + n.seed : ''} ${n.size ? '｜ ' + n.size : ''}</p>` : ''}
            ${n.tags ? `<div class="flex flex-wrap gap-1 pt-0.5">${n.tags.split(',').map(t => t.trim()).filter(Boolean).map(t => `<span class="badge">#${t}</span>`).join('')}</div>` : ''}
          </div>
          <div class="flex items-center justify-between pt-2 border-t border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
            <button onclick="copyNotePrompt('${n.id}')">抄錄</button>
            <div class="flex items-center gap-1.5" style="color:var(--text-muted)">
              <button onclick="openNoteModal('${n.id}')">編</button>
              <span>｜</span>
              <button onclick="deleteNote('${n.id}')">刪</button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>`;
  } else {
    container.innerHTML = `<div class="card divide-y divide-zinc-200 dark:divide-zinc-800">
      ${list.map(n => `
        <div class="p-3 flex items-center justify-between gap-3">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 mb-0.5">
              <span class="badge">${n.platform || ''}</span>
              <span class="text-xs truncate" style="color:var(--text-muted)">${n.model || ''}</span>
            </div>
            <p class="text-sm truncate">${n.prompt}</p>
          </div>
          <div class="flex items-center gap-2 text-xs font-semibold shrink-0">
            <button onclick="copyNotePrompt('${n.id}')">抄錄</button>
            <span style="color:var(--text-muted)">
              <button onclick="openNoteModal('${n.id}')">編</button> ｜ <button onclick="deleteNote('${n.id}')">刪</button>
            </span>
          </div>
        </div>
      `).join('')}
    </div>`;
  }
}

// ==================== 平台管理（拖曳排序） ====================
function openPlatformModal() {
  renderPlatformList();
  openModal('platformModal');
}

function renderPlatformList() {
  const container = document.getElementById('platformList');
  container.innerHTML = state.platforms.map((p, idx) => `
    <div class="pill p-2.5 flex items-center justify-between drag-item" draggable="true" data-index="${idx}">
      <div class="flex items-center gap-2">
        <span class="drag-handle select-none" style="color:var(--text-muted)">⠿</span>
        <span class="text-sm font-semibold platform-name">${p}</span>
      </div>
      <button class="text-xs font-semibold" style="color:var(--text-muted)" onclick="removePlatform('${p.replace(/'/g, "\\'")}')">刪</button>
    </div>
  `).join('');
  setupPlatformDrag();
}

function setupPlatformDrag() {
  const container = document.getElementById('platformList');
  let draggedEl = null;
  container.querySelectorAll('.drag-item').forEach(el => {
    el.addEventListener('dragstart', e => {
      draggedEl = el;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    el.addEventListener('dragend', () => {
      if (draggedEl) draggedEl.classList.remove('dragging');
      draggedEl = null;
    });
    el.addEventListener('dragover', e => {
      e.preventDefault();
      const target = e.target.closest('.drag-item');
      if (target && target !== draggedEl) {
        const rect = target.getBoundingClientRect();
        const next = (e.clientY - rect.top) / rect.height > 0.5;
        container.insertBefore(draggedEl, next ? target.nextSibling : target);
      }
    });
  });
}

function addPlatform() {
  const inp = document.getElementById('newPlatformName');
  const val = inp.value.trim();
  if (!val) return;
  if (state.platforms.includes(val)) return showToast('平台已存在');
  state.platforms.push(val);
  inp.value = '';
  renderPlatformList();
}

function removePlatform(name) {
  if (state.platforms.length <= 1) return showToast('至少保留一個平台');
  state.platforms = state.platforms.filter(p => p !== name);
  renderPlatformList();
}

function savePlatforms() {
  const names = [...document.querySelectorAll('#platformList .platform-name')].map(el => el.textContent.trim());
  if (names.length) state.platforms = names;
  saveState();
  populatePlatformSelects();
  closeModal('platformModal');
  renderNotes();
}

// ==================== 辭典整頁預覽 ====================
function openDictModal() {
  setDictPage(state.dictPage || 1);
  openModal('dictModal');
}

function setDictPage(num) {
  const p = Math.max(1, Math.min(57, parseInt(num, 10) || 1));
  state.dictPage = p;
  document.getElementById('dictPageInput').value = p;
  document.getElementById('dictMissingNum').textContent = p;
  document.getElementById('dictPageImg').src = `./images/dict/page-${p}.jpg`;
}

function changeDictPage(delta) {
  setDictPage((state.dictPage || 1) + delta);
}

// ==================== 匯出 / 匯入 JSON ====================
function exportData() {
  const blob = new Blob([JSON.stringify({
    platforms: state.platforms,
    notes: state.notes
  }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `符咒學備份_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const incoming = JSON.parse(e.target.result);
      if (Array.isArray(incoming.platforms)) state.platforms = incoming.platforms;
      if (Array.isArray(incoming.notes)) state.notes = incoming.notes;
      saveState();
      populatePlatformSelects();
      renderNotes();
      showToast('已匯入備份');
    } catch (err) {
      showToast('匯入失敗：格式錯誤');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// ==================== 啟動 ====================
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  loadState();
  populatePlatformSelects();
  renderCategoryChips();
  document.getElementById('catView_card').classList.toggle('active', state.catalogView === 'card');
  document.getElementById('catView_list').classList.toggle('active', state.catalogView === 'list');
  document.getElementById('noteView_card').classList.toggle('active', state.noteView === 'card');
  document.getElementById('noteView_list').classList.toggle('active', state.noteView === 'list');
  updateSelectedUI();
  renderCatalog();
  renderNotes();
});
