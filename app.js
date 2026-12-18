const STORAGE_KEY = 'fuzhouxue_v1';

let state = {
  platforms: [...DEFAULT_PLATFORMS],
  notes: [...DEFAULT_NOTES],
  selected: [],
  activeCategory: '全部'
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      state.platforms = parsed.platforms?.length ? parsed.platforms : [...DEFAULT_PLATFORMS];
      state.notes = parsed.notes || [...DEFAULT_NOTES];
    }
  } catch (e) {}
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      platforms: state.platforms,
      notes: state.notes
    }));
  } catch (e) {}
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.add('hidden'), 1800);
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  localStorage.setItem('fuzhouxue_theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
}

function switchTab(tab) {
  document.getElementById('viewPicker').classList.toggle('active', tab === 'picker');
  document.getElementById('viewNotes').classList.toggle('active', tab === 'notes');
  document.getElementById('tabBtnPicker').classList.toggle('active', tab === 'picker');
  document.getElementById('tabBtnNotes').classList.toggle('active', tab === 'notes');
  document.getElementById('selectionBar').style.display = tab === 'picker' ? 'flex' : 'none';
  if (tab === 'notes') {
    populatePlatformSelects();
    renderNotes();
  }
}

// ===== 分頁一：挑選符咒 =====
function renderCategories() {
  const cats = ['全部', ...new Set(PROMPT_ITEMS.map(i => i.cat))];
  document.getElementById('categoryBar').innerHTML = cats.map(c =>
    `<button class="chip ${state.activeCategory === c ? 'active' : ''}" onclick="setCategory('${c}')">${c}</button>`
  ).join('');
}

function setCategory(cat) {
  state.activeCategory = cat;
  renderCategories();
  renderCards();
}

function renderCards() {
  const kw = document.getElementById('searchInput').value.trim().toLowerCase();
  const list = PROMPT_ITEMS.filter(item => {
    const matchCat = state.activeCategory === '全部' || item.cat === state.activeCategory;
    const matchKw = !kw || item.zh.toLowerCase().includes(kw) || item.en.toLowerCase().includes(kw);
    return matchCat && matchKw;
  });

  document.getElementById('cardGrid').innerHTML = list.map(item => {
    const isSel = state.selected.includes(item.en);
    const thumb = item.img ? `<img src="${item.img}" alt="${item.zh}" />` : `<span>${item.cat}</span>`;
    return `
      <div class="card ${isSel ? 'selected' : ''}" onclick="toggleTag('${item.en.replace(/'/g, "\\'")}')">
        <div class="card-check">✓</div>
        <div class="card-thumb">${thumb}</div>
        <div class="card-body">
          <div class="card-zh">${item.zh}</div>
          <div class="card-en">${item.en}</div>
        </div>
      </div>
    `;
  }).join('');
}

function toggleTag(en) {
  const idx = state.selected.indexOf(en);
  if (idx === -1) state.selected.push(en);
  else state.selected.splice(idx, 1);
  updateSelectionBar();
  renderCards();
}

function updateSelectionBar() {
  document.getElementById('selectedCount').textContent = state.selected.length;
  document.getElementById('selectedPreview').textContent = state.selected.length
    ? state.selected.join(', ')
    : '尚未勾選任何標籤';
}

function clearSelection() {
  state.selected = [];
  updateSelectionBar();
  renderCards();
}

function copyTags() {
  if (!state.selected.length) return showToast('請先勾選標籤');
  navigator.clipboard.writeText(state.selected.join(', '));
  showToast('已抄錄標籤');
}

function copyChant() {
  if (!state.selected.length) return showToast('請先勾選標籤');
  const text = `請幫我把以下生圖提示詞順成一段流暢、具畫面感的英文描述：\n${state.selected.join(', ')}`;
  navigator.clipboard.writeText(text);
  showToast('已複製詠唱指令');
}

// ===== 分頁二：符咒學筆記 =====
function populatePlatformSelects() {
  const filterSel = document.getElementById('filterPlatform');
  const noteSel = document.getElementById('notePlatform');
  const curFilter = filterSel.value;

  filterSel.innerHTML = '<option value="">全部平台</option>' +
    state.platforms.map(p => `<option value="${p}">${p}</option>`).join('');
  filterSel.value = curFilter;

  noteSel.innerHTML = state.platforms.map(p => `<option value="${p}">${p}</option>`).join('');
}

function renderNotes() {
  const plat = document.getElementById('filterPlatform').value;
  const kw = document.getElementById('noteSearchInput').value.trim().toLowerCase();

  const list = state.notes.filter(n => {
    const matchPlat = !plat || n.platform === plat;
    const hay = `${n.prompt} ${n.model} ${n.tags} ${n.negative}`.toLowerCase();
    return matchPlat && (!kw || hay.includes(kw));
  });

  document.getElementById('notesGrid').innerHTML = list.map(n => `
    <div class="note-card">
      <div class="note-img">${n.img ? `<img src="${n.img}" alt="note" />` : '尚未貼上圖片網址'}</div>
      <div class="note-content">
        <div class="note-meta">
          <span class="badge">${n.platform || '未分類'}</span>
          ${n.model ? `<span class="badge">${n.model}</span>` : ''}
        </div>
        <div class="note-prompt">${n.prompt || ''}</div>
        ${(n.negative || n.seed || n.size) ? `<div class="note-extra">
          ${n.negative ? `Neg: ${n.negative} ` : ''}
          ${n.seed ? `Seed: ${n.seed} ` : ''}
          ${n.size ? `Size: ${n.size}` : ''}
        </div>` : ''}
        ${n.tags ? `<div class="note-extra"># ${n.tags}</div>` : ''}
        <div class="note-footer">
          <button class="btn-secondary" onclick="copyNotePrompt('${n.id}')">抄錄</button>
          <div>
            <button class="btn-secondary" onclick="openNoteModal('${n.id}')">編</button>
            <button class="btn-secondary" onclick="deleteNote('${n.id}')">刪</button>
          </div>
        </div>
      </div>
    </div>
  `).join('') || '<p style="color:var(--text-muted);font-size:13px;">尚無筆記</p>';
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function openNoteModal(id = null) {
  populatePlatformSelects();
  document.getElementById('noteEditId').value = id || '';
  document.getElementById('noteModalTitle').textContent = id ? '編輯筆記' : '新增筆記';
  if (id) {
    const n = state.notes.find(x => x.id === id);
    if (!n) return;
    document.getElementById('noteImgUrl').value = n.img || '';
    document.getElementById('notePlatform').value = n.platform || state.platforms[0];
    document.getElementById('noteModel').value = n.model || '';
    document.getElementById('notePrompt').value = n.prompt || '';
    document.getElementById('noteNegative').value = n.negative || '';
    document.getElementById('noteSeed').value = n.seed || '';
    document.getElementById('noteSize').value = n.size || '';
    document.getElementById('noteTags').value = n.tags || '';
  } else {
    ['noteImgUrl', 'noteModel', 'notePrompt', 'noteNegative', 'noteSeed', 'noteSize', 'noteTags']
      .forEach(k => document.getElementById(k).value = '');
  }
  openModal('noteModal');
}

function saveNote() {
  const id = document.getElementById('noteEditId').value;
  const noteObj = {
    id: id || Date.now().toString(36),
    img: document.getElementById('noteImgUrl').value.trim(),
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
    const idx = state.notes.findIndex(x => x.id === id);
    if (idx !== -1) state.notes[idx] = noteObj;
  } else {
    state.notes.unshift(noteObj);
  }
  saveState();
  closeModal('noteModal');
  renderNotes();
  showToast('已儲存筆記');
}

function deleteNote(id) {
  if (!confirm('確定刪除這筆筆記？')) return;
  state.notes = state.notes.filter(x => x.id !== id);
  saveState();
  renderNotes();
}

function copyNotePrompt(id) {
  const n = state.notes.find(x => x.id === id);
  if (!n) return;
  navigator.clipboard.writeText(n.prompt);
  showToast('已抄錄咒語');
}

// ===== 平台管理 =====
function openPlatformModal() {
  renderPlatformList();
  openModal('platformModal');
}

function renderPlatformList() {
  document.getElementById('platformList').innerHTML = state.platforms.map(p => `
    <div class="platform-item">
      <span>${p}</span>
      <button class="btn-secondary" onclick="deletePlatform('${p.replace(/'/g, "\\'")}')">刪除</button>
    </div>
  `).join('');
}

function addPlatform() {
  const name = document.getElementById('newPlatformInput').value.trim();
  if (!name) return;
  if (state.platforms.includes(name)) return showToast('平台已存在');
  state.platforms.push(name);
  document.getElementById('newPlatformInput').value = '';
  saveState();
  renderPlatformList();
  populatePlatformSelects();
}

function deletePlatform(name) {
  state.platforms = state.platforms.filter(p => p !== name);
  saveState();
  renderPlatformList();
  populatePlatformSelects();
}

// ===== 匯出 / 匯入 JSON 備份 =====
function exportBackup() {
  const blob = new Blob([JSON.stringify({ platforms: state.platforms, notes: state.notes }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `符咒學備份_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const incoming = JSON.parse(e.target.result);
      if (incoming.platforms) state.platforms = incoming.platforms;
      if (incoming.notes) state.notes = incoming.notes;
      saveState();
      populatePlatformSelects();
      renderNotes();
      showToast('已匯入備份');
    } catch {
      showToast('匯入失敗，請確認檔案格式');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

document.addEventListener('DOMContentLoaded', () => {
  if (localStorage.getItem('fuzhouxue_theme') === 'dark') {
    document.documentElement.classList.add('dark');
  }
  loadState();
  renderCategories();
  renderCards();
  populatePlatformSelects();
});