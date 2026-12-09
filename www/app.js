/* ADCC QS Register — Android app + web version (Supabase backend) */
{
/* theme: dark navy & gold by default */
if(window.Capacitor||/Android|iPhone|iPad/i.test(navigator.userAgent))document.documentElement.classList.add('mobile');
const THEME=(()=>{try{return localStorage.getItem('adcc-theme')||'dark'}catch{return'dark'}})();document.documentElement.dataset.theme=THEME;
const SB_URL = 'https://lfyivbmwdgovvmbkxnqv.supabase.co';
const SB_KEY = 'sb_publishable_lQvZkU-cNR2DyqF7uAbBzA_JMpW1KBq';
const EMAIL_DOMAIN = 'adcc-qs.app';
const BUCKET = 'files';
const LOGO = 'logo.png';

const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

const CATS=['Payment / IPA','Subcontractor payment','Invoice','Tender','BOQ','Measurement sheet','Variation (VO)','RFI','NCR','Contract / LOA','Submittal','Letter / Correspondence','Other'];
const PAYCATS=new Set(['Payment / IPA','Subcontractor payment','Invoice']);
const STATUSES=['Draft','Submitted','Under review','Revise & resubmit','Approved','Certified','Invoiced','Paid','Closed','Rejected'];
const WITH=['Me','Site team','Project manager','Consultant / Engineer','Client','Subcontractor','Finance / Accounts','Other'];
const ST={Draft:'grey',Submitted:'blue','Under review':'amber','Revise & resubmit':'red',Approved:'green',Certified:'green',Invoiced:'violet',Paid:'green',Closed:'grey',Rejected:'red'};

let user=null,loaded=false,docs=[],projects=[],settings={},logoUrl='',dprs=[],dprMissing=false;
const F2={proj:''};let dprSrcNew=[],dprSrcKept=[],dprSrcRemoved=[];let ppVoice=null,ppNoDetOk=false,recState=null,pphotos=[],ppMissing=false,ppProj='',ppNew=[],ppKept=[],ppRemoved=[],editingPP=null,lbList=[],lbIdx=0;const urlCache={};let ppMode=(()=>{try{return localStorage.getItem('ppMode')||'date'}catch{return'date'}})(),ppSel=new Set(),ppDayOf={},qdFiles=[];let dprPhotosNew=[],dprPhotosKept=[],dprPhotosRemoved=[],editingDpr=null;
const F={q:'',cat:'All',proj:'',status:'',withp:'',sort:'updated'};
let view='home',pendingFiles=[],keptFiles=[],removedFiles=[],editingId=null,busy=false,signup=false;

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localISO=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
const today=()=>localISO(Date.now());
const plusDays=n=>localISO(Date.now()+n*864e5);
const fmtDate=s=>{if(!s)return'';const d=new Date(s.length===10?s+'T00:00:00':s);return isNaN(d)?esc(s):d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})};
const fmtTime=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})};
const money=n=>(n===''||n==null||isNaN(n))?'':'AED '+Number(n).toLocaleString('en-US',{maximumFractionDigits:2});
const short=n=>{n=Number(n)||0;const a=Math.abs(n);return 'AED '+(a>=1e6?(n/1e6).toFixed(2).replace(/\.?0+$/,'')+'M':a>=1e4?Math.round(n/1e3)+'K':n.toLocaleString('en-US',{maximumFractionDigits:0}))};
const PHASES=['Ongoing','Tender – pricing','Tender – submitted','Awarded','Not awarded','Completed'];
const isTender=p=>/tender|not awarded/i.test(p?.phase||'');
const ongoing=()=>projects.filter(p=>!isTender(p)&&p.phase!=='Completed');
const projOpts=(sel)=>{const on=ongoing(),cur=projects.find(p=>p.id===sel);const list=cur&&!on.includes(cur)?[...on,cur]:on;return list.map(p=>({v:p.id,l:p.name}))};
const soleOngoing=()=>{const o=ongoing();return o.length===1?o[0].id:''};
const daysTo=d=>Math.round((new Date(d+'T00:00:00')-new Date(today()+'T00:00:00'))/864e5);
const isDone=d=>['Paid','Closed','Rejected'].includes(d.status)||(['Approved','Certified'].includes(d.status)&&!PAYCATS.has(d.category));
const isLate=d=>!isDone(d)&&d.due&&d.due<today();
const isSoon=d=>!isDone(d)&&d.due&&d.due>=today()&&d.due<=plusDays(7);
const pendingPay=d=>PAYCATS.has(d.category)&&!['Paid','Closed','Rejected','Draft'].includes(d.status);
const projName=id=>projects.find(p=>p.id===id)?.name||'';
const stamp=s=>`<span class="stamp c-${ST[s]||'grey'}">${esc(s||'Draft')}</span>`;
const opts=(arr,sel,blank)=>(blank!=null?`<option value="">${esc(blank)}</option>`:'')+arr.map(o=>{const v=typeof o==='string'?o:o.v,l=typeof o==='string'?o:o.l;return`<option value="${esc(v)}"${v===sel?' selected':''}>${esc(l)}</option>`}).join('');
const safeUrl=u=>/^https?:\/\//i.test(u||'')?u:'';
const uuid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
const username=()=>(user?.email||'').split('@')[0];
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),3200)}
function gate(m){$('#gateMsg').textContent=m;const g=$('#gate');g.classList.remove('out');g.hidden=false}
function hideGate(){const g=$('#gate');if(g.hidden)return;g.classList.add('out');setTimeout(()=>{g.hidden=true;g.classList.remove('out')},350)}
function errMsg(e){const m=(e?.message||'').toLowerCase();if(m.includes('fetch')||m.includes('network'))return'No internet connection. Please try again.';if(m.includes('jwt')||m.includes('session'))return'Your login expired. Please log in again.';return'Couldn\'t save: '+(e?.message||'please try again')}
function openUrl(url){const B=window.Capacitor?.Plugins?.Browser;if(B)B.open({url});else window.open(url,'_blank','noopener')}

/* ---------- data ---------- */
const fromDoc=r=>({id:r.id,category:r.category||'Other',project:r.project_id||'',title:r.title,ref:r.ref||'',party:r.party||'',amount:r.amount??'',status:r.status||'Draft',withp:r.with_party||'Me',submitted:r.submitted||'',due:r.due||'',link:r.link||'',notes:r.notes||'',files:r.files||[],history:r.history||[],created:r.created_at,updated:r.updated_at});
/* offline cache (IndexedDB) */
const IDB=(()=>{let dbp;const open=()=>dbp||(dbp=new Promise((res,rej)=>{const r=indexedDB.open('adcc-qs',1);r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('img')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}));
  const tx=async(st,mode,fn)=>{const db=await open();return new Promise((res,rej)=>{const t=db.transaction(st,mode),q=fn(t.objectStore(st));t.oncomplete=()=>res(q?.result);t.onerror=()=>rej(t.error)})};
  return{get:(st,k)=>tx(st,'readonly',o=>o.get(k)).catch(()=>undefined),set:(st,k,v)=>tx(st,'readwrite',o=>o.put(v,k)).catch(()=>{}),keys:st=>tx(st,'readonly',o=>o.getAllKeys()).catch(()=>[])}})();
let offline=false,cachedAt=null;
const isNetErr=e=>/fetch|network|load failed|timeout|offline/i.test(e?.message||String(e||''));
function applyData(R){
  projects=(R.projects||[]).map(r=>({id:r.id,name:r.name,code:r.code||'',client:r.client||'',value:r.value??'',phase:r.phase||'Ongoing',consultant:r.consultant||'',tender_due:r.tender_due||''}));
  docs=(R.documents||[]).map(fromDoc);
  if(!R.weekly){weeklies=[];wkMissing=true}else{wkMissing=false;weeklies=R.weekly.map(x=>({id:x.id,project:x.project_id||'',week_start:x.week_start,week_end:x.week_end,data:x.data||{}}))}
  if(!R.photos){pphotos=[];ppMissing=true}else{ppMissing=false;pphotos=R.photos.map(x=>({id:x.id,project:x.project_id||'',stage:x.stage||'Other',location:x.location||'',date:x.taken_on,note:x.note||'',photos:x.photos||[]}))}
  if(!R.dprs){dprs=[];dprMissing=true}else{dprMissing=false;dprs=R.dprs.map(x=>({id:x.id,project:x.project_id||'',date:x.report_date,weather:x.weather||'',work:x.work||[],manpower:x.manpower||[],equipment:x.equipment||'',remarks:x.remarks||'',photos:x.photos||[],details:x.details||null,updated:x.updated_at}))}
  settings=R.settings||{};
}
async function load(){
  let R;
  try{
    if(navigator.onLine===false)throw new Error('offline');
    const [p,d,s]=await Promise.all([sb.from('projects').select('*').order('name'),sb.from('documents').select('*'),sb.from('settings').select('*').maybeSingle()]);
    const e=p.error||d.error||s.error;if(e)throw e;
    const [wk,pp,r]=await Promise.all([sb.from('weekly_reports').select('*').order('week_start',{ascending:false}),sb.from('progress_photos').select('*').order('taken_on',{ascending:false}),sb.from('dprs').select('*').order('report_date',{ascending:false})]);
    if([wk,pp,r].some(x=>x.error&&isNetErr(x.error)))throw new Error('fetch failed');
    R={projects:p.data,documents:d.data,settings:s.data||{},weekly:wk.error?null:wk.data,photos:pp.error?null:pp.data,dprs:r.error?null:r.data,t:Date.now()};
    IDB.set('kv','data:'+user.id,R);setOffline(false);
  }catch(e){
    if(!isNetErr(e)&&!/offline/.test(e?.message||''))throw e;
    const C=await IDB.get('kv','data:'+user.id);if(!C)throw e;
    R=C;setOffline(true,C.t);
  }
  const prevLogo=settings.logo_path;applyData(R);
  if(settings.logo_path){if(offline||settings.logo_path!==prevLogo||!logoUrl){const m=await signed([settings.logo_path]);logoUrl=m[settings.logo_path]||logoUrl}}else logoUrl='';
  loaded=true;
}
function setOffline(on,t){
  offline=on;cachedAt=t||null;document.querySelectorAll('.sync').forEach(d=>d.classList.toggle('off',on));let b=$('#offbar');
  if(!on){if(b)b.remove();document.body.classList.remove('isoff');return}
  if(!b){b=document.createElement('div');b.id='offbar';b.className='offbar';document.body.appendChild(b)}
  document.body.classList.add('isoff');
  b.innerHTML=`📴 <b>Offline</b> — showing your last update${t?` (${esc(new Date(t).toLocaleString('en-GB',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))})`:''}. Saving & AI need internet.`;
}
addEventListener('online',()=>{if(user&&offline){toast('Back online — updating…');refresh(true)}});
addEventListener('offline',()=>{if(user&&loaded&&!offline)setOffline(true,Date.now())});
/* remember photos you have opened, for offline viewing */
const imgSaving=new Set();
async function keepImg(path,url){
  if(!path||!url||imgSaving.has(path)||/\.(mp4|mov|webm|3gp|m4v|wav|mp3|m4a|pdf)$/i.test(path))return;imgSaving.add(path);
  try{if(await IDB.get('img',path))return;const r=await fetch(url);if(!r.ok)return;const b=await r.blob();if(b.size<8*1048576&&/^image\//.test(b.type))await IDB.set('img',path,b)}catch{}finally{imgSaving.delete(path)}
}
async function refresh(silent){
  try{const first=!loaded;await load();hideGate();render();if(first){takeShared();setTimeout(takeNativeShared,500)}}
  catch(e){if(!loaded)gate(isNetErr(e)||/offline/.test(e?.message||'')?'You are offline and nothing is saved on this device yet. Connect to the internet once, then it will work offline too.':'Couldn\'t load your register. '+errMsg(e)+' Reopen the app.');else if(!silent)toast(errMsg(e))}
}
async function upload(file){
  const path=`${user.id}/${uuid()}-${file.name.replace(/[^\w.\-]+/g,'_').slice(-80)}`;
  const {error}=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type||'application/octet-stream',upsert:false});
  if(error)throw error;return path;
}
async function removeFiles(paths){if(paths.length)try{await sb.storage.from(BUCKET).remove(paths)}catch{}}

/* ---------- views ---------- */
function brandHTML(){
  const name=settings.company||'Al Adeeb Building Contracting LLC';
  return`<div class="logo"><span class="tile"><img src="${esc(logoUrl||LOGO)}" alt="${esc(name)}"></span><span class="wm"><b>AL ADEEB</b><small>QS Register <i class="sync ${offline?'off':''}" title="${offline?'Offline':'Live, synced'}"></i></small></span></div>`;
}
function render(){
  $('#railBrand').innerHTML=brandHTML();$('#barBrand').innerHTML=brandHTML();
  document.querySelectorAll('.tabs [data-v]').forEach(b=>{if(b.dataset.v===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  const m=$('#main');
  m.innerHTML=view==='register'?registerView():view==='projects'?projectsView():view==='dpr'?dprView():view==='photos'?photosView():homeView();
  if(view==='photos'){fillThumbs();ppSelBar()}
  movePill();
  if(animateNext){animateNext=false;m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');
    let i=0;m.querySelectorAll('.top,.greet,h1,.eyebrow,.trend,.kpi,.card,.row,.stg,.filters,.search,.scroll,.empty,.proj>.card,.dprtoday').forEach(el=>{el.style.setProperty('--i',Math.min(i++,14))});
    if(!REDUCED)m.querySelectorAll('[data-count]').forEach(countUp)}
}
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;let animateNext=true;
function countUp(el){const end=Number(el.dataset.count)||0,fmt=el.dataset.fmt,t0=performance.now(),dur=900;const f=v=>fmt==='aed'?short(v):String(Math.round(v));
  const step=t=>{const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,3);el.textContent=f(end*e);if(k<1)requestAnimationFrame(step)};el.textContent=f(0);requestAnimationFrame(step)}
function movePill(){const nav=$('.tabs'),act=nav&&nav.querySelector('[data-v][aria-current]');let pill=$('#tabPill');if(!nav)return;
  if(!pill){pill=document.createElement('span');pill.id='tabPill';pill.className='tabpill';nav.appendChild(pill)}
  if(!act){pill.style.opacity=0;return}pill.style.opacity=1;
  const desk=innerWidth>=900;if(desk){pill.style.transform=`translateY(${act.offsetTop}px)`;pill.style.height=act.offsetHeight+'px';pill.style.width='';}else{pill.style.transform=`translateX(${act.offsetLeft+act.offsetWidth/2-20}px)`;pill.style.height='';pill.style.width=''}}
addEventListener('resize',()=>movePill());
addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>8),{passive:true});
function homeView(){
  const d=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
  const hi=`<div class="top" style="margin-bottom:6px"><p class="eyebrow" style="margin:0">${d}</p><button class="refresh" data-act="refresh">↻ Refresh</button></div>`;
  if(!docs.length&&!projects.length)return`${hi}<h1>Your QS register</h1>
   <div class="empty" style="margin-top:22px"><h2>Start your register</h2><p>Add a project, then log each payment application, tender document, measurement sheet or variation. Every time it moves, update its status and who has it now.</p>
   <div class="btns" style="justify-content:center"><button class="btn" data-act="proj-add">Add a project</button><button class="btn pri" data-act="add">Add a document</button></div></div>`;
  const open=docs.filter(x=>!isDone(x)),late=open.filter(isLate),soon=open.filter(isSoon);
  const pend=docs.filter(pendingPay),paid=docs.filter(x=>PAYCATS.has(x.category)&&x.status==='Paid');
  const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
  const byWith=WITH.map(w=>({w,n:open.filter(x=>(x.withp||'Me')===w).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  const max=Math.max(1,...byWith.map(x=>x.n));
  const attn=[...late,...soon.filter(x=>!late.includes(x))].slice(0,6);
  const recent=[...docs].sort((a,b)=>(b.updated||'').localeCompare(a.updated||'')).slice(0,5);
  const hr=+new Date().toLocaleString('en-GB',{hour:'2-digit',hour12:false,timeZone:'Asia/Dubai'}),greet=(hr<12?'Good morning':hr<17?'Good afternoon':'Good evening')+(settings.full_name?', '+esc(settings.full_name.split(' ')[0]):'');
  return`${hi}<p class="greet">${greet}</p><h1>Where everything is now</h1>${trendCard()}${dprTodayCard()}${tendersCard()}
  <div class="kpis">
   <button class="kpi" data-act="go" data-f="open"><b data-count="${open.length}">${open.length}</b><small>Open documents</small></button>
   <button class="kpi ${late.length?'alert':''}" data-act="go" data-f="late"><b data-count="${late.length}">${late.length}</b><small>Overdue · ${soon.length} due this week</small></button>
   <button class="kpi" data-act="go" data-f="pend"><b data-count="${sum(pend)}" data-fmt="aed">${short(sum(pend))}</b><small>Awaiting payment · ${pend.length}</small></button>
   <button class="kpi" data-act="go" data-f="paid"><b data-count="${sum(paid)}" data-fmt="aed">${short(sum(paid))}</b><small>Paid · ${paid.length}</small></button>
  </div>
  <div class="grid2">
   <section class="card"><h2>Currently with</h2>${byWith.length?`<div class="bars">${byWith.map(x=>`<button class="bar" data-act="with" data-w="${esc(x.w)}"><span class="lbl">${esc(x.w)}</span><i style="width:${x.n/max*100}%"></i><span class="n">${x.n}</span></button>`).join('')}</div>`:'<p class="mute">Nothing open. Everything is closed or paid.</p>'}</section>
   <section class="card"><h2>Needs attention</h2>${attn.length?`<div class="list">${attn.map(rowHTML).join('')}</div>`:'<p class="mute">Nothing overdue or due in the next 7 days.</p>'}</section>
  </div>
  <section style="margin-top:14px"><div class="top" style="margin-bottom:10px"><h2>Recently updated</h2><button class="link" data-act="nav" data-v="register">See full register</button></div><div class="list">${recent.map(rowHTML).join('')||'<p class="mute">No documents yet.</p>'}</div></section>`;
}
function tendersCard(){
  const t=projects.filter(p=>/pricing/i.test(p.phase)).sort((a,b)=>(a.tender_due||'9999').localeCompare(b.tender_due||'9999'));if(!t.length)return'';
  return`<button class="card dprtoday tcard" data-act="nav" data-v="projects"><span><b>Tenders in pricing · ${t.length}</b><span class="mute small">${t.slice(0,3).map(p=>`${esc(p.name)}${p.tender_due?` — ${(d=>d<0?'overdue':d===0?'due today':d+'d left')(daysTo(p.tender_due))}`:''}`).join(' · ')}</span></span><span class="stamp c-amber">Tender</span></button>`;
}
function trendCard(){
  const pts=[...dprs].filter(r=>!soleOngoing()||r.project===soleOngoing()).sort((a,b)=>a.date.localeCompare(b.date)).slice(-14).map(r=>({d:r.date,v:menCount(r)}));
  if(pts.length<2)return'';
  const W=300,H=64,mx=Math.max(...pts.map(p=>p.v),1),mn=Math.min(...pts.map(p=>p.v)),rg=Math.max(1,mx-mn),x=i=>i/(pts.length-1)*W,y=v=>H-6-((v-mn)/rg)*(H-14);
  const line=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(' '),last=pts[pts.length-1],prev=pts[pts.length-2],dv=last.v-prev.v;
  return`<button class="card trend" data-act="nav" data-v="dpr"><div class="th"><span class="small mute">Site manpower · last ${pts.length} reports</span><span class="tv"><b data-count="${last.v}">${last.v}</b><em class="${dv>=0?'up':'down'}">${dv>=0?'▲':'▼'} ${Math.abs(dv)}</em></span></div>
   <div class="sparkw"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="spark"><defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#e2b54c" stop-opacity=".45"/><stop offset="1" stop-color="#e2b54c" stop-opacity="0"/></linearGradient></defs><path d="${line} L${W} ${H} L0 ${H} Z" fill="url(#sg)"/><path d="${line}" class="sl" fill="none" stroke="#e2b54c" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><i class="sdot" style="top:${(y(last.v)/H*100).toFixed(1)}%"></i></div>
   <div class="tx"><span>${esc(fmtDate(pts[0].d))}</span><span>${esc(fmtDate(last.d))}</span></div></button>`;
}
function rowHTML(x){
  const p=projName(x.project);
  return`<button class="row" data-act="open" data-id="${esc(x.id)}">
   <span class="head">${stamp(x.status)}<span class="cat">${esc(x.category)}</span></span>
   <span class="t">${esc(x.title)}</span><span class="amt">${money(x.amount)}</span>
   <span class="m"><span>With: <b>${esc(x.withp||'Me')}</b></span>${x.ref?`<span>${esc(x.ref)}</span>`:''}${p?`<span>${esc(p)}</span>`:''}${x.due?`<span class="${isLate(x)?'late':''}">Due ${fmtDate(x.due)}${isLate(x)?' · overdue':''}</span>`:''}</span>
  </button>`;
}
function filtered(){
  const q=F.q.trim().toLowerCase();
  const a=docs.filter(x=>{
    if(F.cat!=='All'&&x.category!==F.cat)return false;
    if(F.proj&&x.project!==F.proj)return false;
    if(F.withp&&(x.withp||'Me')!==F.withp)return false;
    if(F.status==='_open'&&isDone(x))return false;
    if(F.status==='_late'&&!isLate(x))return false;
    if(F.status==='_pend'&&!pendingPay(x))return false;
    if(F.status&&!F.status.startsWith('_')&&x.status!==F.status)return false;
    if(q&&![x.title,x.ref,x.party,x.notes,x.category,projName(x.project)].join(' ').toLowerCase().includes(q))return false;
    return true});
  const s=F.sort;
  a.sort((x,y)=>s==='due'?(x.due||'9999').localeCompare(y.due||'9999'):s==='amount'?(Number(y.amount)||0)-(Number(x.amount)||0):(y.updated||'').localeCompare(x.updated||''));
  return a;
}
function registerView(){
  const a=filtered(),tot=a.reduce((s,x)=>s+(Number(x.amount)||0),0);
  const stOpts=[{v:'_open',l:'All open'},{v:'_late',l:'Overdue'},{v:'_pend',l:'Awaiting payment'},...STATUSES];
  return`<div class="top"><h1>Register</h1><button class="btn pri sm" data-act="add">+ Add document</button></div>
  <div class="search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="q" type="search" placeholder="Search title, ref no., company, notes" value="${esc(F.q)}"></div>
  <div class="scroll" style="margin-top:10px">${['All',...CATS].map(c=>`<button class="chip" data-act="cat" data-c="${esc(c)}" aria-pressed="${F.cat===c}">${esc(c)}</button>`).join('')}</div>
  <div class="filters">
   <select id="fProj" aria-label="Project">${opts(projects.map(p=>({v:p.id,l:p.name})),F.proj,'All projects')}</select>
   <select id="fStatus" aria-label="Status">${opts(stOpts,F.status,'Any status')}</select>
   <select id="fWith" aria-label="Currently with">${opts(WITH,F.withp,'With anyone')}</select>
   <select id="fSort" aria-label="Sort">${opts([{v:'updated',l:'Recently updated'},{v:'due',l:'Due date'},{v:'amount',l:'Amount (high first)'}],F.sort)}</select>
  </div>
  <p class="mute small regcount" style="margin:0 0 10px">${a.length} of ${docs.length} documents${tot?` · ${money(tot)}`:''}${(F.q||F.cat!=='All'||F.proj||F.status||F.withp)?` · <button class="link" data-act="clear">Clear filters</button>`:''}</p>
  <div class="list">${a.map(rowHTML).join('')||`<div class="empty"><p>${docs.length?'No documents match these filters.':'No documents yet. Add your first one.'}</p>${docs.length?'':'<button class="btn pri" data-act="add">Add a document</button>'}</div>`}</div>`;
}
function projectsView(){
  const sum=a=>a.reduce((s,x)=>s+(Number(x.amount)||0),0);
  const card=p=>{const ds=docs.filter(x=>x.project===p.id),T=isTender(p),dd=p.tender_due?daysTo(p.tender_due):null;return`<div class="card pc ${T?'tender':''}">
   <div class="pchead"><div><h3>${esc(p.name)}</h3><p class="mute small" style="margin:4px 0 0">${[p.code,p.client,p.consultant&&('Consultant: '+p.consultant)].filter(Boolean).map(esc).join(' · ')||'&nbsp;'}</p></div><span class="stamp ${p.phase==='Ongoing'?'c-green':T?'c-amber':p.phase==='Awarded'?'c-blue':'c-grey'}">${esc(p.phase)}</span></div>
   ${T?`<div class="tdue ${dd!=null&&dd<0?'late':dd!=null&&dd<=3?'soon':''}">${p.tender_due?`<b>${dd<0?`Overdue by ${-dd} day${dd===-1?'':'s'}`:dd===0?'Due today':`${dd} day${dd===1?'':'s'} left`}</b><span>Submission ${fmtDate(p.tender_due)}</span>`:'<span>No submission date set</span>'}</div>`
   :`<div class="nums"><span><b>${ds.filter(x=>!isDone(x)).length}</b>Open</span><span><b>${short(sum(ds.filter(pendingPay)))}</b>Awaiting</span><span><b>${short(sum(ds.filter(x=>PAYCATS.has(x.category)&&x.status==='Paid')))}</b>Paid</span></div>`}
   ${p.value!==''?`<p class="small mute" style="margin:0">${T?'Tender value':'Contract value'} ${money(p.value)}</p>`:''}
   <div class="btns"><button class="btn sm" data-act="proj-open" data-id="${esc(p.id)}">${T?'Tender documents':'Open documents'} (${ds.length})</button><button class="btn sm" data-act="proj-edit" data-id="${esc(p.id)}">Edit</button></div></div>`};
  const on=projects.filter(p=>!isTender(p)&&p.phase!=='Completed'),tn=projects.filter(isTender).sort((a,b)=>(a.tender_due||'9999').localeCompare(b.tender_due||'9999')),done=projects.filter(p=>p.phase==='Completed');
  const sec=(t,l,note)=>l.length?`<h2 class="psec">${t} <span class="mute">${l.length}</span></h2>${note?`<p class="small mute" style="margin:-4px 0 10px">${note}</p>`:''}<div class="proj">${l.map(card).join('')}</div>`:'';
  return`<div class="top"><h1>Projects</h1><button class="btn pri sm" data-act="proj-add">+ Add project</button></div>
  ${projects.length?sec('Ongoing projects',on,'Site work: DPR and progress photos')+sec('Tenders – pricing',tn,'Received from consultants for pricing')+sec('Completed',done)
  :`<div class="empty"><h2>No projects yet</h2><p>Add your ongoing projects and the tenders you are pricing.</p><button class="btn pri" data-act="proj-add">Add a project</button></div>`}`;
}

/* ---------- sheets ---------- */
let sheetT;function openSheet(html){clearTimeout(sheetT);$('#panel')?.classList.remove('aipanel');const sh=$('#sheet');const was=!sh.hidden&&!sh.classList.contains('closing');sh.classList.remove('closing');$('#panel').innerHTML=html;sh.hidden=false;if(!was){sh.classList.remove('opening');void sh.offsetWidth;sh.classList.add('opening')}document.body.style.overflow='hidden';$('#panel').scrollTop=0}
function closeSheet(){if(busy)return;$('#panel')?.classList.remove('aipanel');if(chatRec){chatRec.mr.onstop=null;try{chatRec.mr.stop()}catch{}chatRec.stream?.getTracks().forEach(t=>t.stop());chatRec=null}if(recState?.mr?.state==='recording'){recState.mr.onstop=null;recState.stream?.getTracks().forEach(t=>t.stop());try{recState.mr.stop()}catch{}clearInterval(recState.iv);recState=null}const sh=$('#sheet');if(sh.hidden)return;editingId=null;document.body.style.overflow='';if(REDUCED){sh.hidden=true;return}sh.classList.add('closing');clearTimeout(sheetT);sheetT=setTimeout(()=>{sh.hidden=true;sh.classList.remove('closing','opening');if(qQueue.length)setTimeout(quickSheet,150)},230)}
function detail(id){
  const x=docs.find(d=>d.id===id);if(!x)return closeSheet();
  const link=safeUrl(x.link);
  openSheet(`<div class="ph"><div><div class="cat">${esc(x.category)}${x.ref?' · '+esc(x.ref):''}</div><h2>${esc(x.title)}</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <div class="btns" style="align-items:center;margin-bottom:14px">${stamp(x.status)}<span>With <b>${esc(x.withp||'Me')}</b></span>${isLate(x)?'<span class="late">Overdue</span>':''}</div>
  <form class="upd" id="updForm"><b class="full">Update where it is now</b>
   <label class="small">Status<select name="status">${opts(STATUSES,x.status)}</select></label>
   <label class="small">Now with<select name="withp">${opts(WITH,x.withp||'Me')}</select></label>
   <input class="full" name="note" placeholder="Note (optional), e.g. sent to consultant by email" aria-label="Note">
   <button class="btn pri full" type="submit">Save update</button></form>
  <h3 class="sec">Details</h3>
  <dl class="facts">
   <dt>Project</dt><dd>${esc(projName(x.project))||'—'}</dd>
   <dt>Company</dt><dd>${esc(x.party)||'—'}</dd>
   <dt>Amount</dt><dd>${money(x.amount)||'—'}</dd>
   <dt>Submitted</dt><dd>${fmtDate(x.submitted)||'—'}</dd>
   <dt>Due</dt><dd class="${isLate(x)?'late':''}">${fmtDate(x.due)||'—'}</dd>
   ${link?`<dt>Link</dt><dd><button class="link" data-act="url" data-u="${esc(link)}">${esc(link)}</button></dd>`:''}
   ${x.notes?`<dt>Notes</dt><dd style="white-space:pre-wrap">${esc(x.notes)}</dd>`:''}
  </dl>
  <h3 class="sec">Files</h3>
  ${x.files.length?`<ul class="files">${x.files.map(f=>`<li><button class="link" data-act="file" data-p="${esc(f.path)}">${esc(f.name)}</button><span class="mute">${((f.size||0)/1048576).toFixed(1)} MB</span></li>`).join('')}</ul>`:'<p class="mute small">No files attached. Use Edit to add a PDF or photo.</p>'}
  <h3 class="sec">History</h3>
  <ol class="tl">${[...x.history].reverse().map(h=>`<li><b>${esc(h.status)}</b> · with ${esc(h.withp)}<br><span class="mute">${fmtTime(h.t)}${h.note?' — '+esc(h.note):''}</span></li>`).join('')}</ol>
  <div class="btns" style="margin-top:22px"><button class="btn" data-act="edit" data-id="${esc(x.id)}">Edit</button><button class="btn danger" data-act="del" data-id="${esc(x.id)}">Delete</button></div>
  <div id="delBox"></div>`);
  $('#updForm').onsubmit=async e=>{
    e.preventDefault();if(busy)return;
    const fd=new FormData(e.target),st=fd.get('status'),w=fd.get('withp'),note=fd.get('note').trim();
    if(st===x.status&&w===x.withp&&!note)return toast('Nothing changed');
    const now=new Date().toISOString();busy=true;
    const {error}=await sb.from('documents').update({status:st,with_party:w,updated_at:now,history:[...x.history,{t:now,status:st,withp:w,note}]}).eq('id',x.id);
    busy=false;if(error)return toast(errMsg(error));
    toast('Updated');closeSheet();refresh(true);
  };
}
function docForm(id,pre){
  const x=id?docs.find(d=>d.id===id):(pre||null);editingId=id||null;
  pendingFiles=[];keptFiles=[...(x?.files||[])];removedFiles=[];
  const v=k=>esc(x?.[k]??'');
  openSheet(`<div class="ph"><h2>${id?'Edit document':(pre?'Add document (prepared by AI)':'Add document')}</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <form class="form" id="docForm" novalidate>
   <label>Type<select name="category">${opts(CATS,x?.category||(F.cat!=='All'&&F.cat)||'Payment / IPA')}</select></label>
   <label>Project<select name="project">${opts(projects.map(p=>({v:p.id,l:p.name})),x?.project||F.proj||'','No project')}</select></label>
   <label class="full">Title <span class="req">*</span><input name="title" required value="${v('title')}" placeholder="e.g. IPA No. 07 – October 2026"></label>
   <label>Reference no.<input name="ref" value="${v('ref')}" placeholder="e.g. IPA-07 / VO-012"></label>
   <label>Company / party<input name="party" value="${v('party')}" placeholder="Client, consultant or subcontractor"></label>
   <label>Amount (AED)<input name="amount" type="number" inputmode="decimal" step="0.01" value="${v('amount')}"></label>
   <label>Status<select name="status">${opts(STATUSES,x?.status||'Draft')}</select></label>
   <label>Submitted on<input name="submitted" type="date" value="${v('submitted')}"></label>
   <label>Due / follow-up<input name="due" type="date" value="${v('due')}"></label>
   <label class="full">Currently with<select name="withp">${opts(WITH,x?.withp||'Me')}</select></label>
   <label class="full">Link (OneDrive, Google Drive, email)<input name="link" type="url" value="${v('link')}" placeholder="https://…"></label>
   <label class="full">Notes<textarea name="notes">${v('notes')}</textarea></label>
   <div class="full"><b class="small">Files (PDF, photos, Excel, Word — up to 20 MB each)</b><ul class="files" id="fileList" style="margin:6px 0"></ul>
    <label class="btn sm" style="width:max-content">Attach files<input id="fileIn" type="file" multiple hidden></label></div>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit" id="saveBtn">${id?'Save changes':'Add to register'}</button><button class="btn" type="button" data-act="close">Cancel</button></div>
  </form>`);
  drawFiles();
  $('#fileIn').onchange=e=>{for(const f of e.target.files){if(f.size>20*1048576){toast(f.name+' is over 20 MB');continue}pendingFiles.push(f)}e.target.value='';drawFiles()};
  $('#docForm').onsubmit=saveDoc;
}
function drawFiles(){
  const l=$('#fileList');if(!l)return;
  l.innerHTML=keptFiles.map((f,i)=>`<li><span>${esc(f.name)}</span><button type="button" class="link" data-act="rmkept" data-i="${i}">Remove</button></li>`).join('')+
   pendingFiles.map((f,i)=>`<li><span>${esc(f.name)} <span class="mute">(new)</span></span><button type="button" class="link" data-act="rmnew" data-i="${i}">Remove</button></li>`).join('');
}
async function saveDoc(e){
  e.preventDefault();if(busy)return;
  const fd=new FormData(e.target),g=k=>(fd.get(k)||'').toString().trim(),msg=$('#formMsg');
  if(!g('title')){msg.textContent='Please give the document a title.';return}
  if(g('link')&&!safeUrl(g('link'))){msg.textContent='The link must start with https://';return}
  const btn=$('#saveBtn');busy=true;btn.disabled=true;msg.textContent='';
  const files=[...keptFiles],uploaded=[];
  try{
    for(let i=0;i<pendingFiles.length;i++){
      const f=pendingFiles[i];btn.textContent=`Uploading ${i+1} of ${pendingFiles.length}…`;
      try{const path=await upload(f);uploaded.push(path);files.push({path,name:f.name,size:f.size})}
      catch(err){err.upload=f.name;throw err}
    }
    btn.textContent='Saving…';
    const old=editingId?docs.find(d=>d.id===editingId):null,now=new Date().toISOString();
    const row={project_id:g('project')||null,category:g('category'),title:g('title'),ref:g('ref'),party:g('party'),
      amount:g('amount')===''?null:Number(g('amount')),status:g('status'),with_party:g('withp'),submitted:g('submitted')||null,due:g('due')||null,
      link:g('link'),notes:g('notes'),files,updated_at:now,history:[...(old?.history||[])]};
    if(!old)row.history.push({t:now,status:row.status,withp:row.with_party,note:'Added to register'});
    else if(old.status!==row.status||old.withp!==row.with_party)row.history.push({t:now,status:row.status,withp:row.with_party,note:'Edited'});
    const {error}=old?await sb.from('documents').update(row).eq('id',old.id):await sb.from('documents').insert(row);
    if(error)throw error;
    await removeFiles(removedFiles.map(f=>f.path));
    busy=false;closeSheet();toast(old?'Saved':'Added to register');refresh(true);
  }catch(err){
    busy=false;btn.disabled=false;btn.textContent=editingId?'Save changes':'Add to register';
    if(!err.upload)await removeFiles(uploaded);
    msg.textContent=err.upload?`Couldn't upload ${err.upload}: ${err.message||'please try again'}`:errMsg(err);
  }
}
function projForm(id){
  const p=id?projects.find(x=>x.id===id):null,v=k=>esc(p?.[k]??''),n=p?docs.filter(d=>d.project===p.id).length:0;
  openSheet(`<div class="ph"><h2>${p?'Edit project':'Add project'}</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <form class="form" id="projForm" novalidate>
   <label class="full">Project name <span class="req">*</span><input name="name" required value="${v('name')}" placeholder="e.g. G+4P+15 Residential, Al Mamzar"></label>
   <label>Project code<input name="code" value="${v('code')}"></label>
   <label>Client<input name="client" value="${v('client')}"></label>
   <label class="full">Status<select name="phase" id="phaseSel">${opts(PHASES,p?.phase||'Ongoing')}</select></label>
   <label>Consultant<input name="consultant" value="${v('consultant')}" placeholder="e.g. Pro Line Engineering Consultants"></label>
   <label id="dueWrap">Tender submission date<input name="tender_due" type="date" value="${v('tender_due')}"></label>
   <label class="full"><span id="valLbl">Contract value (AED)</span><input name="value" type="number" inputmode="decimal" step="0.01" value="${v('value')}"></label>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit">${p?'Save':'Add project'}</button><button class="btn" type="button" data-act="close">Cancel</button>
   ${p?(n?`<span class="small mute" style="align-self:center">Has ${n} documents, so it can't be deleted.</span>`:`<button class="btn danger" type="button" data-act="proj-del" data-id="${esc(p.id)}">Delete</button>`):''}</div>
  </form>`);
  const ph=()=>{const T=/tender|not awarded/i.test($('#phaseSel').value);$('#dueWrap').hidden=!T;$('#valLbl').textContent=T?'Estimated / tender value (AED)':'Contract value (AED)'};$('#phaseSel').onchange=ph;ph();
  $('#projForm').onsubmit=async e=>{
    e.preventDefault();if(busy)return;const fd=new FormData(e.target),g=k=>(fd.get(k)||'').toString().trim();
    if(!g('name')){$('#formMsg').textContent='Please enter a project name.';return}
    const row={name:g('name'),code:g('code'),client:g('client'),value:g('value')===''?null:Number(g('value')),phase:g('phase'),consultant:g('consultant'),tender_due:g('tender_due')||null,updated_at:new Date().toISOString()};
    busy=true;const {error}=p?await sb.from('projects').update(row).eq('id',p.id):await sb.from('projects').insert(row);busy=false;
    if(error){$('#formMsg').textContent=/phase|consultant|tender_due/i.test(error.message||'')?'Run the project-status setup script in Supabase first.':errMsg(error);return}
    closeSheet();toast(p?'Project saved':'Project added');refresh(true);
  };
}
function settingsForm(){
  openSheet(`<div class="ph"><h2>Settings</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <form class="form" id="setForm" novalidate>
   <div class="full"><b class="small">Logged in as</b><p style="margin:4px 0 0;font-size:18px;font-weight:700">${esc(username())}</p></div>
   <div class="full"><b class="small">Company logo</b>
    <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:8px">
     <div style="background:var(--navy);padding:12px;border-radius:14px">${brandHTML()}</div>
     <label class="btn sm">${settings.logo_path?'Change logo':'Upload a sharper logo'}<input id="logoIn" type="file" accept="image/*" hidden></label>
     ${settings.logo_path?'<button type="button" class="btn sm danger" data-act="logo-rm">Use default</button>':''}
    </div></div>
   <label>Your full name (for emails)<input name="full_name" value="${esc(settings.full_name||'')}" placeholder="e.g. Asjath Ahamed"></label>
   <label>Job title<input name="job_title" value="${esc(settings.job_title||'Quantity Surveyor')}"></label>
   <label class="full">Phone (for email signature)<input name="phone" type="tel" value="${esc(settings.phone||'')}" placeholder="+971 …"></label>
   ${window.Capacitor||!/Windows/i.test(navigator.userAgent)?'':`<div class="full winbox"><b class="small">🖱️ Windows right-click menu</b><p class="small mute" style="margin:4px 0 8px">Add “Upload to ADCC QS Register” when you right-click a file. 1) Install this app (Install icon in the address bar). 2) Download, unzip, and double-click <b>1-ADD-right-click-menu</b>.</p><a class="btn sm" href="ADCC-right-click-menu.zip" download>⬇️ Download setup</a></div>`}
   <div class="full"><b class="small">Appearance</b><div class="seg" style="margin:6px 0 0"><button type="button" data-act="theme" data-t="dark" aria-pressed="${document.documentElement.dataset.theme==='dark'}">🌙 Dark (navy & gold)</button><button type="button" data-act="theme" data-t="light" aria-pressed="${document.documentElement.dataset.theme==='light'}">☀️ Light</button></div></div>
   <label class="full">Company name<input name="company" value="${esc(settings.company||'Al Adeeb Building Contracting LLC')}"></label>
   <label class="full">New password (leave empty to keep)<input name="pw" type="password" autocomplete="new-password"></label>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit">Save</button><button class="btn danger" type="button" data-act="logout">Log out</button></div>
  </form>`);
  $('#logoIn').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;const msg=$('#formMsg');
    if(f.size>2*1048576){msg.textContent='Logo must be under 2 MB.';return}
    try{busy=true;toast('Uploading logo…');const path=await upload(f),old=settings.logo_path;
      const {error}=await sb.from('settings').upsert({user_id:user.id,company:settings.company||null,logo_path:path});if(error)throw error;
      if(old)await removeFiles([old]);busy=false;await refresh(true);toast('Logo saved');settingsForm()}
    catch(err){busy=false;msg.textContent=errMsg(err)}
  };
  $('#setForm').onsubmit=async e=>{
    e.preventDefault();if(busy)return;const fd=new FormData(e.target),c=fd.get('company').toString().trim(),pw=fd.get('pw').toString();
    const msg=$('#formMsg');
    if(pw&&pw.length<6){msg.textContent='Password must be at least 6 characters.';return}
    busy=true;
    let {error}=await sb.from('settings').upsert({user_id:user.id,company:c,logo_path:settings.logo_path||null,full_name:fd.get('full_name').toString().trim(),job_title:fd.get('job_title').toString().trim(),phone:fd.get('phone').toString().trim()});
    if(error&&/column/i.test(error.message||'')){msg.textContent='Run the AI setup script in Supabase to save name and phone.';busy=false;return}
    let pe=null;if(!error&&pw)({error:pe}=await sb.auth.updateUser({password:pw}));
    busy=false;
    if(error||pe){msg.textContent=errMsg(error||pe);return}
    closeSheet();toast(pw?'Saved. Password changed.':'Saved');refresh(true);
  };
}

/* ---------- DPR (daily progress report) — ADCC format ---------- */
const WEATHER=['Sunny','Cloudy','Rainy','Windy','Dusty'];
const UNITS=['m²','m³','m','nos','kg','ton','LS','bags','trips'];
const DEF={
  staff:['Project Manager','Project Engineer','Site Engineer','Chemical Engineer','Quantity Surveyor','Mechanical & AC Engineer - MEP','Electrical Engineer - MEP','F.F & F.A Engineer - MEP','Document Controller','Surveyor','Safety Officer','Electrical & Plumbing Foreman - MEP','Safety Assistant','Surveyor Assist.','Office Boy'],
  labour:['Storekeeper + Assist. (Civil & MEP)','Carpenter & Foreman','Steel Fixer','Mason','Helper','Painter & Paint Foreman','Electrician - MEP','Plumber - MEP','A/C Technician - MEP','Chargehand','Waterproofing + Foreman','JCB Operator','Aluminum Works','General Foreman','Steel Foreman'],
  subs:['Block Works','Steel Fixer','RFI Waterproofing','Dwex Dewatering','PT Foreman','PT Helpers','Helpers'],
  others:['Al Bayan MEP Sub-Contractor','JCB Operator','Shovel Operator','Bobcat Operator','Crane Operator'],
  equipment:['Tower Crane','3 Ton Pickup','Bar Bending Machine','Dewatering Pump','Bar Cutting Machine','Excavator','Mobile Crane','Compressor','Generator 60 kVA','Bobcat','Thread Machine (Coupler)','Press Machine (Coupler)','Diesel Tank','JCB']
};
const QLISTS=[['staff','Manpower on site: staff / designation','Total staff'],['labour','Labour / tradesmen','Total labour'],['subs','Sub-contractors on site','Total'],['others','Other sub-contractors / operators','Total'],['equipment','Plant & equipment','Total equipment']];
const num=v=>Number(v)||0;
const sumQ=a=>(a||[]).reduce((s,x)=>s+num(x.qty),0);
function normDpr(r){
  const d=r.details&&r.details.v===2?r.details:null;
  if(d)return{...d,photos:r.photos||[]};
  return{v:2,ref_no:'',location:'',employer:'',consultant:'',contractor:'',weather:{cond:r.weather||'',min:'',max:''},
    staff:[],labour:(r.manpower||[]).map(m=>({name:m.trade,qty:m.count})),subs:[],others:[],
    equipment:r.equipment?[{name:r.equipment,qty:''}]:[],materials:[],
    tasks:(r.work||[]).map(w=>({description:[w.activity,w.location].filter(Boolean).join(' – '),qty:[w.qty,w.unit].filter(x=>x!==''&&x!=null).join(' ')})),
    remarks:r.remarks||'',submitted_by:'',reviewed_by:'',photos:r.photos||[]};
}
const totals=d=>{const st=sumQ(d.staff),lb=sumQ(d.labour),sb=sumQ(d.subs)+sumQ(d.others);return{st,lb,sb,eq:sumQ(d.equipment),all:st+lb+sb}};
const menCount=r=>totals(normDpr(r)).all;
const lastDpr=proj=>[...dprs].filter(r=>!proj||r.project===proj).sort((x,y)=>(y.date||'').localeCompare(x.date||''))[0]||[...dprs].sort((x,y)=>(y.date||'').localeCompare(x.date||''))[0];
const nextRef=ref=>ref?ref.replace(/(\d+)(?!.*\d)/,n=>String(+n+1)):'';
function dprTodayCard(){
  if(dprMissing)return'';
  const t=dprs.filter(r=>r.date===today());
  return`<button class="card dprtoday" data-act="${t.length?'dpr-open':'dpr-quick'}" data-id="${t.length?esc(t[0].id):''}"><span><b>Today's DPR</b><span class="mute small">${t.length?`Done · ${t.reduce((s,r)=>s+menCount(r),0)} total manpower`:'Not filled yet. Tap: give manpower & photos, AI writes it.'}</span></span><span class="stamp ${t.length?'c-green':'c-amber'}">${t.length?'Filled':'Pending'}</span></button>`;
}
function dprView(){
  if(dprMissing)return`<div class="top"><h1>Daily progress</h1></div><div class="empty"><h2>One-time setup needed</h2><p>Run the DPR setup script in the Supabase SQL Editor, then tap Refresh.</p><button class="btn pri" data-act="refresh">↻ Refresh</button></div>`;
  const list=dprs.filter(r=>!F2.proj||r.project===F2.proj);
  const W=F2.mode==='weekly';
  return`<div class="top"><h1>${W?'Weekly reports':'Daily progress'}</h1>${W?'<button class="btn pri sm" data-act="wk-new">+ New weekly report</button>':'<div class="btns"><button class="btn sm" data-act="dpr-new">+ Blank DPR</button><button class="btn pri sm" data-act="dpr-quick">⚡ Quick DPR</button></div>'}</div>
  <div class="seg"><button data-act="dmode" data-m="daily" aria-pressed="${!W}">Daily (DPR)</button><button data-act="dmode" data-m="weekly" aria-pressed="${W}">Weekly report</button></div>
  <div class="filters" style="grid-template-columns:minmax(0,1fr)"><select id="fDprProj" aria-label="Project">${opts(projOpts(F2.proj),F2.proj,'All ongoing projects')}</select></div>
  ${W?weeklyListHTML():`<div class="list">${list.map(r=>{const d=normDpr(r),t=totals(d),p=projName(r.project);return`<button class="row" data-act="dpr-open" data-id="${esc(r.id)}">
    <span class="head"><span class="stamp c-blue">${esc(fmtDate(r.date))}</span>${d.ref_no?`<span class="cat">${esc(d.ref_no)}</span>`:''}${p?`<span class="cat">${esc(p)}</span>`:''}</span>
    <span class="t">${d.tasks.length?esc(d.tasks.slice(0,2).map(x=>x.description).join(', '))+(d.tasks.length>2?` +${d.tasks.length-2} more`:''):'No tasks recorded'}</span><span class="amt">${t.all} men</span>
    <span class="m"><span>Staff ${t.st}</span><span>Labour ${t.lb}</span><span>Sub-con ${t.sb}</span><span>Equip ${t.eq}</span>${r.photos.length?`<span>🖼 ${r.photos.length} photos</span>`:''}${(d.files||[]).length?'<span>📄 original file</span>':''}</span></button>`}).join('')||`<div class="empty"><p>No daily reports yet. Give the manpower, works and photos, and AI writes it in your format.</p><button class="btn pri" data-act="dpr-quick">⚡ Quick DPR</button></div>`}</div>`}`;
}
function dprDetail(id,kind){
  const W=kind==='week',w0=W?weeklies.find(x=>x.id===id):null,r=W?(w0&&{id:w0.id,project:w0.project,date:w0.week_end,photos:normWk(w0).photos}):dprs.find(x=>x.id===id);if(!r)return closeSheet();
  const d=W?normWk(w0):normDpr(r),t=totals(d),P=projName(r.project),A=W?'wk':'dpr';
  const qt=(rows,h)=>`<table class="rt"><thead><tr><th>No.</th><th>${esc(h)}</th><th class="num">Qty</th></tr></thead><tbody>${rows.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.name)}</td><td class="num">${num(x.qty)||''}</td></tr>`).join('')}</tbody></table>`;
  const tot=(l,v)=>`<div class="rtot"><span>${esc(l)}</span><b>${v}</b></div>`;
  openSheet(`<div class="ph noprint"><div><div class="cat">${W?'Weekly':'Daily'} progress report</div><h2>${W?esc(fmtDate(w0.week_start))+' – ':''}${esc(fmtDate(r.date))}</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <div class="btns noprint" style="margin-bottom:12px">${W?'':`<button class="btn sm pri" data-act="dpr-xlsx" data-id="${esc(r.id)}">⬇️ Excel (ADCC format)</button>`}<button class="btn sm" data-act="${A}-edit" data-id="${esc(r.id)}">Edit</button>${window.Capacitor?'':'<button class="btn sm" data-act="dpr-print">🖨 Print / Save PDF</button>'}${W?`<button class="btn sm" data-act="wk-email" data-id="${esc(r.id)}">✉️ Email to senior (AI)</button>`:''}<button class="btn sm danger" data-act="${A}-del" data-id="${esc(r.id)}">Delete</button></div><div id="delBox" class="noprint"></div>
  ${(d.files||[]).length||r.photos.length?`<div class="dprlinks noprint">${(d.files||[]).map(f=>`<button class="btn sm" data-act="file" data-p="${esc(f.path)}">📄 Open original ${W?'report':'DPR'}: ${esc(f.name)}</button>`).join('')}${r.photos.length?`<button class="btn sm" data-act="lb" data-list="${A}:${esc(r.id)}" data-i="0">🖼 View ${r.photos.length} progress photos</button>`:''}</div>`:''}
  <div class="rep" id="rep">
   <div class="rhead"><span class="rlogo"><img src="${esc(logoUrl||LOGO)}" alt="ADCC"></span><div><div class="rtitle">${W?'WEEKLY':'DAILY'} PROGRESS REPORT</div><div class="rsub">${esc(d.location||P||'')}</div></div></div>
   <div class="rinfo"><div><small>Employer</small><b>${esc(d.employer||'—')}</b></div><div><small>Consultant</small><b>${esc(d.consultant||'—')}</b></div><div><small>Contractor</small><b>${esc(d.contractor||'—')}</b></div><div><small>Ref. no.</small><b>${esc(d.ref_no||'—')}</b></div><div><small>Date</small><b>${esc(fmtDate(r.date))}</b></div></div>
   <div class="rgrid">
    <section><h4>${W?'Weekly manpower on site':'Manpower on site'}</h4><div class="r2">${qt(d.staff,'Staff / designation')}${qt(d.labour,'Labour / tradesmen')}</div><div class="r2">${tot('Total staff',t.st)}${tot('Total labour',t.lb)}</div></section>
    <section><h4>Weather & materials delivered${W?' this week':''}</h4><div class="rweather">${WEATHER.map(w=>`<span class="${d.weather?.cond===w?'on':''}">${d.weather?.cond===w?'☑':'☐'} ${w}</span>`).join('')}<span>Min ${esc(d.weather?.min||'–')}°C</span><span>Max ${esc(d.weather?.max||'–')}°C</span></div>
     <table class="rt"><thead><tr><th>No.</th><th>Material</th><th class="num">Qty</th><th>Unit</th></tr></thead><tbody>${(d.materials.length?d.materials:[{}]).map((m,i)=>`<tr><td>${i+1}</td><td>${esc(m.material||'')}</td><td class="num">${esc(m.qty??'')}</td><td>${esc(m.unit||'')}</td></tr>`).join('')}</tbody></table>
     <h4 style="margin-top:12px">Plant & equipment</h4>${qt(d.equipment,'Equipment')}${tot('Total equipment',t.eq)}</section>
    <section><h4>Sub-contractors on site</h4><div class="r2">${qt(d.subs,'Sub-contractor')}${qt(d.others,'Other sub-contractors')}</div><div class="r2">${tot('Total',sumQ(d.subs))}${tot('Total',sumQ(d.others))}</div></section>
    <section><h4>${W?'Description of works this week':'Description of today\'s task'}</h4><table class="rt"><thead><tr><th>No.</th><th>Work description</th><th class="num">Qty</th></tr></thead><tbody>${d.tasks.map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.description)}</td><td class="num">${esc(x.qty??'')}</td></tr>`).join('')}</tbody></table>
     <div class="rtot big"><span>Total manpower on site ${W?'this week':'today'} (Staff + Labour + Sub-contractors)</span><b>${t.all}</b></div>
     ${d.remarks?`<h4 style="margin-top:12px">Remarks / delays</h4><p style="white-space:pre-wrap;margin:0">${esc(d.remarks)}</p>`:''}</section>
   </div>
   <div class="rsign"><div><small>Submitted by — Contractor</small><b>${esc(d.submitted_by||'')}</b></div><div><small>Reviewed by</small><b>${esc(d.reviewed_by||'')}</b></div></div>
   ${r.photos.length?`<h4 class="rph">${W?`Site progress photographs (${esc(rangeText(w0.week_start,w0.week_end))})`:'Site photographs'}</h4><div class="pgrid rpg" id="pgrid">${r.photos.map((f,j)=>`<figure class="rpf">${thumb(f,A+':'+r.id,j)}${f.caption?`<figcaption>${esc(f.caption)}</figcaption>`:''}</figure>`).join('')}</div>`:''}
  </div>`);
  fillThumbs($('#panel'));
}
const qrow=(x,list)=>`<div class="qrow"><input data-k="name" value="${esc(x.name||'')}" placeholder="${list==='equipment'?'Equipment':'Name'}"><input data-k="qty" type="number" inputmode="numeric" min="0" step="any" value="${esc(x.qty??'')}" placeholder="0"><button type="button" class="x sm" data-act="dpr-rmrow" aria-label="Remove">×</button></div>`;
const mrow=m=>`<div class="mrow3"><input data-k="material" value="${esc(m.material||'')}" placeholder="Material"><input data-k="qty" type="number" inputmode="decimal" step="any" value="${esc(m.qty??'')}" placeholder="Qty"><input data-k="unit" list="unitList" value="${esc(m.unit||'')}" placeholder="Unit"><button type="button" class="x sm" data-act="dpr-rmrow" aria-label="Remove">×</button></div>`;
const trow=x=>`<div class="trow"><input data-k="description" value="${esc(x.description||'')}" placeholder="e.g. Steel reinforcement (columns & tie beam)"><input data-k="qty" value="${esc(x.qty??'')}" placeholder="Qty"><button type="button" class="x sm" data-act="dpr-rmrow" aria-label="Remove">×</button></div>`;
function blankDpr(proj,kind){
  const LW=kind==='week'?weeklies.filter(x=>!proj||x.project===proj).sort((a,b)=>b.week_end.localeCompare(a.week_end))[0]:null,L=LW?null:lastDpr(proj),p=LW?normWk(LW):L?normDpr(L):null,me=[settings.full_name,settings.job_title].filter(Boolean);
  const names=k=>(p&&p[k].length?p[k]:DEF[k].map(n=>({name:n}))).map(x=>({name:x.name,qty:''}));
  return{v:2,ref_no:p?nextRef(p.ref_no):'',location:p?.location||'',employer:p?.employer||'',consultant:p?.consultant||'',contractor:p?.contractor||'ADCC',weather:{cond:'Sunny',min:'',max:''},
    staff:names('staff'),labour:names('labour'),subs:names('subs'),others:names('others'),equipment:names('equipment'),materials:[],tasks:[],remarks:'',
    submitted_by:p?.submitted_by||(me.length?`${me[0].toUpperCase()}${me[1]?' ('+me[1].toUpperCase()+')':''}`:''),reviewed_by:p?.reviewed_by||'',photos:[]};
}
function dprForm(id,pre,kind){
  FK=kind||pre?._kind||'dpr';const W=FK==='week';
  const w0=W&&id?weeklies.find(x=>x.id===id):null,r=W?(w0&&{id:w0.id,project:w0.project,date:w0.week_end,photos:normWk(w0).photos}):(id?dprs.find(x=>x.id===id):null);editingDpr=id||null;
  const proj0=r?.project||pre?.project||F2.proj||soleOngoing();
  const d=W?(w0?normWk(w0):(pre||blankDpr(proj0,'week'))):(r?normDpr(r):(pre||blankDpr(F2.proj)));
  const [lw0,lw1]=wkDefault(),wfrom=w0?.week_start||pre?.week_from||lw0,wto=w0?.week_end||pre?.week_to||lw1;
  const date=r?.date||pre?.date||today(),proj=proj0;
  if(!pre||!pre._keepPhotos){dprPhotosNew=[];dprPhotosKept=(r?.photos||[]).map(p=>({...p}));dprPhotosRemoved=[];dprSrcNew=[];dprSrcKept=[...(d.files||[])]}
  const sec=([k,title,totLabel])=>`<fieldset class="dsec"><legend>${esc(title)}<span class="tot" data-tot="${k}"></span></legend><div class="qlist" data-list="${k}">${(d[k]||[]).map(x=>qrow(x,k)).join('')}</div><button type="button" class="btn sm" data-act="dpr-add" data-l="${k}">+ Add</button></fieldset>`;
  openSheet(`<div class="ph"><h2>${W?(id?'Edit weekly report':(pre&&!pre._blank?'New weekly report (filled)':'New weekly report')):(id?'Edit DPR':(pre&&!pre._blank?'New DPR (filled by AI)':'New daily progress report'))}</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <div class="aifill"><div><b>✨ Fill from a ${W?'weekly report':'DPR'} file</b><div class="small mute">Upload a ${W?'weekly report':'DPR'} PDF or photo. AI reads every count (staff, labour, sub-contractors, equipment, works) and takes out the site photos.</div></div><label class="btn sm pri">Upload PDF / photo<input id="dprAiIn" type="file" accept="application/pdf,image/*" multiple hidden></label></div>
  ${W?`<div class="aifill alt"><div><b>📋 Fill from this week's DPRs</b><div class="small mute">Uses your saved DPRs between the dates below: highest count per row, all works, materials, and the DPR photos.</div></div><button type="button" class="btn sm" data-act="wk-fromdpr">Fill from DPRs</button></div>`:''}
  <form class="form" id="dprForm" novalidate>
   <datalist id="unitList">${UNITS.map(t=>`<option value="${esc(t)}">`).join('')}</datalist>
   ${W?`<label>Week from<input name="wfrom" type="date" value="${esc(wfrom)}"></label><label>Week to (report date)<input name="date" type="date" value="${esc(wto)}"></label>`:`<label>Date<input name="date" type="date" value="${esc(date)}" required></label>`}
   <label>Ref. no.<input name="ref_no" value="${esc(d.ref_no||'')}" placeholder="e.g. ADCC-AB-1"></label>
   <label class="full">Project<select name="project">${opts(projOpts(proj),proj,'No project')}</select></label>
   <label class="full">Plot no. / location<input name="location" value="${esc(d.location||'')}" placeholder="e.g. Plot No. 1340486 • Al Mamzar, Dubai"></label>
   <label class="full">Employer<input name="employer" value="${esc(d.employer||'')}"></label>
   <label>Consultant<input name="consultant" value="${esc(d.consultant||'')}"></label>
   <label>Contractor<input name="contractor" value="${esc(d.contractor||'')}"></label>
   <fieldset class="dsec full"><legend>Weather${W?' conditions this week':''}</legend><div class="chips">${WEATHER.map(w=>`<label class="chipr"><input type="radio" name="wcond" value="${w}"${d.weather?.cond===w?' checked':''}><span>${w}</span></label>`).join('')}</div>
    <div class="r2f"><label>Min temp °C<input name="wmin" type="number" inputmode="decimal" value="${esc(d.weather?.min??'')}"></label><label>Max temp °C<input name="wmax" type="number" inputmode="decimal" value="${esc(d.weather?.max??'')}"></label></div></fieldset>
   <div class="full">${QLISTS.slice(0,2).map(sec).join('')}</div>
   <div class="full">${QLISTS.slice(2,4).map(sec).join('')}</div>
   <div class="full">${sec(QLISTS[4])}</div>
   <fieldset class="dsec full"><legend>Materials delivered ${W?'this week':'today'}</legend><div class="qlist" data-list="materials">${(d.materials||[]).map(mrow).join('')}</div><button type="button" class="btn sm" data-act="dpr-add" data-l="materials">+ Add material</button></fieldset>
   <fieldset class="dsec full"><legend>${W?'Description of works this week':'Description of today\'s task'}</legend><div class="qlist" data-list="tasks">${(d.tasks.length?d.tasks:[{}]).map(trow).join('')}</div><button type="button" class="btn sm" data-act="dpr-add" data-l="tasks">+ Add task</button></fieldset>
   <div class="full grand" id="grand"></div>
   <label class="full">Remarks / delays / issues<textarea name="remarks" style="min-height:60px">${esc(d.remarks||'')}</textarea></label>
   <label>Submitted by<input name="submitted_by" value="${esc(d.submitted_by||'')}" placeholder="Name (designation)"></label>
   <label>Reviewed by<input name="reviewed_by" value="${esc(d.reviewed_by||'')}" placeholder="Name (designation)"></label>
   <div class="full" id="srcWrap"></div>
   <div class="full"><b class="small">Site photographs</b><ul class="files" id="photoList" style="margin:6px 0"></ul>
    <div class="btns"><label class="btn sm">📷 Take photo<input id="photoCam" type="file" accept="image/*" capture="environment" hidden></label><label class="btn sm">Add photos<input id="photoIn" type="file" accept="image/*" multiple hidden></label>${!W&&!id&&dprs.length?'<button type="button" class="btn sm" data-act="dpr-copyman">Copy numbers from last DPR</button>':''}</div></div>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit" id="saveBtn">${W?(id?'Save changes':'Save weekly report'):'💾 Save & get Excel (ADCC format)'}</button><button class="btn" type="button" data-act="close">Cancel</button></div>
  </form>`);
  drawPhotos();menTotal();
  const addP=e=>{for(const f of e.target.files){if(f.size>25*1048576){toast(f.name+' is too large');continue}dprPhotosNew.push(f)}e.target.value='';drawPhotos()};
  $('#photoIn').onchange=addP;$('#photoCam').onchange=addP;
  $('#dprAiIn').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)aiFillDpr(fs)};
  $('#dprForm').oninput=e=>{if(e.target.dataset.k==='qty')menTotal()};
  $('#dprForm').onsubmit=saveDpr;
}
const readList=k=>[...document.querySelectorAll(`[data-list="${k}"]>div`)].map(row=>{const o={};row.querySelectorAll('[data-k]').forEach(i=>{const v=i.value.trim();o[i.dataset.k]=(i.dataset.k==='qty'&&i.type==='number')?(v===''?'':Number(v)):v});return o});
function formDpr(){
  const f=$('#dprForm'),g=k=>(f.elements[k]?.value||'').trim();
  const keep=a=>a.filter(x=>Object.values(x).some(v=>v!==''&&v!=null));
  return{v:2,ref_no:g('ref_no'),location:g('location'),employer:g('employer'),consultant:g('consultant'),contractor:g('contractor'),
    weather:{cond:(f.querySelector('[name=wcond]:checked')||{}).value||'',min:g('wmin'),max:g('wmax')},
    staff:keep(readList('staff')).filter(x=>x.name),labour:keep(readList('labour')).filter(x=>x.name),subs:keep(readList('subs')).filter(x=>x.name),others:keep(readList('others')).filter(x=>x.name),equipment:keep(readList('equipment')).filter(x=>x.name),
    materials:keep(readList('materials')),tasks:keep(readList('tasks')),remarks:g('remarks'),submitted_by:g('submitted_by'),reviewed_by:g('reviewed_by')};
}
function menTotal(){
  if(!$('#dprForm'))return;const s=k=>readList(k).reduce((a,x)=>a+num(x.qty),0);
  const st=s('staff'),lb=s('labour'),sb=s('subs')+s('others');
  QLISTS.forEach(([k])=>{const el=document.querySelector(`[data-tot="${k}"]`);if(el)el.textContent=' · '+s(k)});
  $('#grand').innerHTML=`<span>Total manpower on site ${FK==='week'?'this week':'today'}<br><small>Staff ${st} + Labour ${lb} + Sub-contractors ${sb}</small></span><b>${st+lb+sb}</b>`;
}
function drawSrc(){const w=$('#srcWrap');if(!w)return;const all=[...dprSrcKept.map((f,i)=>({n:f.name,k:'k',i})),...dprSrcNew.map((f,i)=>({n:f.name,k:'n',i}))];w.innerHTML=all.length?`<b class="small">Original DPR file (saved with this DPR)</b><ul class="files" style="margin:6px 0">${all.map(x=>`<li><span>📄 ${esc(x.n)}${x.k==='n'?' <span class="mute">(new)</span>':''}</span><button type="button" class="link" data-act="dpr-rmsrc" data-k="${x.k}" data-i="${x.i}">Remove</button></li>`).join('')}</ul>`:''}
function drawPhotos(){
  drawSrc();
  const l=$('#photoList');if(!l)return;
  const cap=(k,i,v)=>`<input class="pcap" data-pc="${k}:${i}" value="${esc(v||'')}" placeholder="Photo description (optional)">`;
  l.innerHTML=dprPhotosKept.map((f,i)=>`<li class="pli"><span>${isVid(f)||isAud(f)?'':`<img class="pk" data-path="${esc(f.path)}" alt="">`}${esc(f.name)}</span><button type="button" class="link" data-act="dpr-rmkept" data-i="${i}">Remove</button>${cap('k',i,f.caption)}</li>`).join('')+
   dprPhotosNew.map((f,i)=>`<li class="pli"><span class="fimg"><img src="${f._u||(f._u=URL.createObjectURL(f))}" alt="">${esc(f.name)} <span class="mute">(new)</span></span><button type="button" class="link" data-act="dpr-rmnew" data-i="${i}">Remove</button>${cap('n',i,f._cap)}</li>`).join('');
  l.oninput=e=>{const pc=e.target.dataset.pc;if(!pc)return;const[k,i]=pc.split(':');if(k==='k')dprPhotosKept[+i].caption=e.target.value;else dprPhotosNew[+i]._cap=e.target.value};
  fillThumbs(l);
}
async function saveDpr(e){
  e.preventDefault();if(busy)return;
  const f=e.target,msg=$('#formMsg'),date=f.elements.date.value,proj=f.elements.project.value,W=FK==='week',wfrom=W?f.elements.wfrom.value:'';
  if(!date){msg.textContent='Please pick a date.';return}
  if(W&&(!wfrom||wfrom>date)){msg.textContent='Check the week dates.';return}
  const d=formDpr(),t=totals(d);
  const btn=$('#saveBtn');busy=true;btn.disabled=true;msg.textContent='';
  const photos=[...dprPhotosKept],uploaded=[];
  try{
    for(let i=0;i<dprPhotosNew.length;i++){btn.textContent=`Uploading photo ${i+1} of ${dprPhotosNew.length}…`;
      const ff=await compress(dprPhotosNew[i]);
      try{const path=await upload(ff);uploaded.push(path);photos.push({path,name:ff.name,size:ff.size,...(dprPhotosNew[i]._cap?{caption:dprPhotosNew[i]._cap.trim()}:{})})}catch(err){err.upload=dprPhotosNew[i].name;throw err}}
    const srcFiles=[...dprSrcKept];for(let i=0;i<dprSrcNew.length;i++){btn.textContent='Uploading original DPR file…';const f=dprSrcNew[i];try{const path=await upload(f);uploaded.push(path);srcFiles.push({path,name:f.name,size:f.size})}catch(err){err.upload=f.name;throw err}}
    btn.textContent='Saving…';
    if(W){const row={project_id:proj||null,week_start:wfrom,week_end:date,data:{...d,files:srcFiles,photos,total:t.all},updated_at:new Date().toISOString()};
      const {error}=editingDpr?await sb.from('weekly_reports').update(row).eq('id',editingDpr):await sb.from('weekly_reports').insert(row);if(error)throw error;
      await removeFiles([...dprPhotosRemoved,...(dprSrcRemoved||[])].map(f=>f.path));dprSrcRemoved=[];busy=false;closeSheet();toast('Weekly report saved');refresh(true);return}
    const row={project_id:proj||null,report_date:date,weather:d.weather.cond,
      work:d.tasks.map(x=>({activity:x.description,location:'',qty:x.qty,unit:''})),manpower:[...d.staff,...d.labour,...d.subs,...d.others].filter(x=>num(x.qty)).map(x=>({trade:x.name,count:num(x.qty)})),
      equipment:d.equipment.filter(x=>num(x.qty)).map(x=>`${x.qty} ${x.name}`).join(', '),remarks:d.remarks,photos,details:{...d,files:srcFiles,total:t.all},updated_at:new Date().toISOString()};
    const {error}=editingDpr?await sb.from('dprs').update(row).eq('id',editingDpr):await sb.from('dprs').insert(row);
    if(error){if(/details/i.test(error.message||''))error.message='Run the new DPR setup script in Supabase (adds the "details" column).';throw error}
    await removeFiles([...dprPhotosRemoved,...(dprSrcRemoved||[])].map(f=>f.path));dprSrcRemoved=[];
    const eid=editingDpr;busy=false;closeSheet();toast('DPR saved. Making your Excel (ADCC format)…');await refresh(true);
    const n=eid?dprs.find(x=>x.id===eid):dprs.find(x=>x.updated===row.updated_at&&x.date===date);
    if(n)setTimeout(()=>{dprDetail(n.id);dprXlsxDownload(n.id,document.querySelector('[data-act="dpr-xlsx"]'))},280)
  }catch(err){
    busy=false;btn.disabled=false;btn.textContent=W?(editingDpr?'Save changes':'Save weekly report'):'💾 Save & get Excel (ADCC format)';
    if(!err.upload)await removeFiles(uploaded);
    msg.textContent=err.upload?`Couldn't upload ${err.upload}: ${err.message||'please try again'}`:(err.message&&/setup script/.test(err.message)?err.message:errMsg(err));
  }
}
/* AI: read a DPR file into the form */
const QITEM={type:'array',items:{type:'object',properties:{name:{type:'string'},qty:{type:'number'}},required:['name','qty']}};
const DPR_SCHEMA={type:'object',properties:{date:{type:'string',description:'YYYY-MM-DD (report date)'},week_from:{type:'string',description:'Weekly reports only: first day of the week covered, YYYY-MM-DD'},week_to:{type:'string',description:'Weekly reports only: last day of the week covered, YYYY-MM-DD'},project_id:{type:'string',description:'id from APP DATA projects if it matches'},ref_no:{type:'string'},location:{type:'string',description:'Plot no. and area, e.g. Plot No. 1340486 • Al Mamzar, Dubai'},employer:{type:'string'},consultant:{type:'string'},contractor:{type:'string'},
  weather:{type:'object',properties:{cond:{type:'string',description:'Sunny, Cloudy, Rainy, Windy or Dusty'},min:{type:'number'},max:{type:'number'}}},
  staff:{...QITEM,description:'Staff / designation rows with quantity'},labour:{...QITEM,description:'Labour / tradesmen rows with quantity'},subs:{...QITEM,description:'Sub-contractors on site (left table, e.g. pile breaking / specialist companies)'},others:{...QITEM,description:'Other sub-contractors and operators'},equipment:{...QITEM,description:'Plant & equipment rows with quantity'},
  materials:{type:'array',items:{type:'object',properties:{material:{type:'string'},qty:{type:'number'},unit:{type:'string'}}}},
  tasks:{type:'array',items:{type:'object',properties:{description:{type:'string'},qty:{type:'string'}},required:['description']}},
  remarks:{type:'string'},submitted_by:{type:'string'},reviewed_by:{type:'string'}},required:['date']};
const toB64=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(f)});
async function fileParts(files){
  const parts=[];for(const f of files){
    if(/^audio\//.test(f.type)){parts.push({type:'image',source:{type:'base64',media_type:f.type||'audio/wav',data:await toB64(f)}});continue}
    if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){if(f.size>15*1048576)throw new Error(f.name+' is too large (max 15 MB)');parts.push({type:'image',source:{type:'base64',media_type:'application/pdf',data:await toB64(f)}})}
    else parts.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await smallB64(f,1800)}});
  }return parts;
}
function preFromAI(v){
  v={...v};if(!v.labour&&v.manpower)v.labour=v.manpower.map(m=>({name:m.trade,qty:m.count}));if(!v.tasks&&v.work)v.tasks=v.work.map(w=>({description:[w.activity,w.location].filter(Boolean).join(' – '),qty:[w.qty,w.unit].filter(x=>x!=null&&x!=='').join(' ')}));
  const cl=a=>(a||[]).filter(x=>x&&x.name).map(x=>({name:String(x.name),qty:x.qty??''}));
  const base=blankDpr(projects.some(p=>p.id===v.project_id)?v.project_id:F2.proj);
  const merge=(k)=>{const ai=cl(v[k]);if(!ai.length)return base[k];const out=base[k].map(x=>{const m=ai.find(a=>a.name.toLowerCase()===x.name.toLowerCase());return{name:x.name,qty:m?m.qty:''}});ai.forEach(a=>{if(!out.some(x=>x.name.toLowerCase()===a.name.toLowerCase()))out.push(a)});return out};
  return{...base,date:v.date||today(),project:projects.some(p=>p.id===v.project_id)?v.project_id:'',ref_no:v.ref_no||base.ref_no,location:v.location||base.location,employer:v.employer||base.employer,consultant:v.consultant||base.consultant,contractor:v.contractor||base.contractor,
    weather:{cond:WEATHER.find(w=>w.toLowerCase()===String(v.weather?.cond||'').toLowerCase())||'',min:v.weather?.min??'',max:v.weather?.max??''},
    staff:merge('staff'),labour:merge('labour'),subs:merge('subs'),others:merge('others'),equipment:merge('equipment'),
    materials:(v.materials||[]).map(m=>({material:m.material||'',qty:m.qty??'',unit:m.unit||''})),tasks:(v.tasks||[]).map(x=>({description:x.description||'',qty:x.qty??''})),
    remarks:v.remarks||'',submitted_by:v.submitted_by||base.submitted_by,reviewed_by:v.reviewed_by||base.reviewed_by};
}
/* AI: pull site photos out of an uploaded DPR (PDF or photo) */
const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function loadPdfJs(){
  if(window.pdfjsLib)return Promise.resolve();
  return new Promise((res,rej)=>{const sc=document.createElement('script');sc.src=PDFJS+'pdf.min.js';sc.onload=()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js';res()};sc.onerror=()=>rej(new Error('Could not load PDF reader'));document.head.appendChild(sc)});
}
async function fileCanvases(f){
  const out=[];
  if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
    await loadPdfJs();const pdf=await pdfjsLib.getDocument({data:new Uint8Array(await f.arrayBuffer())}).promise;
    for(let i=1;i<=Math.min(pdf.numPages,4);i++){const pg=await pdf.getPage(i),v1=pg.getViewport({scale:1}),sc=Math.min(3,2600/Math.max(v1.width,v1.height)),vp=pg.getViewport({scale:sc});
      const c=document.createElement('canvas');c.width=Math.round(vp.width);c.height=Math.round(vp.height);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;out.push(c)}
  }else{const bmp=await createImageBitmap(f),sc=Math.min(1,3000/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);out.push(c)}
  return out;
}
const canvasB64=(c,max=1400)=>{const sc=Math.min(1,max/Math.max(c.width,c.height)),t=document.createElement('canvas');t.width=Math.round(c.width*sc);t.height=Math.round(c.height*sc);t.getContext('2d').drawImage(c,0,0,t.width,t.height);return t.toDataURL('image/jpeg',0.8).split(',')[1]};
async function extractDprPhotos(files){
  const photos=[];let n=0;
  for(const f of files){
    let pages;try{pages=await fileCanvases(f)}catch{continue}
    for(const c of pages){
      const r=await callAI({max_tokens:2000,system:'You locate photographs inside scanned documents.',messages:[{role:'user',content:[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:canvasB64(c)}},{type:'text',text:'This is a page of a construction daily progress report. Find every SITE PHOTOGRAPH on it (real camera photos of the construction site). Do NOT include logos, tables, signatures, stamps or text. Return one bounding box per photo as box_2d [ymin, xmin, ymax, xmax] normalized 0-1000. Return an empty list if there are none.'}]}],tools:[{name:'photo_boxes',description:'Bounding boxes of site photographs',input_schema:{type:'object',properties:{boxes:{type:'array',items:{type:'object',properties:{box_2d:{type:'array',items:{type:'number'}}},required:['box_2d']}}},required:['boxes']}}],tool_choice:{type:'tool',name:'photo_boxes'}});
      const boxes=((r.content||[]).find(b=>b.type==='tool_use')?.input?.boxes||[]).map(b=>b.box_2d).filter(b=>Array.isArray(b)&&b.length===4);
      for(const [y0,x0,y1,x1] of boxes){
        const X=Math.max(0,Math.min(x0,x1))/1000*c.width,Y=Math.max(0,Math.min(y0,y1))/1000*c.height,W=Math.abs(x1-x0)/1000*c.width,H=Math.abs(y1-y0)/1000*c.height;
        const area=(W*H)/(c.width*c.height);if(area<0.006||area>0.5||W<60||H<60)continue;
        const t=document.createElement('canvas');t.width=Math.round(W);t.height=Math.round(H);t.getContext('2d').drawImage(c,X,Y,W,H,0,0,t.width,t.height);
        const blob=await new Promise(res=>t.toBlob(res,'image/jpeg',0.88));if(blob)photos.push(new File([blob],`dpr-site-photo-${++n}.jpg`,{type:'image/jpeg'}));
      }
    }
  }
  return photos;
}
async function aiFillDpr(files){
  const box=document.querySelector('.aifill');box.classList.add('busy');box.querySelector('.small').textContent='AI is reading your file… (10–40 seconds)';
  try{
    const KIND=FK==='week'?'weekly progress report (covering one week; the photo page title shows the date range)':'daily progress report (DPR)';
    const content=[...await fileParts(files),{type:'text',text:'This is a '+KIND+' from a UAE construction site. Read it carefully and extract EVERY row with its exact quantity: staff/designation, labour/tradesmen, sub-contractors, other sub-contractors/operators, plant & equipment, weather (condition and min/max temp), materials delivered, the description of works/tasks, header fields (employer, consultant, contractor, ref no, date, plot/location), submitted by and reviewed by. Rows with blank quantity = 0. Keep row names exactly as written. Today is '+today()+'.'}];
    const r=await callAI({max_tokens:6000,system:'You extract construction daily progress report data accurately. Never invent numbers. Projects in the app: '+JSON.stringify(projects.map(p=>({id:p.id,name:p.name}))),messages:[{role:'user',content}],tools:[{name:'fill_dpr',description:'Return the full DPR data',input_schema:DPR_SCHEMA}],tool_choice:{type:'tool',name:'fill_dpr'}});
    const v=(r.content||[]).find(b=>b.type==='tool_use')?.input;if(!v)throw new Error('AI could not read this file. Try a clearer PDF or photo.');
    const keepNew=dprPhotosNew,keepKept=dprPhotosKept,keepRem=dprPhotosRemoved,eid=editingDpr,keepSrcK=dprSrcKept;
    const pre=preFromAI(v);pre._keepPhotos=true;pre._kind=FK;if(v.week_from)pre.week_from=v.week_from;pre.week_to=v.week_to||v.date;dprPhotosNew=keepNew;dprPhotosKept=keepKept;dprPhotosRemoved=keepRem;dprSrcKept=keepSrcK;dprSrcNew=files.filter(f=>f.size<=20*1048576);
    const K=FK;if(eid){dprForm(null,pre,K);editingDpr=eid;if(K==='week')$('#saveBtn').textContent='Save changes'}else dprForm(null,pre,K);
    const t=totals(pre);toast(`AI filled the ${FK==='week'?'weekly report':'DPR'}: ${t.all} total manpower. Now taking out the site photos…`);
    const box2=document.querySelector('.aifill .small');if(box2)box2.textContent='✓ Filled. Now taking out the site photos from your file…';
    try{const ph=await extractDprPhotos(files);if($('#dprForm')){dprPhotosNew.push(...ph);drawPhotos();const b3=document.querySelector('.aifill .small');if(b3)b3.textContent=ph.length?`✓ Filled, and ${ph.length} site photos added below. Please check before saving.`:'✓ Filled. No site photos found in the file. Add photos below if needed.';toast(ph.length?`${ph.length} site photos added`:'No site photos found in the file')}}
    catch(e){const b3=document.querySelector('.aifill .small');if(b3)b3.textContent='✓ Filled. Couldn\'t take out photos ('+(e.message||'error')+'). Add them below.'}
  }catch(e){box.classList.remove('busy');box.querySelector('.small').textContent='⚠️ '+(e.message||'AI error')}
}

/* ---------- Quick DPR: give manpower, works & photos → AI writes the DPR ---------- */
let QD=null;
const QD_EMPTY=()=>({voice:null,photos:[],att:[],wxAuto:false,same:false});
async function autoWeather(date){
  const u=`https://api.open-meteo.com/v1/forecast?latitude=25.29&longitude=55.34&daily=temperature_2m_max,temperature_2m_min,weather_code,wind_speed_10m_max&timezone=Asia%2FDubai&start_date=${date}&end_date=${date}`;
  const r=await fetch(u);if(!r.ok)throw new Error('weather');const d=(await r.json()).daily;
  const code=d.weather_code[0],wind=d.wind_speed_10m_max[0];
  if(code==null||d.temperature_2m_max[0]==null)throw new Error('weather');
  return{cond:code>=51?'Rainy':(code===45||code===48)?'Dusty':wind>=30?'Windy':code>=3?'Cloudy':'Sunny',min:Math.round(d.temperature_2m_min[0]),max:Math.round(d.temperature_2m_max[0])};
}
function qdOpen(){
  QD=QD_EMPTY();const proj=F2.proj||soleOngoing(),L=lastDpr(proj);
  openSheet(`<div class="ph"><div><div class="cat">Daily progress report</div><h2>⚡ Quick DPR</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <p class="small mute" style="margin:-4px 0 14px">Give the manpower, the works and the site photos. AI writes the DPR in your ADCC format and warns you if something important is missing.</p>
  <form class="form qd" id="qdForm" novalidate>
   <label>Date<input name="date" type="date" value="${esc(today())}"></label>
   <label>Project<select name="project">${opts(projOpts(proj),proj,'No project')}</select></label>
   <fieldset class="dsec full qstep"><legend><span class="qn">1</span>Manpower on site</legend>
    <textarea name="man" placeholder="e.g. PM 1, SE 1, QS 1, safety officer 1, carpenters 19, steel fixers 14, helpers 8 (sub-con), Al Bayan MEP 2, crane operator 1"></textarea>
    <div class="btns"><label class="btn sm">📷 Attendance sheet<input id="qdAtt" type="file" accept="image/*,application/pdf" multiple hidden></label>${L?`<label class="chipr"><input type="checkbox" id="qdSame"><span>Same numbers as last DPR (${esc(fmtDate(L.date))})</span></label>`:''}</div>
    <ul class="files" id="qdAttList"></ul></fieldset>
   <fieldset class="dsec full qstep"><legend><span class="qn">2</span>Works done today</legend>
    <textarea name="work" placeholder="e.g. Reinforcement for core wall, shuttering for shear wall, concrete casting shear wall 45 m³, de-shuttering columns, housekeeping"></textarea></fieldset>
   <fieldset class="dsec full qstep"><legend><span class="qn">3</span>Site photos & description</legend>
    <div id="qdPh" class="qdph"></div>
    <div class="btns"><label class="btn sm">📷 Take photo<input id="qdCam" type="file" accept="image/*" capture="environment" hidden></label><label class="btn sm">Add photos<input id="qdIn" type="file" accept="image/*" multiple hidden></label></div>
    <p class="small mute" style="margin:6px 0 0">Your Excel format has 8 photo spaces. Write a short description under each photo.</p></fieldset>
   <fieldset class="dsec full qstep"><legend><span class="qn">4</span>Weather & temperature <span class="small mute" id="qdWx"></span></legend>
    <div class="chips">${WEATHER.map(w=>`<label class="chipr"><input type="radio" name="wcond" value="${w}"${w==='Sunny'?' checked':''}><span>${w}</span></label>`).join('')}</div>
    <div class="r2f"><label>Min temp °C<input name="wmin" type="number" inputmode="decimal"></label><label>Max temp °C<input name="wmax" type="number" inputmode="decimal"></label></div></fieldset>
   <fieldset class="dsec full qstep"><legend><span class="qn">5</span>Materials delivered <span class="small mute">(optional)</span></legend>
    <textarea name="mat" style="min-height:52px" placeholder="e.g. Ready-mix C40 45 m³, steel bars 12 ton, blocks 2000 nos"></textarea></fieldset>
   <div class="full voice"><div class="vhead"><b>🎤 Or just say it</b><span class="small mute">e.g. <i>"Today 19 carpenters, 14 steel fixers, 8 helpers. Casting shear wall 45 cubic, shuttering core wall…"</i></span></div><div class="vctl" id="qdV"></div></div>
   <div class="full" id="qdWarn"></div>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit" id="qdGo">✨ Make my DPR</button><button class="btn" type="button" data-act="close">Cancel</button></div>
  </form>`);
  qdDraw();qdVoiceDraw();
  const f=$('#qdForm'),addP=e=>{for(const x of e.target.files){if(!/^image\//.test(x.type))continue;QD.photos.push({file:x,cap:''})}e.target.value='';qdDraw()};
  $('#qdIn').onchange=addP;$('#qdCam').onchange=addP;
  $('#qdAtt').onchange=e=>{QD.att.push(...[...e.target.files].filter(x=>x.size<15*1048576));e.target.value='';qdDraw()};
  $('#qdSame')&&($('#qdSame').onchange=e=>{QD.same=e.target.checked});
  $('#qdPh').oninput=e=>{const i=e.target.dataset.qc;if(i!=null)QD.photos[+i].cap=e.target.value};
  f.elements.date.onchange=()=>qdWeather();f.onsubmit=e=>{e.preventDefault();qdCheck()};
  f.addEventListener('input',()=>{const w=$('#qdWarn');if(w)w.innerHTML=''});
  qdWeather();
}
async function qdWeather(){
  const f=$('#qdForm'),el=$('#qdWx');if(!f)return;el.textContent='· getting Dubai weather…';
  try{const w=await autoWeather(f.elements.date.value);if(!$('#qdForm'))return;
    f.querySelector(`[name=wcond][value="${w.cond}"]`).checked=true;f.elements.wmin.value=w.min;f.elements.wmax.value=w.max;QD.wxAuto=true;el.textContent='· filled automatically for Dubai, change if needed'}
  catch{el.textContent=offline?'· offline, enter it yourself':'· enter it yourself'}
}
function qdDraw(){
  const p=$('#qdPh');if(!p)return;
  p.innerHTML=QD.photos.map((x,i)=>`<div class="qdp"><img src="${x.url||(x.url=URL.createObjectURL(x.file))}" alt=""><span class="qdn">${i+1}</span><button type="button" class="x sm" data-act="qd-rmph" data-i="${i}" aria-label="Remove">×</button><input data-qc="${i}" value="${esc(x.cap)}" placeholder="What is this? e.g. Shear wall casting, B1"></div>`).join('');
  const a=$('#qdAttList');if(a)a.innerHTML=QD.att.map((f,i)=>`<li><span>📄 ${esc(f.name)}</span><button type="button" class="link" data-act="qd-rmatt" data-i="${i}">Remove</button></li>`).join('');
}
function qdVoiceDraw(){
  const c=$('#qdV');if(!c)return;
  if(recState&&recState.qd)c.innerHTML=`<button type="button" class="vbtn rec" data-act="qd-vstop"><span class="dot"></span>Stop</button><span class="vtime" id="vtime">0:00</span><span class="wave"><i></i><i></i><i></i><i></i><i></i></span>`;
  else if(QD.voice)c.innerHTML=`<audio src="${URL.createObjectURL(QD.voice)}" controls></audio><button type="button" class="btn sm" data-act="qd-vstart">🎤 Re-record</button><button type="button" class="btn sm" data-act="qd-vdel">Delete</button>`;
  else c.innerHTML=`<button type="button" class="vbtn" data-act="qd-vstart"><span class="mic">🎤</span>Tap to record</button><label class="btn sm vfile">Use phone recorder<input id="qdVFile" type="file" accept="audio/*" capture hidden></label>`;
  const vf=$('#qdVFile');if(vf)vf.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)await qdGotAudio(f)};
}
async function qdGotAudio(blob){
  const msg=$('#formMsg');
  try{QD.voice=await toWav(blob)}catch{if(/wav|mpeg|mp3|ogg|aac|flac/i.test(blob.type||''))QD.voice=new File([blob],blob.name||'voice-note',{type:blob.type});else{if(msg)msg.textContent='⚠️ Could not read that recording.';return}}
  if(QD.voice.size>12*1048576){QD.voice=null;if(msg)msg.textContent='⚠️ Voice note is too long. Keep it under about 3 minutes.'}else if(msg)msg.textContent='✓ Voice note ready. AI will listen to it.';
  qdVoiceDraw();
}
async function qdStartRec(){
  const msg=$('#formMsg');
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('#qdVFile')?.click();return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
  catch{if(msg)msg.textContent='⚠️ Microphone not allowed. Use "Use phone recorder".';$('#qdVFile')?.click();return}
  const mr=new MediaRecorder(stream),chunks=[];mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  mr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(recState?.iv);clearTimeout(recState?.to);recState=null;if(msg)msg.textContent='Processing your voice note…';await qdGotAudio(new Blob(chunks,{type:mr.mimeType||'audio/webm'}))};
  const t0=Date.now();recState={qd:1,mr,stream,iv:setInterval(()=>{const el=$('#vtime');if(el)el.textContent=fmtSec((Date.now()-t0)/1000)},250),to:setTimeout(()=>mr.state==='recording'&&mr.stop(),180000)};
  mr.start();if(msg)msg.textContent='Recording… tap Stop when finished (max 3 min).';qdVoiceDraw();
}
/* check what is missing before AI */
function qdCheck(force){
  const f=$('#qdForm'),g=k=>(f.elements[k]?.value||'').trim(),V=!!QD.voice,w=[];
  if(!g('date')){$('#formMsg').textContent='Please pick the date.';return}
  if(!g('man')&&!QD.att.length&&!V&&!QD.same)w.push(['big','No manpower given','Type the numbers, add the attendance sheet, record a voice note, or tick “Same numbers as last DPR”.']);
  if(!g('work')&&!V&&!QD.photos.some(x=>x.cap.trim()))w.push(['big','No works description',"Write what was done today. Without it the “Description of today's task” will be empty."]);
  if(!QD.photos.length)w.push(['big','No site photos','The DPR will have no site photographs.']);
  const nc=QD.photos.filter(x=>!x.cap.trim()).length;if(nc)w.push(['','No description on '+nc+' photo'+(nc>1?'s':''),'AI will describe '+(nc>1?'them':'it')+' from the picture. Please check it.']);
  if(QD.photos.length>8)w.push(['','More than 8 photos','Your Excel format has 8 photo spaces. The first 8 go into the Excel; all are saved in the app.']);
  if(!g('wmax'))w.push(['','No temperature','Max/min temperature will be empty.']);
  if(w.length&&!force){
    $('#qdWarn').innerHTML=`<div class="qwarn" role="alert"><b>⚠️ Before I make the DPR, check this:</b><ul>${w.map(([k,t,d])=>`<li class="${k}"><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join('')}</ul>
     <div class="btns"><button type="button" class="btn sm" data-act="qd-back">← Go back and add</button><button type="button" class="btn sm pri" data-act="qd-force">${(B=>B.length===1?'OK, proceed without '+B[0][1].replace(/^No (site )?/,'').replace(/ given$/,''):'Proceed anyway')(w.filter(x=>x[0]==='big'))}</button></div></div>`;
    $('#qdWarn').scrollIntoView({behavior:REDUCED?'auto':'smooth',block:'center'});return}
  qdMake();
}
const QD_SCHEMA={...DPR_SCHEMA,properties:{...DPR_SCHEMA.properties,
  photo_captions:{type:'array',items:{type:'string'},description:'One short professional caption per site photo, in the same order as the photos (use the user description, cleaned up; if none, describe what the photo shows)'},
  questions:{type:'array',items:{type:'string'},description:'Important things that are missing or unclear and that the QS should confirm before sending (e.g. concrete quantity not given, a trade name not recognised). Empty if all is clear.'}}};
async function qdMake(){
  const f=$('#qdForm'),g=k=>(f.elements[k]?.value||'').trim(),btn=$('#qdGo'),msg=$('#formMsg');if(busy)return;
  const date=g('date'),proj=g('project'),wx={cond:(f.querySelector('[name=wcond]:checked')||{}).value||'',min:g('wmin'),max:g('wmax')};
  busy=true;btn.disabled=true;btn.textContent='AI is writing your DPR… (20–60 seconds)';msg.textContent='';$('#qdWarn').innerHTML='';
  try{
    const base=blankDpr(proj),L=lastDpr(proj),Ln=L?normDpr(L):null;
    const rows=k=>DEF[k].concat((Ln?.[k]||[]).map(x=>x.name).filter(n=>!DEF[k].some(d=>d.toLowerCase()===String(n).toLowerCase())));
    const content=[{type:'text',text:`Prepare today's construction DAILY PROGRESS REPORT (ADCC format, Dubai) from what the QS gives below.
RULES:
- Use EXACTLY these row names where they match (map short forms: PM=Project Manager, SE=Site Engineer, QS=Quantity Surveyor, DC=Document Controller, carpenters=Carpenter & Foreman, steel fixers=Steel Fixer, helpers/labour=Helper, etc.). Add a new row only if nothing matches.
  staff: ${JSON.stringify(rows('staff'))}
  labour (company manpower): ${JSON.stringify(rows('labour'))}
  subs (sub-contractors on site): ${JSON.stringify(rows('subs'))}
  others (other sub-contractors / operators): ${JSON.stringify(rows('others'))}
  equipment: ${JSON.stringify(rows('equipment'))}
- Workers the QS says are from a sub-contractor go in subs/others, not labour.
- Only put numbers the QS gave (typed, voice, attendance sheet)${QD.same&&Ln?' — the QS ticked "same numbers as last DPR": start from the LAST DPR numbers below and apply any changes the QS mentions':''}. Never invent numbers. Rows not mentioned = 0.
- Equipment: ${Ln?'if the QS does not mention equipment, use the LAST DPR equipment numbers':'only what the QS mentions'}.
- tasks: one row per activity, professional wording (e.g. "Concrete Casting for Shear Wall"), with qty + unit only if given (e.g. "45 m³"). Also use the photo descriptions.
- materials: only deliveries the QS mentions.
- Header: ref_no ${JSON.stringify(base.ref_no||'')}, location ${JSON.stringify(base.location||'PLOT NO. 1340486 • AL MAMZAR, DUBAI')}, employer ${JSON.stringify(base.employer||'')}, consultant ${JSON.stringify(base.consultant||'')}, contractor ${JSON.stringify(base.contractor||'ADCC')}, submitted_by ${JSON.stringify(base.submitted_by||'')}, reviewed_by ${JSON.stringify(base.reviewed_by||'')} (keep these unless the QS says otherwise).
- Weather (already checked): ${JSON.stringify(wx)}.
- date: ${date}. project_id: ${JSON.stringify(proj||'')}.
- questions: list only IMPORTANT gaps (missing quantities for concrete casting, unclear trade, etc.). Keep each short.
${Ln?`LAST DPR (${L.date}) for reference: ${JSON.stringify({staff:Ln.staff.filter(x=>num(x.qty)),labour:Ln.labour.filter(x=>num(x.qty)),subs:Ln.subs.filter(x=>num(x.qty)),others:Ln.others.filter(x=>num(x.qty)),equipment:Ln.equipment.filter(x=>num(x.qty))})}`:''}

QS MANPOWER: ${g('man')||'(not typed)'}
QS WORKS TODAY: ${g('work')||'(not typed)'}
QS MATERIALS DELIVERED: ${g('mat')||'(none)'}`}];
    if(QD.voice)content.push({type:'text',text:'VOICE NOTE from the QS (listen carefully, use every number and activity):'},{type:'image',source:{type:'base64',media_type:QD.voice.type||'audio/wav',data:await toB64(QD.voice)}});
    if(QD.att.length)content.push({type:'text',text:'ATTENDANCE SHEET / manpower list (read every count):'},...await fileParts(QD.att.slice(0,3)));
    for(let i=0;i<QD.photos.length&&i<10;i++){btn.textContent=`Reading photo ${i+1} of ${Math.min(QD.photos.length,10)}…`;content.push({type:'text',text:`SITE PHOTO ${i+1} — QS description: ${QD.photos[i].cap.trim()||'(none)'}`},{type:'image',source:{type:'base64',media_type:'image/jpeg',data:await smallB64(QD.photos[i].file,640)}})}
    btn.textContent='AI is writing your DPR… (20–60 seconds)';
    const r=await callAI({max_tokens:6000,system:'You are an experienced UAE construction QS assistant who prepares accurate daily progress reports. Never invent numbers.',messages:[{role:'user',content}],tools:[{name:'make_dpr',description:'Return the complete DPR',input_schema:QD_SCHEMA}],tool_choice:{type:'tool',name:'make_dpr'}});
    const v=(r.content||[]).find(b=>b.type==='tool_use')?.input;if(!v)throw new Error('AI could not make the DPR. Please try again.');
    const pre=preFromAI({...v,project_id:proj||v.project_id});
    pre.date=date;pre.project=proj;pre.weather={cond:wx.cond||pre.weather.cond,min:wx.min||pre.weather.min,max:wx.max||pre.weather.max};
    if(!pre.ref_no)pre.ref_no=base.ref_no;pre._keepPhotos=true;pre._kind='dpr';
    const caps=v.photo_captions||[];
    dprPhotosNew=QD.photos.map((x,i)=>{x.file._cap=x.cap.trim()||caps[i]||'';return x.file});dprPhotosKept=[];dprPhotosRemoved=[];dprSrcKept=[];dprSrcNew=QD.att.filter(x=>x.size<=20*1048576);
    const qs=(v.questions||[]).filter(Boolean),nophoto=!QD.photos.length;
    busy=false;dprForm(null,pre,'dpr');
    const t=totals(pre);
    $('.aifill')?.insertAdjacentHTML('beforebegin',`<div class="qdone"><b>✓ DPR ready: ${t.all} total manpower, ${pre.tasks.length} tasks${QD.photos.length?`, ${QD.photos.length} photos`:''}.</b><span class="small">Check the numbers below, then tap <b>💾 Save & get Excel</b> at the bottom. Your DPR comes out in your ADCC Excel format.</span>
     ${qs.length||nophoto?`<div class="qwarn sm"><b>⚠️ Please confirm:</b><ul>${nophoto?'<li class="big"><span>No site photos. Add them at the bottom if you have any.</span></li>':''}${qs.map(q=>`<li><span>${esc(q)}</span></li>`).join('')}</ul></div>`:''}</div>`);
    toast('AI prepared your DPR. Please check, then Save.');
  }catch(e){busy=false;if($('#qdGo')){btn.disabled=false;btn.textContent='✨ Make my DPR';msg.textContent='⚠️ '+(e.message||errMsg(e))}}
}

/* ---------- DPR → Excel in the ADCC format (fills your template) ---------- */
const JSZIP_URL='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js';
const loadJSZip=()=>window.JSZip?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src=JSZIP_URL;s.onload=res;s.onerror=()=>rej(new Error('Could not load the Excel maker. Check your internet.'));document.head.appendChild(s)});
const xesc=s=>String(s??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const colN=c=>[...c].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0);
function xset(xml,ref,val){
  const re=new RegExp(`<c r="${ref}"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`),m=xml.match(re);
  const s=m?((m[1].match(/ s="\d+"/)||[''])[0]):'';let c;
  if(val===''||val==null)c=`<c r="${ref}"${s}/>`;
  else if(typeof val==='number')c=`<c r="${ref}"${s}><v>${val}</v></c>`;
  else if(typeof val==='object')c=`<c r="${ref}"${s}><f>${xesc(val.f)}</f><v>${val.v}</v></c>`;
  else c=`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xesc(val)}</t></is></c>`;
  if(m)return xml.replace(re,()=>c);
  const row=ref.replace(/^[A-Z]+/,''),col=colN(ref.replace(/\d+$/,'')),rr=new RegExp(`(<row r="${row}"[^>]*>)([\\s\\S]*?)(</row>)`),rm=xml.match(rr);
  if(!rm)return xml;
  const cells=rm[2].match(/<c r="[A-Z]+\d+"[\s\S]*?(?:\/>|<\/c>)/g)||[];let k=cells.findIndex(x=>colN(x.match(/r="([A-Z]+)/)[1])>col);if(k<0)k=cells.length;cells.splice(k,0,c);
  return xml.replace(rr,(_,a,b,z)=>a+cells.join('')+z);
}
const xlSerial=d=>Math.round((Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))-Date.UTC(1899,11,30))/864e5);
function fitRows(list,n){
  list=(list||[]).filter(x=>x&&x.name);if(list.length<=n)return list;
  let keep=list.filter(x=>num(x.qty));
  if(keep.length>n){const ex=keep.slice(n-1);keep=keep.slice(0,n-1).concat({name:'Others',qty:sumQ(ex)})}
  else{const zeros=list.filter(x=>!num(x.qty)).slice(0,n-keep.length);keep=list.filter(x=>num(x.qty)||zeros.includes(x))}
  return keep;
}
async function photoJpeg(blob){
  const bmp=await createImageBitmap(blob),W=900,H=1200,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);
  const a=bmp.width/bmp.height,ta=W/H;
  if(Math.abs(a-ta)/ta<0.22){const s=Math.max(W/bmp.width,H/bmp.height),w=bmp.width*s,h=bmp.height*s;x.drawImage(bmp,(W-w)/2,(H-h)/2,w,h)}
  else{const s=Math.min(W/bmp.width,H/bmp.height),w=bmp.width*s,h=bmp.height*s;x.drawImage(bmp,(W-w)/2,(H-h)/2,w,h)}
  return new Promise(r=>c.toBlob(b=>r(b),'image/jpeg',0.82));
}
async function dprXlsx(r){
  await loadJSZip();
  const d=normDpr(r);let res=null;
  for(const u of window.Capacitor?[BASE_TPL()]:['templates/dpr-template.xlsx',BASE_TPL()]){try{res=await fetch(u+'?v=1',{cache:'no-cache'});if(res.ok)break}catch{}res=null}
  if(!res)throw new Error('Could not load your DPR format file. Check your internet.');
  const zip=await JSZip.loadAsync(await res.arrayBuffer()),SP='xl/worksheets/sheet1.xml';let x=await zip.file(SP).async('string');
  const set=(ref,v)=>{x=xset(x,ref,v)},up=s=>String(s||'').toUpperCase();
  if(d.location)set('G5',up(d.location).replace(/\s*•\s*/,'   •   '));
  if(d.employer)set('B11',up(d.employer));if(d.consultant)set('L11',up(d.consultant));if(d.contractor)set('V11',up(d.contractor));
  set('Z11',d.ref_no||'');const ser=xlSerial(r.date);set('AD11',ser);set('F55',ser);set('T55',ser);
  const W={Sunny:'P15',Cloudy:'R15',Rainy:'T15',Windy:'V15',Dusty:'X15'};
  WEATHER.forEach(w=>set(W[w],(d.weather?.cond===w?'☑':'☐')+'  '+w));
  const tnum=v=>v===''||v==null||isNaN(Number(v))?'':Number(v);set('T16',tnum(d.weather?.min));set('X16',tnum(d.weather?.max));
  const q=v=>v===''||v==null?'':num(v);
  const fill=(list,from,n,nc,qc)=>{const L=fitRows(list,n);for(let i=0;i<n;i++){const it=L[i];set(nc+(from+i),it?it.name:'');set(qc+(from+i),it?q(it.qty):'')}};
  fill(d.staff,15,15,'C','G');fill(d.labour,15,15,'J','N');fill(d.equipment,15,14,'AB','AI');fill(d.subs,36,12,'C','G');fill(d.others,36,12,'J','N');
  const M=(d.materials||[]).filter(m=>m.material).slice(0,10);for(let i=0;i<10;i++){const m=M[i];set('Q'+(19+i),m?m.material:'');set('W'+(19+i),m&&m.qty!==''?tnum(m.qty):'');set('X'+(19+i),m?m.unit||'':'')}
  const T=(d.tasks||[]).filter(t=>t.description);let TT=T.slice(0,12);if(T.length>12){TT=T.slice(0,11);TT.push({description:T.slice(11).map(t=>t.description).join('; '),qty:''})}
  for(let i=0;i<12;i++){const t=TT[i];set('Q'+(36+i),t?t.description:'');set('AH'+(36+i),t&&t.qty!==''&&t.qty!=null?(isNaN(Number(t.qty))?String(t.qty):Number(t.qty)):'')}
  const tt=totals(d),s=k=>sumQ(fitRows(d[k],k==='equipment'?14:k==='subs'||k==='others'?12:15));
  set('G30',{f:'SUM(G15:G29)',v:s('staff')});set('N30',{f:'SUM(N15:N29)',v:s('labour')});set('AI30',{f:'SUM(AI15:AI28)',v:s('equipment')});
  set('G48',{f:'SUM(G36:G47)',v:s('subs')});set('N48',{f:'SUM(N36:N47)',v:s('others')});set('AH48',{f:'G30+N30+G48+N48',v:s('staff')+s('labour')+s('subs')+s('others')});
  if(d.submitted_by)set('B52',d.submitted_by);if(d.reviewed_by)set('P52',d.reviewed_by);
  zip.file(SP,x);
  /* recalc on open, drop old calc chain */
  zip.remove('xl/calcChain.xml');
  let wb=await zip.file('xl/workbook.xml').async('string');wb=wb.replace(/<calcPr[^>]*\/>/,'<calcPr calcId="191029" fullCalcOnLoad="1"/>');zip.file('xl/workbook.xml',wb);
  let wr=await zip.file('xl/_rels/workbook.xml.rels').async('string');wr=wr.replace(/<Relationship [^>]*calcChain[^>]*\/>/,'');zip.file('xl/_rels/workbook.xml.rels',wr);
  let ct=await zip.file('[Content_Types].xml').async('string');ct=ct.replace(/<Override [^>]*calcChain[^>]*\/>/,'');zip.file('[Content_Types].xml',ct);
  /* site photographs: up to 8 */
  const DP='xl/drawings/drawing1.xml',DR='xl/drawings/_rels/drawing1.xml.rels';let dx=await zip.file(DP).async('string');const rels=await zip.file(DR).async('string');
  const imgs=(r.photos||[]).filter(f=>!isVid(f)&&!isAud(f)).slice(0,8),urls=imgs.length?await signed(imgs.map(f=>f.path)):{};
  const blobs=[];for(const f of imgs){try{const u=urls[f.path];if(!u)continue;const b=await (await fetch(u)).blob();blobs.push(await photoJpeg(b))}catch{}}
  let slot=0;
  dx=dx.replace(/<xdr:twoCellAnchor[\s\S]*?<\/xdr:twoCellAnchor>/g,a=>{
    const nm=(a.match(/name="Site Photo (\d+)"/)||[])[1];if(!nm)return a;
    const i=slot++,b=blobs[i];if(!b)return'';
    const rid=a.match(/r:embed="(\w+)"/)[1],tgt=rels.match(new RegExp(`Id="${rid}"[^>]*Target="\\.\\./media/([^"]+)"`))||rels.match(new RegExp(`Target="\\.\\./media/([^"]+)"[^>]*Id="${rid}"`));
    if(tgt)zip.file('xl/media/'+tgt[1],b);
    if(nm==='6')a=a.replace(/(<xdr:from>[\s\S]*?<xdr:row>)68(<\/xdr:row><xdr:rowOff>)198755/,'$166$2194732').replace(/(<xdr:to>[\s\S]*?<xdr:row>)73(<\/xdr:row><xdr:rowOff>)278765/,'$175$2282785').replace(/cy="2518410"/,'cy="4477173"');
    return a;
  });
  zip.file(DP,dx);
  const out=await zip.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
  const site=(d.location||projName(r.project)||'DPR').split('•').pop().split(',')[0].trim().toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'')||'DPR';
  const [Y,Mo,D]=r.date.split('-');
  return{blob:out,name:`DPR_Daily_Progress_Report_${site}_${D}.${Mo}.${Y}.xlsx`,photos:blobs.length,skipped:imgs.length-blobs.length,more:Math.max(0,(r.photos||[]).length-8)};
}
const BASE_TPL=()=>'https://asjathahamadd-ship-it.github.io/adcc-qs-app/templates/dpr-template.xlsx';
async function dprXlsxDownload(id,btn){
  const r=dprs.find(x=>x.id===id);if(!r||busy)return;const old=btn?.textContent;if(btn){btn.disabled=true;btn.textContent='Making Excel…'}
  try{
    const o=await dprXlsx(r);
    if(window.Capacitor){
      const f=new File([o.blob],o.name,{type:o.blob.type}),path=`${user.id}/exports/${uuid()}-${o.name}`;
      const {error}=await sb.storage.from(BUCKET).upload(path,f,{contentType:f.type,upsert:true});if(error)throw error;
      const {data,error:e2}=await sb.storage.from(BUCKET).createSignedUrl(path,3600,{download:o.name});if(e2)throw e2;openUrl(data.signedUrl);
    }else{
      const fl=new File([o.blob],o.name,{type:o.blob.type});
      if(navigator.canShare&&/Android|iPhone|iPad/i.test(navigator.userAgent)&&navigator.canShare({files:[fl]})){try{await navigator.share({files:[fl],title:o.name});return}catch(e){if(e.name==='AbortError')return}}
      const a=document.createElement('a');a.href=URL.createObjectURL(o.blob);a.download=o.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);
    }
    toast(`Excel ready: ${o.name}`+(o.skipped?` · ${o.skipped} photo(s) couldn't load (offline?)`:'')+(o.more?` · ${o.more} extra photos are in the app only`:''));
  }catch(e){toast('Couldn\'t make the Excel: '+(e.message||errMsg(e)))}
  finally{if(btn){btn.disabled=false;btn.textContent=old}}
}

/* ---------- Weekly report (same layout as DPR) ---------- */
let weeklies=[],wkMissing=false,FK='dpr';
const isoAdd=(d,n)=>localISO(new Date(d+'T12:00:00').getTime()+n*864e5);
function wkDefault(){const t=today(),dow=new Date(t+'T12:00:00').getDay();const thu=isoAdd(t,-((dow-4+7)%7));return[isoAdd(thu,-5),thu]}
const rangeText=(a,b)=>{const A=new Date(a+'T12:00:00'),B=new Date(b+'T12:00:00'),m=x=>x.toLocaleDateString('en-GB',{month:'long'}).toUpperCase();return A.getMonth()===B.getMonth()?`${A.getDate()} – ${B.getDate()} ${m(B)} ${B.getFullYear()}`:`${A.getDate()} ${m(A)} – ${B.getDate()} ${m(B)} ${B.getFullYear()}`};
function normWk(w){const d=w.data||{};if(d.v===2)return{...d,photos:d.photos||[],files:d.files||[]};return{...blankDpr(w.project),photos:[],files:[]}}
function weeklyListHTML(){
  if(wkMissing)return`<div class="empty"><p>Weekly reports are being set up. Tap Refresh in a minute.</p><button class="btn pri" data-act="refresh">↻ Refresh</button></div>`;
  const list=weeklies.filter(w=>!F2.proj||w.project===F2.proj);
  return`<div class="list">${list.map(w=>{const d=normWk(w),t=totals(d),p=projName(w.project);return`<button class="row" data-act="wk-open" data-id="${esc(w.id)}">
   <span class="head"><span class="stamp c-blue">${esc(rangeText(w.week_start,w.week_end))}</span>${d.ref_no?`<span class="cat">${esc(d.ref_no)}</span>`:''}${p?`<span class="cat">${esc(p)}</span>`:''}</span>
   <span class="t">${d.tasks.length?esc(d.tasks.slice(0,3).map(x=>x.description).join(', '))+(d.tasks.length>3?` +${d.tasks.length-3} more`:''):'Weekly progress report'}</span><span class="amt">${t.all} men</span>
   <span class="m"><span>Staff ${t.st}</span><span>Labour ${t.lb}</span><span>Sub-con ${t.sb}</span><span>Equip ${t.eq}</span>${d.photos.length?`<span>🖼 ${d.photos.length} photos</span>`:''}${d.files.length?'<span>📄 original file</span>':''}</span></button>`}).join('')||`<div class="empty"><p>No weekly reports yet. Upload your weekly report PDF, or fill it from this week's DPRs.</p><button class="btn pri" data-act="wk-new">+ New weekly report</button></div>`}</div>`;
}
function wkFromDprs(){
  const f=$('#dprForm');if(!f)return;const from=f.elements.wfrom.value,to=f.elements.date.value,proj=f.elements.project.value;
  const ds=dprs.filter(r=>(!proj||r.project===proj)&&r.date>=from&&r.date<=to).sort((a,b)=>a.date.localeCompare(b.date));
  if(!ds.length){toast('No DPRs saved between these dates');return}
  const N=ds.map(normDpr),cur=formDpr(),L=N[N.length-1];
  const mx=k=>{const out=cur[k].map(x=>({name:x.name,qty:''}));N.forEach(d=>d[k].forEach(x=>{if(!x.name)return;let o=out.find(y=>y.name.toLowerCase()===String(x.name).toLowerCase());if(!o){o={name:x.name,qty:''};out.push(o)}if(num(x.qty)>num(o.qty))o.qty=num(x.qty)}));return out};
  const tasks=[];N.forEach(d=>d.tasks.forEach(x=>{if(x.description&&!tasks.some(t=>t.description.toLowerCase()===x.description.toLowerCase()))tasks.push({description:x.description,qty:x.qty||''})}));
  const mat={};N.forEach(d=>d.materials.forEach(m=>{if(!m.material)return;const k=m.material+'|'+(m.unit||'');mat[k]=(mat[k]||0)+num(m.qty)}));
  const cc={};N.forEach(d=>{if(d.weather?.cond)cc[d.weather.cond]=(cc[d.weather.cond]||0)+1});
  const mins=N.map(d=>Number(d.weather?.min)).filter(x=>!isNaN(x)&&x),maxs=N.map(d=>Number(d.weather?.max)).filter(x=>!isNaN(x)&&x);
  const pre={...cur,location:cur.location||L.location,employer:cur.employer||L.employer,consultant:cur.consultant||L.consultant,contractor:cur.contractor||L.contractor,
    weather:{cond:Object.entries(cc).sort((a,b)=>b[1]-a[1])[0]?.[0]||cur.weather.cond,min:mins.length?Math.min(...mins):'',max:maxs.length?Math.max(...maxs):''},
    staff:mx('staff'),labour:mx('labour'),subs:mx('subs'),others:mx('others'),equipment:mx('equipment'),
    materials:Object.entries(mat).map(([k,q])=>{const[m,u]=k.split('|');return{material:m,qty:q,unit:u}}),tasks,
    remarks:cur.remarks||ds.map(r=>normDpr(r).remarks).filter(Boolean).join('\n'),project:proj,week_from:from,week_to:to,date:to,_keepPhotos:true,_kind:'week'};
  const have=new Set([...dprPhotosKept,...dprPhotosNew].map(x=>x.path||x.name));
  ds.forEach(r=>r.photos.forEach(ph=>{if(!have.has(ph.path)){dprPhotosKept.push(ph);have.add(ph.path)}}));
  const eid=editingDpr;dprForm(null,pre,'week');editingDpr=eid;if(eid)$('#saveBtn').textContent='Save changes';
  toast(`Filled from ${ds.length} DPRs: total ${totals(pre).all} manpower`);
}
function wkEmail(id){
  const w=weeklies.find(x=>x.id===id);if(!w)return;const d=normWk(w),t=totals(d);closeSheet();
  setTimeout(()=>aiOpen(`Write a short professional email to my project manager sending the weekly progress report ${d.ref_no||''} for ${projName(w.project)||'the project'}, week ${w.week_start} to ${w.week_end}. Data: ${JSON.stringify({manpower:{staff:t.st,labour:t.lb,subcontractors:t.sb,total:t.all},equipment:t.eq,works:d.tasks.map(x=>x.description),remarks:d.remarks})}. Mention the PDF is attached.`),260);
}
/* ---------- Progress photos ---------- */
const STAGES=['Site clearance & setting out','Excavation','Anti-termite treatment','Polythene sheet','PCC / blinding','Waterproofing (foundation)','Reinforcement','Shuttering / formwork','Concreting (RCC)','Concrete testing (slump, temperature, cubes)','De-shuttering & curing','Backfilling & compaction','Blockwork','MEP first fix','Plastering','Screed & waterproofing (roof / wet areas)','Tiling & flooring','False ceiling','Painting','Doors, windows & joinery','MEP second fix & fixtures','Final finish / handover'];
async function signed(paths){
  const now=Date.now(),need=[...new Set(paths)].filter(p=>p&&!(urlCache[p]&&urlCache[p].exp>now));
  if(need.length&&!offline){try{for(let i=0;i<need.length;i+=100){const {data,error}=await sb.storage.from(BUCKET).createSignedUrls(need.slice(i,i+100),3600);if(error&&isNetErr(error))throw error;(data||[]).forEach(d=>{if(d.signedUrl){urlCache[d.path]={url:d.signedUrl,exp:now+50*60e3};keepImg(d.path,d.signedUrl)}})}}catch{}}
  for(const p of need)if(!urlCache[p]||urlCache[p].exp<=now){const b=await IDB.get('img',p);if(b)urlCache[p]={url:URL.createObjectURL(b),exp:now+864e5}}
  const m={};paths.forEach(p=>{if(urlCache[p])m[p]=urlCache[p].url});return m;
}
async function fillThumbs(root){
  const els=[...(root||document).querySelectorAll('img[data-path]:not([src]),video[data-path]:not([src])')];if(!els.length)return;
  const m=await signed(els.map(e=>e.dataset.path));els.forEach(e=>{const u=m[e.dataset.path];if(u)e.src=u});
}
const isVid=f=>/^video\//.test(f.type||'')||/\.(mp4|mov|webm|3gp|m4v)$/i.test(f.name||f.path||'');
const isAud=f=>/^audio\//.test(f.type||'')||/\.(wav|m4a|mp3|webm|ogg|aac|amr)$/i.test(f.name||f.path||'')&&!/^video\//.test(f.type||'');
const media=(f,src)=>isAud(f)?`<span class="atile">🎤<small>Voice note</small></span>`:isVid(f)?`<video ${src?`src="${src}"`:`data-path="${esc(f.path)}"`} muted playsinline preload="metadata"></video><span class="vbadge">▶</span>`:`<img ${src?`src="${src}"`:`data-path="${esc(f.path)}"`} alt="${esc(f.name||'')}" loading="lazy">`;
const thumb=(f,list,i)=>`<button type="button" class="pthumb rel" data-act="lb" data-list="${esc(list)}" data-i="${i}">${media(f)}</button>`;
function stageList(){const extra=[...new Set(pphotos.map(x=>x.stage))].filter(s=>!STAGES.includes(s));return[...STAGES,...extra]}
function photosView(){
  if(ppMissing)return`<div class="top"><h1>Progress photos</h1></div><div class="empty"><h2>One-time setup needed</h2><p>The progress photos table hasn't been created in Supabase yet. Run the setup script in the Supabase SQL Editor, then tap Refresh.</p><button class="btn pri" data-act="refresh">↻ Refresh</button></div>`;
  if(!ppProj&&soleOngoing())ppProj=soleOngoing();
  if(ppMode==='date')return photosByDate();
  const list=pphotos.filter(x=>!ppProj||x.project===ppProj),total=list.reduce((s,x)=>s+x.photos.length,0);
  const rows=stageList().map((st,i)=>{
    const es=list.filter(x=>x.stage===st),ph=es.flatMap(x=>x.photos),last=es[0]?.date;
    return`<li class="stg ${es.length?'done':''}"><span class="dot">${i+1}</span><div class="sbody">
     <div class="shead"><button class="stitle" data-act="pp-stage" data-s="${esc(st)}">${esc(st)}</button>
      ${es.length?`<span class="mute small">${ph.length} item${ph.length===1?'':'s'} · ${fmtDate(last)}${es.some(x=>!x.note)?' · <span class="late">⚠️ no details</span>':''}</span>`:''}
      <button class="btn sm" data-act="pp-new" data-s="${esc(st)}">+ Photos</button></div>
     ${ph.length?`<div class="strip">${ph.slice(0,6).map((f,j)=>thumb(f,'stage:'+st,j)).join('')}${ph.length>6?`<button class="more" data-act="pp-stage" data-s="${esc(st)}">+${ph.length-6}</button>`:''}</div>`:''}
    </div></li>`}).join('');
  return`<div class="top"><h1>Progress photos</h1><div class="btns"><button class="btn sm" data-act="ai-sort">✨ AI sort photos</button><button class="btn pri sm" data-act="pp-new" data-s="">+ Add photos</button></div></div>
  <div class="filters" style="grid-template-columns:minmax(0,1fr)"><select id="fPPProj" aria-label="Project">${opts(projOpts(ppProj),ppProj,'All ongoing projects')}</select></div>
  ${ppModeBar()}
  <p class="mute small" style="margin:0 0 12px">${total} photos · ${new Set(list.map(x=>x.stage)).size} of ${stageList().length} stages recorded</p>
  <ol class="stages">${rows}</ol><button class="btn sm" data-act="pp-new" data-s="Other" style="margin-top:10px">+ Other stage</button>
  ${pphotos.length?`<div class="dangerzone"><button class="link danger" data-act="pp-delall">🗑 Delete all progress photos (${pphotos.reduce((s,x)=>s+x.photos.length,0)})</button></div>`:''}`;
}
/* ---- Progress photos by date: select, copy, download (laptop) ---- */
const ppModeBar=()=>`<div class="ppmode" role="tablist"><button type="button" data-act="pp-mode" data-m="date" aria-selected="${ppMode==='date'}">📅 By date</button><button type="button" data-act="pp-mode" data-m="stage" aria-selected="${ppMode==='stage'}">🏗️ By stage</button></div>`;
const ppDesk=()=>!window.Capacitor;
function ppDays(){
  const list=pphotos.filter(x=>!ppProj||x.project===ppProj),m={};ppDayOf={};
  list.forEach(x=>x.photos.forEach(f=>{if(isAud(f))return;const d=x.date||'';(m[d]=m[d]||[]).push({...f,cap:`${fmtDate(d)} · ${x.stage}${x.location?' · '+x.location:''}`});ppDayOf[f.path]=d}));
  return Object.keys(m).sort().reverse().map(d=>({date:d,files:m[d]}));
}
function photosByDate(){
  const days=ppDays(),total=days.reduce((s,d)=>s+d.files.length,0),all=new Set(days.flatMap(d=>d.files.map(f=>f.path)));
  [...ppSel].forEach(p=>{if(!all.has(p))ppSel.delete(p)});
  return`<div class="top"><h1>Progress photos</h1><div class="btns"><button class="btn sm" data-act="ai-sort">✨ AI sort photos</button><button class="btn pri sm" data-act="pp-new" data-s="">+ Add photos</button></div></div>
  <div class="filters" style="grid-template-columns:minmax(0,1fr)"><select id="fPPProj" aria-label="Project">${opts(projOpts(ppProj),ppProj,'All ongoing projects')}</select></div>
  ${ppModeBar()}
  ${ppDesk()&&total?`<div class="ppsel" id="ppSelBar"></div>`:''}
  <p class="mute small" style="margin:0 0 12px">${total} photos on ${days.length} day${days.length===1?'':'s'}${ppDesk()&&total?' · click photos to select them':''}</p>
  ${days.length?days.map(d=>`<section class="ppday"><div class="shead"><b>${esc(fmtDate(d.date))}</b><span class="mute small">${d.files.length} item${d.files.length===1?'':'s'}</span>${ppDesk()?`<button class="btn sm" data-act="pp-selday" data-d="${esc(d.date)}">Select day</button>`:''}</div>
   <div class="pgrid">${d.files.map((f,j)=>ppDesk()?`<div class="dtile${ppSel.has(f.path)?' on':''}" data-act="pp-sel" data-p="${esc(f.path)}" role="checkbox" aria-checked="${ppSel.has(f.path)}">${media(f)}<span class="ck">✓</span><button type="button" class="zm" data-act="lb" data-list="day:${esc(d.date)}" data-i="${j}" aria-label="View large">⤢</button></div>`:thumb(f,'day:'+d.date,j)).join('')}</div></section>`).join('')
  :`<div class="empty"><p>No progress photos yet. On your phone: Gallery → select photos → Share → <b>ADCC QS Register</b> → pick the date.</p></div>`}`;
}
function ppSelBar(){
  const b=$('#ppSelBar');if(!b)return;const n=ppSel.size;
  b.innerHTML=`<b>${n} selected</b><span class="sp"></span><button class="btn sm" data-act="pp-selall">Select all</button>${n?`<button class="btn sm" data-act="pp-clear">Clear</button><button class="btn sm pri" data-act="pp-copy">📋 Copy</button><button class="btn sm pri" data-act="pp-folder">📂 Copy to folder…</button><button class="btn sm" data-act="pp-dl">⬇ Download</button>`:''}`;
}
function ppTick(){document.querySelectorAll('.dtile').forEach(el=>{const on=ppSel.has(el.dataset.p);el.classList.toggle('on',on);el.setAttribute('aria-checked',on)});ppSelBar()}
const ppName=p=>p.split('/').pop().replace(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,'');
async function ppBlob(path){const m=await signed([path]);if(!m[path])throw new Error('offline');const r=await fetch(m[path]);if(!r.ok)throw new Error('download failed');return r.blob()}
async function ppCopy(){
  const ps=[...ppSel];if(!ps.length)return;
  if(ps.length>1)return toast('The clipboard holds one photo at a time. For many photos use 📂 Copy to folder');
  if(isVid({path:ps[0]}))return toast('Videos can\'t go on the clipboard. Use 📂 Copy to folder');
  try{toast('Copying…');const b=await ppBlob(ps[0]),bmp=await createImageBitmap(b),c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;c.getContext('2d').drawImage(bmp,0,0);
    const png=await new Promise(r=>c.toBlob(r,'image/png'));await navigator.clipboard.write([new ClipboardItem({'image/png':png})]);
    toast('✓ Copied. Press Ctrl+V in Word, Excel, email or WhatsApp')}catch(e){toast('Copy failed: '+(e.message||'try Copy to folder'))}
}
async function ppFolder(){
  const ps=[...ppSel];if(!ps.length)return;
  if(!window.showDirectoryPicker)return ppDownload();
  let dir;try{dir=await window.showDirectoryPicker({mode:'readwrite'})}catch{return}
  let ok=0;
  for(let i=0;i<ps.length;i++){toast(`Copying ${i+1} of ${ps.length}…`);
    try{const sub=await dir.getDirectoryHandle(ppDayOf[ps[i]]||'photos',{create:true});let name=ppName(ps[i]),n=1;const base=name.replace(/(\.\w+)?$/,''),ext=(name.match(/\.\w+$/)||[''])[0];
      while(true){try{await sub.getFileHandle(name);name=`${base}_${n++}${ext}`}catch{break}}
      const fh=await sub.getFileHandle(name,{create:true}),w=await fh.createWritable();await w.write(await ppBlob(ps[i]));await w.close();ok++}catch(e){}}
  toast(`✓ Copied ${ok} of ${ps.length} into "${dir.name}" (one folder per date)`);
}
async function ppDownload(){
  const ps=[...ppSel];let ok=0;
  for(let i=0;i<ps.length;i++){toast(`Downloading ${i+1} of ${ps.length}…`);
    try{const b=await ppBlob(ps[i]),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`${ppDayOf[ps[i]]||''}_${ppName(ps[i])}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);ok++;await new Promise(r=>setTimeout(r,250))}catch{}}
  toast(`✓ ${ok} downloaded to your Downloads folder`);
}
/* quick save from the Share menu: just pick the date */
function quickDateSheet(files){
  qdFiles=files.filter(f=>{const lim=isVid(f)?20:25;if(f.size>lim*1048576){toast(`${f.name} is too large (max ${lim} MB)`);return false}return true});if(!qdFiles.length)return;
  const n=qdFiles.length;
  openSheet(`<div class="ph"><div><div class="cat">Progress photos</div><h2>Save ${n} ${n===1?'item':'items'} to which date?</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <div class="pgrid" style="margin-bottom:14px">${qdFiles.slice(0,12).map(f=>`<div class="pthumb rel">${media(f,URL.createObjectURL(f))}</div>`).join('')}${n>12?`<div class="pthumb qmore">+${n-12}</div>`:''}</div>
  <form class="form" id="qdForm" novalidate>
   <label>Date<input name="date" type="date" value="${esc(today())}" required></label>
   <label>Project<select name="project">${opts(projOpts(ppProj),ppProj||soleOngoing(),'No project')}</select></label>
   <label class="full">Stage (optional)<select name="stage">${opts(stageList(),'','Not sorted yet')}</select></label>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit" id="saveBtn">📅 Save to this date</button><button class="btn" type="button" data-act="qd-more">More options (AI, DPR)…</button></div>
  </form>`);
  $('#qdForm').onsubmit=qdSave;
}
async function qdSave(e){
  e.preventDefault();if(busy)return;const fd=new FormData(e.target),g=k=>(fd.get(k)||'').toString().trim(),btn=$('#saveBtn'),msg=$('#formMsg');
  busy=true;btn.disabled=true;msg.textContent='';const photos=[],uploaded=[];
  try{
    for(let i=0;i<qdFiles.length;i++){btn.textContent=`Uploading ${i+1} of ${qdFiles.length}…`;const f=await compress(qdFiles[i]);
      try{const path=await upload(f);uploaded.push(path);photos.push({path,name:f.name,size:f.size,type:f.type||''})}catch(err){err.upload=qdFiles[i].name;throw err}}
    btn.textContent='Saving…';
    const row={project_id:g('project')||null,stage:g('stage')||'Not sorted',location:'',taken_on:g('date')||today(),note:'',photos,updated_at:new Date().toISOString()};
    const {error}=await sb.from('progress_photos').insert(row);if(error)throw error;
    busy=false;qdFiles=[];closeSheet();toast(`✓ ${photos.length} saved to ${fmtDate(row.taken_on)}`);if(row.project_id)ppProj=row.project_id;ppMode='date';refresh(true);
  }catch(err){busy=false;btn.disabled=false;btn.textContent='📅 Save to this date';await removeFiles(uploaded);msg.textContent=err.upload?`Couldn't upload ${err.upload}: ${err.message||'please try again'}`:errMsg(err)}
}
function stagePhotos(st){return pphotos.filter(x=>x.stage===st&&(!ppProj||x.project===ppProj))}
function stageSheet(st){
  const es=stagePhotos(st);
  openSheet(`<div class="ph"><div><div class="cat">Progress photos${ppProj?' · '+esc(projName(ppProj)):''}</div><h2>${esc(st)}</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <button class="btn pri" data-act="pp-new" data-s="${esc(st)}" style="margin-bottom:14px">+ Add photos / videos to this stage</button>
  ${es.length?es.map(x=>`<section class="ppentry"><div class="shead"><div><b>${esc(fmtDate(x.date))}</b>${x.location?` · ${esc(x.location)}`:''}${!ppProj&&projName(x.project)?`<div class="mute small">${esc(projName(x.project))}</div>`:''}</div><button class="link" data-act="pp-edit" data-id="${esc(x.id)}">Edit</button></div>
   ${x.note?`<p style="margin:4px 0 8px;white-space:pre-wrap">${esc(x.note)}</p>`:`<p class="nodet">⚠️ No details added. <button class="link" data-act="pp-edit" data-id="${esc(x.id)}">Add voice details</button></p>`}<div class="pgrid">${x.photos.map((f,j)=>thumb(f,'entry:'+x.id,j)).join('')}</div></section>`).join(''):'<p class="mute">No photos for this stage yet.</p>'}`);
  fillThumbs($('#panel'));
}
async function compress(file){
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size<400*1024)return file;
  try{const bmp=await createImageBitmap(file);const sc=Math.min(1,1920/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const b=await new Promise(r=>c.toBlob(r,'image/jpeg',0.82));if(!b||b.size>=file.size)return file;
    return new File([b],file.name.replace(/\.\w+$/,'')+'.jpg',{type:'image/jpeg'});}catch{return file}
}
function ppForm(id,stage){
  const x=id?pphotos.find(e=>e.id===id):null;editingPP=id||null;ppNew=[];ppKept=[...(x?.photos||[])];ppRemoved=[];
  const st=x?.stage||stage||'',isOther=st&&!stageList().includes(st)||st==='Other';
  openSheet(`<div class="ph"><h2>${x?'Edit photos / videos':'Add progress photos & videos'}</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <form class="form" id="ppForm" novalidate>
   <label>Project<select name="project">${opts(projOpts(x?.project||ppProj),x?.project||ppProj||soleOngoing(),'No project')}</select></label>
   <label>Date<input name="date" type="date" value="${esc(x?.date||today())}"></label>
   <label class="full">Stage<select name="stage" id="ppStage">${opts([...stageList(),'Other'],isOther?'Other':st,'Choose stage')}</select></label>
   <label class="full" id="otherWrap" ${isOther?'':'hidden'}>Stage name<input name="other" value="${esc(isOther&&st!=='Other'?st:'')}" placeholder="e.g. Swimming pool tiling"></label>
   <label class="full">Location / element<input name="location" value="${esc(x?.location||'')}" placeholder="e.g. Footing F1–F6, Grid A–C, Ground floor slab"></label>
   <div class="full"><b class="small">Photos & videos</b><div class="pgrid" id="ppGrid" style="margin:8px 0"></div>
    <div class="btns"><label class="btn sm">📷 Photo<input id="ppCam" type="file" accept="image/*" capture="environment" hidden></label><label class="btn sm">🎥 Video<input id="ppVid" type="file" accept="video/*" capture="environment" hidden></label><label class="btn sm">Choose from gallery<input id="ppIn" type="file" accept="image/*,video/*" multiple hidden></label></div>
    <p class="small mute" style="margin:6px 0 0">Videos up to 20 MB (about 20–40 seconds). Keep test videos short.</p></div>
   <div class="full voice" id="ppAiBox">
    <div class="vhead"><b>🎤 Tell the details by voice</b><span class="small mute">Say where it is, what work, and all readings, e.g. <i>"Casting tie beams TB1 to TB6 ground floor, C40, slump 110, concrete temp 31, 6 cubes, inspected by consultant, WIR 45"</i></span></div>
    <div class="vctl" id="vctl"></div>
    <div class="small mute" id="ppAiMsg">After you stop recording, AI listens, looks at the photos and writes the engineering notes. The recording itself is not saved.</div>
    <details class="vtype"><summary>Or type details instead</summary><textarea name="readings" style="min-height:56px;margin-top:6px" placeholder="e.g. Grade C40, slump 110 mm, concrete temp 31°C, 6 cubes, WIR-045"></textarea><button type="button" class="btn sm pri" data-act="pp-ai" style="margin-top:6px">✨ Write notes</button></details>
   </div>
   <label class="full">Notes<textarea name="note" id="ppNote" style="min-height:120px" placeholder="Write your own notes, or tap ✨ Write notes">${esc(x?.note||'')}</textarea></label>
   <p id="formMsg" class="full small late" role="alert"></p>
   <div class="full btns"><button class="btn pri" type="submit" id="saveBtn">${x?'Save changes':'Save photos'}</button><button class="btn" type="button" data-act="close">Cancel</button>${x?`<button class="btn danger" type="button" data-act="pp-del" data-id="${esc(x.id)}">Delete</button>`:''}</div>
   <div id="delBox" class="full"></div>
  </form>`);
  drawPP();
  const add=e=>{for(const f of e.target.files){const lim=isVid(f)?20:25;if(f.size>lim*1048576){toast(`${f.name} is too large (max ${lim} MB). Record a shorter video.`);continue}ppNew.push(f)}e.target.value='';drawPP()};
  $('#ppIn').onchange=add;$('#ppCam').onchange=add;$('#ppVid').onchange=add;
  $('#ppStage').onchange=e=>{$('#otherWrap').hidden=e.target.value!=='Other'};
  ppVoice=null;ppNoDetOk=false;drawVoice();
  $('#ppForm').onsubmit=savePP;
}
function drawPP(){
  const g=$('#ppGrid');if(!g)return;
  g.innerHTML=ppKept.map((f,i)=>`<div class="pthumb rel">${media(f)}<button type="button" class="rm" data-act="pp-rmkept" data-i="${i}" aria-label="Remove">×</button></div>`).join('')+
   ppNew.map((f,i)=>`<div class="pthumb rel">${media(f,URL.createObjectURL(f))}<button type="button" class="rm" data-act="pp-rmnew" data-i="${i}" aria-label="Remove">×</button></div>`).join('')||'<p class="mute small" style="grid-column:1/-1;margin:0">No photos or videos yet.</p>';
  fillThumbs(g);
}
async function savePP(e){
  e.preventDefault();if(busy)return;
  const fd=new FormData(e.target),g=k=>(fd.get(k)||'').toString().trim(),msg=$('#formMsg');
  let stage=g('stage');if(stage==='Other')stage=g('other')||'Other';
  if(!stage){msg.textContent='Please choose a stage.';return}
  if(!ppNew.length&&!ppKept.length){msg.textContent='Add at least one photo or video.';return}
  if(!g('note')&&!ppNoDetOk){msg.innerHTML='⚠️ <b>No details added.</b> Tap 🎤 and say what this work is (location, readings, tests), or tap Save again to save without details.';ppNoDetOk=true;$('#ppAiBox').classList.add('nudge');$('#ppAiBox').scrollIntoView({behavior:'smooth',block:'center'});return}
  const btn=$('#saveBtn');busy=true;btn.disabled=true;msg.textContent='';
  const photos=[...ppKept],uploaded=[];
  try{
    for(let i=0;i<ppNew.length;i++){btn.textContent=`Uploading ${i+1} of ${ppNew.length}…`;
      const f=await compress(ppNew[i]);
      try{const path=await upload(f);uploaded.push(path);photos.push({path,name:f.name,size:f.size,type:f.type||''})}catch(err){err.upload=ppNew[i].name;throw err}}
    btn.textContent='Saving…';
    const row={project_id:g('project')||null,stage,location:g('location'),taken_on:g('date')||today(),note:g('note'),photos,updated_at:new Date().toISOString()};
    const {error}=editingPP?await sb.from('progress_photos').update(row).eq('id',editingPP):await sb.from('progress_photos').insert(row);
    if(error)throw error;
    await removeFiles(ppRemoved.map(f=>f.path));
    busy=false;closeSheet();toast('Photos saved');if(row.project_id)ppProj=row.project_id;refresh(true);
  }catch(err){
    busy=false;btn.disabled=false;btn.textContent=editingPP?'Save changes':'Save photos';
    if(!err.upload)await removeFiles(uploaded);
    msg.textContent=err.upload?`Couldn't upload ${err.upload}: ${err.message||'please try again'}`:errMsg(err);
  }
}
function ppDelAll(){
  const n=pphotos.length,files=pphotos.reduce((s,x)=>s+x.photos.length,0);
  openSheet(`<div class="ph"><h2>Delete all progress photos</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <p>This deletes <b>all ${files} photos/videos</b> in <b>${n} entries</b> across <b>all projects</b>, with their notes. <b>This can't be undone.</b></p>
  <p class="small mute">DPRs and their photos are not affected.</p>
  <label class="full" style="display:grid;gap:6px;font-weight:600">Type DELETE to confirm<input id="delAllIn" autocapitalize="characters" autocomplete="off"></label>
  <p id="formMsg" class="small late" role="alert"></p>
  <div class="btns" style="margin-top:12px"><button class="btn danger" id="delAllBtn" data-act="pp-delall-yes" disabled>Delete everything</button><button class="btn" data-act="close">Cancel</button></div>`);
  $('#delAllIn').oninput=e=>{$('#delAllBtn').disabled=e.target.value.trim().toUpperCase()!=='DELETE'};
}
async function ppDelAllYes(btn){
  if($('#delAllIn').value.trim().toUpperCase()!=='DELETE')return;
  busy=true;btn.disabled=true;const list=[...pphotos],paths=list.flatMap(x=>x.photos.map(f=>f.path)),ids=list.map(x=>x.id);
  try{
    for(let i=0;i<ids.length;i+=100){btn.textContent=`Deleting… ${Math.min(i+100,ids.length)}/${ids.length}`;const {error}=await sb.from('progress_photos').delete().in('id',ids.slice(i,i+100));if(error)throw error}
    for(let i=0;i<paths.length;i+=100)await removeFiles(paths.slice(i,i+100));
    busy=false;closeSheet();toast('All progress photos deleted');refresh(true);
  }catch(e){busy=false;btn.disabled=false;btn.textContent='Delete everything';$('#formMsg').textContent=errMsg(e)}
}
/* ---------- Voice recording ---------- */
async function toWav(blob){
  const AC=window.AudioContext||window.webkitAudioContext,ac=new AC();
  const buf=await ac.decodeAudioData(await blob.arrayBuffer());ac.close&&ac.close();
  const rate=16000,len=Math.max(1,Math.ceil(buf.duration*rate)),off=new OfflineAudioContext(1,len,rate),src=off.createBufferSource();src.buffer=buf;src.connect(off.destination);src.start();
  const d=(await off.startRendering()).getChannelData(0),b=new ArrayBuffer(44+d.length*2),v=new DataView(b);
  const w=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+d.length*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,d.length*2,true);
  for(let i=0;i<d.length;i++){const x=Math.max(-1,Math.min(1,d[i]));v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true)}
  return new File([b],`voice-note-${today()}-${Date.now().toString().slice(-5)}.wav`,{type:'audio/wav'});
}
const fmtSec=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
function drawVoice(){
  const c=$('#vctl');if(!c)return;
  if(recState)c.innerHTML=`<button type="button" class="vbtn rec" data-act="v-stop"><span class="dot"></span>Stop</button><span class="vtime" id="vtime">0:00</span><span class="wave"><i></i><i></i><i></i><i></i><i></i></span>`;
  else if(ppVoice)c.innerHTML=`<audio src="${URL.createObjectURL(ppVoice)}" controls></audio><button type="button" class="btn sm" data-act="v-start">🎤 Re-record</button><button type="button" class="btn sm" data-act="v-del">Delete</button><button type="button" class="btn sm pri" data-act="pp-ai">✨ Write notes again</button>`;
  else c.innerHTML=`<button type="button" class="vbtn" data-act="v-start"><span class="mic">🎤</span>Tap to record</button><label class="btn sm vfile">Use phone recorder<input id="vFile" type="file" accept="audio/*" capture hidden></label>`;
  const vf=$('#vFile');if(vf)vf.onchange=async e=>{const f=e.target.files[0];e.target.value='';if(f)await gotAudio(f)};
}
async function gotAudio(blob){
  const msg=$('#ppAiMsg');
  try{ppVoice=await toWav(blob)}catch{if(/wav|mpeg|mp3|ogg|aac|flac/i.test(blob.type||'')){ppVoice=new File([blob],blob.name||'voice-note',{type:blob.type})}else{if(msg)msg.textContent='⚠️ Could not read that recording. Try the 🎤 button instead.';return}}
  if(ppVoice.size>12*1048576){ppVoice=null;if(msg)msg.textContent='⚠️ Voice note is too long. Keep it under about 3 minutes.';drawVoice();return}
  drawVoice();ppAI();
}
async function startRec(){
  const msg=$('#ppAiMsg');
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){$('#vFile')?.click();return}
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
  catch(e){if(msg)msg.textContent='⚠️ Microphone not allowed. Allow the microphone for this app, or use "Use phone recorder".';$('#vFile')?.click();return}
  const mr=new MediaRecorder(stream),chunks=[];mr.ondataavailable=e=>e.data.size&&chunks.push(e.data);
  mr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(recState?.iv);clearTimeout(recState?.to);recState=null;if(msg)msg.textContent='Processing your voice note…';await gotAudio(new Blob(chunks,{type:mr.mimeType||'audio/webm'}))};
  const t0=Date.now();recState={mr,stream,iv:setInterval(()=>{const el=$('#vtime');if(el)el.textContent=fmtSec((Date.now()-t0)/1000)},250),to:setTimeout(()=>mr.state==='recording'&&mr.stop(),180000)};
  mr.start();if(msg)msg.textContent='Recording… speak clearly. Tap Stop when finished (max 3 min).';drawVoice();
}
/* AI engineering notes for progress photos / videos */
async function videoFrames(file,n=4){
  const url=URL.createObjectURL(file),v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
  await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(new Error('Could not read video'));setTimeout(res,8000)});
  const d=v.duration&&isFinite(v.duration)?v.duration:1,out=[];
  for(let k=0;k<n;k++){const t=Math.min(d-0.1,d*(k+0.5)/n);await new Promise(res=>{v.onseeked=res;v.currentTime=Math.max(0,t);setTimeout(res,3000)});
    const sc=Math.min(1,1280/Math.max(v.videoWidth||1280,v.videoHeight||720)),c=document.createElement('canvas');c.width=Math.round((v.videoWidth||1280)*sc);c.height=Math.round((v.videoHeight||720)*sc);c.getContext('2d').drawImage(v,0,0,c.width,c.height);out.push(c.toDataURL('image/jpeg',0.75).split(',')[1])}
  URL.revokeObjectURL(url);return out;
}
async function ppAI(){
  const f=$('#ppForm'),box=$('#ppAiBox'),msg=$('#ppAiMsg');if(!f||box.classList.contains('busy'))return;
  const g=k=>(f.elements[k]?.value||'').trim();let stage=g('stage');if(stage==='Other')stage=g('other');
  const items=[...ppNew.map(x=>({file:x})),...ppKept.filter(x=>!isAud(x)).map(x=>({kept:x}))].slice(0,6);
  if(!items.length&&!g('readings')&&!ppVoice){msg.textContent='Add a photo, a video or your details first.';return}
  box.classList.add('busy');msg.textContent=ppVoice?'AI is listening to your voice note and studying the photos… (10–40 seconds)':'AI is studying your photos/videos… (10–40 seconds)';
  try{
    const content=[];
    if(ppVoice)content.push({type:'text',text:'VOICE NOTE from the site engineer. Listen carefully, transcribe it, and use EVERY detail (location, element, work, grade, slump, temperatures, cubes, tests, bar sizes, top/bottom bars, cover, inspections, WIR numbers, people):'},{type:'image',source:{type:'base64',media_type:'audio/wav',data:await toB64(ppVoice)}});
    for(const it of items){
      let file=it.file;
      if(!file&&it.kept){if(isVid(it.kept)){content.push({type:'text',text:`[Saved video: ${it.kept.name}]`});continue}const u=(await signed([it.kept.path]))[it.kept.path];if(!u)continue;const b=await (await fetch(u)).blob();file=new File([b],it.kept.name,{type:b.type||'image/jpeg'})}
      if(isVid(file)){
        if(file.size<=8*1048576)content.push({type:'text',text:`Video: ${file.name}`},{type:'image',source:{type:'base64',media_type:file.type||'video/mp4',data:await toB64(file)}});
        else{content.push({type:'text',text:`Frames from video ${file.name}:`});for(const fr of await videoFrames(file))content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:fr}})}
      }else content.push({type:'text',text:`Photo: ${file.name}`},{type:'image',source:{type:'base64',media_type:'image/jpeg',data:await smallB64(file,1400)}});
    }
    content.push({type:'text',text:`Stage selected: ${stage||'(not chosen — suggest one)'}\nLocation / element: ${g('location')||'-'}\nDate: ${g('date')}\nProject selected: ${projName(g('project'))||'-'}\nProjects in the app: ${JSON.stringify(projects.map(p=>({id:p.id,name:p.name,code:p.code,client:p.client})))}\nToday: ${today()}\nUser typed details: ${g('readings')||'(none)'}\nVoice note attached: ${ppVoice?'yes':'no'}\nExisting notes: ${g('note')||'(none)'}\n\nWrite site engineering notes for these progress photos/videos.`});
    const sys=`You are a senior site engineer / QA-QC inspector on a building project in Dubai, UAE, writing progress-photo notes for the contractor's records (Al Adeeb Building Contracting LLC). Be technical, practical and honest.
- Describe only what is actually visible; do not invent things you cannot see.
- Use the user's readings exactly as given (temperatures, slump, grade, quantities, test results) and compare them with TYPICAL requirements, e.g. for UAE hot-weather concreting (concrete temperature at placement commonly limited to about 32 °C unless the project spec says otherwise), slump vs the approved mix design, cube sampling and 7/28-day strength vs the specified grade; for reinforcement: bar sizes, spacing, top/bottom bar placement, laps and staggering, cover and spacer blocks, chairs, tying, couplers; for formwork, waterproofing, blockwork, etc. use the relevant checks.
- Always say limits are typical and must be confirmed against the project specification / approved method statement / consultant's requirements.
- Flag anything that looks wrong or needs attention.
- If there is a voice note, the transcript and the details from it are the most important input. Put the details in the right place (location, readings, checks).
- If the engineer gave NO details (no voice note, no typed details), say so in attention: "No details provided by the engineer — add location, readings and tests."
- Use the allowed stage list: ${JSON.stringify([...STAGES])}. Choose the stage that matches what the engineer SAYS (voice/typed) first, then what is visible. Only if nothing fits, give a short new stage name.
- From the voice note/typed details, pick out: the exact location/element as said (e.g. "Ground floor tie beams TB1–TB6, grid A–C"), the project (match to the projects list by name, plot number, area or client and return its id), and the date if mentioned (e.g. "yesterday" → ISO date).`;
    const r=await callAI({max_tokens:4000,system:sys,messages:[{role:'user',content}],tools:[{name:'engineering_notes',description:'Structured engineering notes for progress photos/videos',input_schema:{type:'object',properties:{stage:{type:'string'},location:{type:'string',description:'Exact location/element as said by the engineer, else as visible'},project_id:{type:'string',description:'id of the matching project from the list, if the engineer mentions it'},date:{type:'string',description:'YYYY-MM-DD if a date is mentioned'},transcript:{type:'string',description:'Word-for-word transcript of the voice note, if any'},summary:{type:'string',description:'2-3 sentence factual description of the work shown'},readings:{type:'array',description:'User readings compared with typical limits',items:{type:'object',properties:{item:{type:'string'},value:{type:'string'},typical_requirement:{type:'string'},status:{type:'string',description:'OK, CHECK or NOT OK'}},required:['item','value']}},checks:{type:'array',description:'Inspection checklist points for this stage, with what is visible',items:{type:'object',properties:{check:{type:'string'},observation:{type:'string'},status:{type:'string',description:'OK, CHECK or NOT VISIBLE'}},required:['check']}},attention:{type:'array',items:{type:'string'},description:'Issues or things to verify'},next_steps:{type:'array',items:{type:'string'}}},required:['summary']}}],tool_choice:{type:'tool',name:'engineering_notes'}});
    const v=(r.content||[]).find(b=>b.type==='tool_use')?.input;if(!v)throw new Error('AI could not write notes. Try again.');
    const ic=s=>/^ok/i.test(s||'')?'✅':/not ok/i.test(s||'')?'❌':'⚠️';
    const lines=[v.summary];
    if(v.readings?.length)lines.push('','READINGS',...v.readings.map(x=>`${ic(x.status)} ${x.item}: ${x.value}${x.typical_requirement?` (typical: ${x.typical_requirement})`:''}`));
    if(v.checks?.length)lines.push('','CHECKS',...v.checks.map(x=>`${ic(x.status)} ${x.check}${x.observation?` — ${x.observation}`:''}`));
    if(v.attention?.length)lines.push('','ATTENTION',...v.attention.map(x=>`• ${x}`));
    if(v.next_steps?.length)lines.push('','NEXT STEPS',...v.next_steps.map(x=>`• ${x}`));
    if(v.transcript)lines.push('','VOICE NOTE (transcript)',`"${v.transcript.trim()}"`);
    lines.push('','(AI notes — typical limits; confirm against project specification / consultant requirements)');
    const rd=g('readings');$('#ppNote').value=(rd?`Readings: ${rd}\n\n`:'')+lines.join('\n');
    const said=!!(ppVoice||g('readings')),set=[];
    const sel=$('#ppStage');
    if(sel&&v.stage&&(said||!g('stage'))){if([...sel.options].some(o=>o.value===v.stage)){if(sel.value!==v.stage)set.push('stage');sel.value=v.stage;$('#otherWrap').hidden=true}else if(v.stage.length<60){sel.value='Other';$('#otherWrap').hidden=false;f.elements.other.value=v.stage;set.push('stage')}}
    if(v.location&&(said||!g('location'))){if(g('location')!==v.location)set.push('location');f.elements.location.value=v.location}
    if(v.project_id&&projects.some(p=>p.id===v.project_id)&&(said||!g('project'))){if(g('project')!==v.project_id)set.push('project');f.elements.project.value=v.project_id}
    if(v.date&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&said&&v.date!==g('date')){f.elements.date.value=v.date;set.push('date')}
    ['project','date','stage','location'].forEach(k=>{const el=k==='stage'?sel:f.elements[k];if(set.includes(k)&&el){el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)}});
    msg.textContent='✓ Notes written from your '+(ppVoice?'voice note':'details')+(set.length?` · AI also set the ${set.join(', ')}`:'')+'. Check, then Save.';$('#ppAiBox').classList.remove('nudge');$('#ppNote').classList.add('flash');setTimeout(()=>$('#ppNote')?.classList.remove('flash'),1500);
  }catch(e){msg.textContent='⚠️ '+(e.message||'AI error')}
  box.classList.remove('busy');
}
/* lightbox */
function lbOpen(list,i){
  if(list.startsWith('stage:'))lbList=stagePhotos(list.slice(6)).flatMap(x=>x.photos.map(f=>({...f,cap:`${fmtDate(x.date)}${x.location?' · '+x.location:''}`})));
  else if(list.startsWith('day:')){const d=ppDays().find(x=>x.date===list.slice(4));lbList=d?d.files:[]}
  else if(list.startsWith('entry:')){const x=pphotos.find(e=>e.id===list.slice(6));lbList=(x?.photos||[]).map(f=>({...f,cap:`${fmtDate(x.date)}${x.location?' · '+x.location:''}`}))}
  else if(list.startsWith('wk:')){const w=weeklies.find(x=>x.id===list.slice(3));lbList=(w?normWk(w).photos:[]).map(f=>({...f,cap:w?rangeText(w.week_start,w.week_end):''}))}
  else if(list.startsWith('dpr:')){const r=dprs.find(e=>e.id===list.slice(4));lbList=(r?.photos||[]).map(f=>({...f,cap:fmtDate(r.date)}))}
  lbIdx=+i||0;let lb=$('#lb');
  if(!lb){document.body.insertAdjacentHTML('beforeend','<div class="lb" id="lb"><button class="x lbx" data-act="lb-close" aria-label="Close">×</button><button class="lbn prev" data-act="lb-prev" aria-label="Previous">‹</button><div id="lbMedia" class="lbm"></div><button class="lbn next" data-act="lb-next" aria-label="Next">›</button><div class="lbcap" id="lbCap"></div></div>');lb=$('#lb')}
  lb.hidden=false;lbShow();
}
async function lbShow(){
  const f=lbList[lbIdx];if(!f)return;const box=$('#lbMedia');box.innerHTML='';
  $('#lbCap').textContent=`${f.cap||''}   ${lbIdx+1} / ${lbList.length}`;
  const m=await signed([f.path]);if(!m[f.path])return;
  box.innerHTML=isAud(f)?`<div class="lbaudio">🎤<b>Voice note</b><audio src="${m[f.path]}" controls autoplay></audio></div>`:isVid(f)?`<video src="${m[f.path]}" controls playsinline autoplay></video>`:`<img src="${m[f.path]}" alt="">`;
}

/* ---------- AI assistant (Gemini via Supabase function "ai") ---------- */
let chat=[],aiBusy=false,sortItems=[],chatFiles=[];
const AI_MODEL='claude-sonnet-5-5';let AI_FN='ai';
function nowText(){return new Date().toLocaleString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Dubai'})+' (Dubai time)'}
function aiContext(){
  const P=id=>projName(id)||null;
  return JSON.stringify({
    today:today(),now:nowText(),
    me:{username:username(),full_name:settings.full_name||null,job_title:settings.job_title||'Quantity Surveyor',phone:settings.phone||null,company:settings.company||'Al Adeeb Building Contracting LLC'},
    projects:projects.map(p=>({id:p.id,name:p.name,status:p.phase,code:p.code||null,client:p.client||null,consultant:p.consultant||null,tender_submission_date:p.tender_due||null,value_aed:p.value===''?null:p.value})),
    documents:docs.map(d=>({id:d.id,type:d.category,project:P(d.project),project_id:d.project||null,title:d.title,ref:d.ref||null,party:d.party||null,amount_aed:d.amount===''?null:d.amount,status:d.status,currently_with:d.withp,submitted:d.submitted||null,due:d.due||null,overdue:!!isLate(d),notes:d.notes||null,files:d.files.map(f=>f.name),last_update:d.history.length?d.history[d.history.length-1]:null,updated:d.updated})),
    dprs:dprs.slice(0,40).map(r=>{const d=normDpr(r),t=totals(d);return{id:r.id,date:r.date,project:P(r.project),ref_no:d.ref_no,weather:d.weather,staff:d.staff.filter(x=>num(x.qty)),labour:d.labour.filter(x=>num(x.qty)),subcontractors:[...d.subs,...d.others].filter(x=>num(x.qty)),equipment:d.equipment.filter(x=>num(x.qty)),materials:d.materials,tasks:d.tasks,totals:{staff:t.st,labour:t.lb,subcontractors:t.sb,total_manpower:t.all,equipment:t.eq},remarks:d.remarks||null,photos:r.photos.length}}),
    weekly_reports:weeklies.slice(0,8).map(w=>{const d=normWk(w),t=totals(d);return{project:projName(w.project),week:w.week_start+' to '+w.week_end,ref_no:d.ref_no,totals:{staff:t.st,labour:t.lb,subcontractors:t.sb,total_manpower:t.all,equipment:t.eq},works:d.tasks.map(x=>x.description),photos:d.photos.length}}),
    progress_photos:pphotos.map(x=>({id:x.id,project:P(x.project),stage:x.stage,location:x.location||null,date:x.date,note:x.note||null,photos:x.photos.length})),
    lists:{document_types:CATS,statuses:STATUSES,currently_with_options:WITH,construction_stages:STAGES,weather:WEATHER}
  });
}
function aiSystem(){
  return `You are the AI assistant inside "ADCC QS Register", the app a Quantity Surveyor at ${settings.company||'Al Adeeb Building Contracting LLC'} (Dubai, UAE) uses to track payments/IPAs, tenders, BOQs, measurement sheets, variations, RFIs, NCRs, daily progress reports (DPR) and site progress photos.
Current date and time: ${nowText()}. Today's ISO date: ${today()}. Currency: AED. Use UAE/GCC construction and FIDIC terminology.

Rules:
- Base every fact, amount, reference, date and status on APP DATA below. Never invent amounts, reference numbers, names or emails. If something is missing, put a clear placeholder like [consultant name] and say what's missing.
- When the user wants something done, CALL A TOOL so they can review and apply it: draft_email for any email/letter; prepare_dpr to fill a daily progress report; prepare_document to add a register entry; update_document to change status / who has it / due date. You may call several tools in one reply.
- Emails: professional, concise, UAE business style. Automatically include today's date, project name, document references, amounts, submission dates and how long it is pending where relevant. Sign off with the user's name, job title, company and phone from "me" (placeholders if missing).
- When fixing dates: "today" = ${today()}; "yesterday" = ${localISO(Date.now()-864e5)}.
- Answers to questions: short, clear, with numbers and totals. Use simple bullet lists. No long essays.

APP DATA (JSON):
${aiContext()}`;
}
const AI_TOOLS=[
 {name:'draft_email',description:'Draft an email or letter for the user to review, copy or open in their mail app.',input_schema:{type:'object',properties:{to:{type:'string',description:'Recipient email(s) if known, else empty'},cc:{type:'string'},subject:{type:'string'},body:{type:'string',description:'Full plain-text email body including greeting and signature'}},required:['subject','body']}},
 {name:'prepare_dpr',description:'Prepare a full daily progress report in ADCC format (staff, labour, sub-contractors, equipment, weather, materials, tasks). Opens a pre-filled DPR form for the user to check and save. When the user uploads a DPR file, extract every row and quantity exactly.',input_schema:DPR_SCHEMA},
 {name:'prepare_document',description:'Prepare a new register entry (IPA, VO, RFI, tender, etc). Opens a pre-filled form for the user to check and save.',input_schema:{type:'object',properties:{category:{type:'string'},project_id:{type:'string'},title:{type:'string'},ref:{type:'string'},party:{type:'string'},amount:{type:'number'},status:{type:'string'},with_party:{type:'string'},submitted:{type:'string'},due:{type:'string'},notes:{type:'string'}},required:['title','category']}},
 {name:'update_document',description:'Change the status, who currently has it, or due date of an existing register document. User confirms before it is saved.',input_schema:{type:'object',properties:{document_id:{type:'string'},status:{type:'string'},with_party:{type:'string'},due:{type:'string'},note:{type:'string',description:'Short history note'}},required:['document_id']}}
];
async function callAI(body){
  let {data,error}=await sb.functions.invoke(AI_FN,{body:{model:AI_MODEL,...body}});
  if(error&&(error.context?.status===404||error.name==='FunctionsFetchError'||/Failed to send/i.test(error.message||''))){const alt=AI_FN==='ai'?'smart-task':'ai';({data,error}=await sb.functions.invoke(alt,{body:{model:AI_MODEL,...body}}));if(!error)AI_FN=alt}
  if(error){let m=error.message||'AI is not available.';try{const j=await error.context?.json?.();if(j?.error?.message)m=j.error.message}catch{}throw new Error(m)}
  if(data?.error)throw new Error(data.error.message||'AI error');
  return data;
}
function md(t){
  const lines=esc(t).split('\n'),out=[];let ul=null,ol=null,tb=null;
  const inl=x=>x.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>');
  const flush=()=>{if(ul){out.push(`<ul>${ul.join('')}</ul>`);ul=null}if(ol){out.push(`<ol>${ol.join('')}</ol>`);ol=null}if(tb){const rows=tb.filter(r=>!/^\|?\s*:?-{2,}/.test(r));out.push(`<div class="mtw"><table class="mt">${rows.map((r,k)=>`<tr>${r.replace(/^\||\|$/g,'').split('|').map(c=>k?`<td>${inl(c.trim())}</td>`:`<th>${inl(c.trim())}</th>`).join('')}</tr>`).join('')}</table></div>`);tb=null}};
  for(const L of lines){
    if(/^\s*\|.*\|\s*$/.test(L)){if(!tb){flush();tb=[]}tb.push(L.trim());continue}
    let m;
    if(m=L.match(/^\s*[-*•] (.+)/)){if(!ul){flush();ul=[]}ul.push(`<li>${inl(m[1])}</li>`);continue}
    if(m=L.match(/^\s*\d+[.)] (.+)/)){if(!ol){flush();ol=[]}ol.push(`<li>${inl(m[1])}</li>`);continue}
    flush();
    if(m=L.match(/^#{1,4} (.+)/))out.push(`<h5>${inl(m[1])}</h5>`);else if(L.trim())out.push(`<p>${inl(L)}</p>`);
  }
  flush();return out.join('');
}
const tnow=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const AIAV=`<span class="aiav" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2l2.2 5.8L20 10l-5.8 2.2L12 18l-2.2-5.8L4 10l5.8-2.2z" fill="currentColor"/></svg></span>`;
function aiOpen(prefill){
  openSheet(`<div class="aiwrap">
   <div class="aihead"><div class="aiid">${AIAV}<div><b>ADCC Assistant</b><span class="aist"><i class="sync ${offline?'off':''}"></i>${offline?'Offline — needs internet':'Online · knows your projects, DPRs & register'}</span></div></div>
    <div class="btns"><button class="ibtn" data-act="ai-clear" title="New chat" aria-label="New chat"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button><button class="ibtn" data-act="close" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div></div>
   <div class="chat" id="chat"></div>
   <div class="aidock"><div id="aiFiles" class="aifiles"></div>
    <form class="chatin" id="aiForm">
     <label class="ibtn" title="Attach PDF or photo"><svg viewBox="0 0 24 24"><path d="M21 12.5l-8.5 8.5a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8"/></svg><input id="aiFile" type="file" accept="application/pdf,image/*" multiple hidden></label>
     <textarea id="aiIn" rows="1" placeholder="Ask or tell me what to do…"></textarea>
     <button type="button" class="ibtn mic" id="aiMic" data-act="ai-mic" title="Speak" aria-label="Speak"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg></button>
     <button class="sendb" id="aiSend" type="submit" aria-label="Send"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-6 16-2.5-6.5z"/></svg></button>
    </form><div class="aifoot">AI can make mistakes. Check amounts and references before sending.</div></div></div>`);
  $('#panel').classList.add('aipanel');
  drawChat();
  $('#aiFile').onchange=e=>{chatFiles.push(...e.target.files);e.target.value='';drawAiFiles()};drawAiFiles();
  const ta=$('#aiIn'),grow=()=>{ta.style.height='auto';ta.style.height=Math.min(140,ta.scrollHeight)+'px'};ta.oninput=grow;
  $('#aiForm').onsubmit=e=>{e.preventDefault();const v=ta.value.trim();if(v||chatFiles.length)aiSend(v||'Read the attached file. If it is a DPR, prepare the DPR with every staff, labour, sub-contractor and equipment count.');ta.style.height='auto'};
  ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&window.innerWidth>900){e.preventDefault();$('#aiForm').requestSubmit()}};
  if(prefill)aiSend(prefill);
}
const QA=[['📋','Write today\'s DPR','Tell me the manpower & works','Write today\'s DPR: '],['📎','Upload a DPR or report','I\'ll read every number','📎'],['✉️','Follow-up email','Chase overdue IPAs','Email the consultant to follow up all overdue IPAs'],['💰','Pending payments','What\'s awaiting & with whom','Which payments are pending and with whom?'],['📊','Weekly summary','Progress & payments for my senior','Weekly progress & payment summary for my senior'],['🏗️','Photo gaps','Stages with no photos','Which construction stages have no photos yet?']];
function drawAiFiles(){const b=$('#aiFiles');if(b)b.innerHTML=chatFiles.map((f,i)=>`<span class="fchip"><b>${/pdf$/i.test(f.name)?'PDF':/wav$/i.test(f.name)?'🎤':'IMG'}</b>${esc(f.name)}<button type="button" data-act="ai-rmfile" data-i="${i}" aria-label="Remove">×</button></span>`).join('')}
let typedUpTo=-1;
function drawChat(){
  const c=$('#chat');if(!c)return;
  const first=(settings.full_name||'').split(' ')[0];
  c.innerHTML=(chat.length?'':`<div class="aihello">${AIAV}<h3>${first?`Hello ${esc(first)}, how`:'How'} can I help today?</h3><p>I can see your projects, register, DPRs, weekly reports and photos. I fill in dates, references and amounts for you.</p>
   <div class="qa">${QA.map(q=>`<button class="qac" data-act="ai-sugg" data-t="${esc(q[3])}"><span class="qi">${q[0]}</span><b>${esc(q[1])}</b><small>${esc(q[2])}</small></button>`).join('')}</div></div>`)+
   chat.map((m,i)=>m.role==='user'?`<div class="mrow me"><div class="msg me">${esc(m.text)}${m.fnames?.length?`<div class="mfiles">${m.fnames.map(n=>`<span>📎 ${esc(n)}</span>`).join('')}</div>`:''}</div><span class="mt0">${m.t||''}</span></div>`
    :`<div class="mrow ai">${AIAV}<div class="mcol"><div class="msg ai">${m.text?`<div class="mtxt" data-i="${i}">${md(m.text)}</div>`:''}${(m.actions||[]).map((a,j)=>actionCard(a,i,j)).join('')}</div><div class="mt0">${m.t||''}${m.text?` · <button class="link sm2" data-act="ai-copymsg" data-i="${i}">Copy</button>`:''}</div></div></div>`).join('')+
   (aiBusy?`<div class="mrow ai">${AIAV}<div class="msg ai typing"><span></span><span></span><span></span><em>${aiBusyLabel||'Thinking'}</em></div></div>`:'');
  const last=chat.length-1,lm=chat[last];
  if(lm&&lm.role==='assistant'&&lm.text&&typedUpTo<last&&!REDUCED){typedUpTo=last;const el=c.querySelector(`.mtxt[data-i="${last}"]`);if(el)typeIn(el)}else typedUpTo=Math.max(typedUpTo,last);
  requestAnimationFrame(()=>{c.scrollTop=c.scrollHeight});
}
function typeIn(el){
  const nodes=[];const walk=n=>{n.childNodes.forEach(ch=>{if(ch.nodeType===3){nodes.push([ch,ch.textContent]);ch.textContent=''}else walk(ch)})};walk(el);
  const total=nodes.reduce((s,x)=>s+x[1].length,0),step=Math.max(2,Math.ceil(total/90));let k=0,pos=0;
  const c=$('#chat'),tick=()=>{let left=step;while(left>0&&k<nodes.length){const [n,t]=nodes[k],take=Math.min(left,t.length-pos);n.textContent+=t.slice(pos,pos+take);pos+=take;left-=take;if(pos>=t.length){k++;pos=0}}if(c)c.scrollTop=c.scrollHeight;if(k<nodes.length)requestAnimationFrame(tick)};tick();
}
let aiBusyLabel='';
/* voice message in chat */
let chatRec=null;
async function chatMic(){
  const b=$('#aiMic');
  if(chatRec){chatRec.mr.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('Voice not supported here. Use your keyboard mic.');
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return toast('Microphone not allowed')}
  const mr=new MediaRecorder(stream),ch=[];mr.ondataavailable=e=>e.data.size&&ch.push(e.data);
  mr.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());b?.classList.remove('rec');chatRec=null;try{const w=await toWav(new Blob(ch,{type:mr.mimeType}));chatFiles.push(w);drawAiFiles();aiSend($('#aiIn').value.trim()||'Listen to my voice message and do what I ask.')}catch{toast('Could not read the recording')}};
  chatRec={mr,stream};mr.start();b?.classList.add('rec');toast('Recording… tap the mic again to send');
}
function actionCard(a,i,j){
  const k=`data-i="${i}" data-j="${j}"`,v=a.input||{};
  if(a.name==='draft_email')return`<div class="acard"><div class="ah">✉️ Email draft</div>${v.to?`<div class="small"><b>To:</b> ${esc(v.to)}</div>`:''}${v.cc?`<div class="small"><b>Cc:</b> ${esc(v.cc)}</div>`:''}<div class="small"><b>Subject:</b> ${esc(v.subject)}</div><pre class="mail">${esc(v.body)}</pre><div class="btns"><button class="btn sm pri" data-act="ai-copy" ${k}>Copy</button><button class="btn sm" data-act="ai-mail" ${k}>Open in email app</button></div></div>`;
  if(a.name==='prepare_dpr'){const t=totals(preFromAI(v));return`<div class="acard"><div class="ah">📋 DPR ready · ${esc(fmtDate(v.date))}</div><div class="small mute">Staff ${t.st} · Labour ${t.lb} · Sub-con ${t.sb} · <b>Total ${t.all}</b> · Equipment ${t.eq} · ${(v.tasks||[]).length} tasks</div><div class="btns"><button class="btn sm pri" data-act="ai-dpr" ${k}>Review & save</button></div></div>`}
  if(a.name==='prepare_document')return`<div class="acard"><div class="ah">📄 New ${esc(v.category||'document')}</div><div class="small"><b>${esc(v.title)}</b>${v.amount!=null?' · '+money(v.amount):''}${v.status?' · '+esc(v.status):''}</div><div class="btns"><button class="btn sm pri" data-act="ai-doc" ${k}>Review & save</button></div></div>`;
  if(a.name==='update_document'){const d=docs.find(x=>x.id===v.document_id);return`<div class="acard"><div class="ah">🔄 Update ${esc(d?.title||'document')}</div><div class="small">${v.status?`Status → <b>${esc(v.status)}</b> `:''}${v.with_party?`· With → <b>${esc(v.with_party)}</b> `:''}${v.due?`· Due → <b>${esc(fmtDate(v.due))}</b>`:''}${v.note?`<br><span class="mute">${esc(v.note)}</span>`:''}</div><div class="btns">${a.done?'<span class="stamp c-green">Applied</span>':`<button class="btn sm pri" data-act="ai-upd" ${k}>Apply</button>`}</div></div>`}
  return'';
}
async function aiSend(text){
  if(aiBusy)return;const files=chatFiles;chatFiles=[];drawAiFiles();
  const um={role:'user',text,fnames:files.map(f=>f.name),t:tnow()};chat.push(um);aiBusy=true;aiBusyLabel=files.length?'Reading your file':'Thinking';const inp=$('#aiIn');if(inp)inp.value='';drawChat();
  if(files.length){try{um.parts=await fileParts(files)}catch(e){aiBusy=false;chat.push({role:'assistant',text:'⚠️ '+e.message});drawChat();return}}
  const messages=chat.slice(-16).map(m=>({role:m.role==='user'?'user':'assistant',content:m.role==='user'?(m===um&&m.parts?[...m.parts,{type:'text',text:m.text}]:m.text+(m.fnames?.length?` [attached: ${m.fnames.join(', ')}]`:'')):((m.text||'')+(m.actions?.length?`\n[I prepared: ${m.actions.map(a=>a.name+' '+JSON.stringify(a.input).slice(0,300)).join('; ')}]`:''))||'(done)'}));
  try{
    const r=await callAI({system:aiSystem(),messages,tools:AI_TOOLS,max_tokens:6000});
    const blocks=r.content||[];
    chat.push({role:'assistant',t:tnow(),text:blocks.filter(b=>b.type==='text').map(b=>b.text).join('\n').trim(),actions:blocks.filter(b=>b.type==='tool_use').map(b=>({name:b.name,input:b.input}))});
  }catch(e){chat.push({role:'assistant',t:tnow(),text:'⚠️ '+(e.message||'AI error')+(String(e.message).match(/not found|404|FunctionsFetchError|Failed to send/i)?'\n\nThe AI function isn\'t set up in Supabase yet. Follow the AI setup steps.':'')})}
  aiBusy=false;drawChat();
}
function aiAct(t){
  const a=chat[+t.dataset.i]?.actions?.[+t.dataset.j];if(!a)return;const v=a.input||{},act=t.dataset.act;
  if(act==='ai-copy'){const txt=(v.to?`To: ${v.to}\n`:'')+(v.cc?`Cc: ${v.cc}\n`:'')+`Subject: ${v.subject}\n\n${v.body}`;navigator.clipboard.writeText(txt).then(()=>toast('Email copied'),()=>toast('Copy failed, select the text and copy'))}
  else if(act==='ai-mail'){location.href=`mailto:${encodeURIComponent(v.to||'')}?subject=${encodeURIComponent(v.subject||'')}${v.cc?'&cc='+encodeURIComponent(v.cc):''}&body=${encodeURIComponent(v.body||'')}`}
  else if(act==='ai-dpr'){if(dprMissing)return toast('Run the DPR setup script first');dprForm(null,preFromAI(v))}
  else if(act==='ai-doc'){docForm(null,{category:CATS.includes(v.category)?v.category:'Other',project:projects.some(p=>p.id===v.project_id)?v.project_id:'',title:v.title||'',ref:v.ref||'',party:v.party||'',amount:v.amount??'',status:STATUSES.includes(v.status)?v.status:'Draft',withp:WITH.includes(v.with_party)?v.with_party:'Me',submitted:v.submitted||'',due:v.due||'',notes:v.notes||'',link:'',files:[],history:[]})}
  else if(act==='ai-upd')applyUpdate(a,t);
}
async function applyUpdate(a,btn){
  const v=a.input,d=docs.find(x=>x.id===v.document_id);if(!d)return toast('Document not found');
  const st=STATUSES.includes(v.status)?v.status:d.status,w=WITH.includes(v.with_party)?v.with_party:d.withp,now=new Date().toISOString();
  btn.disabled=true;
  const row={status:st,with_party:w,updated_at:now,history:[...d.history,{t:now,status:st,withp:w,note:(v.note||'Updated')+' (via AI)'}]};if(v.due)row.due=v.due;
  const {error}=await sb.from('documents').update(row).eq('id',d.id);
  if(error){btn.disabled=false;return toast(errMsg(error))}
  a.done=true;toast('Updated');await refresh(true);drawChat();
}
/* AI photo sorting */
async function smallB64(file,max=768){
  const bmp=await createImageBitmap(file);const sc=Math.min(1,max/Math.max(bmp.width,bmp.height));
  const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',0.7).split(',')[1];
}
function sortOpen(){
  if(ppMissing)return toast('Run the photos setup script first');
  sortItems=[];
  openSheet(`<div class="ph"><div><div class="cat">Powered by Gemini</div><h2>✨ AI sort photos</h2></div><button class="x" data-act="close" aria-label="Close">×</button></div>
  <p class="mute" style="margin-top:0">Pick many site photos at once. AI looks at each one, puts it in the right construction stage and writes a short description. You check, then save all.</p>
  <div class="form" style="margin-bottom:12px"><label>Project<select id="sortProj">${opts(projOpts(ppProj),ppProj||soleOngoing(),'No project')}</select></label><label>Date taken<input id="sortDate" type="date" value="${today()}"></label></div>
  <label class="btn pri" style="width:max-content">Choose photos<input id="sortIn" type="file" accept="image/*" multiple hidden></label>
  <div id="sortList" class="sortlist"></div><p id="formMsg" class="small late" role="alert"></p><div id="sortSave"></div>`);
  $('#sortIn').onchange=async e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;await sortRun(fs)};
}
async function sortRun(files){
  const msg=$('#formMsg');msg.textContent='';
  const start=sortItems.length;files.forEach(f=>sortItems.push({file:f,url:URL.createObjectURL(f),stage:'',location:'',desc:'',state:'…'}));drawSort();
  for(let i=start;i<sortItems.length;i+=6){
    const batch=sortItems.slice(i,i+6);batch.forEach(x=>x.state='AI is looking…');drawSort();
    try{
      const content=[];for(let k=0;k<batch.length;k++){content.push({type:'text',text:`Photo ${k}:`});content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:await smallB64(batch[k].file)}})}
      content.push({type:'text',text:`Classify each photo into exactly one of these construction stages: ${JSON.stringify([...STAGES,'Other'])}. Give a short location hint only if visible (e.g. "Footings", "Ground floor slab"), and a one-line factual description of the work shown.`});
      const r=await callAI({max_tokens:1500,system:'You are a construction site photo classifier for a UAE building contractor. Be accurate and factual.',messages:[{role:'user',content}],tools:[{name:'classify_photos',description:'Return the stage for each photo',input_schema:{type:'object',properties:{items:{type:'array',items:{type:'object',properties:{index:{type:'integer'},stage:{type:'string'},location_hint:{type:'string'},description:{type:'string'}},required:['index','stage','description']}}},required:['items']}}],tool_choice:{type:'tool',name:'classify_photos'}});
      const out=(r.content||[]).find(b=>b.type==='tool_use')?.input?.items||[];
      batch.forEach((x,k)=>{const o=out.find(z=>z.index===k)||{};x.stage=[...STAGES,'Other'].includes(o.stage)?o.stage:'Other';x.location=o.location_hint||'';x.desc=o.description||'';x.state=''});
    }catch(e){batch.forEach(x=>{x.state='';x.stage=x.stage||''});msg.textContent='AI: '+(e.message||'error')+'. You can still choose stages yourself.'}
    drawSort();
  }
}
function drawSort(){
  const l=$('#sortList');if(!l)return;
  l.innerHTML=sortItems.map((x,i)=>`<div class="sortrow"><img src="${x.url}" alt=""><div class="sortf">${x.state?`<span class="mute small">${esc(x.state)}</span>`:''}
   <select data-si="${i}" data-k="stage">${opts([...STAGES,'Other'],x.stage,'Choose stage')}</select>
   <input data-si="${i}" data-k="location" value="${esc(x.location)}" placeholder="Location">
   <input data-si="${i}" data-k="desc" value="${esc(x.desc)}" placeholder="Description"></div>
   <button type="button" class="x sm" data-act="sort-rm" data-i="${i}" aria-label="Remove">×</button></div>`).join('');
  $('#sortSave').innerHTML=sortItems.length&&!sortItems.some(x=>x.state)?`<button class="btn pri" data-act="sort-save" style="margin-top:12px">Save ${sortItems.length} photos into stages</button>`:'';
  l.oninput=l.onchange=e=>{const i=e.target.dataset.si;if(i!=null)sortItems[+i][e.target.dataset.k]=e.target.value};
}
async function sortSave(btn){
  if(sortItems.some(x=>!x.stage)){$('#formMsg').textContent='Choose a stage for every photo.';return}
  busy=true;btn.disabled=true;const proj=$('#sortProj').value,date=$('#sortDate').value||today();
  const groups={};sortItems.forEach(x=>{const key=x.stage+'|'+x.location;(groups[key]=groups[key]||[]).push(x)});
  try{let n=0;
    for(const key in groups){const g=groups[key],photos=[];
      for(const x of g){btn.textContent=`Uploading ${++n} of ${sortItems.length}…`;const f=await compress(x.file);const path=await upload(f);photos.push({path,name:f.name,size:f.size})}
      const {error}=await sb.from('progress_photos').insert({project_id:proj||null,stage:g[0].stage,location:g[0].location,taken_on:date,note:[...new Set(g.map(x=>x.desc).filter(Boolean))].join('\n'),photos});
      if(error)throw error}
    busy=false;closeSheet();toast('Photos saved into stages');if(proj)ppProj=proj;view='photos';refresh(true);
  }catch(e){busy=false;btn.disabled=false;btn.textContent='Try again';$('#formMsg').textContent=errMsg(e)}
}

/* ---------- Quick upload: drag & drop, paste, Share menu, + button ---------- */
let qQueue=[],qBusy=false;
const QTYPES={dpr:['📋','Daily progress report (DPR)'],weekly:['🗓️','Weekly progress report'],photos:['🏗️','Progress photos / videos'],sort:['✨','Progress photos — AI sorts into stages'],document:['📄','Register document (IPA, VO, invoice, letter…)']};
const isMediaF=f=>/^image\/|^video\//.test(f.type||'')||/\.(jpe?g|png|webp|heic|gif|mp4|mov|webm|3gp|m4v)$/i.test(f.name);
const isPdfF=f=>f.type==='application/pdf'||/\.pdf$/i.test(f.name);
function quickUpload(files){
  files=[...files].filter(f=>f&&f.size);if(!files.length)return;
  if(!loaded)return toast('Log in first');
  const media=files.filter(isMediaF),other=files.filter(f=>!isMediaF(f));
  if(!other.length&&!ppMissing){qQueue=[];return quickDateSheet(media)}
  qQueue=[];
  if(media.length)qQueue.push({files:media,type:media.length>1?'sort':'photos',guess:true});
  other.forEach(f=>qQueue.push({files:[f],type:isPdfF(f)?'':'document',guess:!isPdfF(f)}));
  quickSheet();classifyQueue();
}
function quickSheet(){
  if(!qQueue.length)return;
  openSheet(`<div class="ph"><div><div class="cat">Quick upload</div><h2>Where should these go?</h2></div><button class="x" data-act="q-cancel" aria-label="Close">×</button></div>
  <p class="mute small" style="margin-top:0">AI checks each file and picks the right place. Change it if needed, then tap <b>Open</b>.</p>
  <div class="qlist2">${qQueue.map((q,i)=>`<div class="qitem">
    <div class="qthumbs">${q.files.slice(0,4).map(f=>isMediaF(f)&&/^image\//.test(f.type)?`<img src="${URL.createObjectURL(f)}" alt="">`:`<span class="qfi">${isPdfF(f)?'PDF':isMediaF(f)?'VID':esc((f.name.split('.').pop()||'FILE').slice(0,4).toUpperCase())}</span>`).join('')}${q.files.length>4?`<span class="qfi">+${q.files.length-4}</span>`:''}</div>
    <div class="qinfo"><b>${q.files.length>1?`${q.files.length} files`:esc(q.files[0].name)}</b>
     <select data-qi="${i}" aria-label="Destination">${q.type?'':'<option value="">AI is checking…</option>'}${Object.entries(QTYPES).filter(([k])=>q.files.every(isMediaF)?['photos','sort'].includes(k):!['photos','sort'].includes(k)||k==='photos').map(([k,v])=>`<option value="${k}"${q.type===k?' selected':''}>${v[0]} ${esc(v[1])}</option>`).join('')}</select>
     ${q.why?`<small class="mute">${esc(q.why)}</small>`:''}</div>
    <button class="btn sm pri" data-act="q-open" data-i="${i}" ${q.type?'':'disabled'}>Open</button></div>`).join('')}</div>`);
  $('#panel').querySelectorAll('select[data-qi]').forEach(s=>s.onchange=e=>{qQueue[+e.target.dataset.qi].type=e.target.value;qQueue[+e.target.dataset.qi].why='';quickSheet()});
}
async function firstPageB64(f){if(isPdfF(f)){const c=(await fileCanvases(f))[0];return c?canvasB64(c,1000):null}if(/^image\//.test(f.type))return smallB64(f,1000);return null}
async function classifyQueue(){
  const todo=qQueue.map((q,i)=>({q,i})).filter(x=>!x.q.type||x.q.guess);if(!todo.length||offline){qQueue.forEach(q=>{if(!q.type)q.type='document'});quickSheet();return}
  try{
    const content=[];
    for(const {q,i} of todo){const f=q.files[0];content.push({type:'text',text:`Item ${i}: ${q.files.length} file(s), first file "${f.name}" (${f.type||'unknown type'})`});try{const b=await firstPageB64(f);if(b)content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:b}})}catch{}}
    content.push({type:'text',text:'For each item decide where it belongs in a contractor QS app: "dpr" = a daily progress report; "weekly" = a weekly progress report; "photos" = one site progress photo/video; "sort" = several site photos to sort by construction stage; "document" = any other document (IPA/payment application, invoice, variation, RFI, NCR, letter, BOQ, tender, contract, measurement sheet). Also give the document category if "document".'});
    const r=await callAI({max_tokens:1200,system:'You sort uploaded construction files. Be decisive.',messages:[{role:'user',content}],tools:[{name:'route_files',description:'Destination per item',input_schema:{type:'object',properties:{items:{type:'array',items:{type:'object',properties:{index:{type:'integer'},type:{type:'string',description:'dpr, weekly, photos, sort or document'},category:{type:'string'},reason:{type:'string',description:'very short, e.g. "Daily progress report 21 Nov"'}},required:['index','type']}}},required:['items']}}],tool_choice:{type:'tool',name:'route_files'}});
    const out=(r.content||[]).find(b=>b.type==='tool_use')?.input?.items||[];
    out.forEach(o=>{const q=qQueue[o.index];if(!q||!QTYPES[o.type])return;if(q.files.every(isMediaF)&&!['photos','sort'].includes(o.type))return;q.type=o.type==='photos'&&q.files.length>1?'sort':o.type;q.why=o.reason||'';q.category=o.category||'';q.guess=false});
  }catch(e){toast('AI could not check the files — choose where they go')}
  qQueue.forEach(q=>{if(!q.type)q.type='document'});
  if($('.qlist2'))quickSheet();
}
async function quickOpen(i){
  const q=qQueue.splice(+i,1)[0];if(!q)return;const files=q.files;
  if(q.type==='dpr'||q.type==='weekly'){if(dprMissing)return toast('DPR is not set up');dprForm(null,null,q.type==='weekly'?'week':'dpr');await new Promise(r=>setTimeout(r,60));aiFillDpr(files)}
  else if(q.type==='sort'){sortOpen();await new Promise(r=>setTimeout(r,60));sortRun(files)}
  else if(q.type==='photos'){ppForm(null,'');files.forEach(f=>ppNew.push(f));drawPP();toast('Now tap 🎤 and describe the work')}
  else{docForm(null);files.forEach(f=>pendingFiles.push(f));drawFiles();aiFillDoc(files,q.category)}
}
async function aiFillDoc(files,cat){
  const f=$('#docForm');if(!f||offline)return;const readable=files.filter(x=>isPdfF(x)||/^image\//.test(x.type));if(!readable.length)return;
  const msg=$('#formMsg');msg.className='full small mute';msg.textContent='✨ AI is reading the document to fill the fields…';
  try{
    const r=await callAI({max_tokens:2000,system:`You read construction documents for a QS register (UAE). Today is ${today()}. Projects: ${JSON.stringify(projects.map(p=>({id:p.id,name:p.name,client:p.client})))}. Categories: ${JSON.stringify(CATS)}. Statuses: ${JSON.stringify(STATUSES)}. Never invent amounts or references.`,messages:[{role:'user',content:[...await fileParts(readable.slice(0,2)),{type:'text',text:'Fill the register entry for this document.'+(cat?` It looks like: ${cat}.`:'')}]}],tools:[AI_TOOLS.find(t=>t.name==='prepare_document')],tool_choice:{type:'tool',name:'prepare_document'}});
    const v=(r.content||[]).find(b=>b.type==='tool_use')?.input;if(!v||!$('#docForm'))return;
    const set=(k,val)=>{if(val==null||val==='')return;const el=f.elements[k];if(!el||el.value)return;el.value=val;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1600)};
    if(CATS.includes(v.category)){f.elements.category.value=v.category}
    if(projects.some(p=>p.id===v.project_id))f.elements.project.value=v.project_id;
    set('title',v.title);set('ref',v.ref);set('party',v.party);set('amount',v.amount);set('submitted',v.submitted);set('due',v.due);set('notes',v.notes);
    if(STATUSES.includes(v.status))f.elements.status.value=v.status;if(WITH.includes(v.with_party))f.elements.withp.value=v.with_party;
    msg.textContent='✓ AI filled the fields from the document. Check them, then Save.';
  }catch(e){msg.textContent='Could not read the document automatically. Fill the fields and Save.'}
}
function addMenu(){
  openSheet(`<div class="ph"><h2>Add</h2><button class="x" data-act="close" aria-label="Close">×</button></div>
  <div class="addgrid">
   <label class="addc pri"><span>⬆️</span><b>Upload files</b><small>PDF, photos, videos — AI puts them in the right place</small><input id="quickIn" type="file" multiple hidden accept="image/*,video/*,application/pdf,.xlsx,.xls,.docx,.doc,.csv"></label>
   <button class="addc" data-act="add-doc"><span>📄</span><b>Register document</b><small>IPA, VO, RFI, invoice…</small></button>
   <button class="addc" data-act="dpr-quick"><span>📋</span><b>Daily report (DPR)</b><small>Manpower + photos → AI writes it</small></button>
   <button class="addc" data-act="pp-new" data-s=""><span>📷</span><b>Progress photos</b><small>Take photos & speak details</small></button>
   <button class="addc" data-act="wk-new"><span>🗓️</span><b>Weekly report</b><small>Upload or build from DPRs</small></button>
   <button class="addc" data-act="ai"><span>✨</span><b>Ask the AI</b><small>Emails, summaries, questions</small></button>
  </div>
  ${window.Capacitor?'':'<p class="small mute" style="margin:14px 0 0">💡 On the laptop you can also <b>drag files</b> onto the app, or <b>paste</b> with Ctrl + V.</p>'}`);
  $('#quickIn').onchange=e=>{const fs=[...e.target.files];e.target.value='';quickUpload(fs)};
}
/* drag & drop anywhere + paste */
{let dragN=0;const ov=()=>$('#dropov')||(document.body.insertAdjacentHTML('beforeend','<div class="dropov" id="dropov" hidden><div><div class="dri">⬆️</div><b>Drop files to upload</b><span>DPR, weekly report, photos, IPA, invoices… AI puts each one in the right place</span></div></div>'),$('#dropov'));
 const hasFiles=e=>[...(e.dataTransfer?.types||[])].includes('Files');
 addEventListener('dragenter',e=>{if(!hasFiles(e)||!user)return;e.preventDefault();dragN++;ov().hidden=false});
 addEventListener('dragover',e=>{if(hasFiles(e)&&user)e.preventDefault()});
 addEventListener('dragleave',e=>{if(!hasFiles(e))return;dragN=Math.max(0,dragN-1);if(!dragN)ov().hidden=true});
 addEventListener('drop',e=>{if(!hasFiles(e))return;e.preventDefault();dragN=0;ov().hidden=true;
   const tgt=e.target.closest&&e.target.closest('#ppForm,#dprForm,#docForm,#aiForm,#sortList');const fs=[...e.dataTransfer.files];if(!fs.length)return;
   if(tgt&&tgt.id==='ppForm'){fs.forEach(f=>ppNew.push(f));drawPP();return}
   if(tgt&&tgt.id==='docForm'){fs.forEach(f=>pendingFiles.push(f));drawFiles();return}
   if(tgt&&tgt.id==='aiForm'){chatFiles.push(...fs);drawAiFiles();return}
   if(tgt&&tgt.id==='dprForm'){aiFillDpr(fs);return}
   quickUpload(fs)});
 addEventListener('paste',e=>{const fs=[...(e.clipboardData?.files||[])];if(!fs.length||!user)return;const a=document.activeElement;if(a&&a.id==='aiIn'){e.preventDefault();chatFiles.push(...fs);drawAiFiles();return}e.preventDefault();quickUpload(fs)});
}
/* files opened from Windows right-click menu / "Open with" */
let launchFiles=[],launchT;
if('launchQueue' in window)window.launchQueue.setConsumer(async p=>{if(!p.files||!p.files.length)return;for(const h of p.files){try{launchFiles.push(await h.getFile())}catch{}}clearTimeout(launchT);launchT=setTimeout(flushLaunch,700)});
function flushLaunch(){if(!launchFiles.length)return;if(!loaded){launchT=setTimeout(flushLaunch,800);return}const fs=launchFiles;launchFiles=[];quickUpload(fs)}
/* files shared to the Android app from the phone's Share menu */
async function takeNativeShared(){
  const N=window.ADCCNative;if(!N||!loaded||!user)return;let raw='';try{raw=N.takeShared()}catch{return}if(!raw)return;
  let list=[];try{list=JSON.parse(raw)}catch{return}const files=[];
  for(const it of list){try{const url=window.Capacitor?.convertFileSrc?Capacitor.convertFileSrc(it.path):'file://'+it.path;const r=await fetch(url);const b=await r.blob();files.push(new File([b],it.name||'file',{type:it.type||b.type||''}))}catch{}}
  if(files.length){toast(`Received ${files.length} file${files.length>1?'s':''}`);quickUpload(files)}else toast('Could not read the shared files');
}
addEventListener('adccshare',()=>setTimeout(takeNativeShared,300));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')setTimeout(takeNativeShared,400)});
/* files shared from Windows / Android Share menu */
async function takeShared(){
  if(!/[?&]share=1/.test(location.search)||!('caches' in window))return;
  history.replaceState(null,'',location.pathname);
  try{const c=await caches.open('adcc-share'),lr=await c.match('/share/list');if(!lr)return;const list=await lr.json(),files=[];
    for(let i=0;i<list.length;i++){const r=await c.match('/share/'+i);if(r)files.push(new File([await r.blob()],list[i].name,{type:list[i].type}))}
    for(const k of await c.keys())await c.delete(k);if(files.length)quickUpload(files)}catch{}
}

/* ---------- login ---------- */
function showLogin(){
  $('#login').hidden=false;$('#gate').hidden=true;
  const f=$('#loginForm');f.reset();$('#loginErr').textContent='';setMode(false);
}
function setMode(s){
  signup=s;$('#confirmWrap').hidden=!s;
  $('#loginBtn').textContent=s?'Create account':'Log in';
  $('#loginSub').textContent=s?'Choose a username and password':'Log in with your username and password';
  $('#swapBtn').textContent=s?'Already have an account? Log in':'New user? Create an account';
  $('#loginForm').password.autocomplete=s?'new-password':'current-password';
}
$('#swapBtn').onclick=()=>{setMode(!signup);$('#loginErr').textContent=''};
$('#loginForm').onsubmit=async e=>{
  e.preventDefault();const f=e.target,err=$('#loginErr'),btn=$('#loginBtn');
  const un=f.username.value.trim().toLowerCase(),pw=f.password.value;
  if(!/^[a-z0-9._-]{3,30}$/.test(un)){err.textContent='Username: 3–30 letters or numbers, no spaces.';return}
  if(pw.length<6){err.textContent='Password must be at least 6 characters.';return}
  if(signup&&pw!==f.confirm.value){err.textContent='Passwords don\'t match.';return}
  btn.disabled=true;err.textContent='';btn.textContent=signup?'Creating…':'Logging in…';
  const email=un+'@'+EMAIL_DOMAIN;
  try{
    if(signup){
      const {data,error}=await sb.auth.signUp({email,password:pw});
      if(error)throw error;
      if(!data.session){err.textContent='Account created, but "Confirm email" is still ON in Supabase. Turn it off (Authentication → Sign In / Providers → Email), then log in.';setMode(false);return}
    }else{
      const {error}=await sb.auth.signInWithPassword({email,password:pw});if(error)throw error;
    }
  }catch(ex){
    const m=(ex.message||'').toLowerCase();
    err.textContent=m.includes('invalid login')?'Wrong username or password.':m.includes('already')?'That username is already taken.':m.includes('not confirmed')?'Account not confirmed. Turn off "Confirm email" in Supabase, or confirm the user there.':m.includes('fetch')?'No internet connection.':(ex.message||'Something went wrong.');
  }finally{btn.disabled=false;btn.textContent=signup?'Create account':'Log in'}
};
sb.auth.onAuthStateChange((ev,session)=>{
  const u=session?.user||null;
  if(u&&(!user||user.id!==u.id)){user=u;$('#login').hidden=true;animateNext=true;gate('Loading your register…');loaded=false;settings={};logoUrl='';refresh()}
  else if(!u&&ev!=='INITIAL_SESSION'||(!u&&!user)){user=null;docs=[];projects=[];loaded=false;closeSheet();showLogin()}
  else if(u)user=u;
});

/* ---------- events ---------- */
function go(v){view=v;animateNext=true;render();window.scrollTo(0,0)}
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-act]');if(!t)return;
  const a=t.dataset.act,id=t.dataset.id;
  if(a==='nav')go(t.dataset.v);
  else if(a==='add'){if(loaded)addMenu()}
  else if(a==='add-doc'){if(loaded)docForm(null)}
  else if(a==='q-open')quickOpen(t.dataset.i);
  else if(a==='q-cancel'){qQueue=[];closeSheet()}
  else if(a==='open')detail(id);
  else if(a==='close')closeSheet();
  else if(a==='edit')docForm(id);
  else if(a==='refresh'){toast('Refreshing…');refresh()}
  else if(a==='settings'){if(loaded)settingsForm()}
  else if(a==='logout'){busy=false;closeSheet();await sb.auth.signOut()}
  else if(a==='url')openUrl(t.dataset.u);
  else if(a==='file'){const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(t.dataset.p,3600);if(error)toast('Couldn\'t open file: '+error.message);else openUrl(data.signedUrl)}
  else if(a==='logo-rm'){const old=settings.logo_path;const {error}=await sb.from('settings').upsert({user_id:user.id,company:settings.company||null,logo_path:null});if(error)return toast(errMsg(error));await removeFiles([old]);await refresh(true);toast('Logo reset');settingsForm()}
  else if(a==='cat'){F.cat=t.dataset.c;render()}
  else if(a==='clear'){Object.assign(F,{q:'',cat:'All',proj:'',status:'',withp:''});render()}
  else if(a==='with'){Object.assign(F,{q:'',cat:'All',proj:'',status:'_open',withp:t.dataset.w});go('register')}
  else if(a==='go'){Object.assign(F,{q:'',cat:'All',proj:'',withp:'',status:{open:'_open',late:'_late',pend:'_pend',paid:'Paid'}[t.dataset.f]});go('register')}
  else if(a==='proj-open'){Object.assign(F,{q:'',cat:'All',status:'',withp:'',proj:id});go('register')}
  else if(a==='ai'){if(loaded)aiOpen()}
  else if(a==='ai-clear'){chat=[];typedUpTo=-1;chatFiles=[];drawAiFiles();drawChat()}
  else if(a==='ai-mic')chatMic();
  else if(a==='ai-copymsg'){const m=chat[+t.dataset.i];if(m)navigator.clipboard.writeText(m.text).then(()=>toast('Copied'),()=>toast('Copy failed'))}
  else if(a==='ai-rmfile'){chatFiles.splice(+t.dataset.i,1);drawAiFiles()}
  else if(a==='ai-sugg'){const t2=t.dataset.t;if(t2.startsWith('📎')){$('#aiFile').click();return}if(t2.endsWith(': ')){$('#aiIn').value=t2;$('#aiIn').focus()}else aiSend(t2)}
  else if(['ai-copy','ai-mail','ai-dpr','ai-doc','ai-upd'].includes(a))aiAct(t);
  else if(a==='ai-sort'){if(loaded)sortOpen()}
  else if(a==='sort-rm'){sortItems.splice(+t.dataset.i,1);drawSort()}
  else if(a==='sort-save')sortSave(t);
  else if(a==='pp-new'){if(loaded&&!ppMissing)ppForm(null,t.dataset.s);else if(ppMissing)go('photos')}
  else if(a==='theme'){document.documentElement.dataset.theme=t.dataset.t;try{localStorage.setItem('adcc-theme',t.dataset.t)}catch{}document.querySelectorAll('[data-act=theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===t.dataset.t))}
  else if(a==='pp-ai')ppAI();
  else if(a==='pp-delall')ppDelAll();
  else if(a==='pp-delall-yes')ppDelAllYes(t);
  else if(a==='v-start')startRec();
  else if(a==='v-stop'){recState?.mr?.state==='recording'&&recState.mr.stop()}
  else if(a==='v-del'){ppVoice=null;drawVoice()}
  else if(a==='pp-stage')stageSheet(t.dataset.s);
  else if(a==='pp-edit')ppForm(id);
  else if(a==='pp-rmkept'){ppRemoved.push(...ppKept.splice(+t.dataset.i,1));drawPP()}
  else if(a==='pp-rmnew'){ppNew.splice(+t.dataset.i,1);drawPP()}
  else if(a==='pp-del'){$('#delBox').innerHTML=`<div class="card" style="margin-top:12px"><p style="margin:0 0 10px">Delete these photos? This can't be undone.</p><div class="btns"><button type="button" class="btn danger" data-act="pp-delyes" data-id="${esc(id)}">Yes, delete</button><button type="button" class="btn" data-act="delno">Keep them</button></div></div>`}
  else if(a==='pp-delyes'){const x=pphotos.find(e=>e.id===id);const {error}=await sb.from('progress_photos').delete().eq('id',id);if(error)return toast(errMsg(error));await removeFiles((x?.photos||[]).map(f=>f.path));closeSheet();toast('Deleted');refresh(true)}
  else if(a==='lb')lbOpen(t.dataset.list,t.dataset.i);
  else if(a==='pp-mode'){ppMode=t.dataset.m;try{localStorage.setItem('ppMode',ppMode)}catch{}render()}
  else if(a==='pp-sel'){const p=t.dataset.p;ppSel.has(p)?ppSel.delete(p):ppSel.add(p);ppTick()}
  else if(a==='pp-selday'){const ps=[...document.querySelectorAll('.dtile')].filter(el=>el.closest('.ppday')===t.closest('.ppday')).map(el=>el.dataset.p);const allOn=ps.every(p=>ppSel.has(p));ps.forEach(p=>allOn?ppSel.delete(p):ppSel.add(p));ppTick()}
  else if(a==='pp-selall'){document.querySelectorAll('.dtile').forEach(el=>ppSel.add(el.dataset.p));ppTick()}
  else if(a==='pp-clear'){ppSel.clear();ppTick()}
  else if(a==='pp-copy')ppCopy();
  else if(a==='pp-folder')ppFolder();
  else if(a==='pp-dl')ppDownload();
  else if(a==='qd-more'){const fs=qdFiles;qdFiles=[];qQueue=[{files:fs,type:fs.length>1?'sort':'photos',guess:true}];quickSheet();classifyQueue()}
  else if(a==='lb-close'){$('#lb').hidden=true;$('#lbMedia').innerHTML=''}
  else if(a==='lb-prev'){lbIdx=(lbIdx-1+lbList.length)%lbList.length;lbShow()}
  else if(a==='lb-next'){lbIdx=(lbIdx+1)%lbList.length;lbShow()}
  else if(a==='dpr-new'){if(loaded&&!dprMissing)dprForm(null,null,'dpr');else if(dprMissing)go('dpr')}
  else if(a==='dpr-open')dprDetail(id);
  else if(a==='dpr-edit')dprForm(id,null,'dpr');
  else if(a==='dpr-add'){const l=t.dataset.l,box=document.querySelector(`[data-list="${l}"]`);box.insertAdjacentHTML('beforeend',l==='materials'?mrow({}):l==='tasks'?trow({}):qrow({},l));box.lastElementChild.querySelector('input').focus()}
  else if(a==='dpr-rmsrc'){if(t.dataset.k==='k')dprSrcRemoved.push(...dprSrcKept.splice(+t.dataset.i,1));else dprSrcNew.splice(+t.dataset.i,1);drawSrc()}
  else if(a==='dpr-rmrow'){t.parentElement.remove();menTotal()}
  else if(a==='dmode'){F2.mode=t.dataset.m;animateNext=true;render()}
  else if(a==='wk-new'){if(loaded)dprForm(null,null,'week')}
  else if(a==='wk-open')dprDetail(id,'week');
  else if(a==='wk-edit')dprForm(id,null,'week');
  else if(a==='wk-fromdpr')wkFromDprs();
  else if(a==='wk-email')wkEmail(id);
  else if(a==='wk-del'){$('#delBox').innerHTML=`<div class="card" style="margin-top:12px"><p style="margin:0 0 10px">Delete this weekly report? DPRs and photos are not affected.</p><div class="btns"><button class="btn danger" data-act="wk-delyes" data-id="${esc(id)}">Yes, delete</button><button class="btn" data-act="delno">Keep it</button></div></div>`}
  else if(a==='wk-delyes'){const {error}=await sb.from('weekly_reports').delete().eq('id',id);if(error)return toast(errMsg(error));closeSheet();toast('Deleted');refresh(true)}
  else if(a==='dpr-print'){const rep=$('#rep');if(!rep)return;const pa=document.createElement('div');pa.id='printArea';pa.innerHTML=rep.outerHTML;document.body.appendChild(pa);document.body.classList.add('printing');setTimeout(()=>{window.print();setTimeout(()=>{document.body.classList.remove('printing');pa.remove()},500)},400)}
  else if(a==='dpr-copyman'){const L=lastDpr($('#dprForm').elements.project.value);if(!L)return;const d=normDpr(L);['staff','labour','subs','others','equipment'].forEach(k=>{const box=document.querySelector(`[data-list="${k}"]`);box.querySelectorAll('.qrow').forEach(row=>{const n=row.querySelector('[data-k=name]').value.trim().toLowerCase(),m=d[k].find(x=>String(x.name).toLowerCase()===n);if(m)row.querySelector('[data-k=qty]').value=m.qty??''})});menTotal();toast('Copied numbers from '+fmtDate(L.date))}
  else if(a==='dpr-rmkept'){dprPhotosRemoved.push(...dprPhotosKept.splice(+t.dataset.i,1));drawPhotos()}
  else if(a==='dpr-quick'){if(dprMissing)go('dpr');else if(loaded)qdOpen()}
  else if(a==='dpr-xlsx')dprXlsxDownload(id,t);
  else if(a==='qd-rmph'){const x=QD.photos.splice(+t.dataset.i,1)[0];x?.url&&URL.revokeObjectURL(x.url);qdDraw()}
  else if(a==='qd-rmatt'){QD.att.splice(+t.dataset.i,1);qdDraw()}
  else if(a==='qd-vstart')qdStartRec();
  else if(a==='qd-vstop'){recState?.mr?.state==='recording'&&recState.mr.stop()}
  else if(a==='qd-vdel'){QD.voice=null;qdVoiceDraw()}
  else if(a==='qd-back'){$('#qdWarn').innerHTML='';$('#qdForm textarea')?.focus()}
  else if(a==='qd-force')qdCheck(true);
  else if(a==='dpr-rmnew'){dprPhotosNew.splice(+t.dataset.i,1);drawPhotos()}
  else if(a==='dpr-del'){$('#delBox').innerHTML=`<div class="card" style="margin-top:12px"><p style="margin:0 0 10px">Delete this daily report and its photos? This can't be undone.</p><div class="btns"><button class="btn danger" data-act="dpr-delyes" data-id="${esc(id)}">Yes, delete</button><button class="btn" data-act="delno">Keep it</button></div></div>`}
  else if(a==='dpr-delyes'){const r=dprs.find(x=>x.id===id);const {error}=await sb.from('dprs').delete().eq('id',id);if(error)return toast(errMsg(error));await removeFiles([...(r?.photos||[]),...((r?.details||{}).files||[])].map(f=>f.path));closeSheet();toast('Deleted');refresh(true)}
  else if(a==='proj-add')projForm(null);
  else if(a==='proj-edit')projForm(id);
  else if(a==='proj-del'){const {error}=await sb.from('projects').delete().eq('id',id);if(error)return toast(errMsg(error));closeSheet();toast('Project deleted');refresh(true)}
  else if(a==='rmkept'){removedFiles.push(...keptFiles.splice(+t.dataset.i,1));drawFiles()}
  else if(a==='rmnew'){pendingFiles.splice(+t.dataset.i,1);drawFiles()}
  else if(a==='del'){$('#delBox').innerHTML=`<div class="card" style="margin-top:12px"><p style="margin:0 0 10px">Delete this document and its attached files? This can't be undone.</p><div class="btns"><button class="btn danger" data-act="delyes" data-id="${esc(id)}">Yes, delete</button><button class="btn" data-act="delno">Keep it</button></div></div>`}
  else if(a==='delno')$('#delBox').innerHTML='';
  else if(a==='delyes'){
    const x=docs.find(d=>d.id===id);const {error}=await sb.from('documents').delete().eq('id',id);
    if(error)return toast(errMsg(error));await removeFiles((x?.files||[]).map(f=>f.path));closeSheet();toast('Deleted');refresh(true);
  }
});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('#lb')&&!$('#lb').hidden)$('#lb').hidden=true;else if(!$('#sheet').hidden)closeSheet()}});
let qT;document.addEventListener('input',e=>{if(e.target.id==='q'){F.q=e.target.value;clearTimeout(qT);qT=setTimeout(()=>{const box=document.querySelector('#main .list'),cnt=document.querySelector('#main .regcount');if(view!=='register'||!box){render();return}const tmp=document.createElement('div');tmp.innerHTML=registerView();const nb=tmp.querySelector('.list'),nc=tmp.querySelector('.regcount');box.replaceWith(nb);if(cnt&&nc)cnt.replaceWith(nc)},140)}});
document.addEventListener('change',e=>{if(e.target.id==='fDprProj'){F2.proj=e.target.value;render();return}if(e.target.id==='fPPProj'){ppProj=e.target.value;render();return}const m={fProj:'proj',fStatus:'status',fWith:'withp',fSort:'sort'}[e.target.id];if(m){F[m]=e.target.value;render()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&user&&loaded&&$('#sheet').hidden)refresh(true)});

if('serviceWorker' in navigator&&!window.Capacitor&&/^https?:$/.test(location.protocol)&&location.pathname.indexOf('/shell/')<0)navigator.serviceWorker.register('sw.js').catch(()=>{});
/* Android back button */
const CapApp=window.Capacitor?.Plugins?.App;
if(CapApp)CapApp.addListener('backButton',()=>{
  if($('#lb')&&!$('#lb').hidden)$('#lb').hidden=true;
  else if(!$('#sheet').hidden)closeSheet();
  else if(view!=='home')go('home');
  else CapApp.exitApp();
});
render();
}
