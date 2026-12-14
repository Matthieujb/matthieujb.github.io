/* Noir minéral · navigation et lecture de la progression, sans écrire les sessions. */
const noirBureau = (() => {
  const mobile = window.matchMedia('(max-width: 700px)');
  const filters = {all:'Toutes', active:'En cours', solved:'Classées', closed:'Sans suite', locked:'Verrouillées'};
  const noMatches = {all:'Aucune enquête ne correspond à ce grade.',active:'Aucune partie en cours pour ce filtre.',solved:'Aucune enquête classée pour ce filtre.',closed:'Aucun dossier classé sans suite pour ce filtre.',locked:'Aucune enquête verrouillée pour ce filtre.'};
  let view = new URLSearchParams(location.search).get('vue')==='enquetes' ? 'enquetes' : 'bureau', filter = 'all', grade = 'all';

  function ongoing(c) {
    const g = S.games[c.id];
    return g && !isDossierTermine(g) ? g : null;
  }

  const state=c=>dossierState(c);

  function latest() {
    if (S.g && ongoing(S.g.c)) return S.g.c;
    try {
      const id = JSON.parse(localStorage.getItem('brigade36_active_v4') || 'null')?.id;
      const c = CASES.find(entry => entry.id === id);
      if (c && ongoing(c)) return c;
    } catch {}
    return Object.keys(S.games).reverse()
      .map(id => CASES.find(c => c.id === id))
      .find(c => c && ongoing(c));
  }

  function navigation() {
    return `<nav class="nav nm-home-nav" aria-label="Navigation principale"><div class="navin">
      ${[['bureau','Bureau'],['enquetes','Enquêtes']].map(([key,label]) =>
        `<button class="nb" type="button" data-nm-home="${key}"${view===key?' aria-current="page"':''}>${nmIcon(key)}<span>${label}</span></button>`).join('')}
    </div></nav>`;
  }

  function statusText() {
    if (noirCatalogueStatus === 'loading') return '<p class="empty" role="status">Chargement des dossiers…</p>';
    if (noirCatalogueStatus === 'error') return '<p class="empty" role="status">Catalogue indisponible. Rechargez la page pour réessayer.</p>';
    return '';
  }

  function desk() {
    const c = latest(), g = c && ongoing(c);
    const total = CASES.length, closed = CASES.filter(c => prog[c.id]||state(c)==='solved').length;
    const cta = c
      ? `<section class="nm-desk-card">
          ${nmCaseImage(c,'desk')}
          <div class="nm-desk-card-body">
            <p class="kick">Dossier ${num(c)} · ${LV[g.level].nom}</p>
            <h2 class="ct">${c.titre}</h2>
            <p class="muted">${g.found.length} / ${Object.keys(c.indices).length} pièces découvertes</p>
            <button type="button" class="btn p" data-a="open" data-id="${c.id}">Reprendre l’enquête</button>
          </div>
        </section>`
      : (statusText() || `<section class="nm-desk-card"><div class="nm-desk-card-body">
          <p class="kick">Aucune partie en cours</p><h2 class="ct">Le prochain dossier vous attend</h2>
          <p class="muted">Choisissez une enquête dans le catalogue pour commencer.</p>
          <button type="button" class="btn p" data-nm-home="enquetes">Voir les enquêtes</button>
        </div></section>`);
    return `<section class="hero nm-home-hero"><p class="kick">Votre bureau</p><h1 tabindex="-1">Qui est le coupable ?</h1></section>${cta}
<a class="b36-guide-link" href="./comment-jouer.html?depuis=bureau"><span aria-hidden="true">?</span> Comment jouer <span aria-hidden="true">›</span></a>
      ${total ? `<section class="nm-desk-progress" aria-label="Progression du bureau"><span class="nm-desk-count">${closed} / ${total}</span><div><h2 class="ct">Vos dossiers classés</h2><p class="muted">La progression est conservée sur cet appareil.</p></div></section>` : ''}`;
  }

  function catalogueCard(c) {
    const stateKey = state(c);
    const photo = nmCaseImage(c,'catalogue');
    const p = prog[c.id], g = ongoing(c);
    const label = {active:p?'Nouvelle partie en cours':'En cours', solved:'Dossier classé', closed:'Classé sans suite', locked:'Verrouillée',available:'Disponible'}[stateKey];
    const entry=`<button type="button" class="card nm-catalogue-card${photo?' nm-catalogue-card--photo':''}" data-a="open" data-id="${c.id}" data-case-state="${stateKey}"${stateKey==='locked'?' disabled':''}>
      <span class="nm-catalogue-copy"><span class="no">${nmIcon('dossier')}Dossier ${num(c)}</span><span class="tt">${c.titre}</span>
      <span class="ac">${c.accroche}</span><span class="st" aria-label="Complexité ${c.niv} sur 5">Complexité <span class="stars" aria-hidden="true">${'★'.repeat(c.niv)+'☆'.repeat(5-c.niv)}</span></span>
      <span class="nm-case-state">${label}${g?' · '+g.found.length+' pièce(s)':''}${p?` <span class="stars" aria-label="${p.s} étoiles sur 3">${stars(p.s)}</span>`:''}</span>
      </span>${photo}</button>`;
    return dossierCatalogueEntry(c,entry,stateKey);
  }

  function catalogue() {
    const filtered = CASES.filter(c => filter==='all' || state(c)===filter);
    const categories = [1,2,3].filter(n => grade==='all' || grade===String(n)).map(n => {
      const L=LV[n], entries=filtered.filter(c => n===3 ? c.niv>=3&&c.niv<=5 : c.niv===n)
        .sort((a,b)=>a.niv-b.niv||(a.number??Infinity)-(b.number??Infinity)||a.id.localeCompare(b.id));
      return entries.length ? `<section class="lvl ${L.cls}" data-category="${n}"><div class="lvlh">${CH(n)}<h2>${L.nom}</h2></div>
        <p class="rule">${L.regle}</p><div class="cards">${entries.map(catalogueCard).join('')}</div></section>` : '';
    }).join('');
    return `<section class="hero nm-home-hero"><p class="kick">Votre collection</p><h1 tabindex="-1">Vos enquêtes</h1></section>
<a class="b36-guide-link" href="./comment-jouer.html?depuis=enquetes"><span aria-hidden="true">?</span> Comment jouer <span aria-hidden="true">›</span></a>
      <div class="nm-filters" role="group" aria-label="Filtrer par état">
        ${Object.entries(filters).map(([key,label])=>`<button type="button" class="nm-filter" data-nm-filter="${key}" aria-pressed="${filter===key}">${label}</button>`).join('')}
      </div>
      <label class="nm-grade"><span>Grade</span><select data-nm-grade aria-label="Grade">
        ${[['all','Tous les grades'],...Object.entries(LV).map(([key,L])=>[key,L.nom])].map(([key,label])=>`<option value="${key}"${grade===key?' selected':''}>${label}</option>`).join('')}
      </select></label>
      ${statusText() || (categories || `<p class="empty" role="status">${CASES.length ? noMatches[filter] : 'Aucune enquête disponible pour le moment.'}</p>`)}`;
  }

  function renderHome() {
    return topbar(null)+`<main class="wrap nm-home">${view==='bureau'?desk():catalogue()}</main>`+navigation();
  }

  function focus(selector) { app.querySelector(selector)?.focus({preventScroll:true}); }
  const root = document.getElementById('app');
  root.addEventListener('click', e => {
    if (!mobile.matches) return;
    if (e.target.closest('.brand[data-a="home"]')) { view='bureau'; return; }
    if (e.target.closest('.cta [data-a="home"]')) { view='enquetes'; return; }
    if (S.view!=='home') return;
    const page=e.target.closest('[data-nm-home]')?.dataset.nmHome;
    if (page==='bureau'||page==='enquetes') {
      if (view===page) return;
      view=page;
      render(); window.scrollTo(0,0); focus('.nm-home h1'); return;
    }
    const selected=e.target.closest('[data-nm-filter]')?.dataset.nmFilter;
    if (Object.hasOwn(filters,selected)) { filter=selected; render(); focus('[data-nm-filter="'+selected+'"]'); }
  });
  root.addEventListener('change', e => {
    if (!mobile.matches || S.view!=='home' || !e.target.matches('[data-nm-grade]')) return;
    const selected=e.target.value;
    if (selected==='all'||Object.hasOwn(LV,selected)) { grade=selected; render(); focus('[data-nm-grade]'); }
  });
  mobile.addEventListener('change', () => { if (S.view==='home') render(); });
  return {isMobile:()=>mobile.matches, renderHome};
})();
