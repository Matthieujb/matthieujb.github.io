/* Candidat public : aucune migration implicite. Seules les nouvelles parties activées passent par ce moteur. */
(()=>{
const original=persTab,originalLieux=lieuxTab,originalAcc=accTab,originalNew=newGame,originalRender=render;
const cfg=window.B36_COM_PUBLIC||{};
let api='';
try{const u=new URL(cfg.api);if(u.protocol==='https:'&&u.pathname==='/v1/f1'&&!u.username&&!u.password&&!u.search&&!u.hash)api=u.href}catch{}
const entree=g=>g?.c?.id==='f1'&&g.level===3&&g.players?.length===1;
const prive=g=>entree(g)&&g.b36PublicVersion===1&&typeof g.privateInterviewToken==='string';
const neuf=g=>entree(g)&&g.b36Proposition===1&&!prive(g)&&g.found.length===0&&g.errs===0&&Object.values(g.log).every(v=>v.length===0);
newGame=function(c,options){
 const g=originalNew(c,options);
 if(entree(g)&&api&&cfg.newGames===true&&cfg.turnstileSiteKey)g.b36Proposition=1;
 return g;
};
const echappe=v=>B36.escape(v);
const examineDeNouveau=(g,lieu)=>lieu?.objets.filter(id=>g.found.includes(id)&&!g.privateEvidence?.found?.includes(id))||[];
lieuxTab=function(g){
 const h=originalLieux(g);
 if(!prive(g))return h;
 const lieu=g.c.lieux.find(l=>l.id===g.lieu),rest=clos(g)?[]:examineDeNouveau(g,lieu);
 if(!rest.length)return h;
 return h+'<aside class="brief"><p>Pièces de l’ancienne partie : réexaminez-les ici pour que le moteur puisse en tenir compte.</p><div class="stack">'+rest.map(id=>'<button type="button" class="btn g" data-private-evidence="reexaminer" data-id="'+echappe(id)+'">Réexaminer : '+echappe(g.c.indices[id].n)+'</button>').join('')+'</div></aside>';
};
const dossier='boulangerie';
const clos=g=>['resolue','close'].includes(g.privateVerdict?.etat);
accTab=function(g){
 if(!prive(g))return originalAcc(g);
 const decision=g.privateVerdict;
 if(clos(g))return '<section class="brief"><p class="kick">Décision du serveur</p><h2 class="sec">'+(decision.etat==='resolue'?'Dossier classé':'Classé sans suite')+'</h2><p class="fb" id="b36-verdict" tabindex="-1">'+echappe(decision.texte)+'</p><p>Le carnet et les interrogatoires restent consultables.</p>'+(g.privateScore?'<p>'+g.privateScore.points+' points · '+g.privateScore.stars+' étoile(s)</p>':'')+'<div class="cta">'+dossierReplay(g.c)+'</div></section>';
 const nb=decision?.essais??2;
 const minimum=decision?.minimum??2;
 const personnes=g.c.suspects.map(s=>'<option value="'+echappe(s.id)+'">'+echappe(s.nom)+'</option>').join('');
 const confirmes=g.found.filter(id=>g.privateEvidence?.found?.includes(id)&&Object.hasOwn(g.c.indices,id));
 const pieces=confirmes.map(id=>'<label class="b36-choice"><input type="checkbox" name="preuve" value="'+echappe(id)+'"> '+echappe(g.c.indices[id].n)+'</label>').join('');
 const info=pieces||'<p class="empty">Aucune pièce confirmée. Examinez ou réexaminez les pièces dans les Lieux.</p>';
 return '<section class="brief b36-setup"><h2 class="sec">Porter une accusation</h2><p id="b36-essais">Essais restants : '+nb+'</p><p>Cette enquête demande '+minimum+' pièces distinctes. Un dossier incomplet ne coûte aucun essai.</p>'+
  '<p id="b36-rapport-accusation" tabindex="-1" role="status" aria-live="polite">'+echappe(decision?.texte??'')+'</p>'+
  '<form id="b36-accusation"><label for="b36-accuse-suspect">Personne mise en cause</label><select id="b36-accuse-suspect" name="suspect" required><option value="">Choisir</option>'+personnes+
  '</select><fieldset><legend>Pièces confirmées dans le carnet</legend>'+info+'</fieldset><p role="status" class="muted" id="b36-confirmation"></p><button class="btn p" type="submit">Déposer l’accusation</button></form></section>';
};
const suspects=new Set(['hugo','denis','brault']);
const eligible=g=>prive(g)&&suspects.has(g.sus);
let busy=false;
// Réservé à la variante assemblée pour la recette. Aucun code dans la sauvegarde.
const diagRecette=cfg.recetteDiagnostic===true&&
 api==='https://brigade36-recette-lancement.matthieujb1.workers.dev/v1/f1'&&
 window.location?.origin==='https://brigade36-recette-lancement.matthieujb1.workers.dev';
const diagReponses=new WeakMap();
function ajouterDiagnostic(h,g){
 if(!diagRecette||!g.sus)return h;
 const log=g.log[g.sus]||[];
 if(!log.some(e=>diagReponses.has(e)))return h;
 // Le HTML de référence rend une bulle d'ouverture puis deux bulles par entrée.
 const conv='<div class="conv"><div class="bub">';
 const debut=h.indexOf(conv);
 if(debut<0)return h;
 let cursor=h.indexOf('</div>',debut+conv.length)+6;
 if(cursor===5)return h;
 const prefix=h.slice(0,cursor);
 let contenu='';
 for(const e of log){
  const bulles=e.k==='q'?'<div class="bub me">'+e.q+'</div><div class="bub">'+e.a+'</div>':
   '<div class="bub me"><small style="color:inherit;opacity:.8">Pièce présentée</small>'+e.n+'</div><div class="bub">'+e.t+'</div>';
  if(!h.startsWith(bulles,cursor))return h;
  const note=diagReponses.get(e);
  contenu+=note?bulles.slice(0,-6)+' <span class="b36-gemini-diagnostic" style="display:block;margin-top:.4em;font-size:.78em;overflow-wrap:anywhere">Diagnostic recette : '+note+'</span></div>':bulles;
  cursor+=bulles.length;
 }
 return prefix+contenu+h.slice(cursor);
}
persTab=function(g){
 const source=original(g);
 if(!prive(g))return source;
 const h=ajouterDiagnostic(source,g).replace(/<section class="brief" style="margin-top:16px"><h2>Interrogatoire libre · Commissaire<\/h2>.*?<\/section>/s,'');
 if(!eligible(g)||clos(g))return h;
 const anciennes=g.picker?(g.shown[g.sus]||[]).filter(id=>g.found.includes(id)&&!g.privateEvidence?.seen?.[g.sus]?.includes(id)):[];
 const reprendre=anciennes.length?'<aside class="brief"><p>Confrontations de l’ancienne partie : le moteur doit revérifier la pièce.</p><div class="stack">'+anciennes.map(id=>'<button type="button" class="btn g" data-private-evidence="representer" data-id="'+echappe(id)+'">Présenter de nouveau : '+echappe(g.c.indices[id].n)+'</button>').join('')+'</div></aside>':'';
 return h+reprendre+'<section class="brief" style="margin-top:16px"><h2>Interrogatoire libre · Commissaire</h2><p>Examinez puis présentez une pièce au suspect pour qu’il puisse en parler. Une question seule ne remplace pas une confrontation.</p><form id="b36-v2-ai-form"><label for="b36-v2-ai-question">Votre question</label><textarea id="b36-v2-ai-question" required minlength="5" maxlength="240" rows="3" style="display:block;width:100%;box-sizing:border-box;font:inherit;background:var(--bg);color:var(--ink);padding:10px"></textarea><p id="b36-v2-ai-status" role="status" aria-live="polite"></p><button class="btn p" type="submit">Envoyer</button></form></section>';
};
async function call(action,fields){
 if(!api)throw Error('Moteur suspendu. Le carnet reste disponible.');
 const r=await fetch(api,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({dossier,action,...fields}),signal:AbortSignal.timeout(20000)});
 const body=await r.json().catch(()=>null);
 if(!r.ok||!body?.session||body.state?.dossier!==dossier){
  const err=new Error(r.status===429?'Trop de questions. Réessayez dans une minute.':r.status===403?'Vérification de sécurité refusée. La partie n’a pas changé.':body?.error||'Interrogatoire indisponible. L’historique est conservé.');
  err.expired=r.status===409&&body?.code==='SESSION';throw err;
 }
 return body;
}
function memoriser(g,r){
 g.privateInterviewToken=r.session;
 const found=Array.isArray(r.state.trouves)?r.state.trouves.filter(id=>Object.hasOwn(g.c.indices,id)):[];
 const seen={};
 for(const id of suspects){
  const done=r.state.carnets?.[id]?.vus;
  if(Array.isArray(done))seen[id]=done.filter(k=>found.includes(k));
 }
 g.privateEvidence={found,seen};
 const {etat,essais,verdict,meta}=r.state;
 if(['ouverte','resolue','close'].includes(etat)&&Number.isInteger(essais)&&essais>=0&&essais<=2&&
    typeof verdict==='string'&&Number.isInteger(meta?.minPieces)&&meta.minPieces>=2&&meta.minPieces<=8){
  g.privateVerdict={etat,essais,texte:verdict,minimum:meta.minPieces};
  g.errs=2-essais;
  if(etat==='resolue'&&!g.privateScore&&typeof B36Score!=='undefined'&&typeof prog!=='undefined'){
   const score=B36Score.calculate(g,true);
   if(Number.isFinite(score.points)&&Number.isInteger(score.stars)){
    g.privateScore={points:score.points,stars:score.stars};
    if((prog[g.c.id]?.points??0)<score.points){prog[g.c.id]={s:score.stars,points:score.points};saveProg();}
   }
  }
 }

}
const reprendre=g=>call('ouvrir',{session:g.privateInterviewToken});
let widgetScript,verifieReprise=new WeakSet();
function widgetPret(){
 if(window.turnstile)return Promise.resolve();
 return widgetScript??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.async=true;script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onload=resolve;script.onerror=()=>{widgetScript=null;reject(Error('Vérification indisponible. L’ancienne version reste utilisable.'));};document.head.append(script);
 });
}
render=function(){
 originalRender();
 const g=S.g;
 if(S.view==='case'&&neuf(g)&&api&&cfg.newGames===true&&cfg.turnstileSiteKey){
  const main=app.querySelector('main');
  main?.insertAdjacentHTML('afterbegin','<section class="brief"><p>Tester le nouvel interrogatoire pour cette partie seulement.</p><div id="b36-moteur-verif"></div><p role="status" id="b36-moteur-status"></p><button type="button" class="btn g" data-private-evidence="activer">Activer le nouveau moteur</button></section>');
 }
 if(S.view==='case'&&prive(g)&&api&&!verifieReprise.has(g)&&!busy){
  verifieReprise.add(g);
  const old=g.privateInterviewToken, tab=g.tab,sus=g.sus,lieu=g.lieu;
  reprendre(g).then(result=>{
   if(S.g!==g||S.view!=='case'||old!==g.privateInterviewToken||g.tab!==tab||g.sus!==sus||g.lieu!==lieu||busy)return;
   memoriser(g,result);B36.save();originalRender();
  }).catch(()=>{});
 }
};
async function activer(g,b){
 if(busy||!neuf(g)||!api||cfg.newGames!==true||!cfg.turnstileSiteKey)return;
 busy=true;b.disabled=true;
 const status=app.querySelector('#b36-moteur-status'),slot=app.querySelector('#b36-moteur-verif');
 const still=()=>b.isConnected&&S.g===g&&S.view==='case'&&neuf(g);
 let widget;
 try{
  status.textContent='Vérification de sécurité…';await widgetPret();if(!still())return;
  const token=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Vérification expirée.')),120000);
   const finish=(fn,v)=>{clearTimeout(timer);fn(v);};
   widget=window.turnstile.render(slot,{sitekey:cfg.turnstileSiteKey,action:'b36_boulangerie',
    callback:t=>finish(resolve,t),'error-callback':()=>finish(reject,Error('Vérification refusée.')),
    'expired-callback':()=>finish(reject,Error('Vérification expirée.'))});
  });
  if(!still())return;
  const result=await call('nouveau',{turnstileToken:token});
  if(!still())return;
  memoriser(g,result);g.b36PublicVersion=1;delete g.b36Proposition;verifieReprise.add(g);
  B36.save();render();toast('Nouveau moteur activé pour cette partie.');
 }catch(err){if(still())status.textContent=err.message;}
 finally{if(widget!==undefined)try{window.turnstile.remove(widget)}catch{}busy=false;b.disabled=false;}
}
app.addEventListener('click',async e=>{
 const b=e.target.closest?.('[data-a],[data-private-evidence]');
 if(!b||b.disabled)return;
 const g=S.g,a=b.dataset.privateEvidence||b.dataset.a,id=b.dataset.id;
 if(a==='activer'&&S.view==='case'&&neuf(g)){
  e.preventDefault();e.stopImmediatePropagation();return activer(g,b);
 }
 if(S.view!=='case'||!prive(g))return;
 if(clos(g)&&['examine','reexaminer','show','representer','ask','hint','accuse'].includes(a)){
  e.preventDefault();e.stopImmediatePropagation();toast('Le dossier est clos. Le carnet reste consultable.');return;
 }
 const explorer=(a==='examine'||a==='reexaminer')&&g.tab==='lieux';
 const confronter=(a==='show'||a==='representer')&&g.tab==='pers'&&eligible(g);
 if(!explorer&&!confronter)return;
 // This replaces the original local action only in the private Commissaire case.
 e.preventDefault();e.stopImmediatePropagation();
 if(busy||!Object.hasOwn(g.c.indices,id))return;
 const lieu=g.lieu,sus=g.sus,turn=g.turn,tab=g.tab;
 if(explorer&&!g.c.lieux.find(l=>l.id===lieu)?.objets.includes(id))return;
 if(confronter&&!g.found.includes(id))return;
 const still=()=>b.isConnected&&S.view==='case'&&S.g===g&&g.tab===tab&&g.lieu===lieu&&g.sus===sus&&g.turn===turn;
 busy=true;b.disabled=true;
 try{
  let state=await reprendre(g,still);
  if(!still())return;
  if(explorer){
   const initial=(state.state.trouves||[]).includes(id);
   if(!initial)state=await call('explorer',{session:state.session,lieu,id});
   if(!still()||!state.state.trouves?.includes(id)||!Object.hasOwn(state.state.pieces??{},id))return;
   memoriser(g,state);
   if(!g.found.includes(id)){addClue(g,id);B36.action(g);}
   else toast('Pièce vérifiée par le moteur.');
  }else{
   if(!state.state.trouves?.includes(id)){
    memoriser(g,state);B36.save();g.picker=false;render();
    toast('Réexaminez d’abord cette pièce dans les Lieux pour la faire reconnaître par le moteur.');
    return;
   }
   if(!still())return;
   const existing=state.state.carnets?.[sus]?.vus?.includes(id);
   if(!existing)state=await call('confronter',{session:state.session,id,suspect:sus});
   if(!still()||(!existing&&state.state.suspect!==sus)||!state.state.carnets?.[sus]?.vus?.includes(id))return;
   const row=state.state.carnets[sus].journal?.at(-1);
   if(!existing&&(row?.q!=='Pièce présentée : '+g.c.indices[id].n||typeof row?.a!=='string'))throw Error('La réponse ne correspond pas à cette pièce.');
   memoriser(g,state);
   if(!existing){
    const known=(g.shown[sus]||[]).includes(id);
    if(!known)(g.shown[sus]=g.shown[sus]||[]).push(id);
    g.log[sus].push({k:'c',id,n:echappe(g.c.indices[id].n),t:echappe(row.a),source:'serveur'});
    if(!known)B36.action(g);
   }
   g.picker=false;toast('Confrontation confirmée par le moteur.');
  }
  B36.save();render();
 }catch(err){if(still())toast(err.message||'Cette action n’a pas été enregistrée.');}
 finally{busy=false;b.disabled=false;}
},true);
app.addEventListener('change',e=>{
 const form=e.target.closest?.('#b36-accusation');
 if(!form||form.dataset.confirmer!=='1'||busy)return;
 form.dataset.confirmer='0';delete form.dataset.operation;form.querySelector('button').textContent='Déposer l’accusation';
 form.querySelector('#b36-confirmation').textContent='';
});
async function envoyerAccusation(form){
 const g=S.g;
 if(busy||S.view!=='case'||!prive(g)||clos(g)||g.tab!=='accuser')return;
 const champs=new FormData(form),id=champs.get('suspect');
 if(!suspects.has(id))return;
 const pieces=[...new Set(champs.getAll('preuve'))].filter(k=>g.privateEvidence?.found?.includes(k)&&Object.hasOwn(g.c.indices,k));
 if(pieces.length>2){toast('Choisissez au maximum deux pièces.');return;}
 const button=form.querySelector('button'),status=form.querySelector('#b36-confirmation');
 if(form.dataset.confirmer!=='1'){
  form.dataset.confirmer='1';form.dataset.operation=crypto.randomUUID();button.textContent='Confirmer l’accusation';
  status.textContent='Vérifiez votre choix avant de confirmer.';return;
 }
 const current=()=>S.games[g.c.id]===g;
 busy=true;button.disabled=true;status.textContent='Le serveur examine le dossier…';
 try{
  let result=await reprendre(g,current);
  if(!current())return;
  if(result.state.etat==='ouverte'){
   const trouves=new Set(result.state.trouves);
   if(pieces.some(k=>!trouves.has(k))){
    memoriser(g,result);B36.save();
    if(S.view==='case'&&S.g===g)render();
    toast('Une pièce doit être revérifiée. Aucun essai décompté.');return;
   }
   result=await call('accuser',{session:result.session,id,pieces,operation:form.dataset.operation});
  }
  if(!current())return;
  memoriser(g,result);B36.save();
  if(S.view==='case'&&S.g===g){render();document.getElementById(clos(g)?'b36-verdict':'b36-rapport-accusation')?.focus?.();}
 }catch(err){
  if(form.isConnected)status.textContent=err.message||'La décision n’a pas été enregistrée.';
 }finally{busy=false;button.disabled=false;}
}
app.addEventListener('submit',async e=>{
 if(e.target.id==='b36-accusation'){e.preventDefault();return envoyerAccusation(e.target)}
 if(e.target.id!=='b36-v2-ai-form')return;
 e.preventDefault();
 const form=e.target,g=S.g,sus=g?.sus,turn=g?.turn;
 if(busy||S.view!=='case'||!eligible(g)||clos(g))return;
 const still=()=>form.isConnected&&S.view==='case'&&S.g===g&&g.turn===turn&&g.sus===sus&&g.tab==='pers';
 const question=form.querySelector('textarea').value.trim(),status=form.querySelector('#b36-v2-ai-status'),button=form.querySelector('button');
 if(question.length<5||question.length>240)return;
 busy=true;button.disabled=true;status.textContent='Le suspect réfléchit…';
 try{
  const answer=await call('question',{session:g.privateInterviewToken,id:sus,texte:question});
  if(!still())return;
  const row=answer.state.carnets?.[sus]?.journal?.at(-1);
  if(answer.state.suspect!==sus||row?.q!==question||typeof row?.a!=='string')throw new Error('La réponse ne correspond pas à cette question.');
  memoriser(g,answer);
  const entree={k:'q',q:B36.escape(question),a:B36.escape(row.a),source:answer.source==='gemini'?'gemini':'local'};
  g.log[sus].push(entree);
  if(diagRecette){
   const code=answer.geminiDiagnostic;
   const source=entree.source==='gemini'?'Gemini':'Dialogue du dossier';
   const propre=typeof code==='string'&&/^[A-Z_0-9]{2,20}$/.test(code)?code:'NON_TRANSMIS';
   const etiquette=source+' [GEMINI-'+propre+']';
   diagReponses.set(entree,etiquette);
  }
  B36.action(g);B36.save();render();
  const next=app.querySelector('#b36-v2-ai-status');
  if(next){
   next.textContent=diagReponses.has(entree)?'Réponse reçue. Le diagnostic figure à côté de la réponse.':
    (entree.source==='gemini'?'Réponse reçue · Gemini.':'Réponse reçue · Dialogue du dossier.');
  }
 }catch(err){if(still())status.textContent=err.name==='TimeoutError'||err.name==='AbortError'?'Délai dépassé. Réessayez.':err instanceof TypeError?'Connexion indisponible. L’historique est conservé.':err.message;}
 finally{busy=false;button.disabled=false;}
});
render();
})();
