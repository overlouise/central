/* Central overlouise — service worker: abre rápido e funciona como app instalado.
   A página sempre tenta buscar a versão nova; sem internet, usa a última guardada. */
const VERSION='12b17a4f33';
const CACHE='central-'+VERSION;
const SHELL=['/','/index.html','/cloud.js','/config.js','/manifest.webmanifest','/icons/icon-192.png','/icons/icon-512.png','/icons/apple-touch-icon.png',
 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('central-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);
 if(r.method!=='GET')return;
 if(/supabase\.co$/.test(u.hostname))return; // dados e login: sempre direto, nunca do cache
 const shell=u.origin===location.origin||u.hostname==='cdn.jsdelivr.net';
 if(!shell)return;
 if(r.mode==='navigate'||/\/(index\.html|cloud\.js|config\.js)?$/.test(u.pathname)&&u.origin===location.origin){
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r.mode==='navigate'?'/':r,cp))}return res}).catch(()=>caches.match(r.mode==='navigate'?'/':r).then(m=>m||caches.match('/index.html'))));return}
 e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{if(res.ok&&(res.type==='basic'||res.type==='cors')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})));
});
