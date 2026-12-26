/* Folio application runtime: real local catalog, Windows file dialogs and move workflow. */
const api = async (url, data) => {
  const r = await fetch(url, data ? { method: 'POST', headers: {'content-type':'application/json'}, body: JSON.stringify(data) } : {});
  const j = await r.json(); if (!r.ok) throw Error(j.error || `Request failed (${r.status})`); return j;
};
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sizeLabel = n => n >= 1024**3 ? `${(n/1024**3).toFixed(2)} GB` : n >= 1024**2 ? `${(n/1024**2).toFixed(1)} MB` : `${Math.max(1,Math.round(n/1024))} KB`;
async function refresh(){const d=await api('/api/items');state.items=d.items;state.folders=d.folders||[];state.activity=d.activity;searchHistory=d.searches;state.selectedId=state.items.some(i=>i.id===state.selectedId)?state.selectedId:(state.items[0]?.id||null);renderAll(false);}
let searchHistory=[];let originalInspector=renderInspector;
state.items=[];state.folders=[];state.activity=[];

// Search popover floats cleanly above results; stores only on Enter or when clicking a file while searching.
const searchBox=document.querySelector('.search-box');
searchBox.insertAdjacentHTML('beforeend','<div id="search-popover" class="search-popover" aria-hidden="true"></div>');
const searchInput=document.getElementById('global-search'), searchPopover=document.getElementById('search-popover');
const saveSearchQuery=(q)=>{
  const clean=(q||'').trim();if(!clean)return;
  api('/api/search',{query:clean}).then(()=>{
    searchHistory=[clean,...searchHistory.filter(x=>x!==clean)].slice(0,3);
  }).catch(()=>{});
};
const showSearch=()=>{searchBox.classList.add('expanded');searchPopover.innerHTML=`<div class="search-popover-title">${searchInput.value?'Search library':'Recent searches'}</div>${searchHistory.length?searchHistory.map(q=>`<button class="search-history" data-query="${esc(q)}"><span>↗</span>${esc(q)}</button>`).join(''):'<div class="search-empty">Your recent searches will appear here.</div>'}<div class="search-hint">Press Enter or click a result to save · Esc to close</div>`;searchPopover.setAttribute('aria-hidden','false');searchPopover.querySelectorAll('[data-query]').forEach(b=>b.onclick=()=>{searchInput.value=b.dataset.query;searchInput.dispatchEvent(new Event('input',{bubbles:true}));searchBox.classList.remove('expanded');});};
searchInput.addEventListener('focus',showSearch);
searchInput.addEventListener('keydown',e=>{if(e.key==='Escape'){searchBox.classList.remove('expanded');searchInput.blur();}if(e.key==='Enter'&&searchInput.value.trim()){saveSearchQuery(searchInput.value);searchBox.classList.remove('expanded');}});
document.addEventListener('pointerdown',e=>{if(!searchBox.contains(e.target))searchBox.classList.remove('expanded');});

function modal(title,body,buttons){openModal(`<div class="modal-header"><h2>${esc(title)}</h2><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div><div class="modal-body">${body}</div><div class="modal-footer">${buttons||'<button class="btn btn-glass" data-close-modal>Close</button>'}</div>`,true);}
function progressModal(title,label){modal(title,`<div class="notice-banner pill-info">${esc(label)}</div><div class="progress-track"><div class="progress-fill" style="width:45%"></div></div><div id="runtime-progress" class="field-label">Working…</div>`,'<button class="btn btn-glass" data-close-modal>Close</button>');}
async function pickFiles(){try{const d=await api('/api/pick-files');if(!d.paths.length)return;progressModal('Adding files','Files are cataloged in place; they are not moved.');const r=await api('/api/import',{paths:d.paths});document.getElementById('runtime-progress').textContent=`Added ${r.items.length} · skipped ${r.errors.length}`;if(r.errors.length)document.getElementById('runtime-progress').insertAdjacentHTML('beforeend',`<div class="notice-banner pill-warn" style="margin-top:10px">${r.errors.map(x=>esc(`${x.path}: ${x.error}`)).join('<br>')}</div>`);await refresh();}catch(e){modal('Could not add files',`<div class="notice-banner pill-danger">${esc(e.message)}</div>`);}}
async function pickWebsite(){try{const d=await api('/api/pick-folder');if(!d.path)return;const r=await api('/api/import-folder',{path:d.path});state.nav='Websites/Projects';state.selectedId=r.item.id;await refresh();}catch(e){modal('Could not add folder',`<div class="notice-banner pill-danger">${esc(e.message)}</div>`);}}
document.getElementById('btn-add-files').addEventListener('click',e=>{e.stopImmediatePropagation();pickFiles();},true);
document.getElementById('btn-add-website').addEventListener('click',e=>{e.stopImmediatePropagation();pickWebsite();},true);

let clipboard={mode:null,ids:[]};
let internalDragIds=[];

// Dropped files are copied to Folio's private inbox, then indexed; they remain usable offline.
const shell=document.querySelector('.app-shell');let dragDepth=0;
const isExternalFileDrag=(e)=>!internalDragIds.length&&e.dataTransfer&&[...e.dataTransfer.types].includes('Files');
window.addEventListener('dragenter',e=>{if(isExternalFileDrag(e)){e.preventDefault();dragDepth++;shell.classList.add('file-dragging');}});
window.addEventListener('dragover',e=>{if(isExternalFileDrag(e))e.preventDefault();});
window.addEventListener('dragleave',e=>{if(e.target===document){dragDepth=0;shell.classList.remove('file-dragging');}else if(--dragDepth<=0)shell.classList.remove('file-dragging');});
window.addEventListener('drop',async e=>{
  if(!isExternalFileDrag(e))return;
  e.preventDefault();dragDepth=0;shell.classList.remove('file-dragging');
  let added=0,errors=[];
  for(const f of e.dataTransfer.files){
    try{
      const r=await fetch('/api/upload',{method:'POST',headers:{'x-folio-name':encodeURIComponent(f.name),'content-type':'application/octet-stream'},body:f});
      const j=await r.json();if(!r.ok)throw Error(j.error);
      if(state.currentFolderId&&j.item&&j.item.category===state.nav){
        await api('/api/items/folder',{ids:[j.item.id],folderId:state.currentFolderId});
      }
      added++;
    }catch(err){errors.push(`${f.name}: ${err.message}`);}
  }
  await refresh();
  modal('Files added',`<div class="notice-banner pill-info">${added} added${errors.length?` · ${errors.length} skipped`:''}</div>${errors.length?`<div class="notice-banner pill-warn">${errors.map(esc).join('<br>')}</div>`:''}`);
});

// Keep favorites, folders, tags, notes and live inline preview in Details tab.
renderInspector=function(){
  originalInspector();
  const item=getSelectedItem();if(!item)return;
  const box=document.getElementById('insp-live-preview');
  if(box&&!item.missing){
    if(item.category==='Images'){
      box.innerHTML=`<img src="/api/file?path=${encodeURIComponent(item.path)}" alt="${esc(item.name)}">`;
    }else if(item.category==='Comics'){
      box.innerHTML=`<img src="/api/comic-cover?id=${encodeURIComponent(item.id)}" alt="${esc(item.name)}">`;
    }else if(item.category==='Videos'||item.category==='Movies'){
      box.innerHTML=`<video muted preload="metadata" src="/api/file?path=${encodeURIComponent(item.path)}"></video>`;
    }else if(item.category==='Audio'){
      box.innerHTML=`<audio controls src="/api/file?path=${encodeURIComponent(item.path)}"></audio>`;
      box.onclick=null;
    }else if(item.category==='Documents'&&item.ext==='PDF'){
      box.innerHTML=`<iframe src="/api/file?path=${encodeURIComponent(item.path)}#toolbar=0&navpanes=0&scrollbar=0"></iframe>`;
    }else if(item.category==='Websites/Projects'){
      if(item.meta?.previewImage){
        box.innerHTML=`<img src="/api/file?path=${encodeURIComponent(item.meta.previewImage)}" alt="${esc(item.name)}">`;
      }else{
        const entry=item.meta?.entryFile||'index.html';
        box.innerHTML=`<iframe sandbox="allow-scripts allow-forms allow-same-origin" src="/api/project/${encodeURIComponent(item.id)}/${entry.split(/[\\/]/).map(encodeURIComponent).join('/')}"></iframe>`;
      }
    }
  }
  const fav=document.getElementById('insp-fav-btn');if(fav)fav.addEventListener('click',()=>api('/api/item',{id:item.id,favorite:item.favorite}).then(refresh));
  const mainSel=document.getElementById('insp-main-folder');
  const subSel=document.getElementById('insp-sub-folder');
  if(mainSel)mainSel.addEventListener('change',async()=>{
    await api('/api/items/folder',{ids:[item.id],folderId:mainSel.value});
    await refresh();
  });
  if(subSel)subSel.addEventListener('change',async()=>{
    const targetId=subSel.value||(mainSel?mainSel.value:'');
    await api('/api/items/folder',{ids:[item.id],folderId:targetId});
    await refresh();
  });
  const note=document.getElementById('insp-notes');if(note){let t;note.addEventListener('input',()=>{clearTimeout(t);t=setTimeout(()=>api('/api/item',{id:item.id,notes:item.notes}).catch(console.error),350);});}
  const add=document.getElementById('insp-add-tag');if(add)add.addEventListener('click',()=>api('/api/item',{id:item.id,tags:item.tags}).then(refresh));
  document.querySelectorAll('[data-remove-tag]').forEach(b=>b.addEventListener('click',()=>api('/api/item',{id:item.id,tags:item.tags}).then(refresh)));
};

// Real artwork thumbnails and type previews (Explorer icon style: clean thumb + name only).
const extLinkIcon='<svg class="svg-icon" viewBox="0 0 24 24"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
const oldGrid=renderGrid;
renderGrid=function(items,folders=[]){
  const html=oldGrid(items,folders);
  queueMicrotask(()=>document.querySelectorAll('.explorer-item[data-item-id], .list-row[data-item-id]').forEach(card=>{
    const it=state.items.find(x=>x.id===card.dataset.itemId);
    if(!it)return;
    card.classList.toggle('cut-pending',clipboard.mode==='move'&&clipboard.ids.includes(it.id));
    if(card.classList.contains('explorer-item')&&it.category==='Websites/Projects'){
      card.classList.add('website-card');
      if(it.meta?.liveUrl&&!state.editMode&&!card.querySelector('.card-link-btn')){
        const link=document.createElement('a');
        link.className='card-link-btn';
        link.href=it.meta.liveUrl;
        link.target='_blank';
        link.rel='noopener';
        link.title='Open live website';
        link.innerHTML=extLinkIcon;
        link.addEventListener('click',(e)=>e.stopPropagation());
        card.appendChild(link);
      }
    }
    if(card.classList.contains('explorer-item')&&(it.category==='Images'||it.category==='Comics'||it.category==='Videos'||it.category==='Movies'||(it.category==='Websites/Projects'&&it.meta?.previewImage))){
      const thumb=card.querySelector('.explorer-thumb');
      const isBatch=state.editMode&&state.selectedIds.has(it.id);
      if(it.category==='Videos'||it.category==='Movies'){
        thumb.innerHTML=`${state.editMode?`<div class="select-check">${isBatch?ICONS.check:''}</div>`:''}<video class="real-thumb" muted preload="metadata" playsinline src="/api/file?path=${encodeURIComponent(it.path)}#t=0.5"></video>`;
      }else{
        const src=it.category==='Comics'
          ?`/api/comic-cover?id=${encodeURIComponent(it.id)}`
          :`/api/file?path=${encodeURIComponent(it.category==='Websites/Projects'?it.meta.previewImage:it.path)}`;
        thumb.innerHTML=`${state.editMode?`<div class="select-check">${isBatch?ICONS.check:''}</div>`:''}<img class="real-thumb" loading="lazy" src="${src}" alt="">`;
      }
    }
  }));
  return html;
};
renderImagePreview=function(item){
 const v=document.getElementById('viewer-overlay');
 v.className='viewer-overlay image-mode open';
 readerState.zoom=100; readerState.panX=0; readerState.panY=0;
 v.innerHTML=`<button id="viewer-close" class="viewer-close-float" title="Close">${ICONS.close}</button><div id="real-image-stage" class="real-image-stage"><img id="real-image" src="/api/file?path=${encodeURIComponent(item.path)}" alt="${esc(item.name)}" draggable="false"></div>`;
 const img=document.getElementById('real-image'), stage=document.getElementById('real-image-stage');
 const apply=()=>{img.style.transform=`translate3d(${readerState.panX}px,${readerState.panY}px,0) scale(${readerState.zoom/100})`;};
 img.addEventListener('error',()=>{stage.innerHTML=`<div class="preview-error">This image format cannot be decoded by the built-in viewer.<br><span>${esc(item.path)}</span></div>`;});
 document.getElementById('viewer-close').onclick=closeViewer;
 stage.addEventListener('click',(e)=>{if(e.target===stage)closeViewer();});
 if(v._cleanupZoom){v._cleanupZoom();v._cleanupZoom=null;}
 if(v._cleanupPan){v._cleanupPan();v._cleanupPan=null;}
 attachViewerZoom(v,(d,reset)=>{readerState.zoom=reset?100:Math.max(40,Math.min(600,readerState.zoom+d));if(readerState.zoom===100){readerState.panX=0;readerState.panY=0;}apply();},true);
 attachTransformPan(img,v,apply);
};
renderPdfPreview=function(item){
 const v=document.getElementById('viewer-overlay');
 v.className='viewer-overlay pdf-mode open';
 v.innerHTML=`<div class="viewer-topbar"><div class="viewer-title">${catIcon('Documents')}<span>${esc(item.name)}</span></div><button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button></div><iframe class="real-pdf" title="${esc(item.name)}" src="/api/file?path=${encodeURIComponent(item.path)}#toolbar=1&navpanes=0"></iframe>`;
 document.getElementById('viewer-close').onclick=closeViewer;
};
renderAudioPlayer=function(item){const v=document.getElementById('viewer-overlay');v.className='viewer-overlay open';v.innerHTML=`<div class="real-audio-card"><button id="viewer-close" class="viewer-close-float">${ICONS.close}</button><div class="real-audio-art">${catIcon('Audio','xl')}</div><h2>${esc(item.name)}</h2><p>${sizeLabel(item.size)} · ${esc(item.path)}</p><audio controls autoplay src="/api/file?path=${encodeURIComponent(item.path)}"></audio></div>`;document.getElementById('viewer-close').onclick=closeViewer;};
const originalComicReader=renderComicReader;const comicPageCache=new Map();
comicPageHtml=function(title,page,total,extraClass='',extraAttrs=''){const src=comicPageCache.get(activeComicId)?.[page-1];return `<div class="book-page ${extraClass}" ${extraAttrs}><div class="comic-page-heading"><span>${esc(title)}</span><span>${page} / ${total}</span></div>${src?`<img class="comic-page-art" loading="lazy" src="${src.url}" alt="Comic page ${page}">`:'<div class="comic-page-missing">No page image</div>'}</div>`;};
let activeComicId='';
renderComicReader=async function(item){
 const v=document.getElementById('viewer-overlay');activeComicId=item.id;
 if(!comicPageCache.has(item.id)){v.className='viewer-overlay comic-mode open';v.innerHTML=`<div class="viewer-topbar"><strong>${esc(item.name)}</strong><span>Preparing book pages…</span><button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button></div>`;document.getElementById('viewer-close').onclick=closeViewer;try{const d=await api(`/api/comic-pages?id=${encodeURIComponent(item.id)}`);comicPageCache.set(item.id,d.pages);item.meta.pages=d.pages.length;}catch(e){v.querySelector('.viewer-topbar span').textContent=e.message;return;}}
 if(!comicPageCache.get(item.id)?.length){v.querySelector('.viewer-topbar span').textContent='No readable image pages were found in this archive.';return;}
 originalComicReader(item);
};
renderWebsitePreview=function(item){
  const entry=item.meta.entryFile||'index.html';
  openModal(`<div class="modal-header"><h2>${esc(item.name)}</h2><div style="display:flex;gap:8px;align-items:center;"><span class="status-pill pill-info">Local project</span><button id="open-web-studio" class="btn btn-primary" style="padding:5px 12px;font-size:12px;">Open Website Editor</button><button class="glass-pill-btn" data-close-modal>${ICONS.close}</button></div></div><div class="modal-body"><iframe class="project-preview" sandbox="allow-scripts allow-forms allow-same-origin" src="/api/project/${encodeURIComponent(item.id)}/${entry.split(/[\\/]/).map(encodeURIComponent).join('/')}"></iframe></div><div class="modal-footer" style="justify-content:space-between;">${item.meta.liveUrl?`<a class="btn btn-glass" href="${esc(item.meta.liveUrl)}" target="_blank" rel="noopener">Open Live Link</a>`:'<span></span>'}<button class="btn btn-glass" data-close-modal>Close</button></div>`,true);
  const studioBtn=document.getElementById('open-web-studio');
  if(studioBtn)studioBtn.onclick=()=>{closeModal();openWebsiteStudio(item);};
};

// Video & Movie player
const oldOpenPreview=openPreviewModal;
openPreviewModal=function(itemId){
  const item=state.items.find(i=>i.id===itemId);
  if(item&&!item.missing&&(item.category==='Videos'||item.category==='Movies')){
    const v=document.getElementById('viewer-overlay');
    v.className='viewer-overlay pdf-mode open';
    v.innerHTML=`<div class="viewer-topbar"><div class="viewer-title">${catIcon(item.category)}<span>${esc(item.name)}</span><span class="viewer-badge">${esc(item.ext)}</span></div><button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button></div><div class="real-video-stage"><video id="real-video" controls autoplay src="/api/file?path=${encodeURIComponent(item.path)}"></video><div id="video-err" style="display:none;margin-top:16px;" class="preview-error">This ${esc(item.ext)} codec cannot be decoded directly in the built-in player.<br><span>${esc(item.path)}</span></div></div>`;
    document.getElementById('viewer-close').onclick=closeViewer;
    document.getElementById('real-video').addEventListener('error',()=>{document.getElementById('real-video').style.display='none';document.getElementById('video-err').style.display='block';});
    return;
  }
  oldOpenPreview(itemId);
};

// A real destination picker, preview and move operation. Conflicts default to a new suffix.
const oldSettings=renderSettings;
renderSettings=function(container,wrap){
  oldSettings(container,wrap);
  const b=document.getElementById('btn-launch-organize');
  if(b)b.addEventListener('click',e=>{e.stopImmediatePropagation();startOrganize();},true);
  const bk=document.getElementById('btn-create-backup');
  if(bk)bk.addEventListener('click',e=>{e.stopImmediatePropagation();startBackup();},true);
};
async function startBackup(){
  try{
    const d=await api('/api/pick-folder');
    if(!d.path)return;
    progressModal('Creating Backup','Copying your library into an organized backup folder (originals are untouched)...');
    const res=await api('/api/backup',{destination:d.path});
    modal('Backup Complete',`
      <div class="kpi-grid">
        <div class="glass-card kpi-card"><div class="kpi-label">Copied</div><div class="kpi-value">${res.copied}</div></div>
        <div class="glass-card kpi-card"><div class="kpi-label">Missing</div><div class="kpi-value">${res.missing}</div></div>
        <div class="glass-card kpi-card"><div class="kpi-label">Failed</div><div class="kpi-value">${res.failed.length}</div></div>
        <div class="glass-card kpi-card"><div class="kpi-label">Time</div><div class="kpi-value">${(res.durationMs/1000).toFixed(2)}s</div></div>
      </div>
      <div class="field-label" style="margin-bottom:6px;">Backup Location</div>
      <div class="mono-path">${esc(res.backupPath)}</div>
      ${res.failed.length?`<div class="notice-banner pill-danger" style="margin-top:12px;">${res.failed.map(x=>`${esc(x.name)}: ${esc(x.error)}`).join('<br>')}</div>`:''}
    `);
    await refresh();
  }catch(e){
    modal('Backup Failed',`<div class="notice-banner pill-danger">${esc(e.message)}</div>`);
  }
}
async function startOrganize(){try{const d=await api('/api/pick-folder');if(!d.path)return;const data=await api('/api/organize/plan',{destination:d.path});const moveCount=data.plan.filter(p=>p.status==='move'||p.status==='conflict').length;const rows=data.plan.slice(0,250).map(p=>`<tr><td>${esc(p.name)}</td><td class="mono-path">${esc(p.target||'—')}</td><td><span class="status-pill ${p.status==='move'?'pill-info':p.status==='conflict'?'pill-warn':p.status==='already'?'pill-ok':'pill-danger'}">${esc(p.status)}</span></td></tr>`).join('');modal('Review file moves',`<div class="notice-banner pill-warn"><strong>This moves your files.</strong> Review the destination and every listed action before continuing.</div><div class="field-label">Destination</div><div class="mono-path">${esc(data.destination)}</div><div class="field-label" style="margin:12px 0 6px">${data.plan.length} items · ${moveCount} to move${data.plan.length>250?' · showing first 250':''}</div><div class="org-table-scroll"><table class="plan-table"><thead><tr><th>Item</th><th>New location</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table></div><label class="org-confirm"><input id="org-confirm-check" type="checkbox"> I understand files will be moved from their current folders.</label>`, '<button class="btn btn-glass" data-close-modal>Cancel</button><button id="org-confirm-run" class="btn btn-primary" disabled>Move files</button>');const check=document.getElementById('org-confirm-check'),run=document.getElementById('org-confirm-run');check.onchange=()=>run.disabled=!check.checked;run.onclick=async()=>{run.disabled=true;try{const result=await api('/api/organize/execute',{destination:data.destination,plan:data.plan});modal('Organization complete',`<div class="kpi-grid"><div class="glass-card kpi-card"><div class="kpi-label">Moved</div><div class="kpi-value">${result.moved}</div></div><div class="glass-card kpi-card"><div class="kpi-label">Skipped</div><div class="kpi-value">${result.skipped}</div></div><div class="glass-card kpi-card"><div class="kpi-label">Failed</div><div class="kpi-value">${result.failed.length}</div></div></div>${result.failed.length?`<div class="notice-banner pill-danger">${result.failed.map(x=>`${esc(x.name)}: ${esc(x.error)}`).join('<br>')}</div>`:''}<div class="notice-banner pill-info">A move journal is stored in Folio’s local database for recovery reference.</div>`);await refresh();}catch(err){modal('Move could not finish',`<div class="notice-banner pill-danger">${esc(err.message)}</div>`);}};}catch(e){modal('Could not plan moves',`<div class="notice-banner pill-danger">${esc(e.message)}</div>`);}}

// Restore real catalog whenever browser reloads and provide a visible OS-level drag target.
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'){e.preventDefault();pickFiles();}});
state.theme=localStorage.getItem('folio-theme')||state.theme;
document.documentElement.setAttribute('data-theme',state.theme);
document.documentElement.setAttribute('data-reduced-motion','false');
document.getElementById('theme-label').textContent=state.theme==='light'?'Dark':'Light';
document.getElementById('btn-theme-toggle').addEventListener('click',()=>setTimeout(()=>localStorage.setItem('folio-theme',state.theme),0));
refresh().catch(e=>modal('Folio could not open its catalog',`<div class="notice-banner pill-danger">${esc(e.message)}. Close this window and start Folio with Start-Folio.bat.</div>`));


// ==========================================================================
// Toast, 3-Dot Card Actions, Multi-Select Edit Mode & Website Studio
// ==========================================================================

function toast(msg){
  const c=document.getElementById('toast-container');if(!c)return;
  const el=document.createElement('div');el.className='glass-toast';el.textContent=msg;
  c.appendChild(el);setTimeout(()=>el.remove(),2600);
}

function closeCardPopover(){document.querySelectorAll('.card-popover').forEach(p=>p.remove());}
document.addEventListener('pointerdown',(e)=>{if(!e.target.closest('.card-popover')&&!e.target.closest('[data-item-menu]'))closeCardPopover();});

function promptRename(item){
  modal('Rename file',`<div class="field-group"><label class="field-label">New name</label><input id="rename-input" class="glass-select" style="border-radius:var(--radius-sm);width:100%;" value="${esc(item.name)}"></div>`,'<button class="btn btn-glass" data-close-modal>Cancel</button><button id="rename-save" class="btn btn-primary">Rename</button>');
  const inp=document.getElementById('rename-input');inp.focus();inp.select();
  document.getElementById('rename-save').onclick=async()=>{
    try{await api('/api/item/rename',{id:item.id,name:inp.value});closeModal();toast('Renamed file');await refresh();}
    catch(e){toast(e.message);}
  };
}

function confirmDelete(ids,label){
  modal('Delete permanently',`<div class="notice-banner pill-danger">This will permanently delete <strong>${esc(label)}</strong> from your disk. This cannot be undone.</div>`,'<button class="btn btn-glass" data-close-modal>Cancel</button><button id="del-confirm" class="btn btn-primary" style="background:var(--danger);">Delete Permanently</button>');
  document.getElementById('del-confirm').onclick=async()=>{
    try{
      const r=await api('/api/items/delete',{ids});
      closeModal();state.selectedIds.clear();
      toast(`Deleted ${r.deleted} item(s)`);await refresh();
    }catch(e){toast(e.message);}
  };
}

function promptFolderTransfer(item,mode){
  const catFolders=state.folders.filter(f=>f.category===item.category);
  const mains=catFolders.filter(f=>!f.parentId);
  const options=[`<option value="">${esc(item.category)} Root</option>`];
  for(const m of mains){
    options.push(`<option value="${m.id}" ${item.folderId===m.id?'selected':''}>${esc(m.name)}</option>`);
    for(const s of catFolders.filter(x=>x.parentId===m.id)){
      options.push(`<option value="${s.id}" ${item.folderId===s.id?'selected':''}>  └ ${esc(s.name)}</option>`);
    }
  }
  modal(mode==='copy'?`Copy ${item.name}`:`Move ${item.name}`,`<div class="field-group"><label class="field-label">Destination Folder</label><select id="xfer-folder" class="glass-select" style="width:100%;">${options.join('')}</select></div>`,'<button class="btn btn-glass" data-close-modal>Cancel</button><button id="xfer-go" class="btn btn-primary">'+(mode==='copy'?'Copy':'Move')+'</button>');
  document.getElementById('xfer-go').onclick=async()=>{
    const folderId=document.getElementById('xfer-folder').value;
    try{
      if(mode==='copy')await api('/api/items/copy',{id:item.id,folderId});
      else await api('/api/items/folder',{ids:[item.id],folderId});
      closeModal();toast(mode==='copy'?'Copied item':'Moved item');await refresh();
    }catch(e){toast(e.message);}
  };
}

function openCardMenu(item,x,y){
  closeCardPopover();
  const pop=document.createElement('div');pop.className='card-popover';
  const isVideoOrMovie=item.category==='Videos'||item.category==='Movies';
  const altCat=item.category==='Videos'?'Movies':'Videos';
  pop.innerHTML=`
    <button data-act="preview">Open Preview</button>
    ${item.category==='Websites/Projects'?`<button data-act="studio">Website Editor</button>`:''}
    <button data-act="rename">Rename</button>
    <button data-act="move-folder">Move to Folder...</button>
    <button data-act="copy-folder">Copy to Folder...</button>
    ${isVideoOrMovie?`<button data-act="swap-cat">Move to ${altCat}</button>`:''}
    <button data-act="remove">Remove from Library</button>
    <button data-act="delete" class="danger">Delete Permanently</button>
  `;
  document.body.appendChild(pop);
  const top=Math.min(window.innerHeight-pop.offsetHeight-12,y);
  const left=Math.min(window.innerWidth-pop.offsetWidth-12,x);
  pop.style.top=`${top}px`;pop.style.left=`${left}px`;

  pop.querySelector('[data-act="preview"]').onclick=()=>{closeCardPopover();openPreviewModal(item.id);};
  const stBtn=pop.querySelector('[data-act="studio"]');
  if(stBtn)stBtn.onclick=()=>{closeCardPopover();openWebsiteStudio(item);};
  pop.querySelector('[data-act="rename"]').onclick=()=>{closeCardPopover();promptRename(item);};
  pop.querySelector('[data-act="move-folder"]').onclick=()=>{closeCardPopover();promptFolderTransfer(item,'move');};
  pop.querySelector('[data-act="copy-folder"]').onclick=()=>{closeCardPopover();promptFolderTransfer(item,'copy');};
  const swBtn=pop.querySelector('[data-act="swap-cat"]');
  if(swBtn)swBtn.onclick=async()=>{closeCardPopover();await api('/api/items/category',{ids:[item.id],category:altCat});toast(`Moved to ${altCat}`);await refresh();};
  pop.querySelector('[data-act="remove"]').onclick=async()=>{closeCardPopover();await api('/api/items/remove',{ids:[item.id]});toast('Removed from library');await refresh();};
  pop.querySelector('[data-act="delete"]').onclick=()=>{closeCardPopover();confirmDelete([item.id],item.name);};
}

function openFolderMenu(folder,x,y){
  closeCardPopover();
  const pop=document.createElement('div');pop.className='card-popover';
  pop.innerHTML=`
    <button data-act="open">Open Folder</button>
    ${clipboard.ids.length?`<button data-act="paste-here">Paste Here (${clipboard.ids.length})</button>`:''}
    <button data-act="rename">Rename Folder</button>
    <button data-act="delete" class="danger">Delete Folder</button>
  `;
  document.body.appendChild(pop);
  pop.style.top=`${Math.min(window.innerHeight-pop.offsetHeight-12,y)}px`;
  pop.style.left=`${Math.min(window.innerWidth-pop.offsetWidth-12,x)}px`;
  pop.querySelector('[data-act="open"]').onclick=()=>{closeCardPopover();state.currentFolderId=folder.id;renderAll(true);};
  const ph=pop.querySelector('[data-act="paste-here"]');
  if(ph)ph.onclick=()=>{closeCardPopover();pasteClipboardTo(folder.id);};
  pop.querySelector('[data-act="rename"]').onclick=()=>{
    closeCardPopover();
    modal('Rename folder',`<div class="field-group"><label class="field-label">Folder name</label><input id="rf-inp" class="glass-select" style="width:100%;" value="${esc(folder.name)}"></div>`,'<button class="btn btn-glass" data-close-modal>Cancel</button><button id="rf-save" class="btn btn-primary">Save</button>');
    document.getElementById('rf-save').onclick=async()=>{await api('/api/folders/rename',{id:folder.id,name:document.getElementById('rf-inp').value});closeModal();await refresh();};
  };
  pop.querySelector('[data-act="delete"]').onclick=async()=>{
    closeCardPopover();
    await api('/api/folders/delete',{id:folder.id});
    if(state.currentFolderId===folder.id)state.currentFolderId='';
    toast('Deleted folder');await refresh();
  };
}

function updateBatchBar(){
  const bar=document.getElementById('batch-bar');if(!bar)return;
  const count=state.selectedIds.size;
  if(!state.editMode){bar.classList.remove('open');return;}
  bar.classList.add('open');
  const selectedItems=state.items.filter(i=>state.selectedIds.has(i.id));
  const hasVideos=selectedItems.some(i=>i.category==='Videos'||i.category==='Movies');
  bar.innerHTML=`
    <span style="font-size:12.5px;font-weight:600;padding:0 6px;">${count} selected</span>
    <button id="batch-all" class="glass-pill-btn">Select All</button>
    <button id="batch-clear" class="glass-pill-btn">Clear</button>
    <button id="batch-move" class="btn btn-glass" ${count===0?'disabled':''}>Move</button>
    <button id="batch-copy" class="btn btn-glass" ${count===0?'disabled':''}>Copy</button>
    ${hasVideos?`<button id="batch-to-movies" class="glass-pill-btn">→ Movies</button><button id="batch-to-videos" class="glass-pill-btn">→ Videos</button>`:''}
    <button id="batch-remove" class="btn btn-glass" ${count===0?'disabled':''}>Remove</button>
    <button id="batch-delete" class="btn btn-primary" style="background:var(--danger);" ${count===0?'disabled':''}>Delete</button>
    <button id="batch-done" class="glass-pill-btn">Done</button>
  `;
  document.getElementById('batch-all').onclick=()=>{getFilteredItems().forEach(i=>state.selectedIds.add(i.id));renderAll(false);updateBatchBar();};
  document.getElementById('batch-clear').onclick=()=>{state.selectedIds.clear();renderAll(false);updateBatchBar();};
  document.getElementById('batch-done').onclick=toggleEditMode;
  document.getElementById('batch-move').onclick=()=>{
    const ids=[...state.selectedIds];if(!ids.length)return;
    clipboard={mode:'move',ids};
    state.editMode=false;state.selectedIds.clear();
    document.getElementById('btn-edit-mode')?.classList.remove('active');
    renderAll(false);updateBatchBar();
    toast(`${ids.length} item(s) ready to move — right-click a folder or empty space to Paste`);
  };
  document.getElementById('batch-copy').onclick=()=>{
    const ids=[...state.selectedIds];if(!ids.length)return;
    clipboard={mode:'copy',ids};
    state.editMode=false;state.selectedIds.clear();
    document.getElementById('btn-edit-mode')?.classList.remove('active');
    renderAll(false);updateBatchBar();
    toast(`${ids.length} item(s) copied — right-click a folder or empty space to Paste`);
  };
  document.getElementById('batch-remove').onclick=async()=>{
    const ids=[...state.selectedIds];if(!ids.length)return;
    await api('/api/items/remove',{ids});state.selectedIds.clear();toast(`Removed ${ids.length} item(s)`);await refresh();updateBatchBar();
  };
  document.getElementById('batch-delete').onclick=()=>{
    const ids=[...state.selectedIds];if(!ids.length)return;
    confirmDelete(ids,`${ids.length} selected item(s)`);
  };
  const mBtn=document.getElementById('batch-to-movies');
  if(mBtn)mBtn.onclick=async()=>{await api('/api/items/category',{ids:[...state.selectedIds],category:'Movies'});toast('Moved to Movies');await refresh();updateBatchBar();};
  const vBtn=document.getElementById('batch-to-videos');
  if(vBtn)vBtn.onclick=async()=>{await api('/api/items/category',{ids:[...state.selectedIds],category:'Videos'});toast('Moved to Videos');await refresh();updateBatchBar();};
}

function toggleEditMode(){
  state.editMode=!state.editMode;
  if(!state.editMode)state.selectedIds.clear();
  const btn=document.getElementById('btn-edit-mode');
  if(btn)btn.classList.toggle('active',state.editMode);
  renderAll(false);
  updateBatchBar();
}
document.getElementById('btn-edit-mode').addEventListener('click',toggleEditMode);

async function pasteClipboardTo(targetFolderId){
  if(!clipboard.ids.length)return;
  const ids=[...clipboard.ids], mode=clipboard.mode;
  try{
    if(mode==='move'){
      await api('/api/items/folder',{ids,folderId:targetFolderId||''});
      clipboard={mode:null,ids:[]};
      toast(`Moved ${ids.length} item(s)`);
    }else{
      for(const id of ids)await api('/api/items/copy',{id,folderId:targetFolderId||''});
      clipboard={mode:null,ids:[]};
      toast(`Copied ${ids.length} item(s)`);
    }
    await refresh();
  }catch(e){toast(e.message);}
}

function openCanvasMenu(x,y){
  closeCardPopover();
  const isCat=CATEGORIES.includes(state.nav);
  if(!isCat&&!clipboard.ids.length)return;
  const cur=state.folders.find(f=>f.id===state.currentFolderId);
  const canNew=isCat&&!(cur&&cur.parentId);
  const pop=document.createElement('div');pop.className='card-popover';
  pop.innerHTML=`
    ${clipboard.ids.length?`<button data-act="paste">Paste (${clipboard.ids.length} ${clipboard.mode==='move'?'to move':'copied'})</button>`:''}
    ${canNew?`<button data-act="new-folder">+ New ${cur?'Subfolder':'Folder'}</button>`:''}
    <button data-act="refresh">Refresh</button>
  `;
  document.body.appendChild(pop);
  pop.style.top=`${Math.min(window.innerHeight-pop.offsetHeight-12,y)}px`;
  pop.style.left=`${Math.min(window.innerWidth-pop.offsetWidth-12,x)}px`;
  const pBtn=pop.querySelector('[data-act="paste"]');
  if(pBtn)pBtn.onclick=()=>{closeCardPopover();pasteClipboardTo(state.currentFolderId||'');};
  const nf=pop.querySelector('[data-act="new-folder"]');
  if(nf)nf.onclick=()=>{closeCardPopover();document.getElementById('btn-new-folder')?.click();};
  pop.querySelector('[data-act="refresh"]').onclick=()=>{closeCardPopover();refresh();};
}

// Lock browser right-click on the category/library canvas and show app context menu on empty space.
const mainViewEl=document.getElementById('main-view');
if(mainViewEl){
  mainViewEl.addEventListener('contextmenu',(e)=>{
    e.preventDefault();
    if(e.target.closest('[data-item-id]')||e.target.closest('[data-folder-id]'))return;
    openCanvasMenu(e.clientX,e.clientY);
  });
}

const origAttach=attachItemEvents;
attachItemEvents=function(container){
  const nfBtn=document.getElementById('btn-new-folder');
  if(nfBtn)nfBtn.onclick=()=>{
    const cur=state.folders.find(f=>f.id===state.currentFolderId);
    modal(cur?'New Subfolder':'New Folder',`<div class="field-group"><label class="field-label">Folder name</label><input id="nf-inp" class="glass-select" style="width:100%;" placeholder="Folder name..."></div>`,'<button class="btn btn-glass" data-close-modal>Cancel</button><button id="nf-go" class="btn btn-primary">Create</button>');
    const inp=document.getElementById('nf-inp');inp.focus();
    document.getElementById('nf-go').onclick=async()=>{
      try{await api('/api/folders/create',{category:state.nav,parentId:state.currentFolderId||'',name:inp.value});closeModal();toast('Created folder');await refresh();}
      catch(e){toast(e.message);}
    };
  };

  // Folder right-click & in-app drag-and-drop target
  const wireDropTarget=(el,targetFolderId)=>{
    el.addEventListener('dragover',(e)=>{if(!internalDragIds.length)return;e.preventDefault();el.classList.add('drop-target');});
    el.addEventListener('dragleave',()=>el.classList.remove('drop-target'));
    el.addEventListener('drop',async(e)=>{
      el.classList.remove('drop-target');
      if(!internalDragIds.length)return;
      e.preventDefault();e.stopPropagation();
      const ids=[...internalDragIds];internalDragIds=[];
      await api('/api/items/folder',{ids,folderId:targetFolderId});
      if(clipboard.mode==='move')clipboard={mode:null,ids:[]};
      toast(`Moved ${ids.length} item(s)`);
      await refresh();
    });
  };

  container.querySelectorAll('[data-folder-id]').forEach(el=>{
    wireDropTarget(el,el.dataset.folderId);
    el.addEventListener('contextmenu',(e)=>{
      e.preventDefault();e.stopPropagation();
      const f=state.folders.find(x=>x.id===el.dataset.folderId);
      if(f)openFolderMenu(f,e.clientX,e.clientY);
    });
  });

  container.querySelectorAll('[data-crumb]').forEach(el=>wireDropTarget(el,el.dataset.crumb||''));

  // File dragstart & right-click
  container.querySelectorAll('[data-item-id]').forEach(el=>{
    el.setAttribute('draggable','true');
    el.addEventListener('dragstart',(e)=>{
      const id=el.dataset.itemId;
      internalDragIds=(state.editMode&&state.selectedIds.has(id)&&state.selectedIds.size)?[...state.selectedIds]:[id];
      e.dataTransfer.effectAllowed='move';
      e.dataTransfer.setData('text/plain',id);
    });
    el.addEventListener('dragend',()=>{internalDragIds=[];container.querySelectorAll('.drop-target').forEach(x=>x.classList.remove('drop-target'));});
    el.addEventListener('contextmenu',(e)=>{
      e.preventDefault();e.stopPropagation();
      const it=state.items.find(x=>x.id===el.dataset.itemId);
      if(it)openCardMenu(it,e.clientX,e.clientY);
    });
  });

  if(state.editMode){
    container.querySelectorAll('[data-item-id]').forEach(el=>{
      el.addEventListener('click',(e)=>{
        e.stopPropagation();
        const id=el.dataset.itemId;
        if(state.selectedIds.has(id))state.selectedIds.delete(id);else state.selectedIds.add(id);
        renderAll(false);updateBatchBar();
      });
    });
    return;
  }

  origAttach(container);
  container.querySelectorAll('[data-item-id]').forEach(el=>{
    el.addEventListener('click',()=>{
      if(searchInput.value.trim())saveSearchQuery(searchInput.value);
    });
  });
};

function buildStudioTree(paths){
  const root={folders:new Map(),files:[]};
  for(const p of paths){
    const parts=p.split('/').filter(Boolean);
    let node=root;
    for(let i=0;i<parts.length-1;i++){
      if(!node.folders.has(parts[i]))node.folders.set(parts[i],{folders:new Map(),files:[]});
      node=node.folders.get(parts[i]);
    }
    node.files.push({name:parts[parts.length-1],path:p});
  }
  return root;
}

function renderStudioTreeHtml(node,activeFile,depth=0){
  const pad=8+depth*14;
  const chev='<svg class="svg-icon studio-chev" style="width:12px;height:12px;" viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>';
  const fIcon='<svg class="svg-icon" style="width:13px;height:13px;color:var(--accent);" viewBox="0 0 24 24"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';
  const docIcon='<svg class="svg-icon" style="width:13px;height:13px;opacity:0.75;" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/></svg>';
  let html='';
  const folderNames=[...node.folders.keys()].sort((a,b)=>a.localeCompare(b));
  for(const name of folderNames){
    const child=node.folders.get(name);
    html+=`<div class="studio-folder${depth===0?' open':''}"><button class="studio-tree-item studio-folder-btn" style="padding-left:${pad}px;" type="button">${chev}${fIcon}<span style="overflow:hidden;text-overflow:ellipsis;">${esc(name)}</span></button><div class="studio-folder-children">${renderStudioTreeHtml(child,activeFile,depth+1)}</div></div>`;
  }
  const files=[...node.files].sort((a,b)=>a.name.localeCompare(b.name));
  for(const f of files){
    html+=`<button class="studio-tree-item ${f.path===activeFile?'active':''}" style="padding-left:${pad+14}px;" data-sfile="${esc(f.path)}" title="${esc(f.path)}" type="button">${docIcon}<span style="overflow:hidden;text-overflow:ellipsis;">${esc(f.name)}</span></button>`;
  }
  return html;
}

async function openWebsiteStudio(item){
  const v=document.getElementById('viewer-overlay');
  v.className='viewer-overlay open';
  let files=[];
  try{const d=await api(`/api/project-files?id=${encodeURIComponent(item.id)}`);files=d.files||[];}catch{}
  let activeFile=item.meta.entryFile||files[0]||'index.html';
  let editUnlocked=false;
  const entry=item.meta.entryFile||'index.html';
  const previewSrc=`/api/project/${encodeURIComponent(item.id)}/${entry.split(/[\\/]/).map(encodeURIComponent).join('/')}`;
  const tree=buildStudioTree(files);

  const renderPreviewPane=()=>{
    const pane=document.getElementById('studio-preview-content');if(!pane)return;
    if(item.meta.previewImage&&pane.dataset.mode==='image'){
      pane.innerHTML=`<img src="/api/file?path=${encodeURIComponent(item.meta.previewImage)}" alt="Preview" style="width:100%;height:100%;object-fit:contain;background:#0f172a;">`;
    }else{
      pane.innerHTML=`<iframe id="studio-iframe" style="width:100%;height:100%;border:0;background:#0f172a;" sandbox="allow-scripts allow-forms allow-same-origin" src="${previewSrc}?t=${Date.now()}"></iframe>`;
    }
  };

  v.innerHTML=`
    <div class="viewer-topbar">
      <div class="viewer-title">${catIcon('Websites/Projects')}<span>${esc(item.name)} — Website Studio</span></div>
      <div style="display:flex;gap:8px;align-items:center;">
        <button id="studio-refresh" class="viewer-btn">Reload Preview</button>
        <button id="viewer-close" class="viewer-btn">${ICONS.close} Close</button>
      </div>
    </div>
    <div class="website-studio">
      <div class="studio-files">
        <div class="field-label" style="padding:4px 8px 8px;">Explorer (${files.length})</div>
        ${renderStudioTreeHtml(tree,activeFile)}
      </div>
      <div class="studio-editor">
        <div class="studio-editor-bar">
          <span id="studio-cur-file" style="font-family:var(--font-mono);font-weight:600;overflow:hidden;text-overflow:ellipsis;">${esc(activeFile)}</span>
          <div style="display:flex;gap:6px;align-items:center;">
            <button id="studio-edit-toggle" class="btn btn-glass" style="padding:4px 12px;font-size:11.5px;">Edit</button>
            <button id="studio-save-file" class="btn btn-primary" style="padding:4px 12px;font-size:11.5px;display:none;">Save File</button>
          </div>
        </div>
        <textarea id="studio-code" class="studio-textarea" spellcheck="false" readonly placeholder="Select a text file to view..."></textarea>
      </div>
      <div class="studio-preview-pane">
        <div class="studio-links-bar">
          <input id="studio-live-url" type="url" placeholder="Live website URL (https://...)" value="${esc(item.meta.liveUrl||'')}" />
          <input id="studio-repo-url" type="url" placeholder="Repository URL" value="${esc(item.meta.repoUrl||'')}" />
          <button id="studio-save-links" class="btn btn-glass" style="padding:5px 12px;font-size:11.5px;">Save Links</button>
          <button id="studio-set-img" class="btn btn-glass" style="padding:5px 12px;font-size:11.5px;">${item.meta.previewImage?'Change Preview Image':'Add Preview Image'}</button>
          ${item.meta.previewImage?`<button id="studio-toggle-img" class="btn btn-glass" style="padding:5px 10px;font-size:11.5px;">Show Image</button>`:''}
        </div>
        <div id="studio-preview-content" data-mode="live" style="flex:1;min-height:0;overflow:hidden;"></div>
      </div>
    </div>
  `;

  renderPreviewPane();

  v.querySelectorAll('.studio-folder-btn').forEach(b=>{
    b.onclick=()=>b.parentElement.classList.toggle('open');
  });

  const ta=document.getElementById('studio-code');
  const saveBtn=document.getElementById('studio-save-file');
  const editBtn=document.getElementById('studio-edit-toggle');

  const syncEditState=(isBinary)=>{
    ta.readOnly=!editUnlocked||isBinary;
    ta.disabled=isBinary;
    saveBtn.style.display=(editUnlocked&&!isBinary)?'inline-flex':'none';
    editBtn.classList.toggle('active',editUnlocked);
    editBtn.textContent=editUnlocked?'Editing':'Edit';
  };

  let curBinary=false;
  const loadFile=async(rel)=>{
    activeFile=rel;
    document.getElementById('studio-cur-file').textContent=rel;
    v.querySelectorAll('[data-sfile]').forEach(b=>b.classList.toggle('active',b.dataset.sfile===rel));
    try{
      const res=await api(`/api/project-file?id=${encodeURIComponent(item.id)}&file=${encodeURIComponent(rel)}`);
      curBinary=!!res.binary;
      ta.value=res.binary?`[Binary .${res.ext} file — cannot edit as text]`:res.content;
      syncEditState(curBinary);
    }catch(e){curBinary=true;ta.value=e.message;syncEditState(true);}
  };

  if(files.length)loadFile(activeFile);
  v.querySelectorAll('[data-sfile]').forEach(b=>b.onclick=()=>loadFile(b.dataset.sfile));

  editBtn.onclick=()=>{
    editUnlocked=!editUnlocked;
    syncEditState(curBinary);
    if(editUnlocked&&!curBinary)ta.focus();
  };

  saveBtn.onclick=async()=>{
    if(!editUnlocked)return;
    try{
      await api('/api/project-file',{id:item.id,file:activeFile,content:ta.value});
      renderPreviewPane();
      toast('Saved '+activeFile);
    }catch(e){toast(e.message);}
  };

  document.getElementById('studio-save-links').onclick=async()=>{
    const liveUrl=document.getElementById('studio-live-url').value.trim();
    const repoUrl=document.getElementById('studio-repo-url').value.trim();
    await api('/api/item',{id:item.id,meta:{liveUrl,repoUrl}});
    item.meta.liveUrl=liveUrl;item.meta.repoUrl=repoUrl;
    renderAll(false);
    toast('Saved website links');
  };

  document.getElementById('studio-set-img').onclick=async()=>{
    try{
      const d=await api('/api/pick-files');
      if(!d.paths||!d.paths.length)return;
      const imgPath=d.paths[0];
      await api('/api/item',{id:item.id,meta:{previewImage:imgPath}});
      item.meta.previewImage=imgPath;
      const pane=document.getElementById('studio-preview-content');
      if(pane){pane.dataset.mode='image';renderPreviewPane();}
      renderAll(false);
      toast('Updated website preview image');
    }catch(e){toast(e.message);}
  };

  const togImg=document.getElementById('studio-toggle-img');
  if(togImg)togImg.onclick=()=>{
    const pane=document.getElementById('studio-preview-content');
    pane.dataset.mode=pane.dataset.mode==='image'?'live':'image';
    togImg.textContent=pane.dataset.mode==='image'?'Show Live':'Show Image';
    renderPreviewPane();
  };

  document.getElementById('studio-refresh').onclick=renderPreviewPane;
  document.getElementById('viewer-close').onclick=closeViewer;
}

