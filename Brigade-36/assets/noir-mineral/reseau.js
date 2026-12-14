/* Noir minéral · Le réseau lit la progression ; il ne décide ni des preuves ni du verdict. */
const noirNetwork=(()=>{
 const tabs={graph:'Réseau',interview:'Entretien',proof:'Preuve',link:'Lien'};
 let current=null,ui;
 const reset=()=>({panel:'graph',proof:null,relation:null,back:null,hypothesis:null});
 function state(g){
  if(current!==g){current=g;ui=reset();}
  return ui;
 }
 const safeId=value=>encodeURIComponent(value);
 const esc=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
 const hypKey=(id,pid)=>JSON.stringify([id,pid]);
 function hypotheses(g,known,people){
  const found=new Set(known),suspects=new Set(people.map(p=>p.id)),seen=new Set(),out=[];
  for(const item of Array.isArray(g.nmHypotheses)?g.nmHypotheses:[]){
   if(!item||!found.has(item.id)||!suspects.has(item.pid))continue;
   const key=hypKey(item.id,item.pid);
   if(seen.has(key))continue;
   seen.add(key);out.push({id:item.id,pid:item.pid,key});
  }
  return out;
 }
 const number=t=>String(t||'').match(/\bpointure\s+(\d{2})\b/i)?.[1];
 const spokenSize=t=>String(t||'').match(/^\s*(?:«\s*)?Du\s+(\d{2})\b/i)?.[1];
 function canonicalAnswer(g,p,match){
  const i=p.qs.findIndex(q=>match.test(q.q));
  if(i<0||!g.asked?.[p.id]?.includes(i))return null;
  const logs=(g.log?.[p.id]||[]).filter(x=>x.k==='q'&&x.q===p.qs[i].q);
  // Anciennes sauvegardes : ne jamais deviner si plus d’un échange porte le même libellé.
  const row=logs.find(x=>x.i===i)||(logs.length===1&&logs[0].i===undefined?logs[0]:null);
  return row&&typeof row.a==='string'?row:null;
 }
 function model(g){
  const c=g.c, people=(c.suspects||[]).filter(s=>s.id);
  const known=[...new Set(g.found||[])].filter(id=>Object.hasOwn(c.indices||{},id));
  const links=[];
  const verified=(id,pid,question,readPiece,readAnswer,label)=>{
   if(!known.includes(id))return;
   const p=people.find(x=>x.id===pid);
   if(!p)return;
   const row=canonicalAnswer(g,p,question);
   if(!row)return;
   const piece=c.indices[id], a=readPiece(piece.t),b=readAnswer(row.a);
   if(!a||a!==b)return;
   links.push({key:'match:'+id+':'+pid,kind:'match',id,pid,label:label(a),line:row.a,question:row.q});
  };
  if(c.id==='f1')verified('traces','denis',/pointure/i,number,spokenSize,x=>'Pointure '+x);
  for(const p of people){
   for(const id of new Set(g.shown?.[p.id]||[])){
    if(!known.includes(id))continue;
    const piece=c.indices[id];
    const logs=(g.log?.[p.id]||[]).filter(x=>x.k==='c');
    const old=logs.filter(x=>x.id===undefined&&x.n===piece.n);
    const titleUnique=known.filter(k=>c.indices[k].n===piece.n).length===1;
    const record=logs.find(x=>x.id===id)||(titleUnique&&old.length===1?old[0]:null);
    if(!record||typeof record.t!=='string')continue;
    links.push({key:'shown:'+id+':'+p.id,kind:'shown',id,pid:p.id,label:'Pièce présentée',line:record.t});
   }
  }
  return {people,known,links,hypotheses:hypotheses(g,known,people)};
 }
 function button(action,id,label,cls='btn g'){
  return `<button type="button" class="${cls}" data-nm-net="${action}"${id==null?'':` data-nm-id="${safeId(id)}"`}>${label}</button>`;
 }
 function discoveredCard(g,id){
  const piece=g.c.indices[id];
  const which=String(g.found.indexOf(id)+1).padStart(2,'0');
  const pic=nmPieceImage(g,id);
  return `<article class="nm-net-source"><p class="kick">Pièce ${which} · Découverte</p><h3 class="ct">${piece.n}</h3>${pic}<p>${piece.t||'Cette pièce est dans votre carnet.'}</p></article>`;
 }
 function detail(g,m,v){
  if(v.panel==='proof'&&m.known.includes(v.proof))return discoveredCard(g,v.proof)
   +`<button type="button" class="btn g" data-a="tab" data-id="${v.back==='lieux'?'lieux':'carnet'}">${v.back==='lieux'?'Retour aux lieux':'Ouvrir le carnet'}</button>`;
  if(v.panel==='link'){
   const l=m.links.find(x=>x.key===v.relation)||m.links[0];
   if(l){
    const p=m.people.find(x=>x.id===l.pid);
    const kind=l.kind==='match'?'Rapprochement confirmé':'Confrontation enregistrée';
    return `<p class="kick">${kind}</p><h3 class="ct">${l.label}</h3><div class="nm-net-sources">
      <article class="nm-net-source"><p class="kick">La pièce</p><h4>${g.c.indices[l.id].n}</h4><blockquote>${g.c.indices[l.id].t||'Pièce du carnet'}</blockquote>${button('proof',l.id,'Ouvrir la fiche')}</article>
      <article class="nm-net-source"><p class="kick">${l.kind==='match'?'Le témoignage':'La réaction'}</p><h4>${p.nom}</h4>${l.question?`<p>${l.question}</p>`:''}<blockquote>${l.line}</blockquote>${button('person',p.id,'Ouvrir l’entretien')}</article>
    </div><p class="nm-net-limit">${l.kind==='match'?'Les deux sources concordent sur ce point. Ce seul lien ne désigne pas le coupable.':'La pièce a été présentée à cette personne. Sa réaction ne prouve pas qu’elle est coupable.'}</p>`;
   }
  }
  if(v.panel==='interview')return persTab(g);
  return `<p class="kick">Votre carnet de recoupements</p><h3 class="ct">Les pièces se répondent.</h3>
   <p>Sélectionnez une personne ou une pièce du carnet. Les recoupements se révèlent au fil des réponses et des preuves découvertes.</p>
   ${m.links.length?button('link',m.links[0].key,'Ouvrir un lien','btn p'):button('tab','interview','Voir les entretiens')}`;
 }
 function hypothesisEditor(g,m,v){
  const items=m.hypotheses.map(h=>{
   const title=esc(g.c.indices[h.id].n)+' ↔ '+esc(m.people.find(p=>p.id===h.pid).nom);
   return `<li><strong>${title}</strong><div class="nm-net-hyp-buttons">
    <button class="btn g" type="button" data-nm-net="hyp-show" data-nm-id="${safeId(h.key)}" aria-pressed="${v.hypothesis===h.key}">Voir sur la carte</button>
    <button class="btn g" type="button" data-nm-net="hyp-remove" data-nm-id="${safeId(h.key)}" aria-label="Retirer l’hypothèse : ${title}">Retirer</button>
   </div></li>`;
  }).join('');
  return `<section class="nm-net-hypotheses" aria-labelledby="nm-net-hyp-title">
   <p class="kick">Vos déductions · Pointillés</p><h3 class="ct" id="nm-net-hyp-title" tabindex="-1">Mes hypothèses</h3>
   <p class="muted">Reliez une pièce découverte à une personne. Le jeu ne valide pas ce lien et il ne compte pas comme preuve.</p>
   <form data-nm-hyp-form>
    <label>Pièce découverte<select name="piece" required><option value="">Choisir une pièce</option>${m.known.map(id=>`<option value="${esc(id)}">${esc(g.c.indices[id].n)}</option>`).join('')}</select></label>
    <label>Personne<select name="suspect" required><option value="">Choisir une personne</option>${m.people.map(p=>`<option value="${esc(p.id)}">${esc(p.nom)}</option>`).join('')}</select></label>
    <button class="btn p" type="submit"${!m.known.length||!m.people.length?' disabled':''}>Relier</button>
   </form>
   ${!m.known.length?'<p class="muted">Découvrez une pièce pour créer votre premier lien.</p>':''}
   ${items?`<ul aria-label="Hypothèses enregistrées">${items}</ul>`:''}</section>`;
 }
 function fixedPoints(length,y,span=320){
  return Array.from({length},(_,i)=>({x:length===1?200:Math.round(200-span/2+span*i/(length-1)),y}));
 }
 function graph(g,m,v){
  const focus=m.links.find(x=>x.key===v.relation)||m.links.find(x=>x.kind==='match')||m.links[0];
  const selected=m.hypotheses.find(h=>h.key===v.hypothesis);
  const forcedPeople=new Set([g.sus,focus?.pid,selected?.pid]);
  const people=[...m.people.filter(p=>forcedPeople.has(p.id)),...m.people.filter(p=>!forcedPeople.has(p.id))].slice(0,4);
  const ids=[...new Set([focus?.id,selected?.id,v.proof,...m.known.slice().reverse()])].filter(id=>m.known.includes(id)).slice(0,3);
  const pp=fixedPoints(people.length,65,283), ep=fixedPoints(ids.length,212,260);
  const position=(p)=>` style="--nx:${p.x/4}%;--ny:${p.y/2.9}%"`;
  const person=people.map((p,i)=>`<button type="button" class="nm-net-node nm-net-person" data-nm-net="person" data-nm-id="${safeId(p.id)}" aria-pressed="${g.sus===p.id}"${position(pp[i])}><span class="nm-net-avatar" aria-hidden="true">${ini(p.nom)}</span><span>${p.nom}</span></button>`).join('');
  const proof=ids.map((id,i)=>`<button type="button" class="nm-net-node nm-net-proof" data-nm-net="proof" data-nm-id="${safeId(id)}"${position(ep[i])}><small>Pièce ${String(g.found.indexOf(id)+1).padStart(2,'0')}</small>${g.c.indices[id].n}</button>`).join('');
  const cables=m.links.map(l=>{
   const a=pp[people.findIndex(p=>p.id===l.pid)],b=ep[ids.indexOf(l.id)];
   if(!a||!b)return '';
   return `<path class="${focus?.key===l.key?'is-focused':''} ${l.kind==='match'?'is-match':'is-shown'}" d="M${a.x},${a.y+24} C${a.x+33},130 ${b.x-30},161 ${b.x},${b.y-24}"/>`;
  }).join('');
  const dashed=m.hypotheses.map(h=>{
   const a=pp[people.findIndex(p=>p.id===h.pid)],b=ep[ids.indexOf(h.id)];
   if(!a||!b)return '';
   return `<path class="is-hypothesis${selected?.key===h.key?' is-active-hypothesis':''}" d="M${a.x},${a.y+24} C${a.x-34},121 ${b.x+32},177 ${b.x},${b.y-24}"/>`;
  }).join('');
  const a=focus&&pp[people.findIndex(p=>p.id===focus.pid)],b=focus&&ep[ids.indexOf(focus.id)];
  const badge=a&&b?`<button type="button" class="nm-net-node nm-net-badge" data-nm-net="link" data-nm-id="${safeId(focus.key)}" aria-label="Voir le lien : ${focus.label}"${position({x:Math.max(88,Math.min(312,(a.x+b.x)/2)),y:139})}>${focus.label}</button>`:'';
  return `<div class="nm-net-map" aria-label="Carte du réseau"><svg viewBox="0 0 400 290" preserveAspectRatio="none" aria-hidden="true">${dashed}${cables}</svg>${person}${proof||'<p class="nm-net-empty">Aucune pièce découverte</p>'}${badge}</div>
   ${people.length<m.people.length?`<div class="nm-net-index" role="group" aria-label="Toutes les personnes">${m.people.map(p=>button('person',p.id,p.nom)).join('')}</div>`:''}
   ${ids.length<m.known.length?`<div class="nm-net-index" role="group" aria-label="Toutes les pièces découvertes">${m.known.map(id=>button('proof',id,g.c.indices[id].n)).join('')}</div>`:''}
   ${m.links.length?`<ul class="nm-net-links" aria-label="Liens établis">${m.links.map(l=>`<li>${button('link',l.key,`<strong>${l.label}</strong><span>${m.people.find(p=>p.id===l.pid).nom} · ${g.c.indices[l.id].n}</span>`)}</li>`).join('')}</ul>`:'<p class="nm-net-foot muted" role="status">Aucun lien établi par le jeu. Explorez un lieu ou interrogez une personne pour avancer.</p>'}`;
 }
 function view(g){
  const v=state(g),m=model(g);
  const present=Object.entries(tabs).filter(([id])=>id!=='link'||m.links.length);
  const hints=g.found.length?`<button type="button" class="btn g" data-a="tab" data-id="carnet">Ouvrir le carnet</button>`:`<button type="button" class="btn p" data-a="tab" data-id="lieux">Explorer les lieux</button>`;
  return `<section class="nm-net-intro"><p class="kick">Dossier ${num(g.c)} · Personnes et liens</p><h1>Croiser les faits.</h1>
   <div class="nm-net-actions">${hints}${button('tab','interview','Voir les entretiens')}${button('hyp-open',null,'Mes hypothèses')}</div></section>
   <nav class="nm-net-tabs" aria-label="Vues du réseau">${present.map(([id,label])=>`<button type="button" data-nm-net="tab" data-nm-id="${id}" aria-pressed="${v.panel===id}">${label}</button>`).join('')}</nav>
   <div class="nm-net-grid" data-panel="${v.panel}">
   <section class="nm-net-region nm-net-graph" aria-labelledby="nm-net-graph-title"><header><h2 class="ct" id="nm-net-graph-title" tabindex="-1">Le réseau</h2><p class="kick" aria-live="polite">${m.links.length} lien${m.links.length===1?'':'s'} · ${m.known.length} pièce${m.known.length===1?'':'s'}</p></header>${graph(g,m,v)}${hypothesisEditor(g,m,v)}</section>
   <section class="nm-net-region nm-net-detail" aria-labelledby="nm-net-detail-title"><header><h2 class="ct" id="nm-net-detail-title" tabindex="-1">${v.panel==='graph'?'Détail':tabs[v.panel]}</h2></header><div class="nm-net-detail-body">${detail(g,m,v)}</div></section>
   </div>`;
 }
 function focus(panel){
  const el=document.getElementById(panel==='graph'?'nm-net-graph-title':'nm-net-detail-title');
  if(!el)return;
  el.focus({preventScroll:true});
  if(window.matchMedia('(max-width:760px)').matches)el.scrollIntoView({block:'nearest'});
 }
 function saveHypothesis(message){
  B36.save();render();document.getElementById('nm-net-hyp-title')?.focus();toast(message);
 }
 app.addEventListener('submit',e=>{
  if(!e.target.matches('[data-nm-hyp-form]'))return;
  e.preventDefault();
  const g=S.g;
  if(S.view!=='case'||!g||g.tab!=='reseau'||(typeof serverBusy!=='undefined'&&serverBusy))return;
  const id=e.target.elements.piece.value,pid=e.target.elements.suspect.value,m=model(g),v=state(g);
  if(!m.known.includes(id)||!m.people.some(p=>p.id===pid)||m.hypotheses.some(h=>h.key===hypKey(id,pid))){
   toast('Lien déjà présent ou pièce indisponible.');return;
  }
  g.nmHypotheses=[...m.hypotheses.map(({id,pid})=>({id,pid})),{id,pid}];
  v.hypothesis=hypKey(id,pid);saveHypothesis('Hypothèse ajoutée au réseau.');
 });
 app.addEventListener('click',e=>{
  const b=e.target.closest('[data-nm-net]');
  if(!b||b.disabled||S.view!=='case'||!S.g||(typeof serverBusy!=='undefined'&&serverBusy))return;
  const g=S.g,v=state(g),m=model(g),action=b.dataset.nmNet;
  let id;
  try{id=decodeURIComponent(b.dataset.nmId||'');}catch{return;}
  if(action==='hyp-open'&&g.tab==='reseau'){
   v.panel='graph';render();document.getElementById('nm-net-hyp-title')?.focus();return;
  }
  if((action==='hyp-remove'||action==='hyp-show')&&g.tab==='reseau'){
   const h=m.hypotheses.find(h=>h.key===id);
   if(!h)return;
   if(action==='hyp-remove'){
    g.nmHypotheses=m.hypotheses.filter(x=>x.key!==h.key).map(({id,pid})=>({id,pid}));
    if(v.hypothesis===h.key)v.hypothesis=null;
    saveHypothesis('Hypothèse retirée.');
   }else{
    v.hypothesis=h.key;v.panel='graph';render();focus('graph');
   }
   return;
  }
  if(action==='proof'&&m.known.includes(id)){
   v.back=g.tab==='lieux'?'lieux':g.tab==='carnet'?'carnet':null;
   v.proof=id;v.panel='proof';g.tab='reseau';
  } else if(action==='person'&&g.tab==='reseau'&&m.people.some(p=>p.id===id)){
   if(g.sus!==id)g.picker=false;
   g.sus=id;v.panel='interview';
  } else if(action==='link'&&g.tab==='reseau'&&m.links.some(l=>l.key===id)){
   v.relation=id;v.panel='link';
  } else if(action==='tab'&&g.tab==='reseau'&&Object.hasOwn(tabs,id)&&(id!=='link'||m.links.length)){
   v.panel=id;
   if(id==='proof'&&!m.known.includes(v.proof))v.proof=m.known.at(-1);
  } else return;
  render();focus(v.panel);
 });
 return {view,model,enter:g=>{state(g).panel='graph';},proofButton:id=>button('proof',id,'Ouvrir la fiche')};
})();
