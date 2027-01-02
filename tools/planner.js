/* ===================== Plano 2027 — Planejador de conteúdo da UNIVETS ===================== */
/* O plano-base (PL_BASE) fica no código; as edições ficam no banco em coleções separadas.
   Assim qualquer item pode voltar ao original e o que foi excluído pode ser restaurado. */
const PL_COL={c:'plc',k:'plk',d:'pld',a:'pla',m:'plm',r:'plr',x:'plx'};
const PL_CATS=['Medicina veterinária','Centro Estético','Campanhas','Datas','Institucional'];
const PL_CATK={'Medicina veterinária':'med','Centro Estético':'est','Campanhas':'cam','Datas':'dat','Institucional':'ins'};
const PL_FMT=['Reel','Carrossel','Stories','Post'];
const PL_ESP=['Cães','Gatos','Cães e gatos'];
const PL_NAT=['Educativo','Humanizado','Institucional','Comercial','Informativo'];
const PL_APR=['Em elaboração','Aguardando aprovação','Aprovada','Necessita de ajustes','Reprovada'];
const PL_APRK={'Em elaboração':'ela','Aguardando aprovação':'agu','Aprovada':'apr','Necessita de ajustes':'aju','Reprovada':'rep'};
const PL_PROD=['Planejado','Roteiro pronto','Em produção','Produzido','Publicado'];
const PL_PRI=['Alta','Média','Baixa'];
const PL_DTIPO=['Feriado nacional','Ponto facultativo','Data religiosa','Data comemorativa','Data profissional','Conscientização','Estação do ano'];
const PL_REL=['Alta','Média','Baixa'];
const PL_CHECK=[['vet','Revisão veterinária'],['rt','Responsável técnico informado'],['img','Autorização de imagem'],['promessa','Sem promessa de resultado']];
const PL_M3=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const PL_DEV={
 Reel:[['gancho3s','Gancho dos 3 primeiros segundos',2],['roteiro','Roteiro',6],['falas','Falas',4],['cenas','Cenas',4],['gravacao','Orientações de gravação',3],['legenda','Legenda',4],['cta','CTA',1],['hashtags','Hashtags',1]],
 Carrossel:[['capa','Capa',2],['slides','Slides','list',[['titulo','Título'],['texto','Texto'],['visual','Sugestão visual']]],['legenda','Legenda',4],['cta','CTA',1],['hashtags','Hashtags',1]],
 Stories:[['telas','Telas','list',[['texto','Texto'],['midia','Imagem ou vídeo'],['interacao','Interação']]],['cta','CTA',1]],
 Post:[['arte','Texto na arte',2],['visual','Sugestão visual',3],['legenda','Legenda',4],['cta','CTA',1],['hashtags','Hashtags',1]]
};
let plO={c:new Map(),k:new Map(),d:new Map(),a:new Map(),m:new Map(),r:new Map(),x:new Map()},plSubd=false,plReady=false;
let plTab='inicio',plMes=1,plView='lista',plGroup='categoria',plF={},plRM=0,plCampF='',plDF={tipo:'',rel:''};
try{plTab=localStorage.getItem('pl-tab')||'inicio';plView=localStorage.getItem('pl-view')||'lista'}catch(e){}
(()=>{const t=todayKey();plMes=t.startsWith('2027-')?+t.slice(5,7):1;plRM=Math.min(12,t.startsWith('2027-')?plMes+1:1)})();
const plClone=o=>o==null?o:JSON.parse(JSON.stringify(o));
const plId=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const plDM=d=>d?`${d.slice(8,10)}/${d.slice(5,7)}`:'sem data';
const plWD=d=>WD[new Date(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10)).getDay()];
const plMM=m=>String(m).padStart(2,'0');
const plDim=m=>new Date(2027,m,0).getDate();

/* ---------- dados efetivos ---------- */
function plBaseList(t){return t==='c'?PL_BASE.conteudos:t==='k'?PL_BASE.campanhas:t==='d'?PL_BASE.datas:t==='a'?PL_BASE.acoes:[]}
function plList(t,withDel){const out=[],seen=new Set();
 for(const b of plBaseList(t)){seen.add(b.id);const o=plO[t].get(b.id);const it={...plClone(b),...(o||{}),id:b.id,_base:true,_edited:!!(o&&Object.keys(o).some(k=>k!=='_t'&&k!=='_del'))};if(o&&o._del&&!withDel)continue;out.push(it)}
 for(const[id,o]of plO[t]){if(seen.has(id)||(o._del&&!withDel))continue;out.push({...plClone(o),id,_base:false})}
 return out}
const plC=()=>plList('c');
const plGet=(t,id)=>plList(t,true).find(x=>x.id===id);
function plMonth(m){const k=plMM(m),b=PL_BASE.meses[k]||{mes:m},o=plO.m.get(k)||{};return{...plClone(b),...o,reserva:o.reserva||b.reserva||[]}}
function plClinic(){return{...PL_BASE.clinica,...(plO.x.get('clinica')||{})}}
function plReun(m){return{decisoes:{},fora:[],...(plO.r.get(plMM(m))||{})}}
const plMonthOf=c=>c.data?+c.data.slice(5,7):(+c.mes||1);
const plCampsOf=m=>plList('k').filter(k=>+k.ini<=m&&m<=+k.fim);
const plDevDone=c=>{const d=c.dev||{};return Object.values(d).some(v=>Array.isArray(v)?v.some(x=>Object.values(x||{}).some(Boolean)):String(v||'').trim())};

/* ---------- gravação, desfazer e tentar de novo ---------- */
function plWrite(t,id,val){const path=PL_COL[t]+'/'+id;if(!db)return Promise.resolve();
 const run=()=>{const pr=(val===undefined?db.doc(path).delete():db.doc(path).set(val));return track(pr.then(()=>{},e=>{toast('Não consegui salvar esta alteração.',{label:'Tentar de novo',fn:run});throw e}))};return run()}
function plSet(t,id,patch,{undo}={}){const prev=plO[t].has(id)?plClone(plO[t].get(id)):undefined;const next={...(prev||{}),...plClone(patch),_t:Date.now()};plO[t].set(id,next);plWrite(t,id,next);return prev}
function plPut(t,id,val){const prev=plO[t].has(id)?plClone(plO[t].get(id)):undefined;if(val===undefined)plO[t].delete(id);else plO[t].set(id,val);plWrite(t,id,val);return prev}
function plUndoToast(msg,ops){toast(msg,{label:'Desfazer',fn:()=>{ops.forEach(o=>plPut(o.t,o.id,o.prev));plRender();toast('Desfeito')}})}
function plRender(){const p=cur();if(p&&pRoute()&&pRoute().tab==='planejador')detail(p)}
function plListen(){if(plSubd||!db)return;plSubd=true;let n=0;const tot=Object.keys(PL_COL).length;
 Object.entries(PL_COL).forEach(([t,col])=>db.collection(col).onSnapshot(s=>{const m=new Map();s.docs.forEach(d=>m.set(d.id,d.data()));
  /* gravações ainda em andamento valem mais que uma cópia antiga */
  for(const[id,v]of plO[t])if(v&&v._t&&Date.now()-v._t<4000&&JSON.stringify(m.get(id))!==JSON.stringify(v))m.set(id,v);
  plO[t]=m;if(!plReady&&++n>=tot)plReady=true;const a=document.activeElement;if(modal.innerHTML&&modal.querySelector('.plf'))return;if(a&&main.contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;plRender()},()=>{}))}

/* ---------- equilíbrio ---------- */
function plAlerts(m,list){const cs=(list||plC()).filter(c=>plMonthOf(c)===m&&c.data),n=cs.length,out=[];if(!n)return['Nenhum conteúdo com data neste mês.'];
 const cnt=f=>cs.filter(f).length,pc=x=>Math.round(x/n*100);
 const est=cnt(c=>c.categoria==='Centro Estético');if(est<2)out.push(`Só ${est} conteúdo${est===1?'':'s'} do Centro Estético (mínimo 2).`);
 const com=cnt(c=>c.natureza==='Comercial');if(com/n>.25)out.push(`${pc(com)}% de conteúdo comercial (máximo 25%).`);
 const dat=cnt(c=>c.categoria==='Datas');if(dat/n>.35)out.push(`${pc(dat)}% preso a datas (máximo 35%).`);
 const edu=cnt(c=>c.natureza==='Educativo');if(edu/n<.40)out.push(`Só ${pc(edu)}% de conteúdo educativo (mínimo 40%).`);
 if(!cnt(c=>c.natureza==='Institucional'))out.push('Nenhum conteúdo institucional.');
 if(!cnt(c=>c.especie!=='Gatos'))out.push('Nenhum conteúdo de cães.');
 if(!cnt(c=>c.especie!=='Cães'))out.push('Nenhum conteúdo de gatos.');
 const seen={};(list||plC()).forEach(c=>{const k=(c.titulo||'').trim().toLowerCase();if(k)seen[k]=(seen[k]||0)+1});const rep=[...new Set(cs.filter(c=>seen[(c.titulo||'').trim().toLowerCase()]>1).map(c=>c.titulo))];if(rep.length)out.push('Título repetido: '+rep.map(t=>`"${t}"`).join(', ')+'.');
 const wk=d=>{const x=new Date(2027,+d.slice(5,7)-1,+d.slice(8,10));x.setDate(x.getDate()-x.getDay());return x.toISOString().slice(0,10)};
 const has=new Set(cs.map(c=>wk(c.data))),wd={};for(let d=1;d<=plDim(m);d++){const w=wk(`2027-${plMM(m)}-${plMM(d)}`);wd[w]=(wd[w]||0)+1}const miss=Object.keys(wd).filter(w=>wd[w]>=3&&!has.has(w));
 if(miss.length)out.push(`${miss.length===1?'Uma semana':miss.length+' semanas'} sem publicação (a partir de ${miss.map(w=>{const x=new Date(w+'T12:00');return`${plMM(x.getDate())}/${plMM(x.getMonth()+1)}`}).join(', ')}).`);
 if(n<12)out.push(`Só ${n} conteúdos no mês (o plano pede de 12 a 14).`);if(n>14)out.push(`${n} conteúdos no mês (o plano pede de 12 a 14).`);
 return out}

/* ---------- pequenos blocos ---------- */
const plCat=c=>`<span class="plcat ${PL_CATK[c]||'ins'}">${esc(c)}</span>`;
const plApr=a=>`<span class="plapr ${PL_APRK[a]||'ela'}">${esc(a||'Em elaboração')}</span>`;
const plBars=(rows,tot)=>rows.map(([l,v,cls])=>`<div class="plbar"><span>${esc(l)}</span><div class="prog"><i class="${cls||''}" style="width:${tot?Math.round(v/tot*100):0}%"></i></div><b>${v}</b></div>`).join('');
const plSel=(name,list,v,attrs='')=>`<select class="input" ${attrs} data-pk="${name}">${opts(list,v)}</select>`;

/* ---------- tela principal ---------- */
function plannerHTML(p){plListen();
 const tabs=[['inicio','Início','home'],['mes','Mês','cal'],['conteudos','Conteúdos','layers'],['campanhas','Campanhas','star'],['datas','Datas','calendar'],['reuniao','Reunião','user'],['clinica','Clínica','file']];
 if(!tabs.some(t=>t[0]===plTab))plTab='inicio';
 const body={inicio:plHome,mes:plMesHTML,conteudos:plConteudos,campanhas:plCampanhas,datas:plDatas,reuniao:plReuniao,clinica:plClinica}[plTab]();
 return`<div class="pl"><div class="plnav"><div class="tabs plt" role="tablist">${tabs.map(([k,l,i])=>`<button role="tab" data-pl="tab" data-v="${k}" class="${plTab===k?'on':''}" aria-selected="${plTab===k}">${ic(i)}<span>${l}</span></button>`).join('')}</div>
 <button class="btn sm" data-pl="novo">${ic('plus')}<span class="plhm">Novo conteúdo</span></button></div>${body}</div>`}

function plHome(){const cs=plC(),t=todayKey(),from=t<'2027-01-01'?'2027-01-01':t;
 const apr=cs.filter(c=>c.aprovacao==='Aprovada').length,dev=cs.filter(plDevDone).length,pub=cs.filter(c=>c.producao==='Publicado').length;
 const next=cs.filter(c=>c.data&&c.data>=from&&c.producao!=='Publicado').sort((a,b)=>a.data.localeCompare(b.data)).slice(0,6);
 const nowM=t.startsWith('2027-')?+t.slice(5,7):1;
 const adv=plList('k').filter(k=>k.aprovacao!=='Aprovada'&&+k.ini>=nowM&&+k.ini<=nowM+2);
 const catRows=PL_CATS.map(c=>[c,cs.filter(x=>x.categoria===c).length,'c-'+PL_CATK[c]]),natRows=PL_NAT.map(n=>[n,cs.filter(x=>x.natureza===n).length]);
 const alertM=[];for(let m=1;m<=12;m++){const a=plAlerts(m,cs);if(a.length)alertM.push([m,a])}
 return`<div class="stats plstats">
  <div class="card stat first"><div class="t">Conteúdos${ic('layers')}</div><b>${cs.length}</b><small>planejados para 2027</small></div>
  <div class="card stat"><div class="t">Aprovados${ic('ok')}</div><b>${apr}</b><small>pelos gestores</small></div>
  <div class="card stat"><div class="t">Desenvolvidos${ic('edit')}</div><b>${dev}</b><small>com roteiro ou texto</small></div>
  <div class="card stat"><div class="t">Publicados${ic('send')}</div><b>${pub}</b><small>já no ar</small></div></div>
 <div class="two">
  <section class="card"><div class="ch"><h3>Próximas publicações</h3><p>O que vem a seguir no calendário.</p></div><div class="cc">${next.length?next.map(c=>`<button class="plrow" data-pl="open" data-id="${esc(c.id)}"><span class="pld"><b>${c.data.slice(8,10)}</b><small>${PL_M3[+c.data.slice(5,7)-1]}</small></span><span class="plrt"><b>${esc(c.titulo)}</b><small>${esc(c.formato)} · ${esc(c.categoria)}</small></span>${plApr(c.aprovacao)}</button>`).join(''):'<p class="muted">Nada pendente pela frente.</p>'}</div></section>
  <section class="card"><div class="ch"><h3>Situação das aprovações</h3><p>${apr} de ${cs.length} conteúdos aprovados.</p></div><div class="cc">${plBars(PL_APR.map(a=>[a,cs.filter(c=>(c.aprovacao||'Em elaboração')===a).length,'a-'+PL_APRK[a]]),cs.length)}</div></section>
 </div>
 <h2 class="plh2">Os 12 meses</h2>
 <div class="plmonths">${Array.from({length:12},(_,i)=>{const m=i+1,mo=plMonth(m),mc=cs.filter(c=>plMonthOf(c)===m),ok=mc.filter(c=>c.aprovacao==='Aprovada').length,al=plAlerts(m,cs).length;const first=new Date(2027,i,1).getDay();
  const byDay={};mc.forEach(c=>{if(c.data){const d=+c.data.slice(8,10);(byDay[d]=byDay[d]||[]).push(c)}});
  return`<button class="card plmc" data-pl="gomes" data-v="${m}"><div class="plmh"><b>${MESES[i]}</b><small>${mc.length} conteúdos</small></div><p class="plmt">${esc(mo.tema||'')}</p>
   <div class="plmini">${'<i class="pad"></i>'.repeat(first)}${Array.from({length:plDim(m)},(_,d)=>{const l=byDay[d+1];return`<i class="${l?'c-'+PL_CATK[l[0].categoria]:'day'}" title="${l?esc(l.map(x=>x.titulo).join(' · ')):''}"></i>`}).join('')}</div>
   <div class="plmf"><span>${ok}/${mc.length} aprovados</span>${al?`<span class="plwarn">${ic('bulb')}${al} alerta${al>1?'s':''}</span>`:'<span class="plok">equilibrado</span>'}</div></button>`}).join('')}</div>
 <div class="two">
  <section class="card"><div class="ch"><h3>Equilíbrio do ano</h3><p>Distribuição por categoria e natureza.</p></div><div class="cc">${plBars(catRows,cs.length)}<hr class="plhr">${plBars(natRows,cs.length)}${alertM.length?`<hr class="plhr"><div class="plalerts">${alertM.map(([m,a])=>`<button class="plal" data-pl="gomes" data-v="${m}"><b>${MESES[m-1]}</b> ${esc(a[0])}${a.length>1?` e mais ${a.length-1}`:''}</button>`).join('')}</div>`:'<p class="plok" style="margin-top:10px">Todos os meses dentro das regras de equilíbrio.</p>'}</div></section>
  <section class="card"><div class="ch"><h3>Campanhas que pedem antecedência</h3><p>Começam nos próximos meses e ainda não foram aprovadas.</p></div><div class="cc">${adv.length?adv.map(k=>`<button class="plrow" data-pl="camp" data-id="${esc(k.id)}"><span class="plsw" style="--c:${esc(plColors(k)[0]||'#8905bc')}"></span><span class="plrt"><b>${esc(k.nome)}</b><small>${PL_M3[k.ini-1]}${k.fim!==k.ini?'–'+PL_M3[k.fim-1]:''} · ${esc(k.visual||'')}</small></span>${plApr(k.aprovacao)}</button>`).join(''):'<p class="muted">Nenhuma campanha pendente para os próximos meses.</p>'}</div></section>
 </div>`}
const plColors=k=>String(k.cores||'').match(/#[0-9a-f]{3,8}/gi)||[];

/* ---------- mês ---------- */
function plMesHTML(){const m=plMes,mo=plMonth(m),cs=plC(),mc=cs.filter(c=>plMonthOf(c)===m),dated=mc.filter(c=>c.data),ideas=mc.filter(c=>!c.data);
 const first=new Date(2027,m-1,1).getDay(),t=todayKey(),byDay={};dated.forEach(c=>{const d=+c.data.slice(8,10);(byDay[d]=byDay[d]||[]).push(c)});
 const datas=plList('d').filter(d=>+d.data.slice(5,7)===m).sort((a,b)=>a.data.localeCompare(b.data));const dByDay={};datas.forEach(d=>{const x=+d.data.slice(8,10);(dByDay[x]=dByDay[x]||[]).push(d)});
 const camps=plCampsOf(m),acoes=plList('a').filter(a=>+a.mes===m),al=plAlerts(m,cs);
 const chip=c=>`<button class="plchip c-${PL_CATK[c.categoria]||'ins'}${c.aprovacao==='Aprovada'?' ok':''}" draggable="true" data-drag="${esc(c.id)}" data-pl="open" data-id="${esc(c.id)}" title="${esc(c.titulo)}"><span class="plfm">${esc(c.formato[0])}</span>${esc(c.titulo)}</button>`;
 const groups=()=>{const key=plGroup==='semana'?(c=>c.data?`Semana de ${plDM((()=>{const x=new Date(c.data+'T12:00');x.setDate(x.getDate()-x.getDay());return x.toISOString().slice(0,10)})())}`:'Sem data'):plGroup==='formato'?(c=>c.formato):(c=>c.categoria);
  const g={};mc.slice().sort((a,b)=>(a.data||'9').localeCompare(b.data||'9')).forEach(c=>{const k=key(c);(g[k]=g[k]||[]).push(c)});
  return Object.entries(g).map(([k,l])=>`<div class="plgrp"><h4>${esc(k)} <small>${l.length}</small></h4>${l.map(c=>`<button class="plrow sm" data-pl="open" data-id="${esc(c.id)}"><span class="pldot c-${PL_CATK[c.categoria]}"></span><span class="plrt"><b>${esc(c.titulo)}</b><small>${plDM(c.data)} · ${esc(c.formato)} · ${esc(c.natureza)}</small></span>${plApr(c.aprovacao)}</button>`).join('')}</div>`).join('')};
 return`<div class="plms" role="tablist">${Array.from({length:12},(_,i)=>`<button role="tab" data-pl="mes" data-v="${i+1}" class="${m===i+1?'on':''}" aria-selected="${m===i+1}">${PL_M3[i]}<small>${cs.filter(c=>plMonthOf(c)===i+1).length}</small></button>`).join('')}</div>
 <section class="card plhead"><div class="cc"><small class="plkick">${MESES[m-1]} de 2027</small>
  <input class="pltema" data-pm="tema" value="${esc(mo.tema||'')}" placeholder="Tema do mês" aria-label="Tema do mês">
  <textarea class="plconc" data-pm="conceito" rows="2" placeholder="Conceito do mês" aria-label="Conceito do mês">${esc(mo.conceito||'')}</textarea>
  ${al.length?`<div class="plalbox">${ic('bulb')}<div><b>Equilíbrio do mês</b><ul>${al.map(a=>`<li>${esc(a)}</li>`).join('')}</ul></div></div>`:'<div class="plokbox">'+ic('ok')+'Mês equilibrado: dentro de todas as regras.</div>'}
 </div></section>
 <section class="card"><div class="ch rch"><div><h3>Calendário</h3><p>${dated.length} conteúdos com data. Arraste para remarcar; toque para abrir.</p></div><button class="btn outline sm" data-pl="novo" data-m="${m}">${ic('plus')}Novo</button></div><div class="cc">
  <div class="plcal"><div class="plwh">${['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'].map(d=>`<span>${d}</span>`).join('')}</div><div class="plgrid">${'<div class="plcell off"></div>'.repeat(first)}${Array.from({length:plDim(m)},(_,i)=>{const d=i+1,ds=`2027-${plMM(m)}-${plMM(d)}`;return`<div class="plcell${ds===t?' today':''}" data-drop="${ds}"><div class="plcd"><b>${d}</b>${(dByDay[d]||[]).map(x=>`<span class="pldd ${x.tipo==='Feriado nacional'?'fer':''}" title="${esc(x.nome)}">${esc(x.nome)}</span>`).join('')}<button class="plplus" data-pl="novo" data-d="${ds}" aria-label="Novo conteúdo em ${d}/${m}">${ic('plus')}</button></div>${(byDay[d]||[]).map(chip).join('')}</div>`}).join('')}</div></div>
  <div class="pllist">${Array.from({length:plDim(m)},(_,i)=>{const d=i+1,ds=`2027-${plMM(m)}-${plMM(d)}`,l=byDay[d]||[],dd=dByDay[d]||[];if(!l.length&&!dd.length)return'';return`<div class="plld${ds===t?' today':''}"><div class="plldh"><b>${plMM(d)}</b><small>${plWD(ds)}</small>${dd.map(x=>`<span class="pldd">${esc(x.nome)}</span>`).join('')}</div>${l.map(c=>`<button class="plrow sm" data-pl="open" data-id="${esc(c.id)}"><span class="pldot c-${PL_CATK[c.categoria]}"></span><span class="plrt"><b>${esc(c.titulo)}</b><small>${esc(c.formato)} · ${esc(c.categoria)}</small></span>${plApr(c.aprovacao)}</button>`).join('')}</div>`}).join('')}</div>
 </div></section>
 <section class="card plideas" data-drop="" data-dropm="${m}"><div class="ch rch"><div><h3>Ideias sem data</h3><p>Arraste para cá o que ainda não tem dia, ou daqui para o calendário.</p></div><button class="btn outline sm" data-pl="novo" data-m="${m}" data-nodate="1">${ic('plus')}Nova ideia</button></div><div class="cc"><div class="plchips">${ideas.length?ideas.map(chip).join(''):'<p class="muted">Nenhuma ideia solta neste mês.</p>'}</div></div></section>
 <div class="two">
  <section class="card"><div class="ch"><h3>Justificativa e objetivos</h3></div><div class="cc">
   <label class="label">Justificativa<textarea class="input" data-pm="justificativa" rows="3">${esc(mo.justificativa||'')}</textarea></label>
   <label class="label">Objetivos<textarea class="input" data-pm="objetivos" rows="3">${esc(mo.objetivos||'')}</textarea></label>
   <label class="label">Oportunidades sazonais<textarea class="input" data-pm="oportunidades" rows="2">${esc(mo.oportunidades||'')}</textarea></label></div></section>
  <section class="card"><div class="ch"><h3>Campanhas e datas</h3></div><div class="cc">
   ${camps.length?camps.map(k=>`<button class="plrow" data-pl="camp" data-id="${esc(k.id)}"><span class="plsw" style="--c:${esc(plColors(k)[0]||'#8905bc')}"></span><span class="plrt"><b>${esc(k.nome)}</b><small>${k.significado==='Significado pendente'?'Significado pendente':esc(k.objetivo||'')}</small></span>${plApr(k.aprovacao)}</button>`).join(''):'<p class="muted">Nenhuma campanha neste mês.</p>'}
   <hr class="plhr">${datas.length?datas.map(d=>`<div class="plrow sm static"><span class="pld"><b>${d.data.slice(8,10)}</b><small>${PL_M3[m-1]}</small></span><span class="plrt"><b>${esc(d.nome)}</b><small>${esc(d.tipo)}${d.verificacao==='Conferir'?' · conferir':''}</small></span><button class="btn ghost sm" data-pl="fromdate" data-id="${esc(d.id)}">${ic('plus')}Conteúdo</button></div>`).join(''):'<p class="muted">Nenhuma data neste mês.</p>'}
  </div></section>
 </div>
 <section class="card"><div class="ch rch"><div><h3>Sugestões do mês</h3><p>Os conteúdos do mês agrupados.</p></div><div class="tabs sm">${[['categoria','Categoria'],['formato','Formato'],['semana','Semana']].map(([k,l])=>`<button data-pl="group" data-v="${k}" class="${plGroup===k?'on':''}">${l}</button>`).join('')}</div></div><div class="cc plgroups">${groups()}</div></section>
 <div class="two">
  <section class="card"><div class="ch rch"><div><h3>Ações comerciais</h3><p>Precisam da aprovação dos gestores.</p></div><button class="btn outline sm" data-pl="novaacao">${ic('plus')}Nova</button></div><div class="cc">${acoes.length?acoes.map(a=>`<button class="plrow" data-pl="acao" data-id="${esc(a.id)}"><span class="plrt"><b>${esc(a.nome)}</b><small>${esc(a.frente)} · ${esc(a.descricao)}</small></span>${plApr(a.aprovacao)}</button>`).join(''):'<p class="muted">Nenhuma ação neste mês.</p>'}</div></section>
  <section class="card"><div class="ch"><h3>Distribuição do mês</h3><p>${dated.length} conteúdos com data.</p></div><div class="cc">${plBars(PL_CATS.map(c=>[c,dated.filter(x=>x.categoria===c).length,'c-'+PL_CATK[c]]),dated.length)}<hr class="plhr">${plBars(PL_NAT.map(n=>[n,dated.filter(x=>x.natureza===n).length]),dated.length)}<hr class="plhr">${plBars(PL_FMT.map(f=>[f,dated.filter(x=>x.formato===f).length]),dated.length)}</div></section>
 </div>
 <section class="card"><div class="ch"><h3>Banco de temas</h3><p>Temas de reserva para usar quando precisar.</p></div><div class="cc">
  <form class="add" data-plf="tema" style="margin-bottom:12px"><input class="input" name="t" placeholder="Novo tema de reserva" autocomplete="off" required><button class="btn outline">${ic('plus')}Adicionar</button></form>
  ${(mo.reserva||[]).length?mo.reserva.map((r,i)=>`<div class="plrow sm static"><span class="plrt"><b>${esc(r)}</b></span><button class="btn ghost sm" data-pl="usartema" data-i="${i}">Usar</button><button class="btn ghost icon sm" data-pl="rmtema" data-i="${i}" aria-label="Remover tema">${ic('x')}</button></div>`).join(''):'<p class="muted">Nenhum tema guardado.</p>'}
 </div></section>`}

/* ---------- conteúdos ---------- */
function plFilter(cs){return cs.filter(c=>Object.entries(plF).every(([k,v])=>!v||(k==='mes'?String(plMonthOf(c))===v:String(c[k]||'')===v)))}
function plConteudos(){const all=plC(),cs=plFilter(all).sort((a,b)=>(a.data||'2027-'+plMM(a.mes)+'-99').localeCompare(b.data||'2027-'+plMM(b.mes)+'-99'));
 const camps=plList('k');const f=(k,l,list)=>`<label class="plfl"><small>${l}</small><select class="input sm" data-plfilter="${k}"><option value="">Todos</option>${opts(list,plF[k]||'')}</select></label>`;
 const nf=Object.values(plF).filter(Boolean).length;
 return`<section class="card"><div class="cc plfilters">
  <input class="input plsearch" type="search" placeholder="Buscar título, objetivo, gancho…" data-plq aria-label="Buscar conteúdos">
  <div class="plfg">${f('mes','Mês',MESES.map((n,i)=>[String(i+1),n]))}${f('categoria','Categoria',PL_CATS)}${f('formato','Formato',PL_FMT)}${f('especie','Espécie',PL_ESP)}${f('natureza','Natureza',PL_NAT)}${f('campanha','Campanha',camps.map(k=>[k.id,k.nome]))}${f('aprovacao','Aprovação',PL_APR)}${f('producao','Produção',PL_PROD)}${f('prioridade','Prioridade',PL_PRI)}${f('responsavel','Responsável',[...new Set(all.map(c=>c.responsavel).filter(Boolean))])}</div>
  <div class="plbar2"><span class="muted">${cs.length} de ${all.length} conteúdos${nf?` · <button class="plclear" data-pl="clearf">limpar filtros</button>`:''}</span><div class="tabs sm">${[['lista','Lista'],['quadro','Quadro']].map(([k,l])=>`<button data-pl="view" data-v="${k}" class="${plView===k?'on':''}">${l}</button>`).join('')}</div><button class="btn outline sm" data-pl="csv">${ic('download')}Planilha</button></div>
 </div></section>
 ${plView==='quadro'?`<div class="plkb">${PL_PROD.map(pr=>{const l=cs.filter(c=>(c.producao||'Planejado')===pr);return`<div class="plkc" data-dropprod="${esc(pr)}"><h4>${esc(pr)} <small>${l.length}</small></h4>${l.map(c=>`<div class="plkcard" draggable="true" data-drag="${esc(c.id)}" data-s="${esc((c.titulo+' '+c.objetivo+' '+c.gancho).toLowerCase())}"><button class="plkt" data-pl="open" data-id="${esc(c.id)}"><b>${esc(c.titulo)}</b><small>${plDM(c.data)} · ${esc(c.formato)}</small></button><div class="plkf">${plCat(c.categoria)}${pr!=='Publicado'?`<button class="btn ghost icon sm" data-pl="nextprod" data-id="${esc(c.id)}" aria-label="Avançar etapa" title="Avançar para a próxima etapa">${ic('chev')}</button>`:''}</div></div>`).join('')}</div>`}).join('')}</div>`
 :`<section class="card"><div class="cc pltable">${cs.length?cs.map(c=>`<button class="pltr" data-pl="open" data-id="${esc(c.id)}" data-s="${esc((c.titulo+' '+c.objetivo+' '+c.gancho+' '+c.obs).toLowerCase())}"><span class="pld"><b>${c.data?c.data.slice(8,10):'—'}</b><small>${PL_M3[plMonthOf(c)-1]}</small></span><span class="plrt"><b>${esc(c.titulo)}</b><small>${esc(c.formato)} · ${esc(c.especie)} · ${esc(c.natureza)}${c.campanha?' · '+esc((camps.find(k=>k.id===c.campanha)||{}).nome||''):''}</small></span>${plCat(c.categoria)}<span class="plprod">${esc(c.producao||'Planejado')}</span>${plApr(c.aprovacao)}</button>`).join(''):'<p class="muted">Nenhum conteúdo com esses filtros.</p>'}</div></section>`}`}

/* ---------- campanhas ---------- */
function plCampanhas(){const ks=plList('k').sort((a,b)=>a.ini-b.ini),cs=plC();
 return`<div class="plbar2" style="margin-bottom:var(--gap)"><span class="muted">${ks.length} campanhas em 2027</span><button class="btn outline sm" data-pl="novacamp">${ic('plus')}Nova campanha</button></div>
 <div class="plkgrid">${ks.map(k=>{const cols=plColors(k),lc=cs.filter(c=>c.campanha===k.id),pend=k.significado==='Significado pendente'||!String(k.significado||'').trim();
  return`<section class="card plk"><div class="plkstrip">${(cols.length?cols:['#8905bc']).map(c=>`<i style="background:${esc(c)}"></i>`).join('')}</div><div class="cc">
   <div class="plkh"><div><h3>${esc(k.nome)}</h3><small>${esc(k.tipo||'')} · ${MESES[k.ini-1]}${k.fim!==k.ini?' a '+MESES[k.fim-1]:''}</small></div>${plApr(k.aprovacao)}</div>
   ${pend?`<p class="plpend">${ic('bulb')}Significado pendente: aguardar material oficial.</p>`:`<p><b>Significado:</b> ${esc(k.significado)}</p>`}
   ${k.objetivo?`<p><b>Objetivo:</b> ${esc(k.objetivo)}</p>`:''}${k.mensagens?`<p><b>Mensagens:</b> ${esc(k.mensagens)}</p>`:''}
   <div class="plkv"><b>Materiais visuais</b>${cols.length?`<div class="plsws">${cols.map(c=>`<span title="${esc(c)}" style="background:${esc(c)}"></span>`).join('')}</div>`:''}<small>${esc(k.visual||'')}</small>${(k.imagens||[]).length?`<div class="plimgs">${k.imagens.map(u=>`<img src="${esc(u)}" alt="" loading="lazy">`).join('')}</div>`:''}</div>
   <div class="plkv"><b>Conteúdos ligados (${lc.length})</b>${lc.slice(0,5).map(c=>`<button class="plmini2" data-pl="open" data-id="${esc(c.id)}">${plDM(c.data)} · ${esc(c.titulo)}</button>`).join('')}${lc.length>5?`<small>e mais ${lc.length-5}</small>`:''}</div>
   <div class="plkf2"><label class="plfl"><small>Aprovação</small><select class="input sm" data-plcamp="${esc(k.id)}">${opts(PL_APR,k.aprovacao||'Em elaboração')}</select></label><button class="btn outline sm" data-pl="camp" data-id="${esc(k.id)}">${ic('edit')}Editar</button></div>
  </div></section>`}).join('')}</div>`}

/* ---------- datas ---------- */
function plDatas(){const ds=plList('d').filter(d=>(!plDF.tipo||d.tipo===plDF.tipo)&&(!plDF.rel||d.relevancia===plDF.rel)).sort((a,b)=>a.data.localeCompare(b.data));
 const byM={};ds.forEach(d=>{const m=+d.data.slice(5,7);(byM[m]=byM[m]||[]).push(d)});
 return`<section class="card"><div class="cc plfilters"><div class="plfg">
  <label class="plfl"><small>Tipo</small><select class="input sm" data-pldf="tipo"><option value="">Todos</option>${opts(PL_DTIPO,plDF.tipo)}</select></label>
  <label class="plfl"><small>Relevância</small><select class="input sm" data-pldf="rel"><option value="">Todas</option>${opts(PL_REL,plDF.rel)}</select></label></div>
  <div class="plbar2"><span class="muted">${ds.length} datas</span><button class="btn outline sm" data-pl="novadata">${ic('plus')}Nova data</button></div></div></section>
 ${Object.keys(byM).length?Object.entries(byM).map(([m,l])=>`<section class="card"><div class="ch"><h3>${MESES[m-1]}</h3></div><div class="cc">${l.map(d=>`<div class="pldrow"><span class="pld"><b>${d.data.slice(8,10)}</b><small>${plWD(d.data).slice(0,3)}</small></span><button class="plrt pldt" data-pl="data" data-id="${esc(d.id)}"><b>${esc(d.nome)}</b><small>${esc(d.uso||'')}</small></button><span class="pltipo${d.tipo==='Feriado nacional'?' fer':''}">${esc(d.tipo)}</span><span class="plrel r-${esc((d.relevancia||'').toLowerCase().normalize('NFD').replace(/[^a-z]/g,''))}">${esc(d.relevancia||'')}</span>${d.verificacao==='Conferir'?'<span class="plconf">Conferir</span>':'<span class="plconfok">Confirmada</span>'}<button class="btn ghost sm" data-pl="fromdate" data-id="${esc(d.id)}">${ic('plus')}<span class="plhm">Criar conteúdo</span></button></div>`).join('')}</div></section>`).join(''):'<section class="card"><div class="cc"><p class="muted">Nenhuma data com esses filtros.</p></div></section>'}`}

/* ---------- reunião ---------- */
function plItems(m){const r=plReun(m),cs=plC().filter(c=>plMonthOf(c)===m).sort((a,b)=>(a.data||'9').localeCompare(b.data||'9')),ks=plCampsOf(m),as=plList('a').filter(a=>+a.mes===m);
 return[...ks.map(k=>({key:'k:'+k.id,t:'k',id:k.id,kind:'Campanha',titulo:k.nome,apr:k.aprovacao,sub:k.significado==='Significado pendente'?'Significado pendente':k.objetivo,obj:k})),
  ...cs.map(c=>({key:'c:'+c.id,t:'c',id:c.id,kind:c.formato,titulo:c.titulo,apr:c.aprovacao,sub:`${plDM(c.data)} · ${c.categoria} · ${c.natureza}`,obj:c})),
  ...as.map(a=>({key:'a:'+a.id,t:'a',id:a.id,kind:'Ação comercial',titulo:a.nome,apr:a.aprovacao,sub:a.descricao,obj:a}))].map(x=>({...x,out:(r.fora||[]).includes(x.key),dec:(r.decisoes||{})[x.key]||{}}))}
function plReuniao(){const m=plRM,mo=plMonth(m),r=plReun(m),it=plItems(m),on=it.filter(x=>!x.out),done=on.filter(x=>x.dec.d).length;
 return`<div class="plms" role="tablist">${Array.from({length:12},(_,i)=>`<button role="tab" data-pl="rmes" data-v="${i+1}" class="${m===i+1?'on':''}">${PL_M3[i]}</button>`).join('')}</div>
 <section class="card plhead"><div class="cc"><small class="plkick">Reunião de aprovação · proposta de ${MESES[m-1]}</small><h2 class="plrh">${esc(mo.tema||MESES[m-1])}</h2><p class="muted">${esc(mo.conceito||'')}</p>
  <div class="plracts"><button class="btn" data-pl="apresentar">${ic('expand')}Apresentar</button><button class="btn outline" data-pl="aprovtodos">${ic('ok')}Aprovar todos</button><button class="btn outline" data-pl="resumo">${ic('copy')}Copiar resumo</button><button class="btn outline" data-pl="baixar">${ic('download')}Baixar</button></div>
  <div class="plprog"><div class="prog"><i style="width:${on.length?Math.round(done/on.length*100):0}%"></i></div><small>${done} de ${on.length} itens decididos${it.length-on.length?` · ${it.length-on.length} fora da pauta`:''}</small></div>
 </div></section>
 <div class="two">
  <section class="card"><div class="ch"><h3>Preparação</h3></div><div class="cc">
   <div class="g2"><label class="label">Data<input class="input" type="date" data-pr="data" value="${esc(r.data||'')}"></label>
   <label class="label">Situação<select class="input" data-pr="situacao">${opts(['Em preparação','Agendada','Realizada'],r.situacao||'Em preparação')}</select></label></div>
   <label class="label">Participantes<input class="input" data-pr="participantes" value="${esc(r.participantes||'')}" placeholder="Nomes dos gestores"></label>
   <label class="label">Abertura<textarea class="input" data-pr="abertura" rows="3" placeholder="Como vai abrir a reunião: tema, conceito, objetivos">${esc(r.abertura||'')}</textarea></label>
  </div></section>
  <section class="card"><div class="ch"><h3>Registro</h3></div><div class="cc">
   <label class="label">Itens fora da pauta<textarea class="input" data-pr="extra" rows="3" placeholder="Assuntos que surgiram na reunião">${esc(r.extra||'')}</textarea></label>
   <label class="label">Registro final<textarea class="input" data-pr="registro" rows="4" placeholder="Resumo das decisões e próximos passos">${esc(r.registro||'')}</textarea></label>
  </div></section>
 </div>
 <section class="card"><div class="ch"><h3>Pauta</h3><p>${it.length} itens de ${MESES[m-1]}: campanhas, conteúdos e ações comerciais.</p></div><div class="cc plpauta">${it.length?it.map(x=>`<div class="plpi${x.out?' out':''}${x.dec.d?' '+(PL_APRK[x.dec.d]||''):''}">
  <div class="plpih"><span class="plkind">${esc(x.kind)}</span><button class="plrt" data-pl="${x.t==='c'?'open':x.t==='k'?'camp':'acao'}" data-id="${esc(x.id)}"><b>${esc(x.titulo)}</b><small>${esc(x.sub||'')}</small></button>${plApr(x.apr)}</div>
  ${x.out?`<div class="plpif"><span class="muted">Fora da pauta</span><button class="btn ghost sm" data-pl="pauta" data-k="${esc(x.key)}">Voltar para a pauta</button></div>`:`<div class="plpif"><div class="tabs sm plpdec">${[['Aprovada','Aprovar'],['Necessita de ajustes','Ajustes'],['Reprovada','Reprovar']].map(([v,l])=>`<button data-pl="dec" data-k="${esc(x.key)}" data-v="${v}" class="${x.dec.d===v?'on':''}">${l}</button>`).join('')}</div><input class="input sm" data-pcom="${esc(x.key)}" value="${esc(x.dec.com||'')}" placeholder="Comentário dos gestores"><button class="btn ghost sm" data-pl="pauta" data-k="${esc(x.key)}">Tirar da pauta</button></div>`}
 </div>`).join(''):'<p class="muted">Nada planejado para este mês.</p>'}</div></section>`}
function plResumo(m){const mo=plMonth(m),r=plReun(m),it=plItems(m),on=it.filter(x=>!x.out);const L=[`Reunião de aprovação · ${MESES[m-1]} de 2027`,`Tema: ${mo.tema||''}`];
 if(r.data)L.push(`Data: ${plDM(r.data)}/2027`);if(r.participantes)L.push(`Participantes: ${r.participantes}`);L.push('');
 PL_APR.filter(a=>['Aprovada','Necessita de ajustes','Reprovada'].includes(a)).forEach(a=>{const l=on.filter(x=>x.dec.d===a);if(l.length){L.push(`${a} (${l.length}):`);l.forEach(x=>L.push(`- ${x.titulo}${x.dec.com?` — ${x.dec.com}`:''}`));L.push('')}});
 const pend=on.filter(x=>!x.dec.d);if(pend.length){L.push(`Sem decisão (${pend.length}):`);pend.forEach(x=>L.push(`- ${x.titulo}`));L.push('')}
 const out=it.filter(x=>x.out);if(out.length){L.push(`Fora da pauta (${out.length}):`);out.forEach(x=>L.push(`- ${x.titulo}`));L.push('')}
 if(r.extra){L.push('Itens fora da pauta:',r.extra,'')}if(r.registro){L.push('Registro final:',r.registro)}return L.join('\n').trim()}
function plSlides(m){const mo=plMonth(m),it=plItems(m).filter(x=>!x.out),camps=plList('k');
 return[{cls:'cover',h:`<small>Proposta de conteúdo</small><h1>${MESES[m-1]} de 2027</h1><h2>${esc(mo.tema||'')}</h2><p>${esc(mo.conceito||'')}</p>`},
  {h:`<small>Por que este tema</small><h2>Justificativa e objetivos</h2><p>${esc(mo.justificativa||'')}</p><p><b>Objetivos:</b> ${esc(mo.objetivos||'')}</p><p><b>Oportunidades:</b> ${esc(mo.oportunidades||'')}</p>`},
  ...it.map((x,i)=>{const o=x.obj;if(x.t==='c')return{h:`<small>${i+1} de ${it.length} · ${esc(o.formato)} · ${plDM(o.data)}${o.data?' ('+plWD(o.data)+')':''}</small><h2>${esc(o.titulo)}</h2><div class="pschips">${plCat(o.categoria)}<span>${esc(o.especie)}</span><span>${esc(o.natureza)}</span>${o.campanha?`<span>${esc((camps.find(k=>k.id===o.campanha)||{}).nome||'')}</span>`:''}</div><p><b>Objetivo:</b> ${esc(o.objetivo||'')}</p><p><b>Gancho:</b> “${esc(o.gancho||'')}”</p>`,key:x.key};
   if(x.t==='k')return{h:`<small>${i+1} de ${it.length} · Campanha · ${MESES[o.ini-1]}${o.fim!==o.ini?' a '+MESES[o.fim-1]:''}</small><h2>${esc(o.nome)}</h2><p><b>Significado:</b> ${esc(o.significado||'Significado pendente')}</p><p><b>Objetivo:</b> ${esc(o.objetivo||'')}</p><p><b>Mensagens:</b> ${esc(o.mensagens||'')}</p>`,key:x.key};
   return{h:`<small>${i+1} de ${it.length} · Ação comercial · ${esc(o.frente||'')}</small><h2>${esc(o.nome)}</h2><p>${esc(o.descricao||'')}</p><p><b>Cuidados:</b> ${esc(o.cuidados||'')}</p>`,key:x.key}}),
  {cls:'cover',h:`<small>Obrigada!</small><h1>Dúvidas e ajustes</h1><p>${it.length} itens apresentados para ${MESES[m-1]}.</p>`}]}
let plShow=null;
function plPresent(m){const sl=plSlides(m);plShow={m,i:0,sl};const el=document.createElement('div');el.id='plshow';el.tabIndex=-1;document.body.appendChild(el);plShowDraw();el.focus();try{el.requestFullscreen&&el.requestFullscreen().catch(()=>{})}catch(e){}}
function plShowDraw(){const el=document.getElementById('plshow');if(!el||!plShow)return;const{sl,i,m}=plShow,s=sl[i],dec=s.key?(plReun(m).decisoes||{})[s.key]||{}:null;
 el.innerHTML=`<div class="psl ${s.cls||''}">${s.h}${s.key?`<div class="psdec">${[['Aprovada','Aprovar'],['Necessita de ajustes','Ajustes'],['Reprovada','Reprovar']].map(([v,l])=>`<button data-psd="${v}" class="${dec.d===v?'on':''}">${l}</button>`).join('')}</div>`:''}</div>
 <div class="psbar"><button data-ps="prev" aria-label="Anterior">${ic('chevl')}</button><span>${i+1} / ${sl.length}</span><button data-ps="next" aria-label="Próximo">${ic('chev')}</button><button data-ps="close" aria-label="Sair da apresentação">${ic('x')}</button></div>`}
function plShowClose(){const el=document.getElementById('plshow');if(el)el.remove();plShow=null;try{document.fullscreenElement&&document.exitFullscreen()}catch(e){}plRender()}
document.addEventListener('click',e=>{if(!plShow)return;const b=e.target.closest('[data-ps],[data-psd]');if(!b)return;
 if(b.dataset.psd){const s=plShow.sl[plShow.i];if(s.key){plDecide(plShow.m,s.key,b.dataset.psd);plShowDraw()}return}
 const a=b.dataset.ps;if(a==='close')plShowClose();else{plShow.i=Math.max(0,Math.min(plShow.sl.length-1,plShow.i+(a==='next'?1:-1)));plShowDraw()}});
document.addEventListener('keydown',e=>{if(!plShow)return;if(e.key==='Escape'){plShowClose();return}if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();plShow.i=Math.min(plShow.sl.length-1,plShow.i+1);plShowDraw()}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();plShow.i=Math.max(0,plShow.i-1);plShowDraw()}});
function plDecide(m,key,d){const r=plReun(m),dec={...(r.decisoes||{})};const cur={...(dec[key]||{})};cur.d=cur.d===d?'':d;dec[key]=cur;plSet('r',plMM(m),{decisoes:dec});
 const[t,id]=key.split(':');plSet(t,id,{aprovacao:cur.d||'Aguardando aprovação',...(t==='c'?{decisao:cur.com||''}:{decisao:cur.com||''})})}
function plDownloadPauta(m){const mo=plMonth(m),sl=plSlides(m);const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proposta de ${MESES[m-1]} 2027 · UNIVETS</title><style>body{font-family:system-ui,sans-serif;background:#f7f3e9;color:#20052a;margin:0;padding:24px;line-height:1.55}.s{max-width:860px;margin:0 auto 18px;background:#fff;border:1px solid #e6dfd0;border-radius:14px;padding:28px}.s.cover{background:#20052a;color:#f7f3e9}h1{font-size:34px;margin:6px 0}h2{font-size:24px;margin:6px 0 12px}small{color:#8905bc;font-weight:600;text-transform:uppercase;letter-spacing:.05em;font-size:12px}.cover small{color:#c46cf0}.pschips span,.plcat{display:inline-block;margin:0 6px 6px 0;padding:2px 10px;border-radius:99px;background:#f1e3f8;font-size:12px}pre{white-space:pre-wrap;font:inherit}</style></head><body>${sl.map(s=>`<section class="s ${s.cls||''}">${s.h}</section>`).join('')}<section class="s"><h2>Resumo</h2><pre>${esc(plResumo(m))}</pre></section></body></html>`;
 const fn=`proposta-univets-${plMM(m)}-2027.html`;if(downloads)downloads.save({filename:fn,data:html}).then(()=>toast('Proposta baixada')).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html'}));a.download=fn;a.click()}}

/* ---------- clínica ---------- */
function plClinica(){const c=plClinic();const del=['c','k','d','a'].flatMap(t=>plList(t,true).filter(x=>(plO[t].get(x.id)||{})._del).map(x=>({t,x})));
 const f=(k,l,ph='')=>`<label class="label">${l}<input class="input" data-px="${k}" value="${esc(c[k]||'')}" placeholder="${esc(ph)}"></label>`,ta=(k,l,r=4)=>`<label class="label">${l}<textarea class="input" data-px="${k}" rows="${r}">${esc(c[k]||'')}</textarea></label>`;
 const tn={c:'Conteúdo',k:'Campanha',d:'Data',a:'Ação comercial'};
 return`<div class="two">
  <section class="card"><div class="ch"><h3>Dados da clínica</h3><p>Use [a confirmar] no que ainda falta.</p></div><div class="cc">${f('nome','Nome')}${f('descricao','Descrição')}<div class="g2">${f('cidade','Cidade')}${f('telefone','Telefone / WhatsApp')}</div>${f('slogan','Slogan')}${f('endereco','Endereço')}<div class="g2">${f('instagram','Instagram')}${f('horario','Horário de funcionamento')}</div></div></section>
  <section class="card"><div class="ch"><h3>Responsável técnico</h3><p>Aparece nos conteúdos de medicina veterinária.</p></div><div class="cc"><div class="g2">${f('rt','Nome do responsável técnico')}${f('crmv','CRMV')}</div>${ta('servicos','Serviços oferecidos',6)}</div></section>
  <section class="card"><div class="ch"><h3>Tom de voz e identidade visual</h3></div><div class="cc">${ta('tom','Tom de voz',3)}${ta('identidade','Identidade visual',3)}</div></section>
  <section class="card"><div class="ch"><h3>Regras de conteúdo</h3><p>Uma regra por linha.</p></div><div class="cc">${ta('regras','Regras',8)}</div></section>
  <section class="card"><div class="ch"><h3>Cópia de segurança</h3><p>Guarda suas edições do plano num arquivo.</p></div><div class="cc"><div class="bkbtns"><button class="btn" data-pl="plbk">${ic('download')}Baixar cópia do plano</button><label class="btn outline">${ic('upload')}Restaurar cópia<input type="file" id="plbkin" accept=".json,application/json" hidden></label></div></div></section>
  <section class="card"><div class="ch"><h3>Itens excluídos</h3><p>${del.length} ${del.length===1?'item':'itens'} na lixeira.</p></div><div class="cc">${del.length?del.map(({t,x})=>`<div class="plrow sm static"><span class="plrt"><b>${esc(x.titulo||x.nome||'')}</b><small>${tn[t]}${x.data?' · '+plDM(x.data):''}</small></span><button class="btn ghost sm" data-pl="restaurar" data-t="${t}" data-id="${esc(x.id)}">Restaurar</button></div>`).join(''):'<p class="muted">Nada excluído.</p>'}</div></section>
 </div>`}

/* ---------- ficha do conteúdo ---------- */
let plFichaId=null,plFTab='ficha';
function plOpen(id){const c=plGet('c',id);if(!c)return;plFichaId=id;plFichaDraw()}
function plFichaDraw(){const c=plGet('c',plFichaId);if(!c){closeM();return}const camps=plList('k'),cl=plClinic();
 const row=(icn,l,ctrl)=>`<div class="pgp"><span class="pgl">${ic(icn)}${l}</span><div class="pgv">${ctrl}</div></div>`;
 const sel=(k,list,v)=>`<select class="input pgin" data-fk="${k}">${opts(list,v||'')}</select>`;
 const devF=PL_DEV[c.formato]||[],dv=c.dev||{};
 const devHTML=devF.map(([k,l,r,sub])=>r==='list'?`<div class="pgsec"><h4>${l}</h4>${(Array.isArray(dv[k])?dv[k]:[]).map((s,i)=>`<div class="plsl"><div class="plslh"><b>${k==='slides'?'Slide':'Tela'} ${i+1}</b><button type="button" class="btn ghost icon sm" data-pl="rmsl" data-k="${k}" data-i="${i}" aria-label="Remover">${ic('x')}</button></div>${sub.map(([sk,sl])=>`<label class="plfl"><small>${sl}</small><textarea class="pgtext" rows="2" data-dl="${k}" data-i="${i}" data-sk="${sk}">${esc(s[sk]||'')}</textarea></label>`).join('')}</div>`).join('')}<button type="button" class="btn outline sm" data-pl="addsl" data-k="${k}">${ic('plus')}Adicionar ${k==='slides'?'slide':'tela'}</button></div>`
  :`<div class="pgsec"><h4>${l}</h4><textarea class="pgtext" rows="${r}" data-dk="${k}">${esc(dv[k]||'')}</textarea></div>`).join('');
 modal.innerHTML=`<div class="ov" data-act="close"><div class="dlg pg plf" role="dialog" aria-modal="true" aria-labelledby="plft">
  <div class="pgtop"><span class="pgcrumb">Plano 2027 <i>/</i> ${MESES[plMonthOf(c)-1]}${c._base?(c._edited?' <i>/</i> editado':' <i>/</i> original'):' <i>/</i> criado por você'}</span><span class="pgsv" id="plfsv" aria-live="polite"></span><button type="button" class="btn ghost icon sm" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
  <div class="pgbody">
   <textarea class="pgtitle" id="plft" rows="1" data-fk="titulo" placeholder="Título do conteúdo">${esc(c.titulo||'')}</textarea>
   <div class="tabs sm plft">${[['ficha','Ficha'],['dev','Desenvolvimento'],['check','Checagem']].map(([k,l])=>`<button type="button" data-pl="ftab" data-v="${k}" class="${plFTab===k?'on':''}">${l}${k==='dev'&&plDevDone(c)?' ✓':''}${k==='check'?` ${PL_CHECK.filter(([ck])=>(c.checagem||{})[ck]).length}/4`:''}</button>`).join('')}</div>
   ${plFTab==='ficha'?`<div class="pgprops">
    ${row('calendar','Data',`<div class="pldate"><input class="input pgin" type="date" min="2027-01-01" max="2027-12-31" data-fk="data" value="${esc(c.data||'')}">${c.data?`<span class="muted">${plWD(c.data)}</span>`:`<select class="input pgin" data-fk="mes">${opts(MESES.map((n,i)=>[String(i+1),n]),String(plMonthOf(c)))}</select>`}</div>`)}
    ${row('tag','Categoria',sel('categoria',PL_CATS,c.categoria))}${row('layers','Formato',sel('formato',PL_FMT,c.formato))}
    ${row('circle','Espécie',sel('especie',PL_ESP,c.especie))}${row('bulb','Natureza',sel('natureza',PL_NAT,c.natureza))}
    ${row('star','Campanha',`<select class="input pgin" data-fk="campanha"><option value="">Nenhuma</option>${opts(camps.map(k=>[k.id,k.nome]),c.campanha||'')}</select>`)}
    ${row('user','Responsável',`<input class="input pgin" data-fk="responsavel" value="${esc(c.responsavel||'')}">`)}
    ${row('up','Prioridade',sel('prioridade',PL_PRI,c.prioridade))}
    ${row('ok','Aprovação',sel('aprovacao',PL_APR,c.aprovacao||'Em elaboração'))}
    ${row('act','Produção',sel('producao',PL_PROD,c.producao||'Planejado'))}
   </div>
   <div class="pgsec"><h4>Objetivo</h4><textarea class="pgtext" rows="2" data-fk="objetivo">${esc(c.objetivo||'')}</textarea></div>
   <div class="pgsec"><h4>Gancho</h4><textarea class="pgtext" rows="2" data-fk="gancho">${esc(c.gancho||'')}</textarea></div>
   <div class="pgsec"><h4>Observações</h4><textarea class="pgtext" rows="2" data-fk="obs">${esc(c.obs||'')}</textarea></div>
   <div class="pgsec"><h4>Decisão da reunião</h4><textarea class="pgtext" rows="2" data-fk="decisao" placeholder="O que os gestores decidiram">${esc(c.decisao||'')}</textarea></div>`
   :plFTab==='dev'?`<p class="muted plfhint">Campos de ${esc(c.formato)}. Troque o formato na ficha para ver outros campos.${c.categoria==='Medicina veterinária'?` Lembre de informar o responsável técnico: ${esc(cl.rt)} · CRMV ${esc(cl.crmv)}.`:''}</p>${devHTML}`
   :`<div class="pgsec"><h4>Checagem antes de publicar</h4>${PL_CHECK.map(([k,l])=>`<label class="plck"><input type="checkbox" class="chk" data-ck="${k}" ${(c.checagem||{})[k]?'checked':''}><span>${l}</span></label>`).join('')}</div><p class="muted plfhint">Sem diagnóstico, sem remédio ou dose, sem promessa de cura; imagens de pacientes só com autorização.</p>`}
  </div>
  <div class="ft pgft"><button type="button" class="btn ghost" data-pl="fdel" style="color:var(--destr)">${ic('trash')}Excluir</button><button type="button" class="btn ghost" data-pl="fdup">${ic('copy')}Duplicar</button>${c._base&&c._edited?`<button type="button" class="btn ghost" data-pl="freset">${ic('repeat')}Voltar ao original</button>`:''}<button type="button" class="btn" data-act="close" style="margin-left:auto">${ic('ok')}Concluir</button></div>
 </div></div>`;
 modal.querySelectorAll('.pgtitle,.pgtext').forEach(t=>{t.style.height='auto';t.style.height=t.scrollHeight+'px'})}
let plFT={};
function plFSave(patch,now){const id=plFichaId;if(!id)return;const s=document.getElementById('plfsv');if(s)s.textContent='Salvando…';
 const run=()=>{plSet('c',id,patch);const s2=document.getElementById('plfsv');if(s2)s2.textContent='Salvo'};if(now)run();else{const k=Object.keys(patch).join();clearTimeout(plFT[k]);plFT[k]=setTimeout(run,500)}}
function plFFlush(){Object.values(plFT).forEach(clearTimeout);plFT={};const f=modal.querySelector('.plf');if(!f)return;const p={};f.querySelectorAll('[data-fk]').forEach(el=>{if(el.tagName==='TEXTAREA'||el.type==='text'||!el.type)p[el.dataset.fk]=el.value});if(Object.keys(p).length&&plFichaId){const c=plGet('c',plFichaId);const ch={};Object.entries(p).forEach(([k,v])=>{if((c[k]||'')!==v)ch[k]=v});if(Object.keys(ch).length)plSet('c',plFichaId,ch)}}
function plDevGet(){return plClone((plGet('c',plFichaId)||{}).dev||{})}
modal.addEventListener('input',e=>{if(!modal.querySelector('.plf'))return;const el=e.target;if(el.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=el.scrollHeight+'px'}
 if(el.dataset.fk&&(el.tagName==='TEXTAREA'||el.type==='text'))plFSave({[el.dataset.fk]:el.value});
 if(el.dataset.dk){const d=plDevGet();d[el.dataset.dk]=el.value;plFSave({dev:d})}
 if(el.dataset.dl){const d=plDevGet(),l=Array.isArray(d[el.dataset.dl])?d[el.dataset.dl]:[];const i=+el.dataset.i;l[i]={...(l[i]||{}),[el.dataset.sk]:el.value};d[el.dataset.dl]=l;plFSave({dev:d})}});
modal.addEventListener('change',e=>{if(!modal.querySelector('.plf'))return;const el=e.target;
 if(el.dataset.fk&&(el.tagName==='SELECT'||el.type==='date')){const patch={[el.dataset.fk]:el.value};if(el.dataset.fk==='data'&&el.value)patch.mes=+el.value.slice(5,7);if(el.dataset.fk==='mes')patch.mes=+el.value;plFSave(patch,true);if(['data','formato','mes'].includes(el.dataset.fk))plFichaDraw()}
 if(el.dataset.ck){const c=plGet('c',plFichaId);plFSave({checagem:{...(c.checagem||{}),[el.dataset.ck]:el.checked}},true);plFichaDraw()}});
modal.addEventListener('click',e=>{if(!modal.querySelector('.plf'))return;const b=e.target.closest('[data-pl],[data-act=close]');if(!b)return;
 if(b.dataset.act==='close'){const c=b.closest('[data-act=close]');if(e.target===c||c.tagName==='BUTTON'){plFFlush();plFichaId=null;closeM();setTimeout(plRender,0)}return}
 const a=b.dataset.pl,id=plFichaId;
 if(a==='ftab'){plFFlush();plFTab=b.dataset.v;plFichaDraw();return}
 if(a==='addsl'){plFFlush();const d=plDevGet(),l=Array.isArray(d[b.dataset.k])?d[b.dataset.k]:[];l.push({});d[b.dataset.k]=l;plSet('c',id,{dev:d});plFichaDraw();return}
 if(a==='rmsl'){plFFlush();const d=plDevGet(),l=Array.isArray(d[b.dataset.k])?d[b.dataset.k]:[];l.splice(+b.dataset.i,1);d[b.dataset.k]=l;plSet('c',id,{dev:d});plFichaDraw();return}
 if(a==='fdel'){plFFlush();const c=plGet('c',id),prev=plSet('c',id,{_del:true});closeM();plFichaId=null;plRender();plUndoToast(`"${c.titulo}" foi para os excluídos`,[{t:'c',id,prev}]);return}
 if(a==='fdup'){plFFlush();const c=plGet('c',id),nid=plId('n'),o=plClone(c);delete o._base;delete o._edited;delete o._del;o.titulo=(c.titulo||'')+' (cópia)';o.aprovacao='Em elaboração';o.producao='Planejado';o.id=nid;plPut('c',nid,{...o,_t:Date.now()});plFichaId=nid;plFichaDraw();plUndoToast('Conteúdo duplicado',[{t:'c',id:nid,prev:undefined}]);return}
 if(a==='freset'){plFFlush();const prev=plPut('c',id,undefined);plFichaDraw();plUndoToast('Conteúdo voltou ao original',[{t:'c',id,prev}]);return}},true);

/* ---------- janelas de campanha, data, ação ---------- */
function plForm(t,id){const isNew=!id,it=isNew?{}:plGet(t,id);if(!isNew&&!it)return;
 const f=(k,l,v,type='text',extra='')=>`<label class="label">${l}<input class="input" name="${k}" type="${type}" value="${esc(v??'')}" ${extra}></label>`,ta=(k,l,v,r=3)=>`<label class="label">${l}<textarea class="input" name="${k}" rows="${r}">${esc(v??'')}</textarea></label>`,s=(k,l,list,v)=>`<label class="label">${l}<select class="input" name="${k}">${opts(list,v??'')}</select></label>`;
 const mo=MESES.map((n,i)=>[String(i+1),n]);let title,inner;
 if(t==='k'){title=isNew?'Nova campanha':'Campanha';inner=`${f('nome','Nome',it.nome,'text','required')}<div class="g2">${f('tipo','Tipo',it.tipo||'Campanha própria')}${s('aprovacao','Aprovação',PL_APR,it.aprovacao||'Em elaboração')}</div><div class="g2">${s('ini','Mês inicial',mo,String(it.ini||plMes))}${s('fim','Mês final',mo,String(it.fim||plMes))}</div>${ta('significado','Significado',it.significado||'Significado pendente',2)}<p class="muted" style="font-size:12px;margin-top:-6px">Sem material oficial, deixe "Significado pendente".</p>${ta('objetivo','Objetivo',it.objetivo,2)}${ta('mensagens','Mensagens',it.mensagens,2)}${f('cores','Cores (códigos #)',it.cores,'text','placeholder="#8905BC, #F7F3E9"')}${ta('visual','Orientações visuais',it.visual,2)}${ta('imagens','Imagens (um link por linha)',(it.imagens||[]).join('\n'),2)}${assets?`<label class="btn outline sm" style="justify-self:start;cursor:pointer">${ic('upload')}Enviar imagem<input type="file" accept="image/*" id="plkimg" hidden></label>`:''}${ta('obs','Observações',it.obs,2)}`}
 else if(t==='d'){title=isNew?'Nova data':'Data';inner=`${f('nome','Nome',it.nome,'text','required')}<div class="g2">${f('data','Dia',it.data||'2027-'+plMM(plMes)+'-01','date','min="2027-01-01" max="2027-12-31" required')}${s('tipo','Tipo',PL_DTIPO,it.tipo||'Data comemorativa')}</div><div class="g2">${s('relevancia','Relevância',PL_REL,it.relevancia||'Média')}${s('verificacao','Verificação',['Confirmada','Conferir'],it.verificacao||'Conferir')}</div>${ta('uso','Como usar',it.uso,3)}`}
 else{title=isNew?'Nova ação comercial':'Ação comercial';inner=`${f('nome','Nome',it.nome,'text','required')}<div class="g2">${s('mes','Mês',mo,String(it.mes||plMes))}${s('frente','Frente',PL_CATS,it.frente||'Centro Estético')}</div>${ta('descricao','Descrição',it.descricao,2)}${ta('cuidados','Cuidados',it.cuidados,2)}<div class="g2">${s('aprovacao','Aprovação',PL_APR,it.aprovacao||'Em elaboração')}${f('decisao','Decisão',it.decisao)}</div>`}
 modal.innerHTML=`<div class="ov" data-act="close"><form class="dlg pg plform" data-plt="${t}" data-id="${esc(id||'')}" role="dialog" aria-modal="true"><div class="pgtop"><span class="pgcrumb">${title}</span><button type="button" class="btn ghost icon sm" data-act="close" aria-label="Fechar">${ic('x')}</button></div><div class="pgbody">${inner}</div>
 <div class="ft pgft">${isNew?'':`<button type="button" class="btn ghost" data-plfm="del" style="color:var(--destr)">${ic('trash')}Excluir</button><button type="button" class="btn ghost" data-plfm="dup">${ic('copy')}Duplicar</button>${it._base&&it._edited?`<button type="button" class="btn ghost" data-plfm="reset">${ic('repeat')}Voltar ao original</button>`:''}`}<button class="btn" style="margin-left:auto">${ic('ok')}${isNew?'Criar':'Salvar'}</button></div></form></div>`;
 const first=modal.querySelector('input,textarea');first&&first.focus()}
modal.addEventListener('submit',e=>{const f=e.target;if(!f.classList.contains('plform'))return;e.preventDefault();const t=f.dataset.plt,id=f.dataset.id||plId('n'),isNew=!f.dataset.id;
 const v=n=>f.elements[n]?f.elements[n].value.trim():'';let patch;
 if(t==='k')patch={nome:v('nome'),tipo:v('tipo'),aprovacao:v('aprovacao'),ini:+v('ini'),fim:Math.max(+v('ini'),+v('fim')),significado:v('significado')||'Significado pendente',objetivo:v('objetivo'),mensagens:v('mensagens'),cores:v('cores'),visual:v('visual'),imagens:v('imagens').split('\n').map(x=>x.trim()).filter(Boolean),obs:v('obs')};
 else if(t==='d')patch={nome:v('nome'),data:v('data'),tipo:v('tipo'),relevancia:v('relevancia'),verificacao:v('verificacao'),uso:v('uso')};
 else patch={nome:v('nome'),mes:+v('mes'),frente:v('frente'),descricao:v('descricao'),cuidados:v('cuidados'),aprovacao:v('aprovacao'),decisao:v('decisao')};
 if(!patch.nome)return;const prev=plSet(t,id,patch);closeM();plRender();if(isNew)plUndoToast('Criado',[{t,id,prev}]);else toast('Salvo')});
modal.addEventListener('click',e=>{const b=e.target.closest('[data-plfm]');if(!b)return;const f=b.closest('.plform'),t=f.dataset.plt,id=f.dataset.id,a=b.dataset.plfm,it=plGet(t,id);
 if(a==='del'){const prev=plSet(t,id,{_del:true});closeM();plRender();plUndoToast(`"${it.nome}" foi para os excluídos`,[{t,id,prev}])}
 if(a==='dup'){const nid=plId('n'),o=plClone(it);delete o._base;delete o._edited;delete o._del;o.nome=(it.nome||'')+' (cópia)';o.id=nid;plPut(t,nid,{...o,_t:Date.now()});closeM();plRender();plUndoToast('Duplicado',[{t,id:nid,prev:undefined}])}
 if(a==='reset'){const prev=plPut(t,id,undefined);closeM();plRender();plUndoToast('Voltou ao original',[{t,id,prev}])}});
modal.addEventListener('change',async e=>{if(e.target.id!=='plkimg')return;const file=e.target.files&&e.target.files[0];e.target.value='';if(!file||!assets)return;try{const r=await assets.upload(file);const ta=modal.querySelector('.plform [name=imagens]');if(ta){ta.value=(ta.value.trim()?ta.value.trim()+'\n':'')+r.url;toast('Imagem enviada. Salve para guardar.')}}catch(x){toast('Não consegui enviar a imagem.')}});

/* ---------- criar conteúdo ---------- */
function plNew(o={}){const id=plId('n'),m=o.mes||plMes;const c={titulo:o.titulo||'Novo conteúdo',objetivo:o.objetivo||'',gancho:'',mes:m,data:o.data===undefined?`2027-${plMM(m)}-01`:o.data,categoria:o.categoria||'Medicina veterinária',formato:o.formato||'Post',especie:'Cães e gatos',natureza:o.natureza||'Educativo',campanha:o.campanha||'',responsavel:'Ana Helouise',prioridade:'Média',aprovacao:'Em elaboração',producao:'Planejado',obs:o.obs||'',decisao:'',checagem:{},dev:{},_t:Date.now()};
 if(c.data)c.mes=+c.data.slice(5,7);plPut('c',id,c);plFTab='ficha';plOpen(id);setTimeout(()=>{const t=modal.querySelector('.pgtitle');if(t){t.focus();t.select()}},50);return id}

/* ---------- eventos da tela ---------- */
main.addEventListener('click',e=>{const b=e.target.closest('[data-pl]');if(!b||!main.querySelector('.pl'))return;const a=b.dataset.pl;
 if(a==='tab'){plTab=b.dataset.v;try{localStorage.setItem('pl-tab',plTab)}catch(x){}plRender();scrollTo(0,0);return}
 if(a==='mes'){plMes=+b.dataset.v;plRender();return}
 if(a==='gomes'){plMes=+b.dataset.v;plTab='mes';try{localStorage.setItem('pl-tab',plTab)}catch(x){}plRender();scrollTo(0,0);return}
 if(a==='rmes'){plRM=+b.dataset.v;plRender();return}
 if(a==='group'){plGroup=b.dataset.v;plRender();return}
 if(a==='view'){plView=b.dataset.v;try{localStorage.setItem('pl-view',plView)}catch(x){}plRender();return}
 if(a==='clearf'){plF={};plRender();return}
 if(a==='open'){plFTab='ficha';plOpen(b.dataset.id);return}
 if(a==='novo'){e.stopPropagation();plNew({mes:+(b.dataset.m||plMes),data:b.dataset.d||(b.dataset.nodate?'':undefined)});return}
 if(a==='camp'){plForm('k',b.dataset.id);return}if(a==='novacamp'){plForm('k');return}
 if(a==='data'){plForm('d',b.dataset.id);return}if(a==='novadata'){plForm('d');return}
 if(a==='acao'){plForm('a',b.dataset.id);return}if(a==='novaacao'){plForm('a');return}
 if(a==='fromdate'){const d=plGet('d',b.dataset.id);if(!d)return;const cat=['Feriado nacional','Ponto facultativo'].includes(d.tipo)?'Institucional':'Datas';plNew({titulo:d.nome,data:d.data,categoria:cat,natureza:cat==='Institucional'?'Informativo':'Humanizado',objetivo:d.uso||'',obs:d.verificacao==='Conferir'?'Data a conferir antes de publicar.':''});return}
 if(a==='nextprod'){const c=plGet('c',b.dataset.id),i=PL_PROD.indexOf(c.producao||'Planejado');if(i<0||i>=PL_PROD.length-1)return;const prev=plSet('c',c.id,{producao:PL_PROD[i+1]});plRender();plUndoToast(`Movido para ${PL_PROD[i+1]}`,[{t:'c',id:c.id,prev}]);return}
 if(a==='csv'){plCSV();return}
 if(a==='usartema'){const m=plMes,mo=plMonth(m),r=[...mo.reserva],[t]=r.splice(+b.dataset.i,1);const prevM=plSet('m',plMM(m),{reserva:r});const id=plNew({titulo:t,mes:m,data:''});plUndoToast('Tema virou ideia sem data',[{t:'m',id:plMM(m),prev:prevM},{t:'c',id,prev:undefined}]);return}
 if(a==='rmtema'){const m=plMes,r=[...plMonth(m).reserva];r.splice(+b.dataset.i,1);const prev=plSet('m',plMM(m),{reserva:r});plRender();plUndoToast('Tema removido',[{t:'m',id:plMM(m),prev}]);return}
 if(a==='dec'){plDecide(plRM,b.dataset.k,b.dataset.v);plRender();return}
 if(a==='pauta'){const r=plReun(plRM),fo=new Set(r.fora||[]);fo.has(b.dataset.k)?fo.delete(b.dataset.k):fo.add(b.dataset.k);plSet('r',plMM(plRM),{fora:[...fo]});plRender();return}
 if(a==='aprovtodos'){const m=plRM,it=plItems(m).filter(x=>!x.out&&!x.dec.d),ops=[];if(!it.length){toast('Todos os itens da pauta já têm decisão.');return}
  const r=plReun(m),dec={...(r.decisoes||{})};ops.push({t:'r',id:plMM(m),prev:plO.r.has(plMM(m))?plClone(plO.r.get(plMM(m))):undefined});
  it.forEach(x=>{dec[x.key]={...(dec[x.key]||{}),d:'Aprovada'};ops.push({t:x.t,id:x.id,prev:plO[x.t].has(x.id)?plClone(plO[x.t].get(x.id)):undefined});plSet(x.t,x.id,{aprovacao:'Aprovada'})});
  plSet('r',plMM(m),{decisoes:dec});plRender();plUndoToast(`${it.length} itens aprovados`,ops);return}
 if(a==='resumo'){const txt=plResumo(plRM);(navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Resumo copiado')).catch(()=>{modal.innerHTML=`<div class="ov" data-act="close"><div class="dlg"><h2>Resumo</h2><textarea class="input" rows="14" readonly>${esc(txt)}</textarea><div class="ft"><button class="btn" data-act="close">Fechar</button></div></div></div>`});return}
 if(a==='apresentar'){plPresent(plRM);return}
 if(a==='baixar'){plDownloadPauta(plRM);return}
 if(a==='plbk'){plBackup();return}
 if(a==='restaurar'){const t=b.dataset.t,id=b.dataset.id,prev=plSet(t,id,{_del:false});plRender();plUndoToast('Item restaurado',[{t,id,prev}]);return}});
main.addEventListener('change',e=>{const el=e.target;if(!main.querySelector('.pl'))return;
 if(el.dataset.plfilter!==undefined){plF[el.dataset.plfilter]=el.value;plRender();return}
 if(el.dataset.pldf!==undefined){plDF[el.dataset.pldf]=el.value;plRender();return}
 if(el.dataset.plcamp){const id=el.dataset.plcamp,prev=plSet('k',id,{aprovacao:el.value});plRender();plUndoToast('Aprovação da campanha atualizada',[{t:'k',id,prev}]);return}
 if(el.dataset.pm){plSet('m',plMM(plMes),{[el.dataset.pm]:el.value.trim()});return}
 if(el.dataset.pr){plSet('r',plMM(plRM),{[el.dataset.pr]:el.value.trim()});return}
 if(el.dataset.pcom){const r=plReun(plRM),dec={...(r.decisoes||{})};dec[el.dataset.pcom]={...(dec[el.dataset.pcom]||{}),com:el.value.trim()};plSet('r',plMM(plRM),{decisoes:dec});const[t,id]=el.dataset.pcom.split(':');plSet(t,id,{decisao:el.value.trim()});return}
 if(el.dataset.px){plSet('x','clinica',{[el.dataset.px]:el.value.trim()});return}
 if(el.id==='plbkin'){const f=el.files&&el.files[0];el.value='';plRestore(f)}});
main.addEventListener('input',e=>{const el=e.target;if(el.matches&&el.matches('[data-plq]')){const q=el.value.trim().toLowerCase();main.querySelectorAll('.pl [data-s]').forEach(r=>r.hidden=!!q&&!r.dataset.s.includes(q))}
 if(el.classList&&el.classList.contains('plconc')){el.style.height='auto';el.style.height=el.scrollHeight+'px'}});
main.addEventListener('submit',e=>{const f=e.target;if(f.dataset.plf!=='tema')return;e.preventDefault();const t=f.elements.t.value.trim();if(!t)return;const m=plMes,r=[...plMonth(m).reserva,t];plSet('m',plMM(m),{reserva:r});plRender();toast('Tema guardado')});
/* arrastar e soltar */
let plDragId=null;
main.addEventListener('dragstart',e=>{const el=e.target.closest&&e.target.closest('[data-drag]');if(!el)return;plDragId=el.dataset.drag;e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',plDragId)}catch(x){}el.classList.add('dragging')});
main.addEventListener('dragend',e=>{plDragId=null;main.querySelectorAll('.dragging,.dropon').forEach(x=>x.classList.remove('dragging','dropon'))});
main.addEventListener('dragover',e=>{if(!plDragId)return;const z=e.target.closest('[data-drop],[data-dropprod]');if(!z)return;e.preventDefault();main.querySelectorAll('.dropon').forEach(x=>x!==z&&x.classList.remove('dropon'));z.classList.add('dropon')});
main.addEventListener('drop',e=>{if(!plDragId)return;const z=e.target.closest('[data-drop],[data-dropprod]');if(!z)return;e.preventDefault();const id=plDragId,c=plGet('c',id);plDragId=null;if(!c)return;
 if(z.dataset.dropprod!==undefined){const v=z.dataset.dropprod;if((c.producao||'Planejado')===v){plRender();return}const prev=plSet('c',id,{producao:v});plRender();plUndoToast(`Movido para ${v}`,[{t:'c',id,prev}]);return}
 const d=z.dataset.drop;if((c.data||'')===d){plRender();return}const patch=d?{data:d,mes:+d.slice(5,7)}:{data:'',mes:+(z.dataset.dropm||plMonthOf(c))};const prev=plSet('c',id,patch);plRender();plUndoToast(d?`Remarcado para ${plDM(d)}`:'Virou ideia sem data',[{t:'c',id,prev}])});

/* ---------- planilha e cópia ---------- */
function plCSV(){const cs=plFilter(plC()).sort((a,b)=>(a.data||'').localeCompare(b.data||'')),camps=plList('k');
 const cols=[['data','Data'],['mes','Mês'],['titulo','Título'],['objetivo','Objetivo'],['gancho','Gancho'],['categoria','Categoria'],['formato','Formato'],['especie','Espécie'],['natureza','Natureza'],['campanha','Campanha'],['responsavel','Responsável'],['prioridade','Prioridade'],['aprovacao','Aprovação'],['producao','Produção'],['obs','Observações'],['decisao','Decisão da reunião'],['checagem','Checagem'],['desenvolvido','Desenvolvido']];
 const val=(c,k)=>k==='data'?(c.data?plDM(c.data)+'/2027':''):k==='mes'?MESES[plMonthOf(c)-1]:k==='campanha'?((camps.find(x=>x.id===c.campanha)||{}).nome||''):k==='checagem'?PL_CHECK.filter(([x])=>(c.checagem||{})[x]).map(x=>x[1]).join(' | '):k==='desenvolvido'?(plDevDone(c)?'Sim':'Não'):(c[k]??'');
 const q=s=>{s=String(s).replace(/\r?\n/g,' ');return/[;"]/.test(s)?`"${s.replace(/"/g,'""')}"`:s};
 const csv='\ufeff'+[cols.map(c=>c[1]).join(';'),...cs.map(c=>cols.map(([k])=>q(val(c,k))).join(';'))].join('\r\n');
 const fn='plano-conteudo-univets-2027.csv';if(downloads)downloads.save({filename:fn,data:csv}).then(()=>toast(`Planilha baixada: ${cs.length} conteúdos`)).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=fn;a.click()}}
function plBackup(){const o={};Object.keys(PL_COL).forEach(t=>{o[t]=Object.fromEntries(plO[t])});const json=JSON.stringify({app:'plano-univets-2027',versao:PL_BASE.versao,exported:Date.now(),edicoes:o},null,1),fn=`plano-univets-2027-copia-${todayKey()}.json`;
 if(downloads)downloads.save({filename:fn,data:json}).then(()=>toast('Cópia do plano baixada')).catch(()=>{});}
async function plRestore(file){if(!file)return;try{const d=JSON.parse(await file.text());if(!d||d.app!=='plano-univets-2027'||!d.edicoes)throw 0;let n=0;
 for(const t of Object.keys(PL_COL)){const e=d.edicoes[t]||{};for(const[id,v]of Object.entries(e)){if(!/^[A-Za-z0-9_-]{1,160}$/.test(id))continue;plO[t].set(id,v);await plWrite(t,id,v);n++}}
 plRender();toast(`Cópia restaurada: ${n} edições`)}catch(x){toast('Esse arquivo não é uma cópia do Plano 2027.')}}
