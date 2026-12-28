/* NAJM Lab · Éditeur libre, partie 2 : l'interface (v3.2)
   Sélection, déplacement, réglages, calques, historique, « Mes créations ». Le moteur est dans libre-moteur.js. */
"use strict";
const LB={doc:null,sel:[],dans:null,hist:[],pos:-1,z:1,ox:0,oy:0,ajuste:true,panneau:"ajouter",ouvert:null,sale:false,presse:null,deplies:new Set(),guides:[]};
const PALETTE_LB=[["#F3EBD9","Crème"],["#E8E4DC","Blanc cassé"],["#FFFFFF","Blanc"],["#F2DC8A","Or clair"],["#C9A45C","Or"],["#B8892E","Or foncé"],["#0A0A0F","Noir nuit"],["#1D1930","Violet nuit"],["#2A2442","Lavande"],["#4E3F73","Violet maillot"],["#6A3EA1","Violet vif"],["#9B6BDB","Violet clair"]];
const icoL=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IL={retour:icoL('<path d="M15 18l-6-6 6-6"/>'),annuler:icoL('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),refaire:icoL('<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>'),plus:icoL('<path d="M12 5v14M5 12h14"/>'),moins:icoL('<path d="M5 12h14"/>'),
  calques:icoL('<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>'),regler:icoL('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),double:icoL('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>'),
  monter:icoL('<path d="M12 19V5M6 11l6-6 6 6"/>'),descendre:icoL('<path d="M12 5v14M6 13l6 6 6-6"/>'),oeil:icoL('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),oeilf:icoL('<path d="M4 4l16 16M9.5 5.4A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.7M6 7.5A17 17 0 0 0 2 12s4 7 10 7a9.600 9.600 0 0 0 4-.9"/>'),
  verrou:icoL('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),ouvert:icoL('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.500-2"/>'),grouper:icoL('<rect x="4" y="4" width="9" height="9" rx="1.500"/><rect x="11" y="11" width="9" height="9" rx="1.500"/>'),
  poubelle:icoL('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),telecharger:icoL('<path d="M12 4v12m0 0l-5-5m5 5l5-5M5 20h14"/>'),fleche:icoL('<path d="M9 6l6 6-6 6"/>'),texte:icoL('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'),image:ICONES.image,plusmenu:icoL('<circle cx="5" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="19" cy="12" r="1.200"/>'),
  gauche:icoL('<path d="M4 6h16M4 12h10M4 18h13"/>'),centre:icoL('<path d="M4 6h16M7 12h10M5 18h14"/>'),droite:icoL('<path d="M4 6h16M10 12h10M7 18h13"/>')};

/* =====================================================================
   RANGEMENT DANS LE NAVIGATEUR (IndexedDB)
   ===================================================================== */
let baseLB=null;
function ouvrirBase(){ return baseLB||(baseLB=new Promise((ok,ko)=>{ const r=indexedDB.open("najm-lab-creations",1); r.onupgradeneeded=()=>r.result.createObjectStore("creations",{keyPath:"id"}); r.onsuccess=()=>ok(r.result); r.onerror=()=>{ baseLB=null; ko(r.error); }; })); }
async function baseFaire(mode,fn){ const b=await ouvrirBase(); return new Promise((ok,ko)=>{ const t=b.transaction("creations",mode), r=fn(t.objectStore("creations")); t.oncomplete=()=>ok(r&&r.result); t.onerror=t.onabort=()=>ko(t.error); }); }
const lireCreations=()=>baseFaire("readonly",s=>s.getAll()), lireCreation=id=>baseFaire("readonly",s=>s.get(id)), ecrireCreation=d=>baseFaire("readwrite",s=>s.put(d)), effacerCreation=id=>baseFaire("readwrite",s=>s.delete(id));
/* Le document sans les images devenues inutiles */
function docAllege(doc){ const u=new Set(); [...doc.els,...(doc.depart?doc.depart.els:[])].forEach(e=>{ if(e.src&&e.src.startsWith("i:")) u.add(e.src.slice(2)); }); const images={}; u.forEach(k=>{ if(doc.images[k]) images[k]=doc.images[k]; }); return {...doc,images}; }
let minuterieLB=null, ecritureLB=Promise.resolve();
function etatLB(t){ const e=$("#lb-etat"); if(e) e.textContent=t; }
function aSauver(){ LB.sale=true; etatLB("Modifié…"); clearTimeout(minuterieLB); minuterieLB=setTimeout(sauverLB,700); }
function sauverLB(){
  clearTimeout(minuterieLB); if(!LB.doc||!LB.sale) return ecritureLB; LB.sale=false; const doc=LB.doc; doc.modif=Date.now();
  let vig=""; try{ const k=Math.min(360/doc.W,360/doc.H), c=document.createElement("canvas"); c.width=Math.round(doc.W*k); c.height=Math.round(doc.H*k); dessinerDoc(c.getContext("2d"),doc,k); vig=doc.fond? c.toDataURL("image/jpeg",.8) : c.toDataURL("image/png"); }catch(e){}
  const copie=JSON.parse(JSON.stringify(docAllege(doc)));
  ecritureLB=ecritureLB.then(()=>ecrireCreation({id:doc.id,nom:doc.nom,fmt:doc.fmt,modif:doc.modif,vignette:vig,doc:copie})).then(()=>{ if(LB.doc===doc&&!LB.sale) etatLB("Enregistré"); try{ localStorage.setItem("najm-libre-dernier",doc.id); }catch(e){} })
    .catch(e=>{ console.warn("Enregistrement impossible",e); if(LB.doc===doc){ LB.sale=true; etatLB("Non enregistré"); } toast("Enregistrement impossible ici : exporte le projet pour le garder"); });
  return ecritureLB;
}
const viteLB=()=>{ if(LB.doc&&LB.hist.length){ valider(); sauverLB(); } }; addEventListener("pagehide",viteLB); document.addEventListener("visibilitychange",()=>{ if(document.hidden) viteLB(); });

/* =====================================================================
   OUVERTURE, HISTORIQUE
   ===================================================================== */
const photoLB=()=>JSON.stringify({fond:LB.doc.fond,els:LB.doc.els});
function majBoutons(){ $("#lb-annuler").disabled=LB.pos<=0; $("#lb-refaire").disabled=LB.pos>=LB.hist.length-1; }
/* À appeler après chaque changement : une étape d'annulation + l'enregistrement */
function valider(){ clearTimeout(valider.h); if(!LB.doc) return; if(!LB.hist.length) return; const p=photoLB(); if(p===LB.hist[LB.pos]) return; LB.hist.length=LB.pos+1; LB.hist.push(p); if(LB.hist.length>120) LB.hist.shift(); LB.pos=LB.hist.length-1; majBoutons(); aSauver(); construireCalques(); }
function validerBientot(){ clearTimeout(valider.h); valider.h=setTimeout(valider,450); }
function voyager(d){ valider(); const n=LB.pos+d; if(n<0||n>=LB.hist.length) return; LB.pos=n; const p=JSON.parse(LB.hist[n]); LB.doc.fond=p.fond; LB.doc.els=p.els; LB.sel=LB.sel.filter(id=>p.els.some(e=>e.id===id)); majBoutons(); aSauver(); tout(); preparerDoc(LB.doc).then(redessiner); }
async function ouvrirDoc(doc,neuf){
  await sauverLB(); brancherLibre(); LB.doc=doc; LB.sel=[]; LB.dans=null; LB.ajuste=true; LB.ouvert=null; LB.deplies.clear(); LB.sale=false; LB.hist=[]; LB.pos=-1;
  construireLibre(); montrerPanneau(innerWidth>900? "ajouter" : ""); aller("libre"); await preparerDoc(doc,true);
  if(LB.doc!==doc) return; LB.hist=[photoLB()]; LB.pos=0; $("#lb-nom").value=doc.nom; $("#lb-original").hidden=!doc.depart; etatLB(neuf? "Copie prête" : "Enregistré"); majBoutons(); ajuster(); tout();
  if(neuf&&!doc.modele) aSauver();
}
async function creerDepuisModele(m,fmt,v){ try{ const d=await decouperModele(m,fmt,v); if(d.limites.length) toast("Quelques détails de ce modèle restent fixes"); await ouvrirDoc(d,true); }catch(e){ console.error(e); toast("Ce modèle n'a pas pu s'ouvrir dans l'éditeur libre"); } }
function creerPage(fmt){ return ouvrirDoc(docVide(fmt,"Mon visuel "+FORMATS[fmt].court),true); }
async function ouvrirCreation(id){ const c=await lireCreation(id).catch(()=>null); if(!c){ toast("Création introuvable"); return false; } await ouvrirDoc(c.doc); return true; }
/* Appelé par la navigation quand l'adresse est #libre */
async function montrerLibre(){ if(LB.doc){ redimLB(); return; } let id=null; try{ id=localStorage.getItem("najm-libre-dernier"); }catch(e){} if(!id||!(await ouvrirCreation(id))) aller("creations"); }
function quitterLibre(){ valider(); sauverLB(); }

/* =====================================================================
   CONSTRUCTION DE L'ÉCRAN
   ===================================================================== */
function construireLibre(){
  if($("#lb")) return; const v=$("#v-libre");
  v.innerHTML=`<div class="lb" id="lb">
    <header class="lb-haut">
      <button class="lb-b" id="lb-quitter" aria-label="Quitter l'éditeur">${IL.retour}</button>
      <div class="lb-titre"><input id="lb-nom" maxlength="80" aria-label="Nom de la création" autocomplete="off"><span id="lb-etat" role="status"></span></div>
      <button class="lb-b" id="lb-annuler" aria-label="Annuler" title="Annuler (Ctrl+Z)">${IL.annuler}</button><button class="lb-b" id="lb-refaire" aria-label="Rétablir" title="Rétablir (Ctrl+Y)">${IL.refaire}</button>
      <div class="lb-zoom"><button class="lb-b" data-zoom="-" aria-label="Dézoomer">${IL.moins}</button><button class="lb-pct" id="lb-pct" title="Voir toute la page (Ctrl+0)">100 %</button><button class="lb-b" data-zoom="+" aria-label="Zoomer">${IL.plus}</button></div>
      <button class="lb-b" id="lb-plus" aria-label="Plus d'actions" aria-haspopup="true" aria-expanded="false">${IL.plusmenu}</button>
      <button class="btn or petit" id="lb-exporter">${IL.telecharger}<span>Télécharger</span></button>
      <div class="lb-menu carte" id="lb-menu" hidden>
        <button data-m="original" id="lb-original">Revenir au modèle d'origine</button><button data-m="projet">Exporter le projet (à partager)</button><button data-m="partager" id="lb-partager" hidden>Partager l'image</button><button data-m="copie">Dupliquer cette création</button><button data-m="creations">Mes créations</button><button data-m="aide">Raccourcis clavier</button>
      </div>
    </header>
    <aside class="lb-gauche"><div class="lb-onglets"><button data-p="ajouter">Ajouter</button><button data-p="calques">Calques</button></div><div class="lb-pan" id="lb-ajouter"></div><div class="lb-pan" id="lb-calques"></div></aside>
    <div class="lb-scene" id="lb-scene" tabindex="0" aria-label="Page à modifier"><canvas id="lb-toile"></canvas><svg id="lb-sur" aria-hidden="true"></svg><div class="lb-vide" id="lb-vide" hidden>Page blanche. Ajoute un texte, une forme ou une image pour commencer.</div><div class="lb-rapide" id="lb-rapide" hidden></div></div>
    <aside class="lb-droite"><div class="lb-pan" id="lb-modifier"></div></aside>
    <nav class="lb-bas" aria-label="Outils"><button data-p="ajouter">${IL.plus}<span>Ajouter</span></button><button data-p="modifier">${IL.regler}<span>Modifier</span></button><button data-p="calques">${IL.calques}<span>Calques</span></button></nav>
    <input type="file" id="lb-fichier" accept="image/*" multiple class="fichier-cache" tabindex="-1" aria-hidden="true"></div>`;
  construireAjouter(); brancherScene(); brancherPanneau(); brancherCalques();
  $("#lb-quitter").onclick=()=>{ const m=LB.doc&&LB.doc.modele; aller(m&&ED.modele&&ED.modele.id===m? "editeur" : "creations"); };
  $("#lb-nom").addEventListener("input",e=>{ LB.doc.nom=e.target.value.trim()||"Sans titre"; aSauver(); });
  $("#lb-annuler").onclick=()=>voyager(-1); $("#lb-refaire").onclick=()=>voyager(1); $("#lb-pct").onclick=()=>{ ajuster(); redessiner(); };
  $$("#lb [data-zoom]").forEach(b=>b.onclick=()=>zoomer(b.dataset.zoom==="+"?1.25:.8));
  const menu=o=>{ $("#lb-menu").hidden=!o; $("#lb-plus").setAttribute("aria-expanded",o); };
  $("#lb-plus").onclick=e=>{ e.stopPropagation(); menu($("#lb-menu").hidden); }; document.addEventListener("click",()=>menu(false));
  if(peutPartager) $("#lb-partager").hidden=false;
  $("#lb-menu").addEventListener("click",e=>{ const m=e.target.dataset.m; if(m) actionMenu(m); });
  $("#lb-exporter").onclick=()=>exporterLB(false);
  $$("#lb [data-p]").forEach(b=>b.onclick=()=>montrerPanneau(innerWidth<=900&&LB.panneau===b.dataset.p? "" : b.dataset.p));
  $("#lb-fichier").addEventListener("change",async e=>{ const f=[...e.target.files]; e.target.value=""; const r=LB.remplace; LB.remplace=null; for(const x of f){ await importerImage(x,r); if(r) break; } });
  new ResizeObserver(()=>{ if(document.body.classList.contains("libre-on")) redimLB(); }).observe($("#lb-scene"));
  if(window.visualViewport){ const h=()=>$("#lb").style.setProperty("--lbh",visualViewport.height+"px"); visualViewport.addEventListener("resize",h); h(); }
}
function montrerPanneau(p){ LB.panneau=p; const lb=$("#lb"); lb.dataset.panneau=p; $$("#lb [data-p]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.p===(p==="modifier"&&b.closest(".lb-gauche")? "ajouter" : p))); if(p==="modifier") construirePanneau(); if(p==="calques") construireCalques(); }
async function actionMenu(m){
  const doc=LB.doc;
  if(m==="original"&&doc.depart){ const d=JSON.parse(JSON.stringify(doc.depart)); doc.fond=d.fond; doc.els=d.els; LB.sel=[]; await preparerDoc(doc,true); valider(); tout(); toast("Modèle d'origine remis. « Annuler » récupère tes changements."); }
  if(m==="projet") exporterProjet(doc);
  if(m==="partager") exporterLB(true);
  if(m==="copie"){ valider(); await sauverLB(); const d=JSON.parse(JSON.stringify(docAllege(doc))); d.id=idLibre(); d.nom=(d.nom+" (copie)").slice(0,80); await ouvrirDoc(d); aSauver(); toast("Tu travailles maintenant sur la copie"); }
  if(m==="creations") aller("creations");
  if(m==="aide") aideLB();
}
function aideLB(){ let d=$("#lb-aide"); if(!d){ d=document.createElement("dialog"); d.id="lb-aide"; d.className="carte nouveautes"; document.body.appendChild(d); d.addEventListener("click",e=>{ if(e.target===d||e.target.closest("[data-fermer]")) d.close(); });
    d.innerHTML=`<div class="nv-tete"><h2>Raccourcis <span class="or">clavier</span></h2><button class="btn ligne petit" data-fermer>Fermer</button></div><dl class="lb-aide">${[["Ctrl + Z / Ctrl + Y","Annuler, rétablir"],["Ctrl + C, X, V, D","Copier, couper, coller, dupliquer"],["Suppr","Supprimer"],["Flèches (+ Maj)","Déplacer de 1 px (de 10 px)"],["Maj + clic","Sélectionner plusieurs éléments"],["Double-clic","Écrire dans un texte, ou entrer dans un groupe"],["Ctrl + G / Ctrl + Maj + G","Grouper, dégrouper"],["Ctrl + ] / Ctrl + [","Avancer, reculer"],["Ctrl + molette, Ctrl + 0","Zoomer, voir toute la page"],["Espace + glisser","Se déplacer dans la page"],["Maj pendant un glissé","Garder l'axe, les proportions ou l'angle"],["Ctrl pendant un glissé","Couper l'aimant des repères"]].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`; }
  d.showModal(); }
const nomVisuel=(doc,ext)=>`mansur_${slug(doc.nom)||"creation"}_${doc.fmt}_${aujourdhui()}.${ext}`;
async function exporterLB(partage){ valider(); const doc=LB.doc, b=$("#lb-exporter"); b.disabled=true;
  try{ const c=await docEnCanvas(doc,1), blob=await new Promise(r=>c.toBlob(r,"image/png")); if(!blob) throw new Error("export"); if(partage) await partager(blob,nomVisuel(doc,"png")); else { telecharger(blob,nomVisuel(doc,"png")); toast(`PNG ${doc.W} × ${doc.H} téléchargé`); } }catch(e){ console.error(e); toast("L'export a échoué. Essaie avec des images plus légères."); } finally{ b.disabled=false; } }
function exporterProjet(doc){ telecharger(new Blob([JSON.stringify(docAllege(doc))],{type:"application/json"}),nomVisuel(doc,"najmlab")); toast("Projet exporté : envoie ce fichier, il s'ouvre avec « Importer un projet »"); }
async function importerProjet(f){ try{ if(f.size>150e6) throw new Error("taille"); const d=nettoyerDoc(JSON.parse(await f.text())); await ouvrirDoc(d); aSauver(); toast("Projet importé"); }catch(e){ console.warn(e); toast("Ce fichier n'est pas un projet NAJM Lab"); } }

/* =====================================================================
   LA SCÈNE : affichage, zoom, repères
   ===================================================================== */
function ajuster(){ const s=$("#lb-scene"), d=LB.doc; if(!s||!d) return; const m=innerWidth<=900? 22 : 56, w=s.clientWidth, h=s.clientHeight; if(!w||!h) return; const bas=innerWidth<=900? 58 : 40; LB.z=Math.max(.02,Math.min((w-2*m)/d.W,(h-m-bas)/d.H,2.5)); LB.ox=(w-d.W*LB.z)/2; LB.oy=Math.max(m*.6,(h-bas+m*.3-d.H*LB.z)/2); LB.ajuste=true; }
function redimLB(){ if(!LB.doc) return; if(LB.ajuste) ajuster(); redessiner(); }
function zoomer(k,cx,cy){ const s=$("#lb-scene"); cx??=s.clientWidth/2; cy??=s.clientHeight/2; const z=Math.max(.03,Math.min(8,LB.z*k)); k=z/LB.z; LB.ox=cx-(cx-LB.ox)*k; LB.oy=cy-(cy-LB.oy)*k; LB.z=z; LB.ajuste=false; redessiner(); }
let imageLB=0;
function redessiner(){ if(!imageLB) imageLB=requestAnimationFrame(()=>{ imageLB=0; peindreLB(); }); }
function peindreLB(){ const d=LB.doc, cv=$("#lb-toile"); if(!d||!cv||!document.body.classList.contains("libre-on")) return;
  const k=Math.min(LB.z*Math.min(devicePixelRatio||1,2),4096/Math.max(d.W,d.H),Math.sqrt(9e6/(d.W*d.H))), w=Math.max(1,Math.round(d.W*k)), h=Math.max(1,Math.round(d.H*k)); if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; }
  dessinerDoc(cv.getContext("2d"),d,k); cv.classList.toggle("transparent",!d.fond); cv.style.cssText=`left:${LB.ox}px;top:${LB.oy}px;width:${d.W*LB.z}px;height:${d.H*LB.z}px`; $("#lb-pct").textContent=Math.round(LB.z*100)+" %"; $("#lb-vide").hidden=d.els.length>0; peindreSur(); }
const ecranDe=(x,y)=>[LB.ox+x*LB.z,LB.oy+y*LB.z];
const selection=()=>LB.doc? LB.doc.els.filter(e=>LB.sel.includes(e.id)) : [];
const POIGNEES=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
/* Le cadre de sélection : celui de l'élément s'il est seul (il tourne avec lui), sinon une boîte autour du tout */
function cadreSel(){ const s=selection(); if(!s.length) return null; if(s.length===1){ const e=s[0]; return {x:e.x,y:e.y,w:e.w,h:e.h,rot:e.rot,seul:e}; } const b=boiteDe(s); return {x:b.x+b.w/2,y:b.y+b.h/2,w:b.w,h:b.h,rot:0}; }
function peindreSur(){
  const sv=$("#lb-sur"), c=cadreSel(); let o="";
  LB.guides.forEach(g=>{ const [a,b]=ecranDe(g.x??0,g.y??0); o+= g.x!==undefined? `<line x1="${a}" x2="${a}" y1="0" y2="100%" class="g"/>` : `<line y1="${b}" y2="${b}" x1="0" x2="100%" class="g"/>`; });
  if(LB.cadre){ const r=LB.cadre; o+=`<rect class="m" x="${Math.min(r[0],r[2])}" y="${Math.min(r[1],r[3])}" width="${Math.abs(r[2]-r[0])}" height="${Math.abs(r[3]-r[1])}"/>`; }
  if(c){ const s=selection(), fige=s.every(e=>e.verrou), [X,Y]=ecranDe(c.x,c.y), w=c.w*LB.z, h=c.h*LB.z, a=c.rot*180/Math.PI;
    if(s.length>1) s.forEach(e=>{ o+=`<polygon class="s" points="${coinsEl(e).map(p=>ecranDe(...p).map(v=>v.toFixed(1)).join(",")).join(" ")}"/>`; });
    o+=`<g transform="translate(${X} ${Y}) rotate(${a})"><rect class="c${fige?" fige":""}" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}"/>`;
    if(!fige&&!LB.geste){ const petit=Math.min(w,h)<34, t=c.seul&&c.seul.type==="texte", im=c.seul&&c.seul.type==="image"; const coarse=matchMedia("(pointer:coarse)").matches, R=coarse? 20 : 12;
      POIGNEES.forEach(([x,y],i)=>{ const coin=x&&y; if(!coin&&(!c.seul||im||(t&&y)||(x&&h<26)||(y&&w<60))) return; if(petit&&coin&&!(x>0&&y>0)) return; const d=petit&&coin? 9 : 0, px=x*w/2+x*d, py=y*h/2+y*d;
        o+=`<g class="p" data-h="${i}" style="cursor:${["nwse","ns","nesw","ew"][i%4]}-resize"><circle cx="${px}" cy="${py}" r="${R}" class="zone"/>${coin? `<circle cx="${px}" cy="${py}" r="6.500"/>` : `<rect x="${px-(x?3.5:9)}" y="${py-(x?9:3.5)}" width="${x?7:18}" height="${x?18:7}" rx="3.500"/>`}</g>`; });
      const bas=ecranDe(0,c.y)[1]+h/2+44<$("#lb-scene").clientHeight||c.rot, yr=bas? h/2+30 : -h/2-30; o+=`<g class="p r" data-h="r"><circle cx="0" cy="${yr}" r="${R+4}" class="zone"/><circle cx="0" cy="${yr}" r="10"/><path d="M-4 ${yr-1}a4.500 4.500 0 1 1 1.500 4M-4.500 ${yr-5}v4h4" fill="none"/></g>`; }
    o+="</g>"; }
  sv.innerHTML=o; peindreRapide(c);
}
function peindreRapide(c){ const r=$("#lb-rapide"); if(!c||LB.geste){ r.hidden=true; return; } const s=selection(), fige=s.every(e=>e.verrou), grp=s.length>1&&s.every(e=>e.g&&e.g===s[0].g);
  const b=(a,i,t)=>`<button data-a="${a}" aria-label="${t}" title="${t}">${IL[i]}</button>`, cle=[fige,grp,s.length>1,s.every(e=>e.cache)].join();
  if(r.dataset.cle!==cle||!r.firstChild){ r.dataset.cle=cle; r.innerHTML=(fige? b("verrou","verrou","Déverrouiller") : b("double","double","Dupliquer")+b("avant","monter","Avancer d'un plan")+b("arriere","descendre","Reculer d'un plan")+(s.length>1? b(grp?"degrouper":"grouper","grouper",grp?"Dégrouper":"Grouper") : "")+b("cacher",s.every(e=>e.cache)?"oeilf":"oeil",s.every(e=>e.cache)?"Afficher":"Masquer")+b("verrou","ouvert","Verrouiller"))+b("supprimer","poubelle","Supprimer"); }
  r.hidden=false; }
function tout(){ redessiner(); construirePanneau(); construireCalques(); }
function choisir(ids,opts={}){ LB.sel=[...new Set(ids)]; LB.guides=[]; if(!opts.dans) LB.dans=null; else LB.dans=opts.dans; LB.ouvert=null; redessiner(); construirePanneau(); construireCalques(); }
const avecGroupe=el=>el.g&&LB.dans!==el.g? LB.doc.els.filter(e=>e.g===el.g).map(e=>e.id) : [el.id];

/* ---------- Souris, doigt, stylet ---------- */
function brancherScene(){
  const sc=$("#lb-scene"), pts=new Map(); let G=null, dernier={t:0,id:null}, espace=false, pince=null;
  const pos=e=>{ const r=sc.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }, page=p=>[(p[0]-LB.ox)/LB.z,(p[1]-LB.oy)/LB.z];
  const viser=(P,tol)=>{ for(let i=LB.doc.els.length-1;i>=0;i--){ const e=LB.doc.els[i]; if(!e.cache&&!e.verrou&&toucheEl(e,P[0],P[1],tol)) return e; } return null; };
  const abandon=()=>{ if(G&&G.avant){ const p=JSON.parse(G.avant); LB.doc.els=p.els; } G=null; LB.geste=false; LB.guides=[]; LB.cadre=null; };
  sc.addEventListener("pointerdown",e=>{ if(!LB.doc||e.target.closest(".lb-rapide")) return; if(document.activeElement&&document.activeElement!==sc) document.activeElement.blur(); sc.focus({preventScroll:true}); valider();
    const p=pos(e), P=page(p); pts.set(e.pointerId,p); try{ sc.setPointerCapture(e.pointerId); }catch(x){} e.preventDefault();
    if(pts.size===2){ abandon(); const [a,b]=[...pts.values()]; pince={d:Math.hypot(a[0]-b[0],a[1]-b[1]),c:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; redessiner(); return; } if(pts.size>2) return;
    if(e.button===1||espace){ G={m:"main",p,ox:LB.ox,oy:LB.oy}; return; } if(e.button!==0) return;
    const h=e.target.closest("[data-h]"), base={p,P,avant:photoLB(),bouge:false,els:null}; const garder=()=>selection().filter(x=>!x.verrou).map(x=>({el:x,o:JSON.parse(JSON.stringify(x))}));
    if(h){ const c=cadreSel(); G={...base,m:h.dataset.h==="r"? "tourne" : "taille",h:POIGNEES[+h.dataset.h],c,els:garder(),a0:Math.atan2(P[1]-c.y,P[0]-c.x)}; return; }
    const tol=(e.pointerType==="touch"?12:5)/LB.z, v=viser(P,tol), plus=e.shiftKey||e.ctrlKey||e.metaKey;
    if(plus&&v){ const ids=avecGroupe(v), deja=ids.every(i=>LB.sel.includes(i)); choisir(deja? LB.sel.filter(i=>!ids.includes(i)) : [...LB.sel,...ids]); return; }
    const dansSel=selection().some(x=>!x.verrou&&!x.cache&&toucheEl(x,P[0],P[1],tol));
    if(!dansSel){ if(v) choisir(avecGroupe(v),{dans:LB.dans&&v.g===LB.dans? LB.dans : null}); else { if(!plus&&LB.sel.length) choisir([]); G= e.pointerType==="touch"? {m:"main",p,ox:LB.ox,oy:LB.oy} : {...base,m:"cadre"}; return; } }
    G={...base,m:"bouge",vise:v,dansSel,els:garder()}; G.b=boiteDe(G.els.map(x=>x.o)); G.reperes=reperes(); });
  sc.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; const p=pos(e), P=page(p); pts.set(e.pointerId,p);
    if(pince&&pts.size>=2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), c=[(a[0]+b[0])/2,(a[1]+b[1])/2]; LB.ox+=c[0]-pince.c[0]; LB.oy+=c[1]-pince.c[1]; zoomer(d/(pince.d||1),c[0],c[1]); pince={d,c}; return; }
    if(!G) return; if(G.m==="main"){ LB.ox=G.ox+p[0]-G.p[0]; LB.oy=G.oy+p[1]-G.p[1]; LB.ajuste=false; redessiner(); return; }
    if(!G.bouge&&Math.hypot(p[0]-G.p[0],p[1]-G.p[1])<(e.pointerType==="touch"?7:3)) return; G.bouge=true; LB.geste=G.m!=="cadre";
    if(G.m==="cadre") LB.cadre=[...G.p,...p]; else if(G.m==="bouge") glisser(G,P,e); else if(G.m==="taille") etirer(G,P,e); else if(G.m==="tourne") tourner(G,P,e); redessiner(); });
  const fin=e=>{ if(!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if(pince){ if(!pts.size) pince=null; G=null; return; } const g=G; G=null; LB.geste=false; LB.guides=[]; if(!g) return;
    if(e.type==="pointercancel"){ if(g.avant){ LB.doc.els=JSON.parse(g.avant).els; } LB.cadre=null; tout(); return; }
    if(g.m==="cadre"){ const r=LB.cadre; LB.cadre=null; if(r){ const [a,b]=[page([Math.min(r[0],r[2]),Math.min(r[1],r[3])]),page([Math.max(r[0],r[2]),Math.max(r[1],r[3])])]; const ids=LB.doc.els.filter(x=>{ if(x.verrou||x.cache) return false; const q=boiteEl(x); return q.x>=a[0]&&q.y>=a[1]&&q.x+q.w<=b[0]&&q.y+q.h<=b[1]; }).flatMap(avecGroupe); choisir(ids); } else redessiner(); return; }
    if(g.bouge){ valider(); tout(); return; }
    if(g.m==="bouge"){ const v=g.vise, t=performance.now(); if(!v) return redessiner(); const double=dernier.id===v.id&&t-dernier.t<420; dernier={id:v.id,t};
      if(double){ if(v.g&&LB.dans!==v.g){ choisir([v.id],{dans:v.g}); dernier.t=t; if(v.type!=="texte") return; } if(v.type==="texte"){ ecrireTexte(); return; } }
      if(g.dansSel&&!double){ const ids=avecGroupe(v); if(ids.length!==LB.sel.length||!ids.every(i=>LB.sel.includes(i))) choisir(ids,{dans:LB.dans&&v.g===LB.dans? LB.dans : null}); } redessiner(); } else redessiner(); };
  sc.addEventListener("pointerup",fin); sc.addEventListener("pointercancel",fin);
  sc.addEventListener("wheel",e=>{ if(!LB.doc) return; e.preventDefault(); const p=pos(e); if(e.ctrlKey||e.metaKey) zoomer(Math.exp(-e.deltaY*(e.deltaMode?.05:.0018)),...p); else { LB.ox-=e.shiftKey? e.deltaY : e.deltaX; LB.oy-=e.shiftKey? 0 : e.deltaY; LB.ajuste=false; redessiner(); } },{passive:false});
  // Sans ça, le navigateur interprète aussi le pincement et avale le premier appui qui suit
  for(const t of ["touchstart","touchmove","touchend"]) sc.addEventListener(t,e=>{ if(!e.target.closest(".lb-rapide")&&e.cancelable) e.preventDefault(); },{passive:false});
  sc.addEventListener("dragover",e=>e.preventDefault()); sc.addEventListener("drop",async e=>{ e.preventDefault(); for(const f of e.dataTransfer.files) if(f.type.startsWith("image/")) await importerImage(f); });
  $("#lb-rapide").addEventListener("click",e=>{ const b=e.target.closest("[data-a]"); if(b) agir(b.dataset.a); });
  document.addEventListener("keyup",e=>{ if(e.code==="Space"){ espace=false; sc.style.cursor=""; } });
  document.addEventListener("keydown",e=>{ if(!document.body.classList.contains("libre-on")||!LB.doc||document.querySelector("dialog[open]")||!$("#menu").hidden) return;
    const champ=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)&&document.activeElement.type!=="range"&&document.activeElement.type!=="checkbox", c=e.ctrlKey||e.metaKey, k=e.key.toLowerCase();
    if(c&&k==="s"){ e.preventDefault(); valider(); sauverLB().then(()=>{ if(!LB.sale) toast("Enregistré dans ce navigateur"); }); return; }
    if(champ){ if(e.key==="Escape"){ document.activeElement.blur(); sc.focus({preventScroll:true}); } return; }
    const fait=()=>e.preventDefault();
    if(c&&k==="z"){ fait(); voyager(e.shiftKey?1:-1); } else if(c&&k==="y"){ fait(); voyager(1); } else if(c&&k==="d"){ fait(); agir("double"); } else if(c&&k==="a"){ fait(); choisir(LB.doc.els.filter(x=>!x.verrou&&!x.cache).map(x=>x.id)); }
    else if(c&&k==="g"){ fait(); agir(e.shiftKey?"degrouper":"grouper"); } else if(c&&(k==="]"||e.code==="BracketRight")){ fait(); agir("avant"); } else if(c&&(k==="["||e.code==="BracketLeft")){ fait(); agir("arriere"); }
    else if(c&&(k==="+"||k==="=")){ fait(); zoomer(1.25); } else if(c&&k==="-"){ fait(); zoomer(.8); } else if(c&&k==="0"||c&&k==="à"){ fait(); ajuster(); redessiner(); }
    else if(k==="delete"||k==="backspace"){ fait(); agir("supprimer"); } else if(k==="escape"){ if(LB.sel.length) choisir([]); }
    else if(e.code==="Space"&&!e.target.closest("button,summary,label")){ fait(); espace=true; sc.style.cursor="grab"; } else if(k==="enter"&&document.activeElement===sc&&selection().length===1&&selection()[0].type==="texte"){ fait(); ecrireTexte(); }
    else if(k.startsWith("arrow")&&LB.sel.length&&document.activeElement.type!=="range"&&!c){ fait(); const n=e.shiftKey?10:1, dx=k==="arrowleft"?-n:k==="arrowright"?n:0, dy=k==="arrowup"?-n:k==="arrowdown"?n:0; selection().forEach(x=>{ if(!x.verrou){ x.x+=dx; x.y+=dy; } }); redessiner(); majMesures(); validerBientot(); } });
  const enTexte=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName), actif=()=>document.body.classList.contains("libre-on")&&LB.doc&&!enTexte()&&!document.querySelector("dialog[open]");
  const copier=e=>{ if(!actif()||!LB.sel.length) return; e.preventDefault(); const els=JSON.parse(JSON.stringify(selection())), images={}; els.forEach(x=>{ if(x.src&&x.src.startsWith("i:")) images[x.src.slice(2)]=LB.doc.images[x.src.slice(2)]; }); LB.presse={els,images,n:0}; e.clipboardData.setData("text/plain","najm-lab-elements"); if(e.type==="cut") agir("supprimer"); };
  document.addEventListener("copy",copier); document.addEventListener("cut",copier);
  document.addEventListener("paste",async e=>{ if(!actif()) return; const f=[...e.clipboardData.files].find(x=>x.type.startsWith("image/")); if(f){ e.preventDefault(); importerImage(f); return; } const t=e.clipboardData.getData("text/plain");
    if(t==="najm-lab-elements"&&LB.presse){ e.preventDefault(); Object.assign(LB.doc.images,LB.presse.images); LB.presse.n++; coller(LB.presse.els,24*LB.presse.n/Math.max(LB.z,.3)); } else if(t.trim()){ e.preventDefault(); ajouterTexte({texte:t.trim().slice(0,2000),taille:60,fam:SANS,poids:500,long:true}); } });
}
/* Repères d'alignement : bords et centre de la page, bords et centres des autres éléments */
function reperes(){ const d=LB.doc, X=[0,d.W/2,d.W], Y=[0,d.H/2,d.H]; d.els.forEach(e=>{ if(e.cache||e.fd||LB.sel.includes(e.id)||couvrePage(d,e,.9)) return; const b=boiteEl(e); X.push(b.x,b.x+b.w/2,b.x+b.w); Y.push(b.y,b.y+b.h/2,b.y+b.h); }); return {X,Y}; }
function glisser(G,P,e){ let dx=P[0]-G.P[0], dy=P[1]-G.P[1]; if(e.shiftKey){ if(Math.abs(dx)>Math.abs(dy)) dy=0; else dx=0; } LB.guides=[]; const b=G.b, s=7/LB.z;
  if(!e.ctrlKey&&!e.metaKey){ const aimant=(vals,liste)=>{ let m=null; for(const v of vals) for(const r of liste){ const d=r-v; if(Math.abs(d)<s&&(!m||Math.abs(d)<Math.abs(m.d)-1e-6)) m={d,r}; } return m; };
    const a=aimant([b.x+dx,b.x+b.w/2+dx,b.x+b.w+dx],G.reperes.X), c=aimant([b.y+dy,b.y+b.h/2+dy,b.y+b.h+dy],G.reperes.Y); if(a&&!(e.shiftKey&&dx===0)){ dx+=a.d; LB.guides.push({x:a.r}); } if(c&&!(e.shiftKey&&dy===0)){ dy+=c.d; LB.guides.push({y:c.r}); } }
  G.els.forEach(({el,o})=>{ el.x=o.x+dx; el.y=o.y+dy; }); }
function etirer(G,P,e){ const c=G.c,[hx,hy]=G.h, k0=Math.cos(c.rot), s0=Math.sin(c.rot), loc=(X,Y)=>{ const dx=X-c.x,dy=Y-c.y; return [dx*k0+dy*s0,-dx*s0+dy*k0]; }, a=loc(...G.P), b=loc(...P); // on part du point saisi : la poignée ne saute pas
  const A=[-hx*c.w/2,-hy*c.h/2], q=[hx*c.w/2+b[0]-a[0]-A[0],hy*c.h/2+b[1]-a[1]-A[1]], el=c.seul, min=6/Math.max(LB.z,.05); let w=c.w,h=c.h; if(hx) w=Math.max(min,q[0]*hx); if(hy) h=Math.max(min,q[1]*hy);
  const prop= hx&&hy&&(!el||el.type==="texte"||el.type==="image"||el.prop||e.shiftKey); let k=1; if(prop){ const D=[hx*c.w,hy*c.h]; k=Math.max(min/Math.max(c.w,c.h),(q[0]*D[0]+q[1]*D[1])/(D[0]*D[0]+D[1]*D[1])); w=c.w*k; h=c.h*k; }
  if(el){ const o=G.els[0]; if(!o) return; const {rot}=o.o; Object.assign(el,JSON.parse(JSON.stringify(o.o)));
    if(el.type==="texte"){ if(prop){ echelleEl(el,k); mesurerTexte(el); w=el.w; h=el.h; } else { el.larg=Math.max(el.taille*.6,w); mesurerTexte(el); w=el.w; h=el.h; const y=(h-c.h)/2, x=A[0]+hx*w/2; el.x=c.x+x*k0-y*s0; el.y=c.y+x*s0+y*k0; return; } }
    else if(prop&&(el.type==="image"||el.prop)) echelleEl(el,k); el.w=w; el.h=h; const x=A[0]+hx*w/2, y=A[1]+hy*h/2; el.x=c.x+x*k0-y*s0; el.y=c.y+x*s0+y*k0; }
  else { const ax=c.x+A[0], ay=c.y+A[1]; G.els.forEach(({el,o})=>{ Object.assign(el,JSON.parse(JSON.stringify(o))); echelleEl(el,k); if(el.type==="texte") mesurerTexte(el); el.x=ax+(o.x-ax)*k; el.y=ay+(o.y-ay)*k; }); } }
function tourner(G,P,e){ const c=G.c; let d=Math.atan2(P[1]-c.y,P[0]-c.x)-G.a0; const pas=Math.PI/12; let t=c.rot+d; if(e.shiftKey) t=Math.round(t/pas)*pas; else if(!e.ctrlKey){ const q=Math.round(t/(Math.PI/4))*Math.PI/4; if(Math.abs(t-q)<.05) t=q; } d=t-c.rot; pivoter(G.els,c,d); }
function pivoter(els,c,d){ const k=Math.cos(d), s=Math.sin(d); els.forEach(({el,o})=>{ const x=o.x-c.x, y=o.y-c.y; el.x=c.x+x*k-y*s; el.y=c.y+x*s+y*k; el.rot=Math.atan2(Math.sin(o.rot+d),Math.cos(o.rot+d)); }); }

/* =====================================================================
   ACTIONS SUR LES ÉLÉMENTS
   ===================================================================== */
function coller(els,dec){ const g={}, n=els.map(e=>{ const c=JSON.parse(JSON.stringify(e)); c.id=idLibre(); if(c.g) c.g=g[c.g]||(g[c.g]=idLibre()); c.x+=dec; c.y+=dec; delete c.verrou; delete c.fd; return c; }); LB.doc.els.push(...n); choisir(n.map(e=>e.id)); preparerDoc(LB.doc).then(redessiner); valider(); }
function agir(a){ const s=selection(), d=LB.doc; if(!s.length) return; const ids=new Set(s.map(e=>e.id));
  if(a==="double") return coller(s,24/Math.max(LB.z,.3));
  if(a==="supprimer"){ const f=s.filter(e=>!e.verrou||s.every(x=>x.verrou)); d.els=d.els.filter(e=>!f.includes(e)); choisir([]); valider(); toast(f.length>1? f.length+" éléments supprimés" : "Élément supprimé"); return; }
  if(a==="cacher"){ const c=s.every(e=>e.cache); s.forEach(e=>{ if(c) delete e.cache; else e.cache=1; }); }
  if(a==="verrou"){ const c=s.every(e=>e.verrou); s.forEach(e=>{ if(c) delete e.verrou; else e.verrou=1; }); }
  if(a==="grouper"&&s.length>1){ const g=idLibre(); s.forEach(e=>{ e.g=g; e.gn="Groupe"; }); const i=d.els.indexOf(s[s.length-1]), r=d.els.filter(e=>!ids.has(e)), pos=d.els.slice(0,i+1).filter(e=>!ids.has(e.id)).length; d.els=d.els.filter(e=>!ids.has(e.id)); d.els.splice(pos,0,...s); LB.dans=null; }
  if(a==="degrouper"){ s.forEach(e=>{ delete e.g; delete e.gn; }); LB.dans=null; }
  if(a==="avant"||a==="arriere"){ // on saute par-dessus le prochain élément qui touche la sélection : le changement se voit toujours
    const E=a==="avant"? d.els : [...d.els].reverse(), b=boiteDe(s), der=Math.max(...s.map(e=>E.indexOf(e))), touche=e=>{ const q=boiteEl(e); return q.x<b.x+b.w&&q.x+q.w>b.x&&q.y<b.y+b.h&&q.y+q.h>b.y; };
    let j=E.findIndex((e,i)=>i>der&&!ids.has(e.id)&&!e.cache&&touche(e)); if(j<0){ toast(a==="avant"? "Déjà au premier plan" : "Déjà à l'arrière-plan"); return; } const cible=E[j]; if(cible.g) while(E[j+1]&&E[j+1].g===cible.g) j++; const reste=E.filter(e=>!ids.has(e.id)), k=reste.indexOf(E[j])+1; reste.splice(k,0,...E.filter(e=>ids.has(e.id))); d.els=a==="avant"? reste : reste.reverse(); }
  if(a==="devant"||a==="fond"){ const r=d.els.filter(e=>!ids.has(e.id)); if(a==="devant") r.push(...s); else { let i=0; while(r[i]&&r[i].fd) i++; r.splice(i,0,...s); } d.els=r; }
  tout(); valider(); }
function aligner(q){ const s=selection().filter(e=>!e.verrou); if(!s.length) return; const d=LB.doc, seul=s.length===1||s.every(e=>e.g&&e.g===s[0].g), z=seul? {x:0,y:0,w:d.W,h:d.H} : boiteDe(s); const blocs=seul? [s] : [...new Set(s.map(e=>e.g||e.id))].map(k=>s.filter(e=>(e.g||e.id)===k));
  blocs.forEach(bl=>{ const b=boiteDe(bl), dx= q==="g"? z.x-b.x : q==="c"? z.x+z.w/2-b.x-b.w/2 : q==="d"? z.x+z.w-b.x-b.w : 0, dy= q==="h"? z.y-b.y : q==="m"? z.y+z.h/2-b.y-b.h/2 : q==="b"? z.y+z.h-b.y-b.h : 0; bl.forEach(e=>{ e.x+=dx; e.y+=dy; }); }); redessiner(); majMesures(); valider(); }

/* =====================================================================
   PANNEAU « AJOUTER »
   ===================================================================== */
const u0=()=>Math.min(LB.doc.W,LB.doc.H)/1080;
function centreVu(){ const s=$("#lb-scene"), d=LB.doc, x=(s.clientWidth/2-LB.ox)/LB.z, y=(s.clientHeight/2-LB.oy)/LB.z; return LB.ajuste? [d.W/2,d.H/2] : [Math.max(0,Math.min(d.W,x)),Math.max(0,Math.min(d.H,y))]; }
function poserNeuf(els){ els=[].concat(els); const [x,y]=centreVu(), n=LB.doc.els.filter(e=>!e.fd&&Math.abs(e.x-x)<2&&Math.abs(e.y-y)<2).length, dec=n*28*u0(); els.forEach(e=>{ e.id=idLibre(); e.x=(e.x||0)+x+dec; e.y=(e.y||0)+y+dec; e.rot=e.rot||0; e.a=e.a??1; }); LB.doc.els.push(...els); choisir(els.map(e=>e.id)); if(innerWidth<=900) montrerPanneau(""); preparerDoc(LB.doc).then(redessiner); valider(); }
function neufTexte(o){ const u=u0(); const e={type:"texte",texte:o.texte,fam:o.fam||TITRE,poids:o.poids||800,taille:o.taille*u,ls:o.ls||0,align:"center",inter:o.inter||1.1,larg:0,fond:o.or? orLin() : {t:"uni",c:o.c||"#F3EBD9"},trait:null,lw:0,join:"round",ombre:null,rot:0,x:0,y:0,w:0,h:0}; if(o.long){ mesurerTexte(e); if(e.w>LB.doc.W*.8) e.larg=LB.doc.W*.8; } mesurerTexte(e); return e; }
function ajouterTexte(o){ poserNeuf(neufTexte(o)); }
const poly=p=>[["M",...p[0]],...p.slice(1).map(q=>["L",...q]),["Z"]];
const etoileP=(n,r)=>poly(Array.from({length:n*2},(_,i)=>{ const a=i*Math.PI/n-Math.PI/2, k=i%2? r : 1; return [Math.cos(a)*50*k,Math.sin(a)*50*k]; }));
const FORMES_LB={
  rectangle:["Rectangle",{type:"rect",w:100,h:66,r:0}],arrondi:["Rectangle arrondi",{type:"rect",w:100,h:66,r:16}],cercle:["Cercle",{type:"ellipse",w:100,h:100}],cadre:["Cadre",{type:"rect",w:100,h:100,r:0,vide:3}],anneau:["Anneau",{type:"ellipse",w:100,h:100,vide:6}],
  ligne:["Ligne",{type:"rect",w:100,h:1.4,r:.7}],pointille:["Pointillés",{type:"trace",w:100,h:0,vide:2,d:[["M",-50,0],["L",50,0]],tirets:[6,5],cap:"round"}],fleche:["Flèche",{type:"trace",w:100,h:60,d:poly([[-50,-10],[12,-10],[12,-30],[50,0],[12,30],[12,10],[-50,10]])}],triangle:["Triangle",{type:"trace",w:100,h:88,d:poly([[0,-44],[50,44],[-50,44]])}],losange:["Losange",{type:"trace",w:100,h:100,d:poly([[0,-50],[50,0],[0,50],[-50,0]])}],
  hexagone:["Hexagone",{type:"trace",w:100,h:86.6,d:poly([[-25,-43.3],[25,-43.3],[50,0],[25,43.3],[-25,43.3],[-50,0]])}],najm:["Étoile Najm",{type:"trace",d:[...etoileP(8,.74),...ellipseEnTrace(0,0,15,15)],pair:1,prop:1,or:1}],etoile5:["Étoile",{type:"trace",d:etoileP(5,.42),prop:1}],biseau:["Bandeau",{type:"trace",w:100,h:26,d:poly([[-42,-13],[50,-13],[42,13],[-50,13]])}],
  coeur:["Cœur",{type:"trace",prop:1,d:[["M",0,45],["C",-20,25,-50,5,-50,-18],["C",-50,-36,-36,-45,-25,-45],["C",-12,-45,-4,-37,0,-27],["C",4,-37,12,-45,25,-45],["C",36,-45,50,-36,50,-18],["C",50,5,20,25,0,45],["Z"]]}],bulle:["Bulle",{type:"trace",d:[["M",-40,-36],["L",40,-36],["C",46,-36,50,-32,50,-26],["L",50,10],["C",50,16,46,20,40,20],["L",-10,20],["L",-28,38],["L",-26,20],["L",-40,20],["C",-46,20,-50,16,-50,10],["L",-50,-26],["C",-50,-32,-46,-36,-40,-36],["Z"]]}]
};
function neufForme(k){ const [nom,f]=FORMES_LB[k], q=(LB.doc? Math.min(LB.doc.W,LB.doc.H) : 100)*.0032, e={nom,type:f.type,x:0,y:0,rot:0,a:1,fond:f.vide? null : f.or? orLin() : {t:"uni",c:"#C9A45C"},trait:f.vide? {t:"uni",c:"#C9A45C"} : null,lw:(f.vide||0)*q,join:"round",cap:f.cap||"butt",ombre:null};
  if(f.d){ const b=boiteTrace(f.d); e.d=transTrace(f.d,(x,y)=>[x-b.x-b.w/2,y-b.y-b.h/2]); e.w0=b.w; e.h0=b.h; e.w=b.w*q; e.h=b.h*q; } else { e.w=f.w*q; e.h=f.h*q; if(f.r!==undefined) e.r=f.r*q; } if(f.prop) e.prop=1; if(f.pair) e.pair=1; if(f.tirets) e.tirets=f.tirets.map(x=>x*q); return e; }
async function ajouterImage(src,plus={}){ const im=await prendreImage(LB.doc,src); if(!im){ toast("Image illisible"); return; } const d=LB.doc, iw=im.naturalWidth||im.width||500, ih=im.naturalHeight||im.height||500, k=Math.min(d.W*(plus.k||.5)/iw,d.H*(plus.k||.5)/ih); delete plus.k; poserNeuf({type:"image",src,nom:"Image",w:iw*k,h:ih*k,ombre:null,...plus}); }
async function importerImage(f,cible){ const d=LB.doc; try{ const url=URL.createObjectURL(f), im=new Image(); await new Promise((ok,ko)=>{ im.onload=ok; im.onerror=ko; im.src=url; }); const r=enDonnees(im,2400); URL.revokeObjectURL(url); if(LB.doc!==d) return; const src=rangerImage(d,r.data), el=cible&&d.els.find(e=>e.id===cible);
    if(el){ await prendreImage(d,src); el.src=src; el.nom=el.nom==="Logo"||el.nom==="QR code"? "Image" : el.nom; delete el.qr; delete el.sr; if(el.clip&&el.im) cadrerImage(el,r.w,r.h); else { const k=Math.min(el.w/r.w,el.h/r.h); el.w=r.w*k; el.h=r.h*k; } tout(); valider(); toast("Image remplacée"); }
    else await ajouterImage(src,{nom:(f.name||"Image").replace(/\.[^.]+$/,"").slice(0,40)}); }
  catch(e){ console.warn(e); toast(/heic|heif/i.test(f.type+f.name)? "Format HEIC non lu ici : choisis « Le plus compatible » ou un JPEG" : "Image illisible : essaie un JPEG ou un PNG"); } }
/* L'image remplit son cadre sans se déformer */
function cadrerImage(el,iw,ih){ const w=el.w0,h=el.h0,k=Math.max(w/iw,h/ih)*(el.zoomIm||1); el.im=[-iw*k/2,-ih*k/2,iw*k,ih*k]; }
async function masquer(el,m){ const im=await prendreImage(LB.doc,el.src); if(!im) return; const iw=el.sr? el.sr[2] : im.naturalWidth||im.width, ih=el.sr? el.sr[3] : im.naturalHeight||im.height;
  if(m==="entiere"){ const k=Math.max(el.w,el.h)/Math.max(iw,ih); el.w=iw*k; el.h=ih*k; delete el.clip; delete el.im; delete el.w0; delete el.h0; delete el.masque; }
  else { const c=Math.min(el.w,el.h); if(m!=="arrondi"){ el.w=c; el.h=c; } const w=el.w,h=el.h; el.w0=w; el.h0=h; el.clip={d: m==="arrondi"? rectEnTrace(-w/2,-h/2,w,h,Math.min(w,h)*.08) : m==="cercle"? ellipseEnTrace(0,0,w/2,h/2) : transTrace(etoileP(8,.74),(x,y)=>[x*w/100,y*h/100])}; el.masque=m; cadrerImage(el,iw,ih); } tout(); valider(); }
const DISPO_LB={titre:{texte:"TON TITRE",taille:150,or:true},sous:{texte:"SOUS-TITRE",taille:44,fam:SANS,poids:700,ls:.3,c:"#C9A45C"},texte:{texte:"Écris ton texte ici",taille:42,fam:SANS,poids:500},logo:{texte:"MANSUR",taille:70,fam:LOGO,poids:400,ls:.12},score:{texte:"13 - 9",taille:260,poids:900}};
function construireAjouter(){
  const min=(k)=>{ const [n]=FORMES_LB[k]; return `<button class="lb-case" data-forme="${k}" title="${n}" aria-label="${n}"><canvas width="96" height="96"></canvas></button>`; };
  $("#lb-ajouter").innerHTML=`<h3>Texte</h3><div class="lb-textes"><button data-t="titre" class="t1">Titre doré</button><button data-t="sous" class="t2">SOUS-TITRE</button><button data-t="texte" class="t3">Texte simple</button><button data-t="logo" class="t4">MANSUR</button><button data-t="score" class="t5">13 - 9</button><button data-bouton="1" class="t6"><span>Bouton</span></button></div>
    <h3>Images</h3><button class="btn or petit lb-large" id="lb-importer">${IL.image}Importer une image</button>
    <h3>Formes</h3><div class="lb-grille">${Object.keys(FORMES_LB).map(min).join("")}</div>
    <h3>Logos MANSUR</h3><div class="lb-grille trois">${LOGOS.map((l,i)=>`<button class="lb-case ${/noir\.svg|fond-blanc|_violet\.svg/.test(l.fichier)?"clair":""}" data-logo="${i}" title="${esc(l.nom)}" aria-label="${esc(l.nom)}"><img src="assets/logos/${l.fichier}" alt="" loading="lazy"></button>`).join("")}</div>
    <h3>Joueurs</h3><div class="lb-grille trois">${REGLAGES.joueurs.map((j,i)=>`<button class="lb-case nom" data-joueur-lb="${i}" aria-label="Photo de ${esc(j.nom)}"><img src="${j.photo}" alt="" loading="lazy"><span>${esc(j.nom)}</span></button>`).join("")}</div>
    <h3>Mascottes</h3><label class="lb-ch"><span>Attitude</span><select id="lb-pose">${Object.entries(POSES).map(([k,p])=>`<option value="${k}">${p.nom}</option>`).join("")}</select></label><div class="lb-grille trois" id="lb-masc"></div>
    <h3>QR code</h3><label class="lb-ch"><span>Lien</span><input type="url" id="lb-lien" value="${esc(REGLAGES.liens[0].url)}" autocomplete="off"></label><button class="btn ligne petit lb-large" id="lb-qr">Ajouter le QR code</button>`;
  $$("#lb-ajouter [data-forme]").forEach(b=>{ const c=$("canvas",b).getContext("2d"), d=LB.doc; LB.doc=null; const e=neufForme(b.dataset.forme); LB.doc=d; const k=72/Math.max(e.w,e.h)/1; c.setTransform(k,0,0,k,48,48); if(e.lw) e.lw=Math.max(e.lw,4/k); if(e.type==="rect"&&e.h<2) e.h=4/k; dessinerEl(c,{images:{}},e,k); });
  const masc=()=>{ $("#lb-masc").innerHTML=MASCOTTES.map(m=>`<button class="lb-case nom" data-masc="${m.id}" aria-label="${esc(m.nom)}"><canvas width="200" height="220"></canvas><span>${esc(m.nom)}</span></button>`).join(""); MASCOTTES.forEach(m=>rendreMascotte($(`[data-masc="${m.id}"] canvas`),m,POSES[$("#lb-pose").value],.4)); }; masc(); $("#lb-pose").onchange=masc;
  $("#lb-importer").onclick=()=>{ LB.remplace=null; $("#lb-fichier").multiple=true; $("#lb-fichier").click(); };
  $("#lb-qr").onclick=async()=>{ const l=$("#lb-lien").value.trim(); const s=l&&await fabriquerQR(LB.doc,l); if(!s) return toast(l? "QR indisponible : connexion nécessaire, ou lien trop long" : "Écris d'abord un lien"); ajouterImage(s,{nom:"QR code",qr:l,k:.3}); };
  $("#lb-ajouter").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b||!LB.doc) return; const D=b.dataset;
    if(D.t) ajouterTexte(DISPO_LB[D.t]); if(D.forme) poserNeuf(neufForme(D.forme)); if(D.logo) ajouterImage("assets/logos/"+LOGOS[+D.logo].fichier,{nom:LOGOS[+D.logo].nom,k:.4}); if(D.joueurLb){ const j=REGLAGES.joueurs[+D.joueurLb]; ajouterImage(j.photo,{nom:j.nom,k:.7}); }
    if(D.masc){ const m=MASCOTTES.find(x=>x.id===D.masc), c=document.createElement("canvas"); c.width=1200; c.height=1320; rendreMascotte(c,m,POSES[$("#lb-pose").value],.4); ajouterImage(rangerImage(LB.doc,c.toDataURL("image/png")),{nom:m.nom,k:.5}); }
    if(D.bouton){ const g=idLibre(), t=neufTexte({texte:"REJOINS-NOUS",taille:44,c:"#0A0A0F",ls:.04}), u=u0(); t.g=g; t.gn="Bouton"; poserNeuf([{type:"rect",nom:"Forme du bouton",w:t.w+90*u,h:90*u,r:45*u,fond:orLin(),trait:null,lw:0,ombre:null,g,gn:"Bouton"},t]); } });
}

/* =====================================================================
   PANNEAU « MODIFIER »
   ===================================================================== */
const curseur=(k,lab,v,min,max,pas,u="")=>`<label class="lb-cur"><span>${lab}</span><input type="range" data-n="${k}" min="${min}" max="${max}" step="${pas}" value="${v}"><input type="number" data-n="${k}" min="${min}" step="${pas}" value="${+(+v).toFixed(2)}" aria-label="${lab}${u?" en "+u:""}"></label>`;
function couleurHTML(k,lab,c){ const {hex}=couleurEn(c); const doc=[...new Set(LB.doc.els.flatMap(e=>[e.fond,e.trait]).filter(p=>p&&p.t==="uni").map(p=>couleurEn(p.c).hex.toUpperCase()))].filter(h=>!PALETTE_LB.some(p=>p[0]===h)).slice(0,6);
  const b=(h,n)=>`<button data-coul="${k}" data-v="${h}" style="background:${h}" title="${n}" aria-label="${n}" aria-pressed="${h.toLowerCase()===hex.toLowerCase()}"></button>`;
  return `<details class="lb-coul" data-cle="${k}" ${LB.ouvert===k?"open":""}><summary><i style="background:${hex}"></i><span>${lab}</span><code>${hex.toUpperCase()}</code></summary><small>Couleurs MANSUR</small><div class="lb-pal">${PALETTE_LB.map(p=>b(...p)).join("")}</div>${doc.length?`<small>Déjà dans ce visuel</small><div class="lb-pal">${doc.map(h=>b(h,h)).join("")}</div>`:""}<small>Couleur libre</small><div class="lb-libre"><input type="color" data-coul="${k}" value="${hex}" aria-label="${lab} : sélecteur"><input type="text" data-coul="${k}" value="${hex.toUpperCase()}" maxlength="7" spellcheck="false" aria-label="${lab} : code couleur"></div></details>`; }
function peintureHTML(k,p,{vide=true,lab="Couleur"}={}){ const t=!p? "vide" : p.t==="uni"? "uni" : p.t==="motif"? "motif" : "deg", seg=(v,n)=>`<button data-peint="${k}" data-v="${v}" aria-pressed="${t===v}">${n}</button>`; let h=`<div class="lb-seg">${vide?seg("vide",vide===true?"Aucune":vide):""}${seg("uni","Unie")}${seg("deg","Dégradé")}</div>`;
  if(t==="uni"){ const {a}=couleurEn(p.c); h+=couleurHTML(k+".c",lab,p.c)+(a<1? curseur(k+".alpha","Intensité",Math.round(a*100),0,100,1,"%") : ""); }
  if(t==="motif") h+=`<p class="lb-note">Motif étoiles MANSUR</p>`+couleurHTML(k+".m","Couleur du motif",p.c||"#C9A45C")+curseur(k+".taille","Taille",Math.round(p.taille),24,600,1);
  if(t==="deg"){ const s=p.s, a=Math.round((Math.atan2(p.p[p.t==="lin"?3:1]-p.p[1],p.p[2]-p.p[0])*180/Math.PI+360)%360); h+=`<div class="lb-pre">${[["or","Or MANSUR"],["violet","Violet"],["nuit","Nuit"],["argent","Argent"]].map(([v,n])=>`<button data-deg="${k}" data-v="${v}">${n}</button>`).join("")}</div>`+couleurHTML(k+".0","Couleur 1",s[0][1])+couleurHTML(k+".1","Couleur 2",s[s.length-1][1])+(p.t==="lin"? curseur(k+".angle","Angle",a,0,360,1,"degrés") : "")+`<label class="lb-coche"><input type="checkbox" data-c="${k}.rond" ${p.t==="rad"?"checked":""}>Dégradé rond</label>`; }
  return h; }
const DEGS={or:()=>orLin(),violet:()=>({t:"lin",p:[0,0,0,1],s:[[0,"#9B6BDB"],[1,"#2E1F4A"]]}),nuit:()=>({t:"lin",p:[0,0,0,1],s:[[0,"#2A2442"],[1,"#0A0A0F"]]}),argent:()=>({t:"lin",p:[0,0,0,1],s:[[0,"#FFFFFF"],[1,"#8D94A3"]]})};
const bloc_=(t,h,ouvert)=>`<details class="lb-bloc" data-bloc="${t}" ${(LB.blocs||(LB.blocs=new Set(["Texte","Couleur","Fond de la page","Fonds MANSUR","Image","QR code","Éléments du groupe"]))).has(t)?"open":""}><summary>${t}</summary><div>${h}</div></details>`;
function ombreHTML(e){ const o=e.ombre||e.ombreT, i=Math.max(20,Math.round(Math.max(LB.doc.W,LB.doc.H)*.06)); return `<label class="lb-coche"><input type="checkbox" data-c="ombre" ${o?"checked":""}>Ombre ou lueur</label>`+(o? couleurHTML("ombre.c","Couleur de l'ombre",o.c)+curseur("ombre.alpha","Force",Math.round(couleurEn(o.c).a*100),0,100,1,"%")+curseur("ombre.b","Flou",Math.round(o.b),0,i*2,1)+curseur("ombre.x","Décalage horizontal",Math.round(o.x),-i,i,1)+curseur("ombre.y","Décalage vertical",Math.round(o.y),-i,i,1) : ""); }
function traitHTML(e){ const m=Math.max(10,Math.round(Math.min(LB.doc.W,LB.doc.H)*.05)); return `<label class="lb-coche"><input type="checkbox" data-c="trait" ${e.trait&&e.lw?"checked":""}>Contour</label>`+(e.trait&&e.lw? curseur("lw","Épaisseur",e.lw,.5,m,.5)+(e.type!=="texte"? `<label class="lb-coche"><input type="checkbox" data-c="tirets" ${e.tirets?"checked":""}>En pointillés</label>` : "")+peintureHTML("trait",e.trait,{vide:false}) : ""); }
function mesuresHTML(e){ const n=(k,l,v)=>`<label><span>${l}</span><input type="number" step="1" data-g="${k}" value="${Math.round(v)}"></label>`, c=cadreSel(); return `<div class="lb-mes">${n("x","Gauche",c.x-c.w/2)}${n("y","Haut",c.y-c.h/2)}${n("w","Largeur",c.w)}${n("h","Hauteur",c.h)}${n("rot","Angle °",c.rot*180/Math.PI)}</div>`; }
const alignHTML=(seul)=>`<small>${seul?"Placer dans la page":"Aligner entre eux"}</small><div class="lb-seg al">${[["g","Gauche"],["c","Centre"],["d","Droite"],["h","Haut"],["m","Milieu"],["b","Bas"]].map(([k,n])=>`<button data-al="${k}">${n}</button>`).join("")}</div>`;
const planHTML=`<small>Ordre des plans</small><div class="lb-seg"><button data-a="devant">Premier plan</button><button data-a="fond">Arrière-plan</button></div>`;
const nomEl=e=>e.type==="texte"? (texteDe(e).replace(/\s+/g," ").trim()||"Texte vide") : (e.nom||"Élément");
function construirePanneau(){
  const p=$("#lb-modifier"), d=LB.doc; if(!p||!d) return; const s=selection(), y=p.scrollTop, meme=p.dataset.pour===LB.sel.join(); p.dataset.pour=LB.sel.join(); let h="";
  if(!s.length){ const F=FORMATS[d.fmt]; h=`<h2>La page</h2><p class="lb-note">${esc(F.nom)}, export en ${d.W} × ${d.H} px. Touche un élément pour le modifier.</p>`+bloc_("Fond de la page",peintureHTML("page",d.fond,{vide:"Transparent",lab:"Couleur du fond"}))+bloc_("Fonds MANSUR",`<div class="lb-fonds">${Object.entries(DAS).map(([k,x])=>`<button data-da-lb="${k}"><i style="background:${x.pastille}"></i>${esc(x.nom)}</button>`).join("")}<button data-da-lb=""><i style="background:#0A0A0F"></i>Sans décor</button></div><p class="lb-note">Change seulement le décor du fond, pas tes éléments.</p>`); }
  else if(s.length>1){ const g=s.every(e=>e.g&&e.g===s[0].g), t=s.filter(e=>e.type==="texte"); h=`<h2>${g? esc(s[0].gn||"Groupe") : s.length+" éléments"}</h2>`+bloc_(g?"Éléments du groupe":"Éléments choisis",`<div class="lb-membres">${[...s].reverse().map(e=>`<button data-membre="${e.id}">${icoType(e)}<span>${esc(nomEl(e))}</span></button>`).join("")}</div>`)+(t.length? bloc_("Couleur des textes",couleurHTML("tous","Tous les textes",(t[0].fond&&t[0].fond.c)||"#F3EBD9")) : "")+bloc_("Place et taille",mesuresHTML()+alignHTML(g)+planHTML)+bloc_("Transparence",curseur("a","Opacité",Math.round((s[0].a??1)*100),0,100,1,"%")); }
  else { const e=s[0]; h=`<h2>${e.type==="texte"?"Texte":esc(e.nom||"Élément")}</h2>`; if(e.verrou) h+=`<div class="lb-verrou">${IL.verrou}<span>Verrouillé : il ne bouge pas par erreur.</span><button class="btn ligne petit" data-a="verrou">Déverrouiller</button></div>`;
    if(e.type==="texte"){ const f=fonteDe(e.fam); h+=bloc_("Texte",`<textarea id="lb-txt" data-txt rows="3" aria-label="Contenu du texte">${esc(e.texte)}</textarea><label class="lb-ch"><span>Police</span><select data-s="fam">${FONTES.map((x,i)=>`<option value="${i}" ${x===f?"selected":""}>${esc(x.nom)}</option>`).join("")}</select></label>${f.poids.length>1? `<label class="lb-ch"><span>Épaisseur</span><select data-s="poids">${f.poids.map(w=>`<option value="${w}" ${w===e.poids?"selected":""}>${({400:"Normal",500:"Moyen",600:"Demi-gras",700:"Gras",800:"Très gras",900:"Extra gras"})[w]}</option>`).join("")}</select></label>` : ""}${curseur("taille","Taille",Math.round(e.taille*10)/10,6,Math.round(Math.max(LB.doc.W,LB.doc.H)*.4),1)}<div class="lb-seg ic">${[["left","gauche","Aligner à gauche"],["center","centre","Centrer"],["right","droite","Aligner à droite"]].map(([v,i,n])=>`<button data-align="${v}" aria-label="${n}" title="${n}" aria-pressed="${e.align===v}">${IL[i]}</button>`).join("")}<button data-maj="1" aria-pressed="${!!e.maj}" title="Tout en majuscules">AA</button></div>${curseur("ls","Espace entre lettres",Math.round(e.ls*100),-10,100,1)}${curseur("inter","Espace entre lignes",Math.round(e.inter*100),60,250,1)}`)+bloc_("Couleur",peintureHTML("fond",e.fond)); }
    else if(e.type==="image"){ if(e.qr!==undefined) h+=bloc_("QR code",`<label class="lb-ch"><span>Lien du QR code</span><input type="url" data-qr value="${esc(e.qr)}"></label><p class="lb-note">Teste toujours le QR avec ton téléphone avant de publier.</p>`); else h+=bloc_("Image",`<button class="btn or petit lb-large" data-remplacer>${IL.image}Remplacer l'image</button><small>Découpe</small><div class="lb-seg">${[["entiere","Entière"],["arrondi","Arrondie"],["cercle","Cercle"],["etoile","Étoile"]].map(([v,n])=>`<button data-masque="${v}" aria-pressed="${(e.masque||(e.clip?"":"entiere"))===v}">${n}</button>`).join("")}</div>${e.clip&&e.im? curseur("zoomIm","Zoom dans le cadre",Math.round((e.zoomIm||1)*100),100,300,1,"%")+`<p class="lb-note">Le zoom recentre l'image dans son cadre.</p>` : ""}<label class="lb-coche"><input type="checkbox" data-c="teinte" ${e.teinte?"checked":""}>Une seule couleur (logo, silhouette)</label>${e.teinte? couleurHTML("teinte","Couleur",e.teinte) : ""}`); }
    else h+=bloc_("Couleur",peintureHTML("fond",e.fond)+(e.type==="rect"? curseur("r","Coins arrondis",Math.round(Math.min(e.r||0,Math.min(e.w,e.h)/2)),0,Math.max(1,Math.round(Math.min(e.w,e.h)/2)),1) : ""));
    if(e.type!=="image") h+=bloc_("Contour",traitHTML(e)); h+=bloc_("Ombre",ombreHTML(e))+bloc_("Transparence",curseur("a","Opacité",Math.round((e.a??1)*100),0,100,1,"%"))+bloc_("Place et taille",mesuresHTML()+`<div class="lb-seg"><button data-miroir="mx" aria-pressed="${!!e.mx}">Miroir horizontal</button><button data-miroir="my" aria-pressed="${!!e.my}">Miroir vertical</button></div>`+(["rect","ellipse","trace"].includes(e.type)? `<label class="lb-coche"><input type="checkbox" data-c="prop" ${e.prop?"checked":""}>Garder les proportions</label>` : "")+alignHTML(true)+planHTML); }
  p.innerHTML=h; p.scrollTop=meme? y : 0;
}
function icoType(e){ return e.type==="texte"? IL.texte : e.type==="image"? IL.image : icoL(e.type==="ellipse"? '<circle cx="12" cy="12" r="8"/>' : e.type==="rect"? '<rect x="4" y="6" width="16" height="12" rx="2"/>' : '<path d="M12 4l8 15H4z"/>'); }
function majMesures(){ const c=cadreSel(); if(!c) return; const v={x:c.x-c.w/2,y:c.y-c.h/2,w:c.w,h:c.h,rot:c.rot*180/Math.PI}; $$("#lb-modifier [data-g]").forEach(i=>{ if(i!==document.activeElement) i.value=Math.round(v[i.dataset.g]); }); }
/* Ouvre le texte sélectionné pour écrire dedans */
function ecrireTexte(){ if(LB.panneau!=="modifier"&&innerWidth<=900) montrerPanneau("modifier"); (LB.blocs||new Set()).add("Texte"); construirePanneau(); const t=$("#lb-txt"); if(t){ t.focus(); t.select(); } }
/* Donne accès à une peinture par son nom : fond, trait ou page */
const lirePeint=(e,k)=>k==="page"? LB.doc.fond : e[k], poserPeint=(e,k,p)=>{ if(k==="page") LB.doc.fond=p; else { e[k]=p; if(k==="trait"&&p&&!e.lw) e.lw=Math.max(1,4*u0()); } };
function reglerCouleur(k,hex){ const s=selection(), [b,q]=k.split("."); const cibles=b==="page"? [null] : s;
  if(k==="tous"){ s.forEach(e=>{ if(e.type==="texte"){ if(e.fond||!e.trait) e.fond={t:"uni",c:hex}; else e.trait={t:"uni",c:hex}; } }); return; }
  cibles.forEach(e=>{ if(k==="teinte"){ e.teinte=hex; return; } if(b==="ombre"){ for(const o of [e.ombre,e.ombreT]) if(o) o.c=couleurAvec(hex,couleurEn(o.c).a); return; }
    const p=lirePeint(e,b); if(!p) return; if(q==="c") p.c=couleurAvec(hex,couleurEn(p.c).a); if(q==="m") p.c=hex; if(q==="0"||q==="1"){ const i=q==="0"? 0 : p.s.length-1, a=couleurEn(p.s[i][1]).a, der=p.s[p.s.length-1]; p.s=[[p.s[0][0],q==="0"? couleurAvec(hex,a) : p.s[0][1]],[der[0],q==="1"? couleurAvec(hex,a) : der[1]]]; } }); }
function reglerNombre(k,v){ const s=selection(), [b,q]=k.split(".");
  if(b==="page"||((b==="fond"||b==="trait")&&q)){ (b==="page"? [null] : s).forEach(e=>{ const p=lirePeint(e,b); if(!p) return; if(q==="alpha") p.c=couleurAvec(couleurEn(p.c).hex,v/100); if(q==="taille") p.taille=Math.max(8,v); if(q==="angle"&&p.t==="lin"){ const a=v*Math.PI/180, x=Math.cos(a), y=Math.sin(a), m=Math.max(Math.abs(x),Math.abs(y))*2; p.p=[.5-x/m,.5-y/m,.5+x/m,.5+y/m]; } }); return; }
  s.forEach(e=>{ if(b==="ombre"){ for(const o of [e.ombre,e.ombreT]) if(o){ if(q==="alpha") o.c=couleurAvec(couleurEn(o.c).hex,v/100); else o[q]= q==="b"? Math.max(0,v) : v; } return; }
    if(k==="a") e.a=Math.max(0,Math.min(1,v/100)); if(k==="lw") e.lw=Math.max(.1,v); if(k==="r") e.r=Math.max(0,v); if(e.type==="texte"){ if(k==="taille") changerTexte(e,x=>{ const t=Math.max(2,v); if(x.larg) x.larg*=t/x.taille; x.taille=t; }); if(k==="ls") changerTexte(e,x=>{ x.ls=v/100; }); if(k==="inter") changerTexte(e,x=>{ x.inter=Math.max(.3,v/100); }); }
    if(k==="zoomIm"&&e.im){ e.zoomIm=Math.max(.1,v/100); const im=imagePrete(LB.doc,e.src); if(im) cadrerImage(e,im.naturalWidth||im.width,im.naturalHeight||im.height); } }); }
function reglerMesure(k,v){ const s=selection().filter(e=>!e.verrou), c=cadreSel(); if(!s.length||!Number.isFinite(v)) return; if(k==="x"||k==="y"){ const d=v-(k==="x"? c.x-c.w/2 : c.y-c.h/2); s.forEach(e=>{ e[k]+=d; }); return; }
  if(k==="rot"){ pivoter(s.map(e=>({el:e,o:{...e}})),c,v*Math.PI/180-c.rot); return; } v=Math.max(1,v); const e=c.seul, f=v/((k==="w"? c.w : c.h)||1);
  if(!e){ s.forEach(x=>{ x.x=c.x+(x.x-c.x)*f; x.y=c.y+(x.y-c.y)*f; echelleEl(x,f); if(x.type==="texte") mesurerTexte(x); }); return; } if(e.type==="texte"){ if(k==="w") changerTexte(e,x=>{ x.larg=v; }); else { echelleEl(e,f); mesurerTexte(e); } } else if(e.type==="image"||e.prop) echelleEl(e,f); else e[k]=v; }
function brancherPanneau(){ const p=$("#lb-modifier"); const apres=(refaire)=>{ redessiner(); if(refaire) construirePanneau(); else majMesures(); validerBientot(); };
  p.addEventListener("toggle",e=>{ const d=e.target; if(d.classList.contains("lb-bloc")){ d.open? LB.blocs.add(d.dataset.bloc) : LB.blocs.delete(d.dataset.bloc); } if(d.classList.contains("lb-coul")){ if(d.open){ LB.ouvert=d.dataset.cle; $$(".lb-coul[open]",p).forEach(x=>{ if(x!==d) x.open=false; }); } else if(LB.ouvert===d.dataset.cle) LB.ouvert=null; } },true);
  const majCoul=(t,hex)=>{ const d=t.closest(".lb-coul"); if(!d) return; $("summary i",d).style.background=hex; $("summary code",d).textContent=hex.toUpperCase(); $$("[data-v]",d).forEach(b=>b.setAttribute("aria-pressed",b.dataset.v.toLowerCase()===hex.toLowerCase())); $$("input",d).forEach(i=>{ if(i!==t) i.value= i.type==="color"? hex : hex.toUpperCase(); }); };
  p.addEventListener("input",e=>{ const t=e.target, D=t.dataset; if(!LB.doc) return;
    if(D.txt!==undefined){ const x=selection()[0]; if(x) changerTexte(x,q=>{ q.texte=t.value; }); apres(); }
    else if(D.coul){ let v=t.value.trim(); if(t.type==="text"){ if(!v.startsWith("#")) v="#"+v; if(!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)) return; v=couleurEn(v).hex; } reglerCouleur(D.coul,v); majCoul(t,v); apres(); }
    else if(D.n){ const v=parseFloat(t.value); if(!Number.isFinite(v)) return; reglerNombre(D.n,v); $$("input",t.closest(".lb-cur")).forEach(i=>{ if(i!==t) i.value=v; }); apres(); }
    else if(D.g){ reglerMesure(D.g,parseFloat(t.value)); apres(); } });
  p.addEventListener("change",async e=>{ const t=e.target, D=t.dataset, s=selection(), d=LB.doc;
    if(D.s==="fam"){ const f=FONTES[+t.value]; await chargerFonte(f.fam,poidsProche(f.fam,s[0].poids)); if(LB.doc!==d) return; s.forEach(x=>changerTexte(x,q=>{ q.fam=f.fam; q.poids=poidsProche(f.fam,q.poids); })); apres(true); }
    if(D.s==="poids"){ const w=+t.value; await chargerFonte(s[0].fam,w); s.forEach(x=>changerTexte(x,q=>{ q.poids=w; })); apres(); }
    if(D.c){ const on=t.checked, [k,q]=D.c.split("."); s.forEach(x=>{ if(k==="trait"&&!q){ if(on){ x.trait=x.trait||{t:"uni",c:x.type==="texte"?"#0A0A0F":"#C9A45C"}; x.lw=x.lw||Math.max(1,(x.type==="texte"? x.taille*.06 : 5*u0())); } else { x.trait=null; x.lw=0; if(!x.fond) x.fond={t:"uni",c:"#C9A45C"}; } } if(k==="ombre"){ if(on) x.ombre={c:"rgba(0,0,0,0.6)",b:28*u0(),x:0,y:10*u0()}; else { x.ombre=null; x.ombreT=null; } } if(k==="tirets"){ if(on) x.tirets=[x.lw*3,x.lw*2.5]; else delete x.tirets; } if(k==="teinte"){ if(on) x.teinte="#C9A45C"; else delete x.teinte; } if(k==="prop"){ if(on) x.prop=1; else delete x.prop; } });
      if(q==="rond") (k==="page"? [null] : s).forEach(x=>{ const o=lirePeint(x,k); if(!o||!o.s) return; if(on) Object.assign(o,{t:"rad",p:[.5,.5,0,.5,.5,.6]}); else Object.assign(o,{t:"lin",p:[0,0,0,1]}); }); apres(true); }
    if(D.qr!==undefined){ const l=t.value.trim(), x=s[0], src=l&&await fabriquerQR(d,l); if(!src||LB.doc!==d) return toast("Lien vide ou trop long"); await prendreImage(d,src); x.src=src; x.qr=l; apres(); toast("QR code mis à jour"); } });
  p.addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b||!LB.doc) return; const D=b.dataset, s=selection();
    if(D.coul){ reglerCouleur(D.coul,D.v); majCoul(b,D.v); apres(); } else if(D.a) agir(D.a); else if(D.al) aligner(D.al); else if(D.membre){ const x=LB.doc.els.find(q=>q.id===D.membre); choisir([D.membre],{dans:x&&x.g}); }
    else if(D.peint){ (D.peint==="page"? [null] : s).forEach(x=>{ const o=lirePeint(x,D.peint), c=o? (o.t==="uni"? couleurEn(o.c).hex : o.s? couleurEn(o.s[Math.min(1,o.s.length-1)][1]).hex : o.c||"#C9A45C") : D.peint==="page"? "#0A0A0F" : "#C9A45C"; if(D.v==="vide"){ if(D.peint==="fond"&&x&&!(x.trait&&x.lw)){ x.trait={t:"uni",c}; x.lw=Math.max(1,x.type==="texte"? x.taille*.03 : 5*u0()); } poserPeint(x,D.peint,null); } if(D.v==="uni") poserPeint(x,D.peint,{t:"uni",c}); if(D.v==="deg"&&!(o&&o.s)) poserPeint(x,D.peint,{t:"lin",p:[0,0,0,1],s:[[0,melange(c,"#FFFFFF",.45)],[1,melange(c,"#000000",.35)]]}); }); apres(true); }
    else if(D.deg){ (D.deg==="page"? [null] : s).forEach(x=>poserPeint(x,D.deg,DEGS[D.v]())); apres(true); }
    else if(D.align){ s.forEach(x=>{ x.align=D.align; }); apres(true); } else if(D.maj){ const on=!s[0].maj; s.forEach(x=>changerTexte(x,q=>{ if(on) q.maj=1; else delete q.maj; })); apres(true); }
    else if(D.miroir){ s.forEach(x=>{ if(x[D.miroir]) delete x[D.miroir]; else x[D.miroir]=1; }); apres(true); } else if(D.masque) masquer(s[0],D.masque);
    else if(D.remplacer!==undefined){ LB.remplace=s[0].id; $("#lb-fichier").multiple=false; $("#lb-fichier").click(); }
    else if(D.daLb!==undefined) poserFondDA(D.daLb); });
}
/* Remplace seulement le décor du fond (couleur, lumière, motif, filigrane) */
async function poserFondDA(id){ const d=LB.doc, vieux=d.els.filter(e=>!e.fd); let neufs=[], base={t:"uni",c:"#0A0A0F"};
  if(id){ const t={...docVide(d.fmt),els:[],images:d.images}, r=new Enreg(t); await enFile(async()=>{ appliquerDA(id); try{ fond(r,d.W,d.H,Math.min(d.W,d.H)/1080); } finally{ appliquerDA("noir"); } }); base=t.els[0].fond; neufs=t.els.slice(1); }
  if(LB.doc!==d) return; d.fond=base; d.els=[...neufs,...vieux]; LB.sel=[]; await preparerDoc(d); tout(); valider(); }

/* =====================================================================
   CALQUES
   ===================================================================== */
function construireCalques(){ const c=$("#lb-calques"); if(!c||!LB.doc||LB.panneau!=="calques") return; const y=c.scrollTop, faits=new Set(), E=[...LB.doc.els].reverse(); let h="";
  const ligne=(e,dans)=>`<div class="lb-cal${dans?" dans":""}${e.cache?" cache":""}" data-id="${e.id}" draggable="true" aria-selected="${LB.sel.includes(e.id)}"><button class="n" data-c="choisir">${icoType(e)}<span>${esc(nomEl(e))}</span></button><button data-c="oeil" aria-label="${e.cache?"Afficher":"Masquer"} ${esc(nomEl(e))}">${e.cache?IL.oeilf:IL.oeil}</button><button data-c="verrou" class="${e.verrou?"on":""}" aria-label="${e.verrou?"Déverrouiller":"Verrouiller"} ${esc(nomEl(e))}">${e.verrou?IL.verrou:IL.ouvert}</button></div>`;
  E.forEach(e=>{ if(!e.g){ h+=ligne(e); return; } if(faits.has(e.g)) return; faits.add(e.g); const m=E.filter(x=>x.g===e.g), o=LB.deplies.has(e.g)||(LB.dans===e.g), cache=m.every(x=>x.cache), v=m.every(x=>x.verrou);
    h+=`<div class="lb-cal grp${cache?" cache":""}" data-g="${e.g}" draggable="true" aria-selected="${m.every(x=>LB.sel.includes(x.id))}"><button data-c="deplier" class="fl${o?" o":""}" aria-expanded="${o}" aria-label="Voir le contenu">${IL.fleche}</button><button class="n" data-c="choisir"><span>${esc(e.gn||"Groupe")} <small>(${m.length})</small></span></button><button data-c="oeil" aria-label="${cache?"Afficher":"Masquer"} le groupe">${cache?IL.oeilf:IL.oeil}</button><button data-c="verrou" class="${v?"on":""}" aria-label="${v?"Déverrouiller":"Verrouiller"} le groupe">${v?IL.verrou:IL.ouvert}</button></div>`; if(o) h+=m.map(x=>ligne(x,true)).join(""); });
  c.innerHTML=(h||`<p class="lb-note">Aucun élément pour l'instant.</p>`)+`<p class="lb-note">Le haut de la liste est devant. Sur ordinateur, glisse une ligne pour changer l'ordre. Le cadenas protège un élément.</p>`; c.scrollTop=y; }
function brancherCalques(){ const c=$("#lb-calques"), de=l=>LB.doc.els.filter(e=>l.dataset.g? e.g===l.dataset.g : e.id===l.dataset.id); let tire=null;
  c.addEventListener("click",e=>{ const l=e.target.closest(".lb-cal"), b=e.target.closest("[data-c]"); if(!l||!b) return; const m=de(l), a=b.dataset.c; if(!m.length) return;
    if(a==="deplier"){ const g=l.dataset.g; if(LB.deplies.has(g)||LB.dans===g){ LB.deplies.delete(g); if(LB.dans===g) LB.dans=null; } else LB.deplies.add(g); construireCalques(); return; }
    if(a==="choisir"){ const ids=m.map(x=>x.id); if(l.classList.contains("dans")) LB.deplies.add(m[0].g); choisir(e.shiftKey||e.ctrlKey? (ids.every(i=>LB.sel.includes(i))? LB.sel.filter(i=>!ids.includes(i)) : [...LB.sel,...ids]) : ids,{dans:l.classList.contains("dans")? m[0].g : null}); return; }
    const k=a==="oeil"? "cache" : "verrou", on=m.every(x=>x[k]); m.forEach(x=>{ if(on) delete x[k]; else x[k]=1; }); tout(); valider(); });
  c.addEventListener("dragstart",e=>{ tire=e.target.closest(".lb-cal"); if(tire){ e.dataTransfer.effectAllowed="move"; e.dataTransfer.setData("text/plain","calque"); } });
  c.addEventListener("dragover",e=>{ const l=e.target.closest(".lb-cal"); if(!tire||!l) return; e.preventDefault(); $$(".sur,.sous",c).forEach(x=>x.classList.remove("sur","sous")); const r=l.getBoundingClientRect(); l.classList.add(e.clientY<r.top+r.height/2? "sur" : "sous"); });
  c.addEventListener("dragend",()=>{ tire=null; $$(".sur,.sous",c).forEach(x=>x.classList.remove("sur","sous")); });
  c.addEventListener("drop",e=>{ const l=e.target.closest(".lb-cal"); if(!tire||!l) return; e.preventDefault(); const m=de(tire), v=de(l), dessus=l.classList.contains("sur"); tire=null; if(m.some(x=>v.includes(x))){ construireCalques(); return; } const r=LB.doc.els.filter(x=>!m.includes(x)), i=dessus? r.indexOf(v[v.length-1])+1 : r.indexOf(v[0]); r.splice(i,0,...m); LB.doc.els=r; tout(); valider(); });
}

/* =====================================================================
   « MES CRÉATIONS »
   ===================================================================== */
const PAGES_LB=[["Réseaux",["post","carre","story","x","yt"]],["Discord et Twitch",["dbot","bdiscord","devent","icone","ecran","banniere","panneau","alerte","avatar","bx"]],["Impression",["a4","a4p","a5","a6","a3","cv","rollup","sticker","pc","mp"]]];
async function construireCreations(){
  const v=$("#v-creations"); if(!v.dataset.pret){ v.dataset.pret="1"; const carte=f=>{ const F=FORMATS[f], k=46/Math.max(F.w,F.h); return `<button class="lb-page" data-page="${f}"><i style="width:${Math.max(8,F.w*k)}px;height:${Math.max(8,F.h*k)}px"></i><b>${esc(F.nom)}</b><small>${F.w} × ${F.h}</small></button>`; };
    v.innerHTML=`<div class="tete"><div class="sur">Éditeur libre</div><h1>Mes <span class="or">créations</span></h1><p class="intro">Pars d'une page blanche ou d'un modèle, bouge tout, change tout. Ton travail s'enregistre tout seul dans ce navigateur.</p></div>
      <div class="lb-actions"><button class="btn or" data-aller="creer">Partir d'un modèle</button><button class="btn ligne" id="cr-importer-lb">Importer un projet</button><input type="file" id="cr-fichier-lb" class="fichier-cache" accept=".najmlab,.json,application/json" tabindex="-1" aria-hidden="true"></div>
      <h2 class="lb-h">Page blanche</h2>${PAGES_LB.map(([n,l],i)=>`<details class="lb-pages" ${i?"":"open"}><summary>${n}</summary><div>${l.map(carte).join("")}</div></details>`).join("")}
      <h2 class="lb-h">Mes visuels enregistrés</h2><div class="lb-cartes" id="lb-cartes"></div><p class="lb-note">Tes créations restent sur cet appareil et dans ce navigateur. Pour les garder ailleurs ou les envoyer à quelqu'un, exporte le projet.</p>`;
    $("#cr-importer-lb").onclick=()=>$("#cr-fichier-lb").click(); $("#cr-fichier-lb").onchange=e=>{ const f=e.target.files[0]; e.target.value=""; if(f) importerProjet(f); };
    v.addEventListener("click",async e=>{ const p=e.target.closest("[data-page]"); if(p) return creerPage(p.dataset.page); const b=e.target.closest("[data-cr]"); if(!b) return; const id=b.closest("[data-creation]").dataset.creation, a=b.dataset.cr;
      if(a==="ouvrir") ouvrirCreation(id); if(a==="exporter"){ const c=await lireCreation(id); if(c) exporterProjet(c.doc); }
      if(a==="copier"){ const c=await lireCreation(id); if(c){ c.id=c.doc.id=idLibre(); c.nom=c.doc.nom=(c.nom+" (copie)").slice(0,80); c.modif=c.doc.modif=Date.now(); await ecrireCreation(c); listerCreations(); } }
      if(a==="effacer"){ if(!b.dataset.sur){ b.dataset.sur="1"; b.textContent="Confirmer ?"; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.sur; b.textContent="Supprimer"; } },3500); return; } if(LB.doc&&LB.doc.id===id){ clearTimeout(minuterieLB); LB.sale=false; await ecritureLB; LB.doc=null; LB.sel=[]; } await effacerCreation(id); listerCreations(); toast("Création supprimée"); } }); }
  await ecritureLB; listerCreations();
}
async function listerCreations(){ const z=$("#lb-cartes"); if(!z) return; let l=[]; try{ l=await lireCreations(); }catch(e){ z.innerHTML=`<p class="lb-note">Ce navigateur bloque l'enregistrement (navigation privée ?). Exporte tes projets pour les garder.</p>`; return; }
  l.sort((a,b)=>b.modif-a.modif); z.innerHTML=l.length? l.map(c=>{ const F=FORMATS[c.fmt]||{court:""}; return `<div class="lb-carte carte" data-creation="${esc(c.id)}"><button class="v" data-cr="ouvrir" aria-label="Ouvrir ${esc(c.nom)}">${/^data:image\//.test(c.vignette)? `<img src="${esc(c.vignette)}" alt="">` : ""}</button><b>${esc(c.nom)}</b><small>${esc(F.court)} · ${new Date(c.modif).toLocaleString("fr-FR",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</small><div><button data-cr="ouvrir">Ouvrir</button><button data-cr="copier">Dupliquer</button><button data-cr="exporter">Exporter</button><button data-cr="effacer">Supprimer</button></div></div>`; }).join("") : `<p class="lb-note">Rien pour l'instant. Choisis un format au-dessus, ou ouvre un modèle et touche « Personnaliser librement ».</p>`; }
