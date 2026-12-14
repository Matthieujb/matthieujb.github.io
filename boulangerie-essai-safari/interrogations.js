/* Questions libres : aucun indice ni solution envoyé au serveur. */
(()=>{
const CASES_AI=new Set(['f1','f2','m1','m2','c1','c2']);
const original=persTab;
const eligible=g=>g&&g.level===3&&g.sus&&CASES_AI.has(g.c.id)&&g.c.suspects.some(s=>s.id===g.sus);
persTab=function(g){
 const html=original(g);
 if(!eligible(g))return html;
 return html+'<section class="brief" style="margin-top:16px"><h2>Interrogatoire libre · Commissaire</h2><p>Questions complémentaires sur la déclaration initiale. Les questions du dossier restent nécessaires pour obtenir des indices.</p><form id="b36-ai-form"><label for="b36-ai-question">Votre question</label><textarea id="b36-ai-question" required minlength="5" maxlength="240" rows="3" style="display:block;width:100%;box-sizing:border-box;font:inherit;background:var(--bg);color:var(--ink);padding:10px"></textarea><div id="b36-ai-turnstile"></div><p id="b36-ai-status" role="status" aria-live="polite"></p><button class="btn p" type="submit">Envoyer</button></form></section>';
};
app.addEventListener('submit',e=>{if(e.target.id!=='b36-ai-form')return;e.preventDefault();e.target.querySelector('#b36-ai-status').textContent='La copie d’essai n’envoie rien au moteur historique.';});
render();
})();
