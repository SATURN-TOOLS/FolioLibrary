/* ==========================================================================
   Folio — Personal Creative Library
   UI renderers; real persistence and file operations are in runtime.js.
   ========================================================================== */

const CATEGORIES = ['Images', 'Documents', 'Comics', 'Audio', 'Videos', 'Movies', 'Websites/Projects', 'Other'];

const FOLDER_MAP = {
  'Images': 'Images',
  'Documents': 'Documents',
  'Comics': 'Comics',
  'Audio': 'Audio',
  'Videos': 'Videos',
  'Movies': 'Movies',
  'Websites/Projects': 'Websites_Projects',
  'Other': 'Other'
};

const ICONS = {
  'Images': '<svg class="svg-icon" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>',
  'Documents': '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/></svg>',
  'Comics': '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  'Audio': '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
  'Videos': '<svg class="svg-icon" viewBox="0 0 24 24"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
  'Movies': '<svg class="svg-icon" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>',
  'Websites/Projects': '<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>',
  'Other': '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
  star: '<svg class="svg-icon" viewBox="0 0 24 24"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  warn: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>',
  close: '<svg class="svg-icon" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  dots: '<svg class="svg-icon" viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.5" fill="currentColor" stroke="none"/></svg>',
  check: '<svg class="svg-icon" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>',
  upload: '<svg class="svg-icon lg" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  play: '<svg class="svg-icon" viewBox="0 0 24 24"><polygon points="6 3 20 12 6 21 6 3"/></svg>',
  pause: '<svg class="svg-icon" viewBox="0 0 24 24"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
  globe: '<svg class="svg-icon lg" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>'
};

function catIcon(cat, sizeClass = '') {
  return ICONS[cat].replace('class="svg-icon"', `class="svg-icon ${sizeClass}"`);
}

const state = {
  nav: 'dashboard',
  search: '',
  statusFilter: 'all',
  extFilter: 'all',
  viewMode: 'grid',
  sidebarOpen: false,
  inspectorOpen: false,
  editMode: false,
  selectedIds: new Set(),
  folders: [],
  currentFolderId: '',
  selectedId: 'item-1',
  theme: 'light',
  reducedMotion: false,
  scanStatus: 'Local catalog ready',
  activity: [
    { time: '2m ago', text: 'Indexed 2 files in D:\\Downloads\\Art' },
    { time: '18m ago', text: 'Tagged Studio_Poster_Final.png' },
    { time: '1h ago', text: 'Missing path: Old_Demo_Track.flac' }
  ],
  items: [
    {
      id: 'item-1',
      name: 'Studio_Poster_Final.png',
      ext: 'PNG',
      category: 'Images',
      sizeMB: 8.4,
      path: 'C:\\Users\\Alex\\Pictures\\Design\\Studio_Poster_Final.png',
      modified: '2026-12-16',
      addedAt: '2026-12-18',
      favorite: true,
      missing: false,
      tags: ['brand-kit', 'poster'],
      notes: 'Final export for winter exhibition.',
      meta: { dimensions: '3840 × 5120 px', colorSpace: 'sRGB' }
    },
    {
      id: 'item-2',
      name: 'Vector_Icons_Set.svg',
      ext: 'SVG',
      category: 'Images',
      sizeMB: 0.4,
      path: 'D:\\Assets\\Icons\\Vector_Icons_Set.svg',
      modified: '2026-12-14',
      addedAt: '2026-12-18',
      favorite: false,
      missing: false,
      tags: ['ui', 'icons'],
      notes: '24px stroke icon grid.',
      meta: { dimensions: 'Scalable Vector', colorSpace: 'SVG' }
    },
    {
      id: 'item-3',
      name: 'Brand_Guidelines_2026.pdf',
      ext: 'PDF',
      category: 'Documents',
      sizeMB: 14.2,
      path: 'C:\\Users\\Alex\\Documents\\Clients\\Brand_Guidelines_2026.pdf',
      modified: '2026-12-10',
      addedAt: '2026-12-17',
      favorite: true,
      missing: false,
      tags: ['guidelines'],
      notes: 'Typography and grid rules.',
      meta: { pages: 12, author: 'Alex Rivera' }
    },
    {
      id: 'item-4',
      name: 'Starlight_Drifter_Vol01.cbz',
      ext: 'CBZ',
      category: 'Comics',
      sizeMB: 64.5,
      path: 'D:\\Comics\\SciFi\\Starlight_Drifter_Vol01.cbz',
      modified: '2026-11-29',
      addedAt: '2026-12-16',
      favorite: true,
      missing: false,
      tags: ['sci-fi'],
      notes: 'Double-page spreads in chapter 2.',
      meta: { pages: 28, format: 'CBZ Archive' }
    },
    {
      id: 'item-5',
      name: 'Midnight_Synth_Master.flac',
      ext: 'FLAC',
      category: 'Audio',
      sizeMB: 38.6,
      path: 'D:\\Music\\Stems\\Midnight_Synth_Master.flac',
      modified: '2026-12-12',
      addedAt: '2026-12-15',
      favorite: false,
      missing: false,
      tags: ['synthwave'],
      notes: '24-bit lossless master.',
      meta: { duration: '03:42', bitrate: '1,411 kbps', artist: 'Alex R.' }
    },
    {
      id: 'item-6',
      name: 'Old_Demo_Track.flac',
      ext: 'FLAC',
      category: 'Audio',
      sizeMB: 29.1,
      path: 'E:\\ExternalDrive\\Demos\\Old_Demo_Track.flac',
      modified: '2026-09-02',
      addedAt: '2026-12-10',
      favorite: false,
      missing: true,
      tags: ['demo'],
      notes: 'External drive E: disconnected.',
      meta: { duration: '02:58', bitrate: '960 kbps', artist: 'Alex R.' }
    },
    {
      id: 'item-7',
      name: 'studio-portfolio-v3',
      ext: 'FOLDER',
      category: 'Websites/Projects',
      sizeMB: 18.7,
      path: 'C:\\Projects\\Web\\studio-portfolio-v3',
      modified: '2026-12-17',
      addedAt: '2026-12-18',
      favorite: true,
      missing: false,
      tags: ['portfolio'],
      notes: 'Preserve internal css/ and assets/ paths.',
      projectKind: 'Local Project',
      meta: {
        entryFile: 'index.html',
        fileCount: 19,
        stack: 'HTML5, CSS Grid, JS',
        tree: [
          'studio-portfolio-v3/',
          '├── index.html',
          '├── styles/main.css',
          '├── scripts/app.js',
          '└── assets/hero.webp'
        ]
      }
    },
    {
      id: 'item-8',
      name: 'design-system-snapshot',
      ext: 'FOLDER',
      category: 'Websites/Projects',
      sizeMB: 11.2,
      path: 'D:\\SavedSites\\design-system-snapshot',
      modified: '2026-11-18',
      addedAt: '2026-12-12',
      favorite: false,
      missing: false,
      tags: ['snapshot'],
      notes: 'Offline archived documentation.',
      projectKind: 'Saved Snapshot',
      meta: {
        entryFile: 'index.html',
        fileCount: 34,
        stack: 'Static HTML Snapshot',
        tree: [
          'design-system-snapshot/',
          '├── index.html',
          '├── tokens.html',
          '└── static/bundle.css'
        ]
      }
    },
    {
      id: 'item-9',
      name: 'Client_Retainer_Archive.zip',
      ext: 'ZIP',
      category: 'Other',
      sizeMB: 142.0,
      path: 'C:\\Users\\Alex\\Desktop\\Client_Retainer_Archive.zip',
      modified: '2026-12-01',
      addedAt: '2026-12-14',
      favorite: false,
      missing: false,
      tags: ['archive'],
      notes: 'Raw project deliverables.',
      meta: { note: '58 files inside' }
    },
    {
      id: 'item-10',
      name: 'Studio_Poster_Final.png',
      ext: 'PNG',
      category: 'Images',
      sizeMB: 6.1,
      path: 'D:\\Downloads\\Studio_Poster_Final.png',
      modified: '2026-12-15',
      addedAt: '2026-12-18',
      favorite: false,
      missing: false,
      tags: ['draft'],
      notes: 'Earlier draft (tests conflict handling).',
      meta: { dimensions: '2400 × 3200 px', colorSpace: 'sRGB' }
    }
  ]
};

const audioState = { playing: false, progress: 28, volume: 75, timer: null };
const readerState = { zoom: 100, panX: 0, panY: 0, pdfPage: 1, comicPage: 1, comicMode: 'single' };
const organizeState = { step: 1, destination: 'D:\\CreativeLibrary', conflicts: {}, simulateFailure: false, results: null };

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */

function getSelectedItem() {
  return state.items.find(i => i.id === state.selectedId) || null;
}

function getFilteredItems() {
  const q = state.search.trim().toLowerCase();
  return state.items.filter(item => {
    if (state.nav === 'favorites' && !item.favorite) return false;
    if (state.nav === 'missing' && !item.missing) return false;
    if (CATEGORIES.includes(state.nav) && item.category !== state.nav) return false;
    if (state.statusFilter === 'favorites' && !item.favorite) return false;
    if (state.statusFilter === 'missing' && !item.missing) return false;
    if (state.nav === 'Images' && state.extFilter !== 'all') {
      const ext = (item.ext || '').toUpperCase();
      if (state.extFilter === 'JPG') { if (ext !== 'JPG' && ext !== 'JPEG') return false; }
      else if (ext !== state.extFilter) return false;
    }
    if (!q && CATEGORIES.includes(state.nav)) {
      if ((item.folderId || '') !== (state.currentFolderId || '')) return false;
    }
    if (!q) return true;
    return [item.name, item.ext, item.category, item.path, item.notes, ...(item.tags || [])]
      .join(' ').toLowerCase().includes(q);
  });
}

function formatSize(mb) {
  return mb >= 1000 ? `${(mb / 1000).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
}

function updateCounts() {
  document.getElementById('count-all').textContent = state.items.length;
  CATEGORIES.forEach(cat => {
    const elId = cat === 'Websites/Projects' ? 'count-Websites' : `count-${cat}`;
    const el = document.getElementById(elId);
    if (el) el.textContent = state.items.filter(i => i.category === cat).length;
  });
  document.getElementById('count-favorites').textContent = state.items.filter(i => i.favorite).length;
  document.getElementById('count-missing').textContent = state.items.filter(i => i.missing).length;
}

function addActivity(text) {
  state.activity.unshift({ time: 'Just now', text });
  if (state.activity.length > 6) state.activity.pop();
}

/* --------------------------------------------------------------------------
   Renderers
   -------------------------------------------------------------------------- */

function renderAll(animateView = true) {
  updateCounts();
  const extSel = document.getElementById('filter-ext');
  if (extSel) extSel.style.display = state.nav === 'Images' ? '' : 'none';
  renderMainView(animateView);
  renderInspector();
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.nav === state.nav);
  });
}

function renderMainView(animateView = true) {
  const container = document.getElementById('main-view');
  const wrapClass = animateView ? 'view-animate' : '';

  if (state.nav === 'dashboard') {
    renderDashboard(container, wrapClass);
    return;
  }
  if (state.nav === 'settings') {
    renderSettings(container, wrapClass);
    return;
  }

  const items = getFilteredItems();
  const isCat = CATEGORIES.includes(state.nav);
  const q = state.search.trim();
  const curFolder = state.folders.find(f => f.id === state.currentFolderId) || null;
  const parentFolder = curFolder && curFolder.parentId ? (state.folders.find(f => f.id === curFolder.parentId) || null) : null;
  const canCreateFolder = isCat && !q && !(curFolder && curFolder.parentId);
  const visibleFolders = (isCat && !q) ? state.folders.filter(f => f.category === state.nav && (f.parentId || '') === (state.currentFolderId || '')) : [];

  const titleMap = { 'all': 'All Items', 'favorites': 'Favorites', 'missing': 'Missing Files' };
  const heading = titleMap[state.nav] || state.nav;

  let headerLeft = `<h1>${heading}</h1>`;
  if (isCat && curFolder) {
    headerLeft = `
      <div class="breadcrumb-bar">
        <button class="crumb-btn" data-crumb="">${heading}</button>
        ${parentFolder ? `<span>/</span><button class="crumb-btn" data-crumb="${parentFolder.id}">${parentFolder.name}</button>` : ''}
        <span>/</span><span class="crumb-btn current">${curFolder.name}</span>
      </div>
    `;
  }

  container.innerHTML = `
    <div class="${wrapClass}">
      <div class="view-header">
        <div>
          ${headerLeft}
          <div class="view-subtitle">${visibleFolders.length ? `${visibleFolders.length} folder${visibleFolders.length === 1 ? '' : 's'} · ` : ''}${items.length} item${items.length === 1 ? '' : 's'}</div>
        </div>
        ${canCreateFolder ? `<button id="btn-new-folder" class="btn btn-glass">+ New ${curFolder ? 'Subfolder' : 'Folder'}</button>` : ''}
      </div>
      ${visibleFolders.length === 0 && items.length === 0 ? `
        <div class="glass-card panel-card" style="text-align:center; padding:48px;">
          <div style="font-weight:600; margin-bottom:4px;">Empty</div>
          <div style="color:var(--text-secondary); font-size:12.5px;">Add files or create a folder to organize this section.</div>
        </div>
      ` : state.viewMode === 'grid' ? renderGrid(items, visibleFolders) : renderList(items, visibleFolders)}
    </div>
  `;

  container.querySelectorAll('[data-crumb]').forEach(b => b.addEventListener('click', () => {
    state.currentFolderId = b.dataset.crumb;
    renderAll(true);
  }));
  attachItemEvents(container);
}

function renderDashboard(container, wrapClass) {
  const totalItems = state.items.length;
  const totalMB = state.items.reduce((s, i) => s + i.sizeMB, 0);
  const missingCount = state.items.filter(i => i.missing).length;
  const recentItems = [...state.items].slice(-4).reverse();
  const favItems = state.items.filter(i => i.favorite).slice(0, 4);

  container.innerHTML = `
    <div class="${wrapClass}">
      <div class="view-header">
        <div>
          <h1>Dashboard</h1>
          <div class="view-subtitle">Personal creative library</div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="glass-card kpi-card clickable" data-jump="all">
          <div class="kpi-label">Total Items</div>
          <div class="kpi-value">${totalItems}</div>
          <div class="kpi-meta">Indexed in place</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-label">Storage</div>
          <div class="kpi-value">${formatSize(totalMB)}</div>
          <div class="kpi-meta">Across ${CATEGORIES.length} types</div>
        </div>
        <div class="glass-card kpi-card clickable" data-jump="missing">
          <div class="kpi-label">Missing</div>
          <div class="kpi-value" style="color:${missingCount > 0 ? 'var(--warn)' : 'var(--ok)'}">${missingCount}</div>
          <div class="kpi-meta">${missingCount > 0 ? 'Needs attention' : 'All reachable'}</div>
        </div>
        <div class="glass-card kpi-card">
          <div class="kpi-label">Scan Status</div>
          <div class="kpi-value" style="font-size:18px; margin-top:8px;">Ready</div>
          <div class="kpi-meta">${state.scanStatus}</div>
        </div>
      </div>

      <div class="section-title">Categories</div>
      <div class="category-quick-grid">
        ${CATEGORIES.map(cat => {
          const catItems = state.items.filter(i => i.category === cat);
          return `
            <div class="glass-card quick-cat-card" data-jump="${cat}">
              <div class="cat-icon-box">${catIcon(cat)}</div>
              <div>
                <div style="font-weight:600; font-size:13px;">${cat === 'Websites/Projects' ? 'Websites' : cat}</div>
                <div style="font-size:11.5px; color:var(--text-secondary);">${catItems.length} items</div>
              </div>
            </div>
          `;
        }).join('')}
      </div>

      <div class="dashboard-split">
        <div class="glass-card panel-card">
          <div class="section-title">Recently Added</div>
          <div class="mini-list">
            ${recentItems.map(item => `
              <div class="mini-row" data-select-open="${item.id}">
                <div class="mini-row-title">${catIcon(item.category)} ${item.name}</div>
                <span style="font-size:11px; color:var(--text-muted);">${item.ext}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card panel-card">
          <div class="section-title">Favorites</div>
          <div class="mini-list">
            ${favItems.map(item => `
              <div class="mini-row" data-select-open="${item.id}">
                <div class="mini-row-title">${catIcon(item.category)} ${item.name}</div>
                <span style="color:#eab308; display:flex;">${ICONS.star}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="glass-card panel-card">
          <div class="section-title">Recent Activity</div>
          <div class="mini-list">
            ${state.activity.slice(0, 4).map(act => `
              <div style="padding:8px 10px; border-radius:var(--radius-sm); background:var(--glass-input);">
                <div style="font-size:12px;">${act.text}</div>
                <div style="font-size:10.5px; color:var(--text-muted);">${act.time}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-jump]').forEach(el => {
    el.addEventListener('click', () => { state.nav = el.dataset.jump; state.currentFolderId = ''; renderAll(true); });
  });
  container.querySelectorAll('[data-select-open]').forEach(el => {
    el.addEventListener('click', () => {
      state.selectedId = el.dataset.selectOpen;
      renderInspector();
      openPreviewModal(state.selectedId);
    });
  });
}

function renderGrid(items, folders = []) {
  const folderSvg = '<svg class="svg-icon xl" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
  const foldersHtml = folders.map(f => `
    <div class="explorer-item explorer-folder" data-folder-id="${f.id}">
      <div class="explorer-thumb">${folderSvg}</div>
      <div class="explorer-label" title="${f.name}">${f.name}</div>
    </div>
  `).join('');

  return `<div class="items-grid">
    ${foldersHtml}
    ${items.map(item => {
      const isBatch = state.editMode && state.selectedIds.has(item.id);
      const isWeb = item.category === 'Websites/Projects';
      return `
      <div class="explorer-item ${isWeb ? 'website-card' : ''} ${item.id === state.selectedId ? 'selected' : ''} ${isBatch ? 'batch-selected' : ''}" data-item-id="${item.id}">
        <div class="explorer-thumb">
          ${state.editMode ? `<div class="select-check" aria-hidden="true">${isBatch ? ICONS.check : ''}</div>` : ''}
          ${catIcon(item.category, 'xl')}
        </div>
        <div class="explorer-label" title="${item.name}">${item.name}</div>
      </div>
    `;
    }).join('')}
  </div>`;
}

function renderList(items, folders = []) {
  const folderSvg = '<svg class="svg-icon" style="color:#eab308;" viewBox="0 0 24 24" fill="currentColor"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
  const foldersHtml = folders.map(f => `
    <div class="list-row" data-folder-id="${f.id}">
      <div style="display:flex; justify-content:center;">${folderSvg}</div>
      <div class="item-title">${f.name}</div>
      <div style="font-size:12px; color:var(--text-secondary);">Folder</div>
      <div></div><div></div>
    </div>
  `).join('');

  return `<div class="items-list">
    ${foldersHtml}
    ${items.map(item => {
      const isBatch = state.editMode && state.selectedIds.has(item.id);
      return `
      <div class="list-row ${item.id === state.selectedId ? 'selected' : ''} ${isBatch ? 'batch-selected' : ''}" data-item-id="${item.id}">
        <div style="color:var(--accent); display:flex; justify-content:center;">${state.editMode ? `<div class="select-check" style="position:static;">${isBatch ? ICONS.check : ''}</div>` : catIcon(item.category)}</div>
        <div style="min-width:0;">
          <div class="item-title">${item.name}</div>
        </div>
        <div style="font-size:12px; color:var(--text-secondary);">${item.projectKind || item.category}</div>
        <div style="font-size:12px; color:var(--text-secondary);">${formatSize(item.sizeMB)}</div>
        <div style="display:flex; justify-content:flex-end;">
          <button class="btn btn-glass" style="height:28px; padding:0 10px; font-size:11.5px;" data-open-preview="${item.id}">Open</button>
        </div>
      </div>
    `;
    }).join('')}
  </div>`;
}

function attachItemEvents(container) {
  container.querySelectorAll('[data-folder-id]').forEach(el => {
    el.addEventListener('dblclick', () => {
      state.currentFolderId = el.dataset.folderId;
      renderAll(true);
    });
  });

  container.querySelectorAll('[data-item-id]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-open-preview]')) return;
      state.selectedId = el.dataset.itemId;
      state.inspectorOpen = true;
      const inspBtn = document.getElementById('btn-toggle-inspector');
      if (inspBtn) inspBtn.classList.add('active');
      container.querySelectorAll('[data-item-id].selected').forEach(s => s.classList.remove('selected'));
      el.classList.add('selected');
      renderInspector();
    });
    el.addEventListener('dblclick', () => openPreviewModal(el.dataset.itemId));
  });

  container.querySelectorAll('[data-open-preview]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.selectedId = btn.dataset.openPreview;
      state.inspectorOpen = true;
      renderInspector();
      openPreviewModal(btn.dataset.openPreview);
    });
  });
}

function renderInspector() {
  const panel = document.getElementById('inspector-panel');
  panel.classList.toggle('collapsed', !state.inspectorOpen);
  if (!state.inspectorOpen) return;

  const item = getSelectedItem();
  if (!item) {
    panel.innerHTML = `<div style="color:var(--text-muted); text-align:center; margin-top:48px; font-size:12.5px;">Select an item to inspect</div>`;
    return;
  }

  const catFolders = state.folders.filter(f => f.category === item.category);
  const mainFolders = catFolders.filter(f => !f.parentId);
  const curFolder = catFolders.find(f => f.id === item.folderId) || null;
  const selectedMainId = curFolder ? (curFolder.parentId || curFolder.id) : '';
  const subFolders = selectedMainId ? catFolders.filter(f => f.parentId === selectedMainId) : [];
  const selectedSubId = (curFolder && curFolder.parentId) ? curFolder.id : '';

  panel.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <span class="field-label">Details</span>
      <button id="insp-fav-btn" class="glass-pill-btn ${item.favorite ? 'active' : ''}">
        ${ICONS.star}
        <span>${item.favorite ? 'Favorited' : 'Favorite'}</span>
      </button>
    </div>

    <div id="insp-live-preview" class="inspector-preview-box" title="Click to open full preview">
      ${catIcon(item.category, 'xl')}
    </div>

    <div>
      <div style="font-weight:600; font-size:14px; word-break:break-word;">${item.name}</div>
      <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${item.ext} · ${formatSize(item.sizeMB)}</div>
      ${item.missing ? '<div class="status-pill pill-warn" style="margin-top:6px;">Missing at indexed path</div>' : ''}
    </div>

    <div class="field-group">
      <label class="field-label" for="insp-main-folder">Main Folder</label>
      <select id="insp-main-folder" class="glass-select">
        <option value="">None (${item.category} Root)</option>
        ${mainFolders.map(f => `<option value="${f.id}" ${f.id === selectedMainId ? 'selected' : ''}>${f.name}</option>`).join('')}
      </select>
    </div>

    <div class="field-group">
      <label class="field-label" for="insp-sub-folder">Subfolder</label>
      <select id="insp-sub-folder" class="glass-select" ${!selectedMainId ? 'disabled' : ''}>
        <option value="">None</option>
        ${subFolders.map(f => `<option value="${f.id}" ${f.id === selectedSubId ? 'selected' : ''}>${f.name}</option>`).join('')}
      </select>
    </div>

    <div class="field-group">
      <span class="field-label">Tags</span>
      <div class="tag-list">
        ${item.tags.map(t => `<span class="tag-chip">#${t} <button data-remove-tag="${t}" style="font-size:12px; opacity:0.7;">×</button></span>`).join('')}
      </div>
      <div style="display:flex; gap:6px; margin-top:4px;">
        <input id="insp-new-tag" type="text" placeholder="Add tag..." class="glass-select" style="flex:1; padding:0 8px;" />
        <button id="insp-add-tag" class="btn btn-glass">Add</button>
      </div>
    </div>

    <div class="field-group">
      <label class="field-label" for="insp-notes">Notes</label>
      <textarea id="insp-notes" class="notes-area" placeholder="Add notes...">${item.notes || ''}</textarea>
    </div>

    <div class="field-group">
      <span class="field-label">Location</span>
      <div class="mono-path">${item.path}</div>
    </div>
  `;

  document.getElementById('insp-fav-btn').addEventListener('click', () => {
    item.favorite = !item.favorite;
    addActivity(`${item.favorite ? 'Favorited' : 'Unfavorited'} ${item.name}`);
    renderAll(false);
  });
  document.getElementById('insp-live-preview').addEventListener('click', () => openPreviewModal(item.id));
  document.getElementById('insp-add-tag').addEventListener('click', () => {
    const val = document.getElementById('insp-new-tag').value.trim().toLowerCase().replace(/\s+/g, '-');
    if (val && !item.tags.includes(val)) { item.tags.push(val); renderInspector(); }
  });
  panel.querySelectorAll('[data-remove-tag]').forEach(btn => {
    btn.addEventListener('click', () => {
      item.tags = item.tags.filter(t => t !== btn.dataset.removeTag);
      renderInspector();
    });
  });
  document.getElementById('insp-notes').addEventListener('input', (e) => { item.notes = e.target.value; });
}

/* --------------------------------------------------------------------------
   Settings & Organize Everything
   -------------------------------------------------------------------------- */

function renderSettings(container, wrapClass) {
  container.innerHTML = `
    <div class="${wrapClass}" style="max-width:740px;">
      <div class="view-header">
        <div>
          <h1>Settings</h1>
          <div class="view-subtitle">Appearance and library organization</div>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:16px;">
        <div class="glass-card panel-card">
          <div class="section-title">Appearance</div>
          <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0 0;">
            <div>
              <div style="font-weight:600;">Theme</div>
              <div style="font-size:12px; color:var(--text-secondary);">Light or Dark frosted glass</div>
            </div>
            <button id="set-theme-btn" class="btn btn-glass">${state.theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}</button>
          </div>
        </div>

        <div class="glass-card panel-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
            <div style="flex:1; min-width:240px;">
              <div class="section-title" style="color:var(--text-primary); font-size:15px;">Create Backup</div>
              <p style="margin:0; color:var(--text-secondary); font-size:12.5px;">
                Copy all indexed items into a clean <code>backup</code> folder organized by category, main folders, and subfolders—leaving all original files untouched.
              </p>
            </div>
            <button id="btn-create-backup" class="btn btn-primary">Create Backup</button>
          </div>
        </div>

        <div class="glass-card panel-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap;">
            <div style="flex:1; min-width:240px;">
              <div class="section-title" style="color:var(--text-primary); font-size:15px;">Organize Everything</div>
              <p style="margin:0; color:var(--text-secondary); font-size:12.5px;">
                Move scattered library files into clean category folders in a destination you choose, with full conflict preview and recovery journal.
              </p>
            </div>
            <button id="btn-launch-organize" class="btn btn-primary">Organize Everything</button>
          </div>
        </div>
      </div>

      <div class="brand-footer">
        <div class="brand-footer-row">
          <img src="/assets/DC.png" alt="Saturn-Tool" class="brand-footer-icon" />
          <span class="brand-footer-title">Saturn-Tool</span>
        </div>
        <p class="brand-footer-license">
          Folio Personal Creative Library · © 2026 Saturn-Tool. All rights reserved.<br />
          Licensed for personal and creative use. All files stay local on your device—never uploaded or shared.
        </p>
      </div>
    </div>
  `;

  document.getElementById('set-theme-btn').addEventListener('click', toggleTheme);
  document.getElementById('btn-launch-organize').addEventListener('click', openOrganizeModal);
}

/* --------------------------------------------------------------------------
   Modals
   -------------------------------------------------------------------------- */

function openModal(html, wide = false) {
  const backdrop = document.getElementById('modal-backdrop');
  const dialog = document.getElementById('modal-dialog');
  dialog.classList.toggle('wide', wide);
  dialog.innerHTML = html;
  backdrop.classList.add('open');
  dialog.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', closeModal));
}

function closeModal() {
  if (audioState.timer) { clearInterval(audioState.timer); audioState.timer = null; audioState.playing = false; }
  document.getElementById('modal-backdrop').classList.remove('open');
}

function closeViewer() {
  const v = document.getElementById('viewer-overlay');
  if (v._cleanupZoom) { v._cleanupZoom(); v._cleanupZoom = null; }
  if (v._cleanupPan) { v._cleanupPan(); v._cleanupPan = null; }
  if (v._cleanupKeys) { v._cleanupKeys(); v._cleanupKeys = null; }
  v.classList.remove('open', 'pdf-mode', 'comic-mode', 'image-mode', 'is-grabbing');
  v.innerHTML = '';
}

function isTextTarget(target) {
  return Boolean(target && target.closest('p, h1, h2, h3, h4, span, strong, code, button, input, select'));
}

function attachScrollPan(scrollEl, viewerEl) {
  let panning = false, startX = 0, startY = 0, origL = 0, origT = 0;
  const onDown = (e) => {
    if (e.button !== 0 || isTextTarget(e.target)) return;
    e.preventDefault();
    panning = true;
    startX = e.clientX;
    startY = e.clientY;
    origL = scrollEl.scrollLeft;
    origT = scrollEl.scrollTop;
    viewerEl.classList.add('is-grabbing');
  };
  const onMove = (e) => {
    if (!panning) return;
    scrollEl.scrollLeft = origL - (e.clientX - startX);
    scrollEl.scrollTop = origT - (e.clientY - startY);
  };
  const onUp = () => {
    if (!panning) return;
    panning = false;
    viewerEl.classList.remove('is-grabbing');
  };
  scrollEl.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  viewerEl._cleanupPan = () => {
    scrollEl.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
}

function attachTransformPan(targetEl, viewerEl, applyTransform, onClickWithoutDrag = null) {
  let panning = false, moved = false, startX = 0, startY = 0, origX = 0, origY = 0;
  const onDown = (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    e.preventDefault();
    panning = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    origX = readerState.panX;
    origY = readerState.panY;
    targetEl.style.transition = 'none';
    viewerEl.classList.add('is-grabbing');
  };
  const onMove = (e) => {
    if (!panning) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 5) moved = true;
    if (moved) {
      readerState.panX = origX + dx;
      readerState.panY = origY + dy;
      applyTransform();
    }
  };
  const onUp = (e) => {
    if (!panning) return;
    panning = false;
    targetEl.style.transition = 'transform 120ms var(--ease-liquid)';
    viewerEl.classList.remove('is-grabbing');
    if (!moved && onClickWithoutDrag) onClickWithoutDrag(e);
  };
  targetEl.addEventListener('mousedown', onDown);
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
  viewerEl._cleanupPan = () => {
    targetEl.removeEventListener('mousedown', onDown);
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
}

function attachViewerZoom(viewerEl, onZoom, allowPlainWheel = false) {
  const onWheel = (e) => {
    if (e.ctrlKey || e.metaKey || allowPlainWheel) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 12 : -12;
      onZoom(delta);
    }
  };
  const onKey = (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+' || e.key === '-' || e.key === '0')) {
      e.preventDefault();
      if (e.key === '0') onZoom(0, true);
      else onZoom(e.key === '-' ? -15 : 15);
    }
  };
  viewerEl.addEventListener('wheel', onWheel, { passive: false });
  document.addEventListener('keydown', onKey);
  viewerEl._cleanupZoom = () => {
    viewerEl.removeEventListener('wheel', onWheel);
    document.removeEventListener('keydown', onKey);
  };
}

function openPreviewModal(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;

  if (item.missing) {
    openModal(`
      <div class="modal-header"><h2>${ICONS.warn} ${item.name}</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
      <div class="modal-body">
        <div class="notice-banner pill-warn">File missing at <code>${item.path}</code>. Reconnect the drive to preview.</div>
      </div>
      <div class="modal-footer"><button class="btn btn-glass" data-close-modal>Close</button></div>
    `);
    return;
  }

  readerState.panX = 0;
  readerState.panY = 0;
  if (item.category === 'Images') { readerState.zoom = 100; renderImagePreview(item); }
  else if (item.category === 'Documents' && item.ext === 'PDF') { readerState.pdfPage = 1; readerState.zoom = 100; renderPdfPreview(item); }
  else if (item.category === 'Comics') { readerState.comicPage = 1; readerState.zoom = 100; readerState.comicMode = 'double'; renderComicReader(item); }
  else if (item.category === 'Audio') { renderAudioPlayer(item); }
  else if (item.category === 'Websites/Projects') { renderWebsitePreview(item); }
  else { renderOtherCard(item); }
}

function renderImagePreview(item) {
  const v = document.getElementById('viewer-overlay');
  v.className = 'viewer-overlay image-mode open';
  v.innerHTML = `
    <button id="viewer-close" class="viewer-close-float" title="Close">${ICONS.close}</button>
    <div id="img-stage" class="image-stage" style="transform:scale(${readerState.zoom / 100});">
      <div style="width:620px; height:440px; max-width:86vw; max-height:82vh; border-radius:8px; background:linear-gradient(135deg, #0ea5e9 0%, #6366f1 55%, #ec4899 100%); display:flex; flex-direction:column; align-items:center; justify-content:center; color:#fff; box-shadow:0 24px 70px rgba(0,0,0,0.75);">
        ${catIcon('Images', 'xl')}
        <div style="font-weight:600; font-size:16px; margin-top:10px;">${item.name}</div>
      </div>
    </div>
  `;

  const stage = document.getElementById('img-stage');
  const applyImageTransform = () => {
    stage.style.transform = `translate3d(${readerState.panX}px, ${readerState.panY}px, 0) scale(${readerState.zoom / 100})`;
  };

  document.getElementById('viewer-close').addEventListener('click', closeViewer);
  v.addEventListener('click', (e) => { if (e.target === v) closeViewer(); });
  attachTransformPan(stage, v, applyImageTransform);
  attachViewerZoom(v, (d, reset) => {
    readerState.zoom = reset ? 100 : Math.max(50, Math.min(260, readerState.zoom + d));
    if (reset) { readerState.panX = 0; readerState.panY = 0; }
    applyImageTransform();
  }, true);
}

function renderPdfPreview(item) {
  const total = item.meta.pages || 12;
  const v = document.getElementById('viewer-overlay');
  v.className = 'viewer-overlay pdf-mode open';

  const sheetsHtml = Array.from({ length: total }, (_, i) => {
    const p = i + 1;
    return `
      <div class="pdf-sheet" data-pdf-page="${p}" style="transform:scale(${readerState.zoom / 100}); margin-bottom:${(readerState.zoom - 100) * 8.4}px;">
        <div>
          <div style="display:flex; justify-content:space-between; font-size:10px; color:#64748b; text-transform:uppercase; letter-spacing:0.08em; margin-bottom:28px;">
            <span>${item.name}</span>
            <span>${item.meta.author || 'Document'}</span>
          </div>
          <h2 style="margin:0 0 14px; font-size:22px; font-weight:700; color:#0f172a;">
            ${p === 1 ? 'Brand Guidelines 2026' : `Section ${p}: Visual System & Typography`}
          </h2>
          <p style="font-size:13.5px; color:#334155; line-height:1.75; margin:0 0 18px;">
            This document defines the core typographic hierarchy, grid proportions, and color contrast standards used across digital and print deliverables.
          </p>
          <div style="height:140px; border-radius:6px; background:linear-gradient(135deg, #f1f5f9, #e2e8f0); display:flex; align-items:center; justify-content:center; color:#64748b; font-size:12px; margin-bottom:18px;">
            Figure ${p}.1 — A4 Proportional Layout (595 × 842 pt)
          </div>
          <p style="font-size:13px; color:#475569; line-height:1.7; margin:0;">
            Maintain generous whitespace around primary headings and ensure all body copy meets AA contrast requirements.
          </p>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:11px; color:#64748b; border-top:1px solid #e2e8f0; padding-top:12px;">
          <span>Page ${p} of ${total}</span>
          <span>595 × 842 pt (A4)</span>
        </div>
      </div>
    `;
  }).join('');

  v.innerHTML = `
    <div class="viewer-topbar">
      <div class="viewer-title">
        ${catIcon('Documents')}
        <span>${item.name}</span>
        <span class="viewer-badge">A4 · 595 × 842 pt</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px;">
        <button id="pdf-prev" class="viewer-btn">Prev</button>
        <span style="font-size:12px; color:#cbd5e1;">Page <strong id="pdf-page-num">1</strong> / ${total}</span>
        <button id="pdf-next" class="viewer-btn">Next</button>
        <button id="pdf-zout" class="viewer-btn">−</button>
        <span id="pdf-zlabel" style="font-size:12px; min-width:38px; text-align:center;">${readerState.zoom}%</span>
        <button id="pdf-zin" class="viewer-btn">+</button>
        <button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button>
      </div>
    </div>
    <div id="pdf-canvas" class="pdf-scroll-canvas">${sheetsHtml}</div>
  `;

  const canvas = document.getElementById('pdf-canvas');
  const jumpToPage = (p) => {
    readerState.pdfPage = Math.max(1, Math.min(total, p));
    document.getElementById('pdf-page-num').textContent = readerState.pdfPage;
    const target = canvas.querySelector(`[data-pdf-page="${readerState.pdfPage}"]`);
    if (target) target.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const applyZoom = (delta, reset = false) => {
    readerState.zoom = reset ? 100 : Math.max(50, Math.min(500, readerState.zoom + delta));
    document.getElementById('pdf-zlabel').textContent = `${readerState.zoom}%`;
    canvas.querySelectorAll('.pdf-sheet').forEach(s => {
      s.style.transform = `scale(${readerState.zoom / 100})`;
      s.style.marginBottom = `${(readerState.zoom - 100) * 8.4}px`;
    });
  };

  attachViewerZoom(v, applyZoom, false);
  attachScrollPan(canvas, v);

  canvas.addEventListener('scroll', () => {
    const sheets = canvas.querySelectorAll('.pdf-sheet');
    const top = canvas.scrollTop + 140;
    sheets.forEach(s => {
      if (s.offsetTop <= top) readerState.pdfPage = Number(s.dataset.pdfPage);
    });
    document.getElementById('pdf-page-num').textContent = readerState.pdfPage;
  });

  document.getElementById('pdf-prev').addEventListener('click', () => jumpToPage(readerState.pdfPage - 1));
  document.getElementById('pdf-next').addEventListener('click', () => jumpToPage(readerState.pdfPage + 1));
  document.getElementById('pdf-zin').addEventListener('click', () => applyZoom(15));
  document.getElementById('pdf-zout').addEventListener('click', () => applyZoom(-15));
  document.getElementById('viewer-close').addEventListener('click', closeViewer);
}

function renderComicReader(item) {
  const total = item.meta.pages || 28;
  const v = document.getElementById('viewer-overlay');
  v.className = 'viewer-overlay comic-mode open';

  const isVertical = readerState.comicMode === 'vertical';
  const isDouble = readerState.comicMode === 'double';
  let isAnimating = false;

  let stageHtml = '';
  if (isVertical) {
    const allPages = Array.from({ length: total }, (_, i) =>
      comicPageHtml(item.name, i + 1, total, 'single-page', `data-comic-page="${i + 1}"`)
    ).join('');
    stageHtml = `<div id="comic-v-stack" class="book-vertical-stack" style="transform:scale(${readerState.zoom / 100}); transform-origin:top center; transition:transform 150ms var(--ease-liquid);">${allPages}</div>`;
  } else if (isDouble) {
    const p1 = readerState.comicPage;
    const p2 = Math.min(total, p1 + 1);
    stageHtml = `
      <div id="book-spread" class="book-spread" style="transform:scale(${readerState.zoom / 100}); transition:transform 150ms var(--ease-liquid);">
        <div id="slot-left">${comicPageHtml(item.name, p1, total, 'left-page')}</div>
        <div id="slot-right">${p2 !== p1 ? comicPageHtml(item.name, p2, total, 'right-page') : ''}</div>
      </div>
    `;
  } else {
    stageHtml = `
      <div id="book-spread" class="book-spread single-mode" style="transform:scale(${readerState.zoom / 100}); transition:transform 150ms var(--ease-liquid);">
        <div id="slot-single">${comicPageHtml(item.name, readerState.comicPage, total, 'single-page')}</div>
      </div>
    `;
  }

  v.innerHTML = `
    <div class="viewer-topbar">
      <div class="viewer-title">
        ${catIcon('Comics')}
        <span>${item.name}</span>
        <span class="viewer-badge">${item.ext} · ${total} Pages</span>
      </div>
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <div class="segmented" style="background:rgba(255,255,255,0.08); border-color:rgba(255,255,255,0.14);">
          <button data-cmode="double" class="${readerState.comicMode === 'double' ? 'active' : ''}">Book (2-Page)</button>
          <button data-cmode="single" class="${readerState.comicMode === 'single' ? 'active' : ''}">Single</button>
          <button data-cmode="vertical" class="${readerState.comicMode === 'vertical' ? 'active' : ''}">Vertical</button>
        </div>
        <button id="comic-first" class="viewer-btn" title="First Page">|«</button>
        <button id="comic-prev" class="viewer-btn" title="Previous Page (←)">← Prev</button>
        <span id="comic-page-label" style="font-size:12px; color:#cbd5e1; min-width:86px; text-align:center;">Page ${readerState.comicPage}${isDouble && readerState.comicPage < total ? `–${readerState.comicPage + 1}` : ''} / ${total}</span>
        <button id="comic-next" class="viewer-btn" title="Next Page (→)">Next →</button>
        <button id="comic-last" class="viewer-btn" title="Last Page">»|</button>
        <button id="comic-zout" class="viewer-btn" title="Zoom Out">−</button>
        <button id="comic-zlabel" class="viewer-btn" title="Reset Zoom (100%)" style="min-width:52px; justify-content:center;">${readerState.zoom}%</button>
        <button id="comic-zin" class="viewer-btn" title="Zoom In">+</button>
        <button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button>
      </div>
    </div>
    <div id="comic-viewport" class="book-viewport ${isVertical ? 'vertical-scroll' : ''}">${stageHtml}</div>
  `;

  const applyComicZoom = (d, reset = false) => {
    readerState.zoom = reset ? 100 : Math.max(50, Math.min(500, readerState.zoom + d));
    if (reset) { readerState.panX = 0; readerState.panY = 0; }
    const zLbl = document.getElementById('comic-zlabel');
    if (zLbl) zLbl.textContent = `${readerState.zoom}%`;
    const target = document.getElementById(isVertical ? 'comic-v-stack' : 'book-spread');
    if (target) {
      target.style.transform = isVertical
        ? `scale(${readerState.zoom / 100})`
        : `translate3d(${readerState.panX}px, ${readerState.panY}px, 0) scale(${readerState.zoom / 100})`;
    }
  };

  if (v._cleanupZoom) { v._cleanupZoom(); v._cleanupZoom = null; }
  if (v._cleanupPan) { v._cleanupPan(); v._cleanupPan = null; }
  if (v._cleanupKeys) { v._cleanupKeys(); v._cleanupKeys = null; }
  attachViewerZoom(v, applyComicZoom, false);
  document.getElementById('comic-zin').addEventListener('click', () => applyComicZoom(20));
  document.getElementById('comic-zout').addEventListener('click', () => applyComicZoom(-20));
  document.getElementById('comic-zlabel').addEventListener('click', () => applyComicZoom(0, true));

  if (isVertical) {
    const vp = document.getElementById('comic-viewport');
    attachScrollPan(vp, v);
    const jumpComic = (p) => {
      readerState.comicPage = Math.max(1, Math.min(total, p));
      document.getElementById('comic-page-label').textContent = `Page ${readerState.comicPage} / ${total}`;
      const el = vp.querySelector(`[data-comic-page="${readerState.comicPage}"]`);
      if (el) el.scrollIntoView({ behavior: state.reducedMotion ? 'auto' : 'smooth', block: 'start' });
    };
    vp.addEventListener('scroll', () => {
      const top = vp.scrollTop + 140;
      vp.querySelectorAll('[data-comic-page]').forEach(p => {
        if (p.offsetTop <= top) readerState.comicPage = Number(p.dataset.comicPage);
      });
      document.getElementById('comic-page-label').textContent = `Page ${readerState.comicPage} / ${total}`;
    });
    document.getElementById('comic-first').addEventListener('click', () => jumpComic(1));
    document.getElementById('comic-prev').addEventListener('click', () => jumpComic(readerState.comicPage - 1));
    document.getElementById('comic-next').addEventListener('click', () => jumpComic(readerState.comicPage + 1));
    document.getElementById('comic-last').addEventListener('click', () => jumpComic(total));
  } else {
    const turnPage = (dir) => {
      if (isAnimating) return;
      const step = isDouble ? 2 : 1;
      const nextPg = dir === 'next'
        ? Math.min(total, readerState.comicPage + step)
        : Math.max(1, readerState.comicPage - step);
      if (nextPg === readerState.comicPage) return;

      if (state.reducedMotion) {
        readerState.comicPage = nextPg;
        renderComicReader(item);
        return;
      }

      const spread = document.getElementById('book-spread');
      if (!spread) return;
      isAnimating = true;

      const curP1 = readerState.comicPage;
      const curP2 = Math.min(total, curP1 + 1);
      const nextP1 = nextPg;
      const nextP2 = Math.min(total, nextP1 + 1);

      const leaf = document.createElement('div');
      leaf.className = `flip-leaf ${dir === 'next' ? 'next-turn' : 'prev-turn'}`;

      if (isDouble) {
        if (dir === 'next') {
          document.getElementById('slot-right').innerHTML = nextP2 !== nextP1 ? comicPageHtml(item.name, nextP2, total, 'right-page') : '';
          leaf.innerHTML = `
            <div class="flip-face front">${comicPageHtml(item.name, curP2, total, 'right-page')}</div>
            <div class="flip-face back">${comicPageHtml(item.name, nextP1, total, 'left-page')}</div>
          `;
        } else {
          document.getElementById('slot-left').innerHTML = comicPageHtml(item.name, nextP1, total, 'left-page');
          leaf.innerHTML = `
            <div class="flip-face front">${comicPageHtml(item.name, curP1, total, 'left-page')}</div>
            <div class="flip-face back">${comicPageHtml(item.name, nextP2, total, 'right-page')}</div>
          `;
        }
      } else {
        document.getElementById('slot-single').innerHTML = comicPageHtml(item.name, nextPg, total, 'single-page');
        leaf.innerHTML = `
          <div class="flip-face front">${comicPageHtml(item.name, curP1, total, 'single-page')}</div>
          <div class="flip-face back">${comicPageHtml(item.name, nextPg, total, 'single-page')}</div>
        `;
      }

      spread.appendChild(leaf);
      leaf.addEventListener('animationend', () => {
        isAnimating = false;
        readerState.comicPage = nextPg;
        renderComicReader(item);
      }, { once: true });
    };

    document.getElementById('comic-first').addEventListener('click', () => { readerState.comicPage = 1; renderComicReader(item); });
    document.getElementById('comic-last').addEventListener('click', () => {
      readerState.comicPage = isDouble ? Math.max(1, total - (total % 2 === 0 ? 1 : 0)) : total;
      renderComicReader(item);
    });
    document.getElementById('comic-prev').addEventListener('click', () => turnPage('prev'));
    document.getElementById('comic-next').addEventListener('click', () => turnPage('next'));
    const onArrow = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); turnPage('prev'); }
      else if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); turnPage('next'); }
    };
    document.addEventListener('keydown', onArrow);
    v._cleanupKeys = () => document.removeEventListener('keydown', onArrow);

    const spreadEl = document.getElementById('book-spread');
    if (spreadEl) {
      attachTransformPan(spreadEl, v, () => {
        spreadEl.style.transform = `translate3d(${readerState.panX}px, ${readerState.panY}px, 0) scale(${readerState.zoom / 100})`;
      }, (e) => {
        if (isDouble) {
          if (e.target.closest('.left-page')) turnPage('prev');
          else if (e.target.closest('.right-page')) turnPage('next');
        } else {
          const rect = spreadEl.getBoundingClientRect();
          if (e.clientX < rect.left + rect.width / 2) turnPage('prev');
          else turnPage('next');
        }
      });
    }
  }

  v.querySelectorAll('[data-cmode]').forEach(b => b.addEventListener('click', () => {
    readerState.comicMode = b.dataset.cmode;
    readerState.zoom = 100;
    readerState.panX = 0;
    readerState.panY = 0;
    renderComicReader(item);
  }));
  document.getElementById('viewer-close').addEventListener('click', closeViewer);
}

function comicArtworkSvg(p) {
  const palettes = [
    ['#1e293b', '#38bdf8', '#f43f5e'],
    ['#1e1b4b', '#a855f7', '#fbbf24'],
    ['#0f172a', '#10b981', '#60a5fa']
  ];
  const [bg, c1, c2] = palettes[p % palettes.length];
  return `
    <div style="flex:1; display:grid; grid-template-rows:1.1fr 1fr; gap:10px;">
      <div style="background:${bg}; border:2.5px solid #0f172a; border-radius:3px; position:relative; overflow:hidden; padding:12px; display:flex; flex-direction:column; justify-content:space-between;">
        <div style="align-self:flex-start; background:#fff; color:#0f172a; padding:6px 10px; border-radius:10px; border:2px solid #0f172a; font-size:11px; font-weight:700;">
          "Sector ${p}: Orbit lock confirmed."
        </div>
        <svg viewBox="0 0 220 90" style="width:100%; height:90px;">
          <circle cx="170" cy="34" r="24" fill="${c1}" opacity="0.85"/>
          <path d="M10 85 L75 38 L125 65 L195 25 L220 85 Z" fill="${c2}" opacity="0.45"/>
          <path d="M40 52 L110 42 L88 60 Z" fill="#fff"/>
        </svg>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
        <div style="background:#e2e8f0; border:2.5px solid #0f172a; border-radius:3px; padding:10px; display:flex; align-items:flex-end;">
          <div style="background:#fff; color:#0f172a; padding:4px 8px; border:1.5px solid #0f172a; font-size:10.5px; font-weight:600;">Panel ${p}B</div>
        </div>
        <div style="background:${bg}; border:2.5px solid #0f172a; border-radius:3px; padding:10px; display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; font-size:13px;">
          CHAPTER ${Math.ceil(p / 4)}
        </div>
      </div>
    </div>
  `;
}

function comicPageHtml(title, p, total, extraClass = '', extraAttrs = '') {
  return `
    <div class="book-page ${extraClass}" ${extraAttrs}>
      <div style="display:flex; justify-content:space-between; font-size:10px; color:#64748b; margin-bottom:8px; font-weight:600;">
        <span>${title}</span>
        <span>${p} / ${total}</span>
      </div>
      ${comicArtworkSvg(p)}
    </div>
  `;
}

function renderAudioPlayer(item) {
  openModal(`
    <div class="modal-header">
      <h2>${catIcon('Audio')} ${item.name}</h2>
      <button class="glass-pill-btn" data-close-modal>${ICONS.close}</button>
    </div>
    <div class="modal-body">
      <div class="audio-player-box">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-weight:600; font-size:15px;">${item.name}</div>
            <div style="font-size:12px; color:var(--text-secondary);">${item.meta.artist || 'Unknown'} · ${item.meta.bitrate || item.ext}</div>
          </div>
          <span class="status-pill pill-info">${item.ext}</span>
        </div>
        <input id="audio-scrub" type="range" min="0" max="100" value="${audioState.progress}" style="width:100%;" />
        <div style="display:flex; align-items:center; justify-content:space-between;">
          <button id="audio-play-btn" class="btn btn-primary">${audioState.playing ? ICONS.pause + ' Pause' : ICONS.play + ' Play'}</button>
          <div style="display:flex; align-items:center; gap:8px; font-size:12px; color:var(--text-secondary);">
            <span>Vol</span>
            <input type="range" min="0" max="100" value="${audioState.volume}" style="width:90px;" />
          </div>
        </div>
      </div>
    </div>
    <div class="modal-footer"><button class="btn btn-glass" data-close-modal>Close</button></div>
  `);

  const btn = document.getElementById('audio-play-btn');
  const scrub = document.getElementById('audio-scrub');
  btn.addEventListener('click', () => {
    audioState.playing = !audioState.playing;
    btn.innerHTML = audioState.playing ? `${ICONS.pause} Pause` : `${ICONS.play} Play`;
    if (audioState.playing) {
      audioState.timer = setInterval(() => {
        audioState.progress = (audioState.progress + 2) % 100;
        scrub.value = audioState.progress;
      }, 350);
    } else {
      clearInterval(audioState.timer);
      audioState.timer = null;
    }
  });
}

function renderWebsitePreview(item) {
  const tree = (item.meta.tree || [item.name + '/', '└── index.html']).join('\n');
  openModal(`
    <div class="modal-header">
      <h2>${catIcon('Websites/Projects')} ${item.name}</h2>
      <div style="display:flex; gap:8px; align-items:center;">
        <span class="status-pill pill-info">${item.projectKind || 'Local Project'}</span>
        <button class="glass-pill-btn" data-close-modal>${ICONS.close}</button>
      </div>
    </div>
    <div class="modal-body" style="display:grid; grid-template-columns:1fr 1.1fr; gap:16px;">
      <div>
        <div class="field-label" style="margin-bottom:6px;">Summary</div>
        <div class="glass-card panel-card" style="padding:12px; margin-bottom:12px; font-size:12.5px;">
          <div><strong>Kind:</strong> ${item.projectKind || 'Local Project'} (offline)</div>
          <div style="margin-top:4px;"><strong>Entry:</strong> <code>${item.meta.entryFile || 'index.html'}</code></div>
          <div style="margin-top:4px;"><strong>Stack:</strong> ${item.meta.stack || 'HTML/CSS/JS'}</div>
        </div>
        <div class="field-label" style="margin-bottom:6px;">Internal Structure</div>
        <div class="tree-box">${tree}</div>
      </div>
      <div>
        <div class="field-label" style="margin-bottom:6px;">Sandboxed Preview</div>
        <div style="border:1px solid var(--glass-border); border-radius:var(--radius-md); height:250px; background:var(--glass-input); display:flex; flex-direction:column; align-items:center; justify-content:center; padding:20px; text-align:center;">
          ${ICONS.globe}
          <div style="font-weight:600; margin-top:8px;">${item.name}</div>
          <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">Sandboxed local preview with preserved relative paths.</div>
        </div>
      </div>
    </div>
    <div class="modal-footer"><button class="btn btn-glass" data-close-modal>Close</button></div>
  `, true);
}

function renderOtherCard(item) {
  openModal(`
    <div class="modal-header"><h2>${catIcon('Other')} ${item.name}</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
    <div class="modal-body">
      <div class="notice-banner" style="background:var(--glass-input);">
        Preview not available for <code>.${item.ext}</code>. Metadata and path are indexed.
      </div>
      <div class="glass-card panel-card" style="display:grid; grid-template-columns:1fr 1fr; gap:10px; font-size:12.5px;">
        <div><strong>Name:</strong> ${item.name}</div>
        <div><strong>Type:</strong> .${item.ext}</div>
        <div><strong>Size:</strong> ${formatSize(item.sizeMB)}</div>
        <div><strong>Modified:</strong> ${item.modified}</div>
        <div style="grid-column:1 / -1;"><div class="mono-path">${item.path}</div></div>
      </div>
    </div>
    <div class="modal-footer"><button class="btn btn-glass" data-close-modal>Close</button></div>
  `);
}

function openAddFilesModal() {
  openModal(`
    <div class="modal-header"><h2>Add Files</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
    <div class="modal-body">
      <div class="notice-banner pill-info">Files are indexed in place and never moved or altered.</div>
      <div class="dropzone">
        <div style="color:var(--accent); margin-bottom:6px;">${ICONS.upload}</div>
        <div style="font-weight:600; margin-bottom:4px;">Drop images, PDFs, comics, or audio</div>
        <div style="font-size:12px; color:var(--text-secondary); margin-bottom:14px;">PNG, JPG, GIF, WebP, SVG, PDF, CBR, CBZ, MP3, WAV, FLAC, M4A</div>
        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap;">
          <button id="sim-add-valid" class="btn btn-primary">Simulate Valid Batch</button>
          <button id="sim-add-errors" class="btn btn-glass">Simulate Errors</button>
        </div>
      </div>
      <div id="add-scan-output" style="display:none;">
        <div style="font-weight:600; font-size:12.5px;" id="add-scan-label">Scanning...</div>
        <div class="progress-track"><div class="progress-fill" id="add-scan-bar" style="width:0%;"></div></div>
        <div id="add-scan-log" style="display:flex; flex-direction:column; gap:6px; margin-top:8px;"></div>
      </div>
    </div>
    <div class="modal-footer"><button class="btn btn-glass" data-close-modal>Done</button></div>
  `);

  document.getElementById('sim-add-valid').addEventListener('click', () => runSimulatedAdd(false));
  document.getElementById('sim-add-errors').addEventListener('click', () => runSimulatedAdd(true));
}

function runSimulatedAdd(withErrors) {
  const out = document.getElementById('add-scan-output');
  const bar = document.getElementById('add-scan-bar');
  const label = document.getElementById('add-scan-label');
  const log = document.getElementById('add-scan-log');
  out.style.display = 'block';
  bar.style.width = '35%';
  label.textContent = 'Scanning...';

  setTimeout(() => {
    bar.style.width = '100%';
    label.textContent = withErrors ? 'Completed with errors' : '2 files indexed';
    const newImg = {
      id: 'item-' + Date.now(), name: 'Concept_Sketch_04.webp', ext: 'WEBP', category: 'Images',
      sizeMB: 3.2, path: 'C:\\Users\\Alex\\Downloads\\Concept_Sketch_04.webp', modified: '2026-12-18',
      addedAt: '2026-12-18', favorite: false, missing: false, tags: ['sketch'], notes: '', meta: { dimensions: '1920 × 1080 px' }
    };
    state.items.push(newImg);
    addActivity(`Indexed ${newImg.name}`);
    state.scanStatus = withErrors ? '1 added · 2 errors' : '1 added · 0 errors';
    log.innerHTML = `
      <div class="status-pill pill-ok">Indexed Concept_Sketch_04.webp → Images</div>
      ${withErrors ? `
        <div class="status-pill pill-danger">Skipped installer.exe — Unsupported file</div>
        <div class="status-pill pill-warn">Failed locked_draft.pdf — File unreadable</div>
      ` : ''}
    `;
    renderAll(false);
  }, 320);
}

function openAddWebsiteModal() {
  openModal(`
    <div class="modal-header"><h2>Add Website Folder</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
    <div class="modal-body">
      <div class="field-group" style="margin-bottom:12px;">
        <label class="field-label">Folder</label>
        <select id="web-folder-pick" class="glass-select" style="border-radius:var(--radius-sm);">
          <option value="landing">C:\\Projects\\Web\\neon-synth-landing</option>
          <option value="snapshot">D:\\Archives\\mdn-css-grid-snapshot</option>
        </select>
      </div>
      <div class="field-group" style="margin-bottom:12px;">
        <label class="field-label">Type</label>
        <select id="web-kind-pick" class="glass-select" style="border-radius:var(--radius-sm);">
          <option value="Local Project">Local Project</option>
          <option value="Saved Snapshot">Saved Snapshot</option>
        </select>
      </div>
      <div class="field-label" style="margin-bottom:6px;">Preserved Structure</div>
      <div class="tree-box">neon-synth-landing/
├── index.html
├── css/theme.css
└── assets/cover.png</div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-glass" data-close-modal>Cancel</button>
      <button id="web-add-confirm" class="btn btn-primary">Add Folder</button>
    </div>
  `);

  document.getElementById('web-add-confirm').addEventListener('click', () => {
    const isSnap = document.getElementById('web-folder-pick').value === 'snapshot';
    const kind = document.getElementById('web-kind-pick').value;
    const item = {
      id: 'item-' + Date.now(),
      name: isSnap ? 'mdn-css-grid-snapshot' : 'neon-synth-landing',
      ext: 'FOLDER', category: 'Websites/Projects', sizeMB: 12.4,
      path: isSnap ? 'D:\\Archives\\mdn-css-grid-snapshot' : 'C:\\Projects\\Web\\neon-synth-landing',
      modified: '2026-12-18', addedAt: '2026-12-18', favorite: false, missing: false,
      tags: ['web'], notes: '', projectKind: kind,
      meta: { entryFile: 'index.html', fileCount: 11, stack: 'HTML/CSS/JS', tree: ['index.html', 'css/theme.css', 'assets/cover.png'] }
    };
    state.items.push(item);
    state.selectedId = item.id;
    state.nav = 'Websites/Projects';
    addActivity(`Added ${item.name} (${kind})`);
    closeModal();
    renderAll(true);
  });
}

function openOrganizeModal() {
  organizeState.step = 1;
  organizeState.results = null;
  renderOrganizeWizard();
}

function computeOrganizePlan() {
  const dest = organizeState.destination.replace(/\\+$/, '');
  const seen = new Map();
  return state.items.map(item => {
    if (item.missing) return { item, status: 'skip-missing', target: '—' };
    const dir = `${dest}\\${FOLDER_MAP[item.category] || 'Other'}`;
    const target = `${dir}\\${item.name}`;
    if (item.path.toLowerCase().startsWith(dir.toLowerCase() + '\\')) {
      return { item, status: 'already-organized', target: item.path };
    }
    if (seen.has(target.toLowerCase())) {
      const res = organizeState.conflicts[item.id] || 'rename';
      const dot = item.name.lastIndexOf('.');
      const renamed = dot > 0 ? `${item.name.slice(0, dot)}_2${item.name.slice(dot)}` : `${item.name}_2`;
      return { item, status: 'conflict', target: res === 'rename' ? `${dir}\\${renamed}` : target, resolution: res };
    }
    seen.set(target.toLowerCase(), item.id);
    return { item, status: 'move', target };
  });
}

function renderOrganizeWizard() {
  if (organizeState.step === 1) {
    openModal(`
      <div class="modal-header"><h2>Organize Everything · Destination</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
      <div class="modal-body">
        <div class="notice-banner pill-warn"><strong>Heads up:</strong> This moves selected library files from their current locations into your chosen folder.</div>
        <div class="field-group" style="margin-bottom:14px;">
          <label class="field-label">Destination Folder</label>
          <select id="org-dest-input" class="glass-select" style="border-radius:var(--radius-sm);">
            <option value="D:\\CreativeLibrary" ${organizeState.destination === 'D:\\CreativeLibrary' ? 'selected' : ''}>D:\\CreativeLibrary</option>
            <option value="C:\\Users\\Alex\\OrganizedLibrary" ${organizeState.destination === 'C:\\Users\\Alex\\OrganizedLibrary' ? 'selected' : ''}>C:\\Users\\Alex\\OrganizedLibrary</option>
          </select>
        </div>
        <div class="field-label" style="margin-bottom:6px;">Target Structure</div>
        <div class="tree-box">${organizeState.destination}\\
├── Images\\
├── Documents\\
├── Comics\\
├── Audio\\
├── Websites_Projects\\
└── Other\\</div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-glass" data-close-modal>Cancel</button>
        <button id="org-next-1" class="btn btn-primary">Preview Moves</button>
      </div>
    `, true);

    document.getElementById('org-next-1').addEventListener('click', () => {
      organizeState.destination = document.getElementById('org-dest-input').value;
      organizeState.step = 2;
      renderOrganizeWizard();
    });
    return;
  }

  if (organizeState.step === 2) {
    const plan = computeOrganizePlan();
    const movesCount = plan.filter(p => p.status === 'move' || (p.status === 'conflict' && p.resolution !== 'skip')).length;

    openModal(`
      <div class="modal-header"><h2>Organize Everything · Preview & Conflicts</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
      <div class="modal-body">
        <table class="plan-table">
          <thead><tr><th>Item</th><th>Destination</th><th>Action</th></tr></thead>
          <tbody>
            ${plan.map(r => `
              <tr>
                <td><strong>${r.item.name}</strong></td>
                <td style="font-family:var(--font-mono); font-size:11px;">${r.target}</td>
                <td>
                  ${r.status === 'already-organized' ? '<span class="status-pill pill-ok">Already Organized</span>' : ''}
                  ${r.status === 'skip-missing' ? '<span class="status-pill pill-warn">Missing (Skip)</span>' : ''}
                  ${r.status === 'move' ? '<span class="status-pill pill-info">Move</span>' : ''}
                  ${r.status === 'conflict' ? `
                    <select class="glass-select" data-conflict-id="${r.item.id}" style="padding:3px 8px; font-size:11px;">
                      <option value="rename" ${r.resolution === 'rename' ? 'selected' : ''}>Rename (_2)</option>
                      <option value="skip" ${r.resolution === 'skip' ? 'selected' : ''}>Skip</option>
                      <option value="replace" ${r.resolution === 'replace' ? 'selected' : ''}>Replace</option>
                    </select>
                  ` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <label style="display:flex; align-items:center; gap:8px; margin-top:14px; font-size:12px; color:var(--text-secondary);">
          <input id="org-sim-fail" type="checkbox" ${organizeState.simulateFailure ? 'checked' : ''} />
          Simulate locked file failure
        </label>
      </div>
      <div class="modal-footer" style="justify-content:space-between;">
        <button id="org-back-1" class="btn btn-glass">Back</button>
        <button id="org-run" class="btn btn-primary">Move ${movesCount} Items (Simulated)</button>
      </div>
    `, true);

    document.querySelectorAll('[data-conflict-id]').forEach(s => s.addEventListener('change', () => {
      organizeState.conflicts[s.dataset.conflictId] = s.value;
      renderOrganizeWizard();
    }));
    document.getElementById('org-sim-fail').addEventListener('change', (e) => { organizeState.simulateFailure = e.target.checked; });
    document.getElementById('org-back-1').addEventListener('click', () => { organizeState.step = 1; renderOrganizeWizard(); });
    document.getElementById('org-run').addEventListener('click', () => { organizeState.step = 3; executeSimulatedOrganize(plan); });
    return;
  }

  const res = organizeState.results;
  openModal(`
    <div class="modal-header"><h2>Organize Everything · ${res ? 'Complete' : 'Moving...'}</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div>
    <div class="modal-body">
      <div class="progress-track"><div class="progress-fill" style="width:${res ? 100 : 50}%;"></div></div>
      ${res ? `
        <div style="display:flex; gap:10px; margin:12px 0; flex-wrap:wrap;">
          <span class="status-pill pill-ok">${res.moved} Moved</span>
          <span class="status-pill pill-info">${res.skipped} Skipped</span>
          <span class="status-pill ${res.failed > 0 ? 'pill-danger' : 'pill-ok'}">${res.failed} Failed</span>
        </div>
        ${res.failed > 0 ? `<div class="notice-banner pill-danger"><code>${res.failedItem}</code> was locked and left untouched in its source folder.</div>` : ''}
        <div class="glass-card panel-card">
          <div class="field-label" style="margin-bottom:6px;">Move Journal & Recovery</div>
          <p style="margin:0 0 10px; font-size:12px; color:var(--text-secondary);">Recorded in <code>${organizeState.destination}\\.library_move_journal.json</code>. Re-running skips already-organized files.</p>
          <button id="org-rerun" class="btn btn-glass">Re-run (Test Idempotency)</button>
        </div>
      ` : '<p style="color:var(--text-secondary); font-size:12.5px;">Writing journal and transferring files...</p>'}
    </div>
    <div class="modal-footer"><button class="btn btn-primary" data-close-modal>Done</button></div>
  `, true);

  if (res) {
    document.getElementById('org-rerun').addEventListener('click', () => { organizeState.step = 2; renderOrganizeWizard(); });
  }
}

function executeSimulatedOrganize(plan) {
  renderOrganizeWizard();
  setTimeout(() => {
    let moved = 0, skipped = 0, failed = 0, failedItem = '';
    plan.forEach((row, idx) => {
      if (row.status === 'already-organized' || row.status === 'skip-missing' || (row.status === 'conflict' && row.resolution === 'skip')) {
        skipped++; return;
      }
      if (organizeState.simulateFailure && idx === 1) {
        failed++; failedItem = row.item.name; return;
      }
      row.item.path = row.target;
      moved++;
    });
    organizeState.results = { moved, skipped, failed, failedItem };
    addActivity(`Organized ${moved} items into ${organizeState.destination}`);
    renderOrganizeWizard();
    renderAll(false);
  }, 420);
}

/* --------------------------------------------------------------------------
   Global Controls
   -------------------------------------------------------------------------- */

function toggleTheme() {
  state.theme = state.theme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  document.getElementById('theme-label').textContent = state.theme === 'light' ? 'Dark' : 'Light';
  if (state.nav === 'settings') renderMainView(false);
}

function toggleReducedMotion() {
  state.reducedMotion = !state.reducedMotion;
  document.documentElement.setAttribute('data-reduced-motion', String(state.reducedMotion));
  const btn = document.getElementById('btn-reduced-motion');
  btn.querySelector('span').textContent = `Reduced Motion: ${state.reducedMotion ? 'On' : 'Off'}`;
  btn.classList.toggle('active', state.reducedMotion);
  if (state.nav === 'settings') renderMainView(false);
}

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => { state.nav = btn.dataset.nav; state.currentFolderId = ''; renderAll(true); });
});

document.getElementById('global-search').addEventListener('input', (e) => {
  state.search = e.target.value;
  if (state.nav === 'dashboard' && state.search.trim()) state.nav = 'all';
  renderAll(false);
});

document.getElementById('filter-status').addEventListener('change', (e) => {
  state.statusFilter = e.target.value;
  if (state.nav === 'dashboard') state.nav = 'all';
  renderAll(false);
});

document.getElementById('filter-ext').addEventListener('change', (e) => {
  state.extFilter = e.target.value;
  renderAll(false);
});

document.getElementById('view-grid').addEventListener('click', () => {
  state.viewMode = 'grid';
  document.getElementById('view-grid').classList.add('active');
  document.getElementById('view-list').classList.remove('active');
  renderMainView(true);
});

document.getElementById('view-list').addEventListener('click', () => {
  state.viewMode = 'list';
  document.getElementById('view-list').classList.add('active');
  document.getElementById('view-grid').classList.remove('active');
  renderMainView(true);
});

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  const sb = document.getElementById('sidebar-panel');
  const btn = document.getElementById('btn-toggle-sidebar');
  if (sb) sb.classList.toggle('collapsed', !state.sidebarOpen);
  if (btn) btn.classList.toggle('active', state.sidebarOpen);
}

document.getElementById('btn-toggle-sidebar').addEventListener('click', toggleSidebar);

document.getElementById('btn-toggle-inspector').addEventListener('click', (e) => {
  state.inspectorOpen = !state.inspectorOpen;
  e.currentTarget.classList.toggle('active', state.inspectorOpen);
  renderInspector();
});

document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);
document.getElementById('btn-add-files').addEventListener('click', openAddFilesModal);
document.getElementById('btn-add-website').addEventListener('click', openAddWebsiteModal);
document.getElementById('modal-backdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modal-backdrop') closeModal();
});
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
    e.preventDefault();
    toggleSidebar();
  }
  if (e.key === 'Escape') {
    closeViewer();
    closeModal();
  }
});

// The shipped runtime starts with a real, private catalog rather than demo entries.
state.items = [];
state.activity = [];
renderAll(true);
