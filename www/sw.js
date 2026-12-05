// ADCC QS Register — keeps the app screens available offline (network first, cache fallback)
const C='adcc-shell-v2';
const SHELL=['./','index.html','style.css','app.js','supabase.js','logo.png','manifest.json','icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('adcc-shell')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  // Files shared from Windows / Android "Share" menu
  if(e.request.method==='POST'&&u.pathname.endsWith('/share-target')){
    e.respondWith((async()=>{const fd=await e.request.formData();const files=fd.getAll('files').filter(f=>f&&f.size);
      const c=await caches.open('adcc-share');for(const k of await c.keys())await c.delete(k);
      const names=[];for(let i=0;i<files.length;i++){const f=files[i];names.push({name:f.name,type:f.type});await c.put('/share/'+i,new Response(f,{headers:{'content-type':f.type||'application/octet-stream'}}))}
      await c.put('/share/list',new Response(JSON.stringify(names),{headers:{'content-type':'application/json'}}));
      return Response.redirect('./?share=1',303)})());return}
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(m=>m||caches.match('index.html'))));
});
