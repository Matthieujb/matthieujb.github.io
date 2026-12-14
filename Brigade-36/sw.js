const CACHE='brigade36-pwa-v20-lieux-pieces-classement-1-catalogue-mobile-1';
const SHELL=['./b36-release-config.js','./b36-release.js?v=classement-1','./','./index.html','./manifest.webmanifest','./icons/icon.svg','./game-extension.js?v=classement-1','./score.js','./interrogations.js','./assets/noir-mineral/noir-mineral.css?v=catalogue-mobile-1','./assets/noir-mineral/theme.js','./assets/noir-mineral/bureau.js?v=classement-1','./assets/noir-mineral/reseau.js','./assets/noir-mineral/icons/bureau.svg','./assets/noir-mineral/icons/enquetes.svg','./assets/noir-mineral/icons/dossier.svg','./assets/noir-mineral/icons/profil.svg','./assets/noir-mineral/fonts/barlow-condensed-bold.woff2','./assets/noir-mineral/fonts/ibm-plex-sans.woff2','./assets/noir-mineral/fonts/ibm-plex-mono.woff2'];
const COVERS=['./assets/noir-mineral/boulangerie/boulangerie.webp', ...[
 'villa-mirabelle','dame-au-miroir','black-out-au-gala','dernier-manuscrit','testament-vidal'
].map(name=>'./assets/noir-mineral/couvertures/'+name+'.webp')];
const home=new URL('./',self.registration.scope);

self.addEventListener('install',event=>{
 event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll([...SHELL,...COVERS])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith('brigade36-pwa-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==home.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  let response;
  try {
   response=await fetch(req);
  } catch {
   const exact=await cache.match(req);
   if(exact)return exact;
   // Les paramètres d'un lien de démonstration ne changent pas la page d'accueil.
   // Ne jamais renvoyer le jeu à la place d'une page admin ou d'une ressource inconnue.
   if(req.mode==='navigate'&&url.pathname===home.pathname){
    const shell=await cache.match(home.href);
    if(shell)return shell;
   }
   return Response.error();
  }
  if(response.ok)event.waitUntil(cache.put(req,response.clone()).catch(()=>{}));
  return response;
 })());
});
