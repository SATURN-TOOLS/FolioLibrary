// Folio local runtime: a loopback-only Windows service with a SQLite catalog.
// Run with Node 22+ (node:sqlite is built in). No data is sent to a network.
const http = require('node:http');
const fs = require('node:fs');
const fsp = fs.promises;
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const { execFile } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');
const ROOT = __dirname;
const PORT = Number(process.env.FOLIO_PORT || 47832);
const DATA = process.env.FOLIO_HOME || path.join(ROOT, '.folio-data');
const DBPATH = path.join(DATA, 'folio.sqlite');
fs.mkdirSync(DATA, { recursive: true });
const db = new DatabaseSync(DBPATH);
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS items(id TEXT PRIMARY KEY,path TEXT UNIQUE NOT NULL,name TEXT NOT NULL,ext TEXT NOT NULL,category TEXT NOT NULL,size INTEGER NOT NULL,modified TEXT NOT NULL,added TEXT NOT NULL,favorite INTEGER DEFAULT 0,missing INTEGER DEFAULT 0,tags TEXT DEFAULT '[]',notes TEXT DEFAULT '',kind TEXT DEFAULT '',meta TEXT DEFAULT '{}',folder_id TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS folders(id TEXT PRIMARY KEY,category TEXT NOT NULL,parent_id TEXT DEFAULT '',name TEXT NOT NULL,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS searches(query TEXT PRIMARY KEY, used_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY, text TEXT NOT NULL, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS move_journal(id INTEGER PRIMARY KEY, item_id TEXT, source TEXT, target TEXT, status TEXT, at TEXT);`);
try{db.exec("ALTER TABLE items ADD COLUMN folder_id TEXT DEFAULT ''");}catch{}
const allowedExt = new Set(('png jpg jpeg gif webp svg bmp tif tiff avif pdf cbz cbr cb7 cbt mp3 wav flac m4a aac ogg wma mp4 mkv txt md doc docx rtf psd ai eps sketch fig xd zip 7z html htm').split(' '));
const categoryFor = (ext) => ({png:'Images',jpg:'Images',jpeg:'Images',gif:'Images',webp:'Images',svg:'Images',bmp:'Images',tif:'Images',tiff:'Images',avif:'Images',pdf:'Documents',cbz:'Comics',cbr:'Comics',cb7:'Comics',cbt:'Comics',mp3:'Audio',wav:'Audio',flac:'Audio',m4a:'Audio',aac:'Audio',ogg:'Audio',wma:'Audio',mp4:'Videos',mkv:'Movies'}[ext] || 'Other');
const safe = (s) => String(s ?? '').replace(/[<>\u0000-\u001f]/g,'').slice(0,500);
function itemRow(r){return {id:r.id,name:r.name,ext:r.ext.toUpperCase(),category:r.category,sizeMB:r.size/1048576,path:r.path,modified:r.modified.slice(0,10),addedAt:r.added.slice(0,10),favorite:!!r.favorite,missing:!!r.missing,tags:JSON.parse(r.tags||'[]'),notes:r.notes,projectKind:r.kind||'',meta:JSON.parse(r.meta||'{}'),size:r.size,folderId:r.folder_id||''};}
function log(text){db.prepare('INSERT INTO activity(text,at) VALUES(?,?)').run(text,new Date().toISOString());}
function folderSize(dir){let total=0;try{for(const ent of fs.readdirSync(dir,{withFileTypes:true})){if(ent.name==='node_modules'||ent.name==='.git')continue;const p=path.join(dir,ent.name);try{total+=ent.isDirectory()?folderSize(p):fs.statSync(p).size;}catch{}}}catch{}return total;}
function folderMeta(dir){
  let files=[];
  try{
    const walk=(d,rel='')=>{
      for(const e of fs.readdirSync(d,{withFileTypes:true})){
        if(e.name==='node_modules'||e.name==='.git')continue;
        const r=path.join(rel,e.name);
        if(e.isDirectory())walk(path.join(d,e.name),r);
        else{files.push(r);if(files.length>=2000)return;}
      }
    };
    walk(dir);
  }catch{}
  const norm=(s)=>s.replace(/\\/g,'/');
  const normFiles=files.map(norm);
  const distEntry=normFiles.find(f=>/^(dist|build)\/index\.html?$/i.test(f))||'';
  const rootEntry=normFiles.find(f=>/^index\.html?$/i.test(f))||'';
  const anyEntry=normFiles.find(f=>/^index\.html?$/i.test(path.basename(f)))||'';
  const entry=distEntry||rootEntry||anyEntry;
  const hasManifest=normFiles.some(f=>/^package\.json$/i.test(f));
  let isViteUnbuilt=false;
  if(!distEntry&&rootEntry&&hasManifest){
    try{
      const html=fs.readFileSync(path.join(dir,rootEntry),'utf8');
      if(/src=["']\/?src\/main\.(t|j)sx?["']/i.test(html)||/type=["']module["'][^>]*src=["']\/src\//i.test(html))isViteUnbuilt=true;
    }catch{}
  }
  const hasWebSource=normFiles.some(f=>/\.(html?|jsx?|tsx?|vue|svelte)$/i.test(f));
  return {
    entryFile:entry,
    distRoot:distEntry?path.posix.dirname(distEntry):'',
    isViteUnbuilt,
    fileCount:files.length,
    isWebsite:Boolean(entry||(hasManifest&&hasWebSource)),
    stack:[...new Set(files.map(f=>path.extname(f).slice(1).toUpperCase()).filter(Boolean))].slice(0,6).join(', '),
    tree:files.slice(0,30)
  };
}
function valuesFor(p,kind=''){
  const abs=path.resolve(p),st=fs.statSync(abs),isFolder=kind==='website'||st.isDirectory(),ext=isFolder?'FOLDER':path.extname(abs).slice(1).toLowerCase(),meta=isFolder?folderMeta(abs):{};
  const isWebsite=kind==='website';
  return {id:require('crypto').randomUUID(),path:abs,name:path.basename(abs),ext:ext||'FILE',category:isWebsite?'Websites/Projects':isFolder?'Other':categoryFor(ext),size:isFolder?folderSize(abs):st.size,modified:st.mtime.toISOString(),added:new Date().toISOString(),kind:isWebsite?'Local Project':(isFolder?'Folder':''),meta:isFolder?JSON.stringify(meta):'{}'};
}
function insertPath(p,kind=''){p=path.resolve(p);if(inside(path.join(DATA,'comic-cache'),p))throw Error('Temporary comic reader pages cannot be added as separate library files.');const r=valuesFor(p,kind);db.prepare(`INSERT INTO items(id,path,name,ext,category,size,modified,added,kind,meta) VALUES(@id,@path,@name,@ext,@category,@size,@modified,@added,@kind,@meta) ON CONFLICT(path) DO UPDATE SET size=excluded.size,modified=excluded.modified,name=excluded.name,ext=excluded.ext,category=excluded.category,kind=excluded.kind,meta=excluded.meta`).run(r);return itemRow(db.prepare('SELECT * FROM items WHERE path=?').get(p));}
function body(req){return new Promise((resolve,reject)=>{let b=[];req.on('data',x=>{b.push(x);if(Buffer.concat(b).length>2e7){reject(Error('Request too large'));req.destroy();}});req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(b).toString()||'{}'));}catch(e){reject(e);}});});}
function dialog(kind){
  return new Promise(resolve=>{
    const ps=path.join(ROOT,'picker.ps1');
    const p=spawn('powershell.exe',['-NoProfile','-STA','-ExecutionPolicy','Bypass','-File',ps,'-Kind',kind],{windowsHide:true});
    let out='';p.stdout.on('data',x=>out+=x);
    p.on('close',()=>{try{resolve(JSON.parse(out.trim()||'null'));}catch{resolve(null);}});
  });
}
function send(res,status,obj){res.writeHead(status,{'content-type':'application/json; charset=utf-8','access-control-allow-origin':`http://127.0.0.1:${PORT}`,'cache-control':'no-store'});res.end(JSON.stringify(obj));}
const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',pdf:'application/pdf',mp3:'audio/mpeg',wav:'audio/wav',flac:'audio/flac',m4a:'audio/mp4',mp4:'video/mp4',mkv:'video/x-matroska',html:'text/html; charset=utf-8',htm:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',mjs:'text/javascript; charset=utf-8',json:'application/json; charset=utf-8'};
function inside(parent,child){const rel=path.relative(parent,child);return rel===''||(!rel.startsWith('..'+path.sep)&&rel!=='..'&&!path.isAbsolute(rel));}
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,`http://127.0.0.1:${PORT}`);
 if(req.method==='GET'&&u.pathname==='/api/items'){let rows=db.prepare('SELECT * FROM items ORDER BY added DESC').all();const comicCache=path.join(DATA,'comic-cache');for(const r of [...rows]){if(inside(comicCache,r.path)){db.prepare('DELETE FROM items WHERE id=?').run(r.id);rows=rows.filter(x=>x.id!==r.id);continue;}const ext=path.extname(r.path).slice(1).toLowerCase();if(['cbz','cbr','cb7','cbt'].includes(ext)&&r.category!=='Comics'){db.prepare("UPDATE items SET category='Comics' WHERE id=?").run(r.id);r.category='Comics';}if(r.ext==='FOLDER'&&r.category==='Websites/Projects'&&fs.existsSync(r.path)&&fs.statSync(r.path).isDirectory()){const oldMeta=JSON.parse(r.meta||'{}');const meta={...oldMeta,...folderMeta(r.path)};db.prepare('UPDATE items SET meta=? WHERE id=?').run(JSON.stringify(meta),r.id);r.meta=JSON.stringify(meta);}r.missing=!fs.existsSync(r.path);}send(res,200,{items:rows.map(itemRow),folders:db.prepare('SELECT id,category,parent_id,name FROM folders ORDER BY name ASC').all().map(f=>({id:f.id,category:f.category,parentId:f.parent_id||'',name:f.name})),activity:db.prepare('SELECT text,at FROM activity ORDER BY id DESC LIMIT 8').all().map(a=>({text:a.text,time:new Date(a.at).toLocaleString()})),searches:db.prepare('SELECT query FROM searches ORDER BY used_at DESC LIMIT 3').all().map(x=>x.query)});return;}
 if(req.method==='GET'&&u.pathname==='/api/pick-files'){const ps=await dialog('files');send(res,200,{paths:ps||[]});return;}
 if(req.method==='GET'&&u.pathname==='/api/pick-folder'){const p=await dialog('folder');send(res,200,{path:p});return;}
 if(req.method==='POST'&&u.pathname==='/api/import'){const b=await body(req);const out=[],errors=[];for(const p0 of b.paths||[]){try{const p=path.resolve(p0);if(!fs.statSync(p).isFile())throw Error('Not a file');const ext=path.extname(p).slice(1).toLowerCase();if(!allowedExt.has(ext))throw Error('Unsupported extension');out.push(insertPath(p));}catch(e){errors.push({path:p0,error:e.message});}}if(out.length)log(`Added ${out.length} file${out.length===1?'':'s'} to the library`);send(res,200,{items:out,errors});return;}
 if(req.method==='POST'&&u.pathname==='/api/import-folder'){const b=await body(req);const p=path.resolve(b.path||'');if(!fs.statSync(p).isDirectory())throw Error('Choose a folder');const item=insertPath(p,'website');log(`Added website project ${path.basename(p)}`);send(res,200,{item});return;}
 if(req.method==='POST'&&u.pathname==='/api/upload'){const requested=path.basename(safe(decodeURIComponent(req.headers['x-folio-name']||'Dropped file')));const ext=path.extname(requested).slice(1).toLowerCase();if(!allowedExt.has(ext))throw Error('Unsupported file type');const inbox=path.join(DATA,'Inbox');fs.mkdirSync(inbox,{recursive:true});const suffix=path.extname(requested),stem=path.basename(requested,suffix);let target=path.join(inbox,requested),n=2;while(fs.existsSync(target)){target=path.join(inbox,`${stem} (${n++})${suffix}`);}await new Promise((ok,fail)=>{const ws=fs.createWriteStream(target);req.pipe(ws);ws.on('finish',ok);ws.on('error',fail);req.on('error',fail);});const item=insertPath(target);db.prepare('UPDATE items SET name=? WHERE id=?').run(requested,item.id);item.name=requested;log(`Imported ${requested} from drag and drop`);send(res,200,{item});return;}
 if(req.method==='POST'&&u.pathname==='/api/item'){const b=await body(req);const id=safe(b.id);let metaSql=null;if(b.meta&&typeof b.meta==='object'){const cur=db.prepare('SELECT meta FROM items WHERE id=?').get(id);const prev=cur?JSON.parse(cur.meta||'{}'):{};metaSql=JSON.stringify({...prev,...b.meta});}db.prepare('UPDATE items SET favorite=COALESCE(?,favorite),notes=COALESCE(?,notes),tags=COALESCE(?,tags),category=COALESCE(?,category),meta=COALESCE(?,meta) WHERE id=?').run(b.favorite==null?null:+b.favorite,b.notes==null?null:safe(b.notes),b.tags==null?null:JSON.stringify(b.tags.map(safe)),b.category==null?null:safe(b.category),metaSql,id);send(res,200,{ok:true});return;}
 if(req.method==='POST'&&u.pathname==='/api/item/rename'){const b=await body(req);const id=safe(b.id),newName=path.basename(safe(b.name||'').trim());if(!newName)throw Error('Invalid file name');const row=db.prepare('SELECT * FROM items WHERE id=?').get(id);if(!row)throw Error('Item not found');const target=path.join(path.dirname(row.path),newName);if(target===row.path){send(res,200,{ok:true});return;}if(fs.existsSync(target))throw Error('A file with that name already exists in this folder');fs.renameSync(row.path,target);const ext=row.ext==='FOLDER'?'FOLDER':(path.extname(newName).slice(1).toUpperCase()||'FILE');db.prepare('UPDATE items SET path=?,name=?,ext=? WHERE id=?').run(target,newName,ext,id);log(`Renamed ${row.name} to ${newName}`);send(res,200,{ok:true,path:target,name:newName});return;}
 if(req.method==='POST'&&u.pathname==='/api/items/remove'){const b=await body(req);const ids=Array.isArray(b.ids)?b.ids.map(safe):[];for(const id of ids)db.prepare('DELETE FROM items WHERE id=?').run(id);if(ids.length)log(`Removed ${ids.length} item${ids.length===1?'':'s'} from library`);send(res,200,{removed:ids.length});return;}
 if(req.method==='POST'&&u.pathname==='/api/items/delete'){const b=await body(req);const ids=Array.isArray(b.ids)?b.ids.map(safe):[];let deleted=0,errors=[];for(const id of ids){const row=db.prepare('SELECT * FROM items WHERE id=?').get(id);if(!row)continue;try{if(fs.existsSync(row.path))fs.rmSync(row.path,{recursive:true,force:false});db.prepare('DELETE FROM items WHERE id=?').run(id);deleted++;}catch(e){errors.push({name:row.name,error:e.message});}}if(deleted)log(`Deleted ${deleted} item${deleted===1?'':'s'} from disk`);send(res,200,{deleted,errors});return;}
 if(req.method==='POST'&&u.pathname==='/api/items/category'){const b=await body(req);const ids=Array.isArray(b.ids)?b.ids.map(safe):[],cat=safe(b.category);for(const id of ids)db.prepare("UPDATE items SET category=?,folder_id='' WHERE id=?").run(cat,id);if(ids.length)log(`Moved ${ids.length} item${ids.length===1?'':'s'} to ${cat}`);send(res,200,{updated:ids.length});return;}
 if(req.method==='POST'&&u.pathname==='/api/folders/create'){const b=await body(req);const category=safe(b.category),parentId=safe(b.parentId||''),name=safe(b.name||'').trim();if(!category||!name)throw Error('Folder name is required');if(parentId){const p=db.prepare('SELECT parent_id,category FROM folders WHERE id=?').get(parentId);if(!p)throw Error('Parent folder not found');if(p.parent_id)throw Error('Subfolders cannot contain another folder (max 2 levels)');}const id=require('crypto').randomUUID();db.prepare('INSERT INTO folders(id,category,parent_id,name,created_at) VALUES(?,?,?,?,?)').run(id,category,parentId,name,new Date().toISOString());log(`Created folder ${name} in ${category}`);send(res,200,{folder:{id,category,parentId,name}});return;}
 if(req.method==='POST'&&u.pathname==='/api/folders/rename'){const b=await body(req);const id=safe(b.id),name=safe(b.name||'').trim();if(!name)throw Error('Folder name is required');db.prepare('UPDATE folders SET name=? WHERE id=?').run(name,id);send(res,200,{ok:true});return;}
 if(req.method==='POST'&&u.pathname==='/api/folders/delete'){const b=await body(req);const id=safe(b.id);const subs=db.prepare('SELECT id FROM folders WHERE parent_id=?').all(id).map(x=>x.id);for(const sid of subs){db.prepare("UPDATE items SET folder_id='' WHERE folder_id=?").run(sid);db.prepare('DELETE FROM folders WHERE id=?').run(sid);}db.prepare("UPDATE items SET folder_id='' WHERE folder_id=?").run(id);db.prepare('DELETE FROM folders WHERE id=?').run(id);send(res,200,{ok:true});return;}
 if(req.method==='POST'&&u.pathname==='/api/items/folder'){const b=await body(req);const ids=Array.isArray(b.ids)?b.ids.map(safe):[],folderId=safe(b.folderId||'');for(const id of ids)db.prepare('UPDATE items SET folder_id=? WHERE id=?').run(folderId,id);send(res,200,{updated:ids.length});return;}
 if(req.method==='POST'&&u.pathname==='/api/items/copy'){const b=await body(req);const id=safe(b.id),folderId=safe(b.folderId||'');const row=db.prepare('SELECT * FROM items WHERE id=?').get(id);if(!row)throw Error('Item not found');if(!fs.existsSync(row.path))throw Error('Source file missing');const dir=path.dirname(row.path),ext=row.ext==='FOLDER'?'':path.extname(row.name),stem=row.ext==='FOLDER'?row.name:path.basename(row.name,ext);let target=path.join(dir,`${stem} - Copy${ext}`),n=2;while(fs.existsSync(target))target=path.join(dir,`${stem} - Copy (${n++})${ext}`);if(fs.statSync(row.path).isDirectory())fs.cpSync(row.path,target,{recursive:true});else fs.copyFileSync(row.path,target);const newId=require('crypto').randomUUID();const st=fs.statSync(target);db.prepare('INSERT INTO items(id,path,name,ext,category,size,modified,added,favorite,missing,tags,notes,kind,meta,folder_id) VALUES(?,?,?,?,?,?,?,?,0,0,?,?,?,?,?)').run(newId,target,path.basename(target),row.ext,row.category,row.ext==='FOLDER'?folderSize(target):st.size,st.mtime.toISOString(),new Date().toISOString(),row.tags,row.notes,row.kind,row.meta,folderId);log(`Copied ${row.name}`);send(res,200,{id:newId});return;}
 if(req.method==='POST'&&u.pathname==='/api/search'){const b=await body(req);const q=safe(b.query).trim();if(q)db.prepare('INSERT INTO searches(query,used_at) VALUES(?,?) ON CONFLICT(query) DO UPDATE SET used_at=excluded.used_at').run(q,new Date().toISOString());send(res,200,{ok:true});return;}
 if(req.method==='POST'&&u.pathname==='/api/organize/plan'){const b=await body(req);const dest=path.resolve(b.destination||'');if(!fs.existsSync(dest)||!fs.statSync(dest).isDirectory())throw Error('Destination folder does not exist');const rows=db.prepare('SELECT * FROM items').all();const targets=new Set();const plan=rows.map(r=>{if(!fs.existsSync(r.path))return {id:r.id,name:r.name,source:r.path,target:'',status:'missing'};const folder=r.category==='Websites/Projects'?'Websites_Projects':r.category;const typeDir=path.join(dest,folder);if(r.category==='Websites/Projects'&&inside(r.path,dest))throw Error(`The destination cannot be inside website project ${r.name}`);const targetName=r.category==='Websites/Projects'?path.basename(r.path):r.name;let target=path.join(typeDir,targetName);if(inside(typeDir,r.path))return {id:r.id,name:r.name,source:r.path,target:r.path,status:'already'};let status='move';if(fs.existsSync(target)||targets.has(target.toLowerCase())){status='conflict';const ext=path.extname(target),base=target.slice(0,-ext.length);let n=2;while(fs.existsSync(`${base}_${n}${ext}`)||targets.has(`${base}_${n}${ext}`.toLowerCase()))n++;target=`${base}_${n}${ext}`;}targets.add(target.toLowerCase());return {id:r.id,name:r.name,source:r.path,target,status};});send(res,200,{destination:dest,plan});return;}
 if(req.method==='POST'&&u.pathname==='/api/organize/execute'){const b=await body(req);let moved=0,skipped=0,failed=[];for(const row of b.plan||[]){if(row.status==='already'||row.status==='missing'){skipped++;continue;}try{const src=path.resolve(row.source),dst=path.resolve(row.target);const known=db.prepare('SELECT id FROM items WHERE id=? AND path=?').get(row.id,src);if(!known||!fs.existsSync(src))throw Error('Source changed since preview');if(fs.existsSync(dst))throw Error('Destination appeared after preview');fs.mkdirSync(path.dirname(dst),{recursive:true});db.prepare('INSERT INTO move_journal(item_id,source,target,status,at) VALUES(?,?,?,?,?)').run(row.id,src,dst,'pending',new Date().toISOString());try{fs.renameSync(src,dst);}catch(e){if(e.code!=='EXDEV')throw e;const wasDir=fs.statSync(src).isDirectory(),before=wasDir?folderSize(src):fs.statSync(src).size;fs.cpSync(src,dst,{recursive:true,errorOnExist:true});const after=wasDir?folderSize(dst):fs.statSync(dst).size;if(after!==before){fs.rmSync(dst,{recursive:true,force:true});throw Error('Copy verification failed; source was preserved');}fs.rmSync(src,{recursive:true,force:true});}if(rIsDirectory(dst)){db.prepare('UPDATE items SET path=?,name=?,size=?,modified=?,meta=? WHERE id=?').run(dst,path.basename(dst),folderSize(dst),fs.statSync(dst).mtime.toISOString(),JSON.stringify(folderMeta(dst)),row.id);}else{const st=fs.statSync(dst);db.prepare('UPDATE items SET path=?,name=?,size=?,modified=? WHERE id=?').run(dst,path.basename(dst),st.size,st.mtime.toISOString(),row.id);}db.prepare("UPDATE move_journal SET status='completed' WHERE item_id=? AND target=?").run(row.id,dst);moved++;}catch(e){failed.push({name:row.name,error:e.message});db.prepare("UPDATE move_journal SET status='failed' WHERE item_id=? AND target=?").run(row.id,row.target);}}log(`Moved ${moved} items into ${b.destination}`);send(res,200,{moved,skipped,failed});return;}
 if(req.method==='GET'&&u.pathname==='/api/project-files'){const id=safe(u.searchParams.get('id'));const row=db.prepare('SELECT path,category FROM items WHERE id=? AND category=?').get(id,'Websites/Projects');if(!row){send(res,404,{error:'Project not found'});return;}const files=[];const walk=(d,rel='')=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){if(e.name==='node_modules'||e.name==='.git')continue;const r=path.posix.join(rel,e.name);if(e.isDirectory())walk(path.join(d,e.name),r);else{files.push(r);if(files.length>=2000)return;}}};try{walk(row.path);}catch{}send(res,200,{files});return;}
 if(req.method==='GET'&&u.pathname==='/api/project-file'){const id=safe(u.searchParams.get('id'));const rel=u.searchParams.get('file')||'';const row=db.prepare('SELECT path,category FROM items WHERE id=? AND category=?').get(id,'Websites/Projects');if(!row){send(res,404,{error:'Project not found'});return;}const p=path.resolve(row.path,rel);if(!inside(row.path,p)||!fs.existsSync(p)||!fs.statSync(p).isFile()){send(res,404,{error:'File not found'});return;}const ext=path.extname(p).slice(1).toLowerCase();const isText=/^(html?|css|js|mjs|ts|tsx|jsx|json|md|txt|svg|xml|yml|yaml|env)$/i.test(ext);if(!isText){send(res,200,{binary:true,ext});return;}send(res,200,{binary:false,ext,content:fs.readFileSync(p,'utf8').slice(0,250000)});return;}
 if(req.method==='POST'&&u.pathname==='/api/project-file'){const b=await body(req);const id=safe(b.id);const rel=String(b.file||'');const row=db.prepare('SELECT path,category FROM items WHERE id=? AND category=?').get(id,'Websites/Projects');if(!row){send(res,404,{error:'Project not found'});return;}const p=path.resolve(row.path,rel);if(!inside(row.path,p)||!fs.existsSync(p)||!fs.statSync(p).isFile()){send(res,404,{error:'File not found'});return;}fs.writeFileSync(p,String(b.content??''),'utf8');log(`Edited ${rel} in ${path.basename(row.path)}`);send(res,200,{ok:true});return;}
 if(req.method==='GET'&&u.pathname.startsWith('/api/project/')){
  const parts=u.pathname.split('/');const id=safe(parts[3]);
  const row=db.prepare('SELECT path,category,meta FROM items WHERE id=? AND category=?').get(id,'Websites/Projects');
  if(!row){res.writeHead(404);res.end();return;}
  const meta=JSON.parse(row.meta||'{}');
  let rel=decodeURIComponent(parts.slice(4).join('/'));
  if(!rel||rel==='index.html')rel=meta.entryFile||'index.html';
  const p=path.resolve(row.path,rel);
  const serveError=(title,msg)=>{
    res.writeHead(200,{'content-type':'text/html; charset=utf-8'});
    res.end(`<!doctype html><html><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0f172a;color:#e2e8f0;font-family:Segoe UI,system-ui,sans-serif;text-align:center;padding:24px;"><div style="max-width:440px;padding:28px;border-radius:16px;background:rgba(30,41,59,0.85);border:1px solid rgba(255,255,255,0.12);"><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="1.7"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><h3 style="margin:12px 0 8px;">${title}</h3><p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.55;">${msg}</p></div></body></html>`);
  };
  if(meta.isViteUnbuilt&&rel===meta.entryFile){serveError('Preview Could Not Load','This looks like an unbuilt Vite / modern JS project (no <code>dist/index.html</code> found). Build it with <code>npm run build</code> or open its files in the editor.');return;}
  if(!inside(row.path,p)||!fs.existsSync(p)||!fs.statSync(p).isFile()){if(rel==='index.html'||rel===meta.entryFile){serveError('No Website Preview Available','Could not find a runnable <code>index.html</code> in this folder. It may not be a website project.');return;}res.writeHead(404);res.end();return;}
  const ext=path.extname(p).slice(1).toLowerCase();
  const basePrefix=`/api/project/${encodeURIComponent(id)}/${meta.distRoot?meta.distRoot+'/':''}`;
  if(ext==='html'||ext==='htm'){
    let html=fs.readFileSync(p,'utf8');
    html=html.replace(/(src|href)=(["'])\/(?!\/)/gi,`$1=$2${basePrefix}`);
    res.writeHead(200,{'content-type':'text/html; charset=utf-8','content-security-policy':"default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval'; object-src 'none';","x-content-type-options":"nosniff"});
    res.end(html);return;
  }
  if(ext==='css'){
    let css=fs.readFileSync(p,'utf8').replace(/url\((["']?)\/(?!\/)/gi,`url($1${basePrefix}`);
    res.writeHead(200,{'content-type':'text/css; charset=utf-8'});res.end(css);return;
  }
  res.writeHead(200,{'content-type':mime[ext]||'application/octet-stream','content-security-policy':"default-src 'self' data: blob: 'unsafe-inline'; object-src 'none';","x-content-type-options":"nosniff"});
  fs.createReadStream(p).pipe(res);return;
 }
 if(req.method==='GET'&&u.pathname==='/api/file'){const p=path.resolve(u.searchParams.get('path')||'');const row=db.prepare('SELECT path,category FROM items WHERE path=?').get(p);const webRows=db.prepare('SELECT path,meta FROM items WHERE category=?').all('Websites/Projects');const project=webRows.find(x=>inside(x.path,p)||(JSON.parse(x.meta||'{}').previewImage&&path.resolve(JSON.parse(x.meta||'{}').previewImage)===p));if(!row&&!project){send(res,403,{error:'File is not in your library'});return;}if(!fs.existsSync(p)||!fs.statSync(p).isFile()){send(res,404,{error:'File not found'});return;}res.writeHead(200,{'content-type':mime[path.extname(p).slice(1).toLowerCase()]||'application/octet-stream','content-length':fs.statSync(p).size,'cache-control':'private, max-age=60','content-security-policy':path.extname(p).match(/html?/i)?"default-src 'self' data: blob: 'unsafe-inline' 'unsafe-eval';" :"default-src 'none';"});fs.createReadStream(p).pipe(res);return;}
 if(req.method==='GET'&&u.pathname==='/api/comic-cover'){
   const id=safe(u.searchParams.get('id')), row=db.prepare('SELECT * FROM items WHERE id=?').get(id);
   if(!row||!['cbz','cbr'].includes(row.ext.toLowerCase())){res.writeHead(404);res.end();return;}
   const dir=path.join(DATA,'comic-cache',id);fs.mkdirSync(dir,{recursive:true});
   if(!fs.existsSync(path.join(dir,'.ready'))){
     let command,args;
     if(row.ext.toLowerCase()==='cbz'){command='tar';args=['-xf',row.path,'-C',dir];}
     else{command=path.join(process.env.ProgramFiles||'C:\\Program Files','WinRAR','UnRAR.exe');if(!fs.existsSync(command)){res.writeHead(404);res.end();return;}args=['x','-o+','-inul',row.path,dir+path.sep];}
     await new Promise((ok,fail)=>execFile(command,args,{maxBuffer:20*1024*1024},e=>e?fail(e):ok()));
     fs.writeFileSync(path.join(dir,'.ready'),'');
   }
   const walk=(d,rel='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),path.join(rel,e.name)):[path.join(rel,e.name)]);
   const pages=walk(dir).filter(f=>/\.(png|jpe?g|gif|webp)$/i.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
   if(!pages.length){res.writeHead(404);res.end();return;}
   const p=path.resolve(dir,pages[0]);
   res.writeHead(200,{'content-type':mime[path.extname(p).slice(1).toLowerCase()]||'application/octet-stream','cache-control':'private, max-age=300'});
   fs.createReadStream(p).pipe(res);return;
 }
 if(req.method==='GET'&&u.pathname==='/api/comic-pages'){
   const id=safe(u.searchParams.get('id')), row=db.prepare('SELECT * FROM items WHERE id=?').get(id);
   if(!row||!['cbz','cbr'].includes(row.ext.toLowerCase())){send(res,415,{error:'Unsupported comic archive.'});return;}
   const dir=path.join(DATA,'comic-cache',id);fs.mkdirSync(dir,{recursive:true});
   if(!fs.existsSync(path.join(dir,'.ready'))){
     let command,args;
     if(row.ext.toLowerCase()==='cbz'){command='tar';args=['-xf',row.path,'-C',dir];}
     else{command=path.join(process.env.ProgramFiles||'C:\\Program Files','WinRAR','UnRAR.exe');if(!fs.existsSync(command))throw Error('CBR preview needs WinRAR installed.');args=['x','-o+','-inul',row.path,dir+path.sep];}
     const listingArgs=row.ext.toLowerCase()==='cbz'?['-tf',row.path]:['lb',row.path];
     const listingCommand=row.ext.toLowerCase()==='cbz'?'tar':command;
     const listing=await new Promise((ok,fail)=>execFile(listingCommand,listingArgs,{maxBuffer:20*1024*1024},(e,out)=>e?fail(e):ok(out)));
     for(const name of listing.split(/\r?\n/)){const normalized=path.normalize(name.replace(/[\\/]/g,path.sep));if(path.isAbsolute(normalized)||normalized==='..'||normalized.startsWith('..'+path.sep))throw Error('Unsafe archive path was blocked.');}
     await new Promise((ok,fail)=>execFile(command,args,{maxBuffer:20*1024*1024},e=>e?fail(e):ok()));
     fs.writeFileSync(path.join(dir,'.ready'),'');
   }
   const walk=(d,rel='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),path.join(rel,e.name)):[path.join(rel,e.name)]);
   const pages=walk(dir).filter(f=>/\.(png|jpe?g|gif|webp)$/i.test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
   send(res,200,{pages:pages.map(name=>({name,url:`/api/comic-page?id=${encodeURIComponent(id)}&name=${encodeURIComponent(name)}`}))});return;
 }
 if(req.method==='GET'&&u.pathname==='/api/comic-page'){const id=safe(u.searchParams.get('id'));const row=db.prepare('SELECT id,ext FROM items WHERE id=?').get(id);const dir=path.join(DATA,'comic-cache',id);const name=path.normalize(u.searchParams.get('name')||'');const p=path.resolve(dir,name);if(!row||!['cbz','cbr'].includes(row.ext.toLowerCase())||!inside(dir,p)||!fs.existsSync(p)){res.writeHead(404);res.end();return;}res.writeHead(200,{'content-type':mime[path.extname(p).slice(1).toLowerCase()]||'application/octet-stream'});fs.createReadStream(p).pipe(res);return;}
 if(req.method==='POST'&&u.pathname==='/api/backup'){
   const t0=Date.now();
   const b=await body(req);
   const dest=path.resolve(b.destination||'');
   if(!fs.existsSync(dest)||!fs.statSync(dest).isDirectory())throw Error('Chosen destination folder does not exist');
   const backupRoot=path.join(dest,'backup');
   await fsp.mkdir(backupRoot,{recursive:true});

   const cleanName=(n)=>String(n||'Untitled').replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').trim()||'Untitled';
   const allFolders=db.prepare('SELECT id,category,parent_id,name FROM folders').all();
   const folderMap=new Map(allFolders.map(f=>[f.id,f]));
   const folderPathParts=(folderId)=>{
     const parts=[];
     let cur=folderMap.get(folderId);
     while(cur){
       parts.unshift(cleanName(cur.name));
       cur=cur.parent_id?folderMap.get(cur.parent_id):null;
       if(parts.length>=2)break;
     }
     return parts;
   };

   const rows=db.prepare('SELECT * FROM items').all();
   const reserved=new Set();
   const tasks=[];
   let missing=0;

   for(const r of rows){
     if(!fs.existsSync(r.path)){missing++;continue;}
     const catDir=r.category==='Websites/Projects'?'Websites_Projects':cleanName(r.category);
     const subParts=r.folder_id?folderPathParts(r.folder_id):[];
     const targetDir=path.join(backupRoot,catDir,...subParts);
     if(inside(r.path,backupRoot)){missing++;continue;}
     const baseName=r.category==='Websites/Projects'?path.basename(r.path):cleanName(r.name);
     let target=path.join(targetDir,baseName);
     const ext=r.ext==='FOLDER'?'':path.extname(baseName), stem=r.ext==='FOLDER'?baseName:path.basename(baseName,ext);
     let n=2;
     while(reserved.has(target.toLowerCase())||fs.existsSync(target)){
       target=path.join(targetDir,`${stem}_${n++}${ext}`);
     }
     reserved.add(target.toLowerCase());
     tasks.push({row:r,targetDir,target});
   }

   let copied=0;const failed=[];
   let cursor=0;
   const CONCURRENCY=8;
   const worker=async()=>{
     while(cursor<tasks.length){
       const task=tasks[cursor++];
       try{
         await fsp.mkdir(task.targetDir,{recursive:true});
         if(fs.statSync(task.row.path).isDirectory()){
           await fsp.cp(task.row.path,task.target,{recursive:true});
         }else{
           await fsp.copyFile(task.row.path,task.target);
         }
         copied++;
       }catch(e){
         failed.push({name:task.row.name,error:e.message});
       }
     }
   };
   await Promise.all(Array.from({length:Math.min(CONCURRENCY,Math.max(1,tasks.length))},worker));

   await fsp.writeFile(path.join(backupRoot,'folio-backup-manifest.json'),JSON.stringify({
     createdAt:new Date().toISOString(),
     folders:allFolders,
     items:rows.map(itemRow)
   },null,2),'utf8');

   log(`Created backup in ${backupRoot} (${copied} copied)`);
   send(res,200,{backupPath:backupRoot,copied,missing,failed,durationMs:Date.now()-t0});return;
 }
 if(req.method==='GET'&&u.pathname==='/api/health'){send(res,200,{ok:true,database:DBPATH});return;}
 if(req.method==='GET'||req.method==='HEAD'){let p=decodeURIComponent(u.pathname==='/ ' ? '/index.html':u.pathname);if(p==='/')p='/prototype/index.html';else if(p==='/favicon.ico')p='/prototype/assets/icon.png';else if(p.startsWith('/prototype/')){}else p='/prototype'+p;const abs=path.resolve(ROOT,'.'+p);if(!inside(ROOT,abs)||!fs.existsSync(abs)||!fs.statSync(abs).isFile()){res.writeHead(404);res.end('Not found');return;}const ext=path.extname(abs).slice(1).toLowerCase();const type=mime[ext]||(ext==='ico'?'image/x-icon':'application/octet-stream');res.writeHead(200,{'content-type':type,'cache-control':'no-cache'});fs.createReadStream(abs).pipe(res);return;}
 send(res,404,{error:'Not found'});
 }catch(e){send(res,500,{error:e.message||'Unexpected error'});}});
function rIsDirectory(p){return fs.statSync(p).isDirectory();}
server.listen(PORT,'127.0.0.1',()=>{console.log(`Folio is running at http://127.0.0.1:${PORT}`);});
