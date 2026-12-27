/* Central overlouise — camada de nuvem para a versão publicada (Vercel + Supabase).
   Dentro do Claude a central usa o banco do próprio Claude; aqui este arquivo oferece a mesma
   interface (db, assets, downloads) usando o Supabase, com login por e-mail e senha. */
(function(){
 'use strict';
 if(window.claude)return; // aberta dentro do Claude: não faz nada
 const C=window.CENTRAL_CONFIG||{};
 const BUCKET='arquivos';
 const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
 const okPath=p=>/^[A-Za-z0-9_-]{1,120}\/[A-Za-z0-9_-]{1,160}$/.test(p);
 let sb=null,uid=null,email='',loadedRes,loaded=new Promise(r=>loadedRes=r);
 const rows=new Map(),colL=new Map(),docL=new Map();
 window.CENTRAL_CLOUD={get email(){return email},setPassword:async pw=>{const{error}=await sb.auth.updateUser({password:pw});if(error)throw error},signOut:async()=>{try{await sb.auth.signOut()}catch(e){}try{sessionStorage.clear()}catch(e){}location.reload()}};

 /* ---------- tela de login ---------- */
 const css=`#cl{position:fixed;inset:0;z-index:1000;display:grid;place-items:center;padding:max(20px,env(safe-area-inset-top)) 20px max(20px,env(safe-area-inset-bottom));background:radial-gradient(120% 90% at 0% 0%,#8905bc 0%,#4a0a63 40%,#20052a 100%);font-family:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;color:#20052a}
#cl[hidden]{display:none}
#cl .cbox{width:100%;max-width:380px;background:#f7f3e9;border-radius:20px;padding:28px 22px;box-shadow:0 24px 60px #0006;display:grid;gap:14px}
#cl .clogo{width:52px;height:52px;border-radius:14px;background:#8905bc;display:grid;place-items:center;margin:0 auto 2px}
#cl .clogo svg{width:26px;height:26px;fill:#fff}
#cl h1{font-size:22px;font-weight:700;text-align:center;margin:0}
#cl p{font-size:14px;line-height:1.5;color:#5b4a63;text-align:center;margin:0}
#cl form{display:grid;gap:12px}
#cl label{display:grid;gap:6px;font-size:13px;font-weight:600}
#cl input{height:46px;border-radius:12px;border:1px solid #d9cfe0;background:#fff;padding:0 14px;font-size:16px;color:#20052a;outline:none}
#cl input:focus{border-color:#8905bc;box-shadow:0 0 0 3px #8905bc33}
#cl button{height:46px;border:0;border-radius:12px;background:#8905bc;color:#fff;font-size:15px;font-weight:600;cursor:pointer}
#cl button:disabled{opacity:.6}
#cl .clink{background:none;color:#8905bc;height:auto;padding:4px;font-size:13px;font-weight:600}
#cl .cerr{color:#c0264b;font-size:13px;min-height:0;text-align:center}
#cl .cok{color:#15803d;font-size:13px;text-align:center}
#cl .crow{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}`;
 const logo='<svg viewBox="0 0 24 24"><path d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z"/></svg>';
 let box=null,mode='in';
 function ui(){if(box)return box;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  box=document.createElement('div');box.id='cl';box.hidden=true;document.body.appendChild(box);return box}
 function show(html){ui();box.innerHTML=`<div class="cbox"><span class="clogo">${logo}</span>${html}</div>`;box.hidden=false}
 function hide(){if(box)box.hidden=true}
 function loginScreen(msg){
  const t={in:['Entrar na central','Use o e-mail e a senha da sua conta.','Entrar'],up:['Criar sua conta','Só no primeiro acesso. Depois, desative novos cadastros no Supabase.','Criar conta'],reset:['Esqueci a senha','Enviamos um link para você criar uma senha nova.','Enviar link']}[mode];
  show(`<h1>${t[0]}</h1><p>${t[1]}</p><form id="clf"><label>E-mail<input type="email" name="em" autocomplete="email" required value="${(email||'').replace(/"/g,'')}"></label>${mode!=='reset'?`<label>Senha<input type="password" name="pw" autocomplete="${mode==='up'?'new-password':'current-password'}" minlength="6" required></label>`:''}<p class="${msg&&msg.ok?'cok':'cerr'}" id="cle">${msg?msg.t:''}</p><button>${t[2]}</button></form>
  <div class="crow">${mode==='in'?'<button class="clink" data-m="reset">Esqueci a senha</button><button class="clink" data-m="up">Primeiro acesso</button>':'<button class="clink" data-m="in">Voltar para entrar</button>'}</div>`);
  const f=box.querySelector('#clf');setTimeout(()=>{const i=f.querySelector(mode==='in'&&email?'[name=pw]':'input');i&&i.focus()},50);
  box.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{mode=b.dataset.m;loginScreen()});
  f.onsubmit=async e=>{e.preventDefault();const err=box.querySelector('#cle'),btn=f.querySelector('button');err.className='cerr';err.textContent='';btn.disabled=true;
   const em=f.em.value.trim(),pw=f.pw?f.pw.value:'';email=em;
   try{
    if(mode==='in'){const{error}=await sb.auth.signInWithPassword({email:em,password:pw});if(error)throw error}
    else if(mode==='up'){const{data,error}=await sb.auth.signUp({email:em,password:pw});if(error)throw error;if(!data.session){mode='in';loginScreen({ok:1,t:'Conta criada. Confirme pelo link que chegou no seu e-mail e depois entre.'});return}}
    else{const{error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname});if(error)throw error;mode='in';loginScreen({ok:1,t:'Link enviado. Veja seu e-mail.'});return}
   }catch(x){const m=String(x&&x.message||'');err.textContent=/Invalid login/i.test(m)?'E-mail ou senha incorretos.':/confirm/i.test(m)?'Confirme seu e-mail antes de entrar.':/already|registered/i.test(m)?'Esse e-mail já tem conta. Entre com ele.':/Signups not allowed/i.test(m)?'Novos cadastros estão desativados.':/network|fetch/i.test(m)?'Sem conexão. Tente de novo.':(m||'Não deu certo. Tente de novo.')}
   finally{btn.disabled=false}};
 }
 /* tela de bloqueio da central (só a senha), usada quando o e-mail da conta está no config.js */
 function lockLogin(msg){
  const L=document.getElementById('lock'),F=document.getElementById('lockf');if(!L||!F){loginScreen(msg);return}
  hide();L.hidden=false;
  const t=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v};
  t('lt','Bem-vinda de volta');t('ld','Digite sua senha para entrar na central.');t('ln','');
  F.hidden=false;
  F.innerHTML=`<label class="label">Senha<span class="pw"><input class="input" type="password" name="pw" autocomplete="current-password" required></span></label><p class="lerr" id="lerr"${msg&&msg.ok?' style="color:#15803d"':''}>${msg?msg.t:''}</p><button class="btn">Entrar</button><button type="button" class="btn ghost sm" data-cl="reset" style="justify-self:center">Esqueci a senha</button>`;
  setTimeout(()=>{const i=F.querySelector('input');i&&i.focus()},60);
 }
 let lockBusy=false;
 document.addEventListener('submit',async e=>{if(uid||!sb||e.target.id!=='lockf'||!C.loginEmail)return;e.preventDefault();e.stopImmediatePropagation();if(lockBusy)return;
  const F=e.target,err=F.querySelector('#lerr'),btn=F.querySelector('button.btn:not(.ghost)'),pw=(F.querySelector('[name=pw]')||{}).value||'';
  if(!pw)return;lockBusy=true;err.style.color='';err.textContent='';btn.disabled=true;
  try{const{error}=await sb.auth.signInWithPassword({email:C.loginEmail,password:pw});if(error)throw error;try{sessionStorage.setItem('ovl-unlocked','1')}catch(x){}
   F.innerHTML='';document.getElementById('ld').textContent='Abrindo…'}
  catch(x){const m=String(x&&x.message||'');await new Promise(r=>setTimeout(r,500));err.textContent=/Invalid login/i.test(m)?'Senha incorreta.':/network|fetch/i.test(m)?'Sem conexão. Tente de novo.':(m||'Não deu certo. Tente de novo.');const i=F.querySelector('[name=pw]');if(i){i.value='';i.focus()}}
  finally{lockBusy=false;btn.disabled=false}},true);
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-cl=reset]');if(!b||uid||!sb)return;e.preventDefault();b.disabled=true;
  try{const{error}=await sb.auth.resetPasswordForEmail(C.loginEmail,{redirectTo:location.origin+location.pathname});if(error)throw error;lockLogin({ok:1,t:'Enviamos um link para o seu e-mail para criar uma senha nova.'})}catch(x){lockLogin({t:'Não consegui enviar o link agora.'})}});
 const signIn=m=>C.loginEmail?lockLogin(m):loginScreen(m);
 function newPassScreen(){
  show(`<h1>Nova senha</h1><p>Escolha a nova senha da sua conta.</p><form id="clf"><label>Nova senha<input type="password" name="pw" minlength="6" autocomplete="new-password" required></label><p class="cerr" id="cle"></p><button>Salvar senha</button></form>`);
  const f=box.querySelector('#clf');f.onsubmit=async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;try{const{error}=await sb.auth.updateUser({password:f.pw.value});if(error)throw error;hide();history.replaceState(null,'',location.pathname);location.reload()}catch(x){box.querySelector('#cle').textContent=x.message||'Não deu certo.'}finally{btn.disabled=false}}}
 function setupScreen(t){show(`<h1>Falta um passo</h1><p>${t}</p>`)}

 /* ---------- dados ---------- */
 const colOf=p=>p.split('/')[0];
 const snapCol=n=>{const pre=n+'/',docs=[];rows.forEach((d,p)=>{if(p.startsWith(pre))docs.push({id:p.slice(pre.length),exists:true,data:()=>clone(d)})});return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false},forEach:f=>docs.forEach(f)}};
 const snapDoc=p=>{const d=rows.get(p);return{id:p.split('/')[1],exists:d!==undefined,data:()=>clone(d),metadata:{fromCache:false}}};
 function emit(p){const c=colOf(p);(colL.get(c)||new Set()).forEach(cb=>{try{cb(snapCol(c))}catch(e){console.error(e)}});(docL.get(p)||new Set()).forEach(cb=>{try{cb(snapDoc(p))}catch(e){console.error(e)}})}
 function emitAll(){colL.forEach((s,c)=>s.forEach(cb=>{try{cb(snapCol(c))}catch(e){console.error(e)}}));docL.forEach((s,p)=>s.forEach(cb=>{try{cb(snapDoc(p))}catch(e){console.error(e)}}))}
 async function loadAll(){const all=[];for(let from=0;;from+=1000){const{data,error}=await sb.from('docs').select('path,data').range(from,from+999);if(error)throw error;all.push(...data);if(data.length<1000)break}
  const seen=new Set();all.forEach(r=>{seen.add(r.path);rows.set(r.path,r.data)});[...rows.keys()].forEach(p=>{if(!seen.has(p))rows.delete(p)})}
 let chan=null;
 function listen(){if(chan)sb.removeChannel(chan);chan=sb.channel('docs-'+uid).on('postgres_changes',{event:'*',schema:'public',table:'docs'},pl=>{
   if(pl.eventType==='DELETE'){const o=pl.old||{};if(o.owner&&o.owner!==uid)return;if(o.path&&rows.has(o.path)){rows.delete(o.path);emit(o.path)}return}
   const n=pl.new||{};if(n.owner!==uid||!n.path)return;const cur=rows.get(n.path);if(JSON.stringify(cur)===JSON.stringify(n.data))return;rows.set(n.path,n.data);emit(n.path)}).subscribe()}
 let lastSync=0;
 async function resync(){if(!uid||Date.now()-lastSync<4000)return;lastSync=Date.now();try{await loadAll();emitAll();listen()}catch(e){}}
 addEventListener('online',resync);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')resync()});

 const ref=p=>({
  get id(){return p.split('/')[1]},
  onSnapshot(cb,err){if(!okPath(p)){err&&err(new Error('caminho inválido'));return()=>{}}let s=docL.get(p);if(!s)docL.set(p,s=new Set());s.add(cb);loaded.then(()=>{if(s.has(cb))cb(snapDoc(p))}).catch(e=>err&&err(e));return()=>s.delete(cb)},
  async get(){await loaded;return snapDoc(p)},
  async set(data){if(!okPath(p))throw new Error('caminho inválido');await loaded;const d=clone(data);rows.set(p,d);emit(p);const{error}=await sb.from('docs').upsert({owner:uid,path:p,data:d});if(error)throw error},
  async update(patch){await loaded;let cur=rows.get(p);if(cur===undefined){const{data,error}=await sb.from('docs').select('data').eq('path',p).maybeSingle();if(error)throw error;if(!data){const e=new Error('not-found');e.code='not-found';throw e}cur=data.data}
   const d={...clone(cur),...clone(patch)};rows.set(p,d);emit(p);const{error}=await sb.from('docs').upsert({owner:uid,path:p,data:d});if(error)throw error},
  async delete(){await loaded;if(rows.has(p)){rows.delete(p);emit(p)}const{error}=await sb.from('docs').delete().eq('owner',uid).eq('path',p);if(error)throw error}
 });
 const db={
  doc:p=>ref(p),
  collection:n=>({
   doc:id=>ref(n+'/'+id),
   onSnapshot(cb,err){let s=colL.get(n);if(!s)colL.set(n,s=new Set());s.add(cb);loaded.then(()=>{if(s.has(cb))cb(snapCol(n))}).catch(e=>err&&err(e));return()=>s.delete(cb)},
   async get(){await loaded;return snapCol(n)}
  })
 };
 const assets={
  async upload(file){await loaded;const safe=(file.name||'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.-]+/g,'-').slice(-80);
   const path=`${uid}/${Date.now().toString(36)}-${safe}`;const{error}=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type||undefined,upsert:false});if(error)throw error;
   const{data,error:e2}=await sb.storage.from(BUCKET).createSignedUrl(path,60*60*24*365*5);if(e2)throw e2;return{id:path,url:data.signedUrl,contentType:file.type||''}},
  async delete(id){if(!id||!String(id).startsWith(uid+'/'))return;await sb.storage.from(BUCKET).remove([id])},
  async list(){return[]}
 };
 const downloads={async save({filename,data}){const blob=data instanceof Blob?data:new Blob([data],{type:/\.json$/.test(filename)?'application/json':/\.html?$/.test(filename)?'text/html':/\.csv$/.test(filename)?'text/csv':'application/octet-stream'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename||'arquivo';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);return{ok:true}}};
 const caps={db,assets,downloads};
 window.claude={use:async n=>{if(n==='db'){await loaded;return db}if(caps[n])return caps[n];throw new Error('indisponível: '+n)}};

 /* ---------- início ---------- */
 async function start(){
  if(!C.supabaseUrl||!C.supabaseAnonKey||/COLE_AQUI/.test(C.supabaseUrl+C.supabaseAnonKey)){setupScreen('Preencha o endereço e a chave pública do Supabase no arquivo <b>config.js</b>.');return}
  if(!window.supabase||!window.supabase.createClient){setupScreen('Não consegui carregar o Supabase. Verifique a internet e recarregue.');return}
  sb=window.supabase.createClient(C.supabaseUrl,C.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'central-overlouise-auth'}});
  let booted=false;
  const boot=async s=>{if(booted||!s)return;booted=true;uid=s.user.id;email=s.user.email||'';hide();
   try{await loadAll();listen();lastSync=Date.now();loadedRes()}catch(e){booted=false;signIn({t:'Não consegui carregar seus dados. Verifique a conexão e tente de novo.'})}};
  sb.auth.onAuthStateChange((ev,s)=>{if(ev==='PASSWORD_RECOVERY'){newPassScreen();return}if(ev==='SIGNED_OUT'){location.reload();return}if(s)boot(s)});
  const{data}=await sb.auth.getSession();if(data&&data.session){if(!/type=recovery/.test(location.hash))boot(data.session)}else signIn();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
