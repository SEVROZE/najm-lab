"use strict";
/* =====================================================================
   ALERTES EN DIRECT : Streamlabs prévient, l'alerte MANSUR se joue.
   Utilisé par obs.html (source navigateur) et par NAJM Lab (essais).
   La clé Streamlabs (« Socket API Token ») n'est jamais enregistrée ici :
   elle voyage après le # du lien, une partie que le navigateur n'envoie pas au site.
   ===================================================================== */
/* Un lien par alerte : [type, nom, ce qui la déclenche, exemple pour l'essai] */
const TYPES_ALERTE=[
  ["follow","Follow","Quelqu'un suit la chaîne",{nom:"NajmFan"}],
  ["don","Don","Un don passe par Streamlabs",{nom:"NajmFan",detail:"10,00 €",message:"Force à vous pour le prochain match !"}],
  ["raid","Raid","Une chaîne arrive avec ses viewers",{nom:"ChaineAmie",detail:"42 viewers"}],
  ["sub","Abonnement","Premier abonnement",{nom:"NajmFan"}],
  ["resub","Réabonnement","Un abonné continue",{nom:"NajmFan",detail:"6 mois avec nous",message:"Toujours là !"}],
  ["cadeau","Abonnement offert","Un ou plusieurs abonnements offerts",{nom:"NajmFan",detail:"5 abonnements offerts"}],
  ["bits","Bits","Quelqu'un envoie des bits",{nom:"NajmFan",detail:"500 bits",message:"GG !"}]
];
const texteAlerte=(v,max)=>{ const s=String(v??"").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g," ").replace(/\s+/g," ").trim(); const c=[...s]; return c.length>max? c.slice(0,max-1).join("").trimEnd()+"…" : s; };
const nombreAlerte=v=>{ const n=Number(v); return Number.isFinite(n)&&n>0? n : 0; };
const pluriel=(n,mot)=>`${n.toLocaleString("fr-FR")} ${mot}${n>1&&!/s$/.test(mot)?"s":""}`;
function montantAlerte(m){ const n=nombreAlerte(m.amount);
  if(n&&/^[A-Z]{3}$/.test(m.currency||"")) try{ return new Intl.NumberFormat("fr-FR",{style:"currency",currency:m.currency}).format(n); }catch(e){}
  return texteAlerte(m.formatted_amount||m.formattedAmount||m.displayString||m.amount,20); }

/* Notification Streamlabs → liste d'alertes {id,type,nom,detail,message} ; tout ce qui est inconnu est ignoré. */
function alertesDepuisStreamlabs(ev){
  if(!ev||typeof ev!=="object"||!Array.isArray(ev.message)) return [];
  return ev.message.filter(m=>m&&typeof m==="object").map(m=>{
    const nom=texteAlerte(m.name||m.from||"Anonyme",40), base={id:m.repeat||m.isTest? null : (m._id||m.event_id||m.id||null),nom,detail:"",message:texteAlerte(m.message||m.comment,56)};
    const mois=nombreAlerte(m.months), offreur=texteAlerte(m.gifter_display_name||m.gifter,40);
    switch(ev.type){
      case "follow": return {...base,type:"follow",message:""};
      case "subscription":
        if(offreur||m.sub_type==="subgift") return {...base,type:"cadeau",nom:offreur||nom,detail:offreur?`pour ${nom}`:"",message:"",offreur};
        if(m.sub_type==="resub"||mois>1) return {...base,type:"resub",detail:mois>1?`${mois} mois avec nous`:""};
        return {...base,type:"sub"};
      case "subMysteryGift": { const n=nombreAlerte(m.amount); return {...base,type:"cadeau",nom:offreur||nom,detail:n?`${pluriel(n,"abonnement")} offert${n>1?"s":""}`:"",message:"",lot:n,offreur:offreur||nom}; }
      case "donation": case "superchat": return {...base,type:"don",detail:ev.type==="superchat"?texteAlerte(m.displayString,20):montantAlerte(m)};
      case "bits": { const n=nombreAlerte(m.amount); return {...base,type:"bits",detail:n?pluriel(n,"bit"):""}; }
      case "raid": case "raids": { const n=nombreAlerte(m.raiders||m.viewers); return {...base,type:"raid",detail:n?pluriel(n,"viewer"):"",message:""}; }
      default: return null;
    } }).filter(Boolean);
}

/* Lecteur : ne joue que le type demandé, une alerte à la fois, dans l'ordre d'arrivée, sans doublon.
   reglages : m (mascotte), titre, couleurs, vitesse, effets, son ; messages="1" affiche le mot du viewer */
class LecteurAlertes{
  constructor(ctx,reglages,{son,type}={}){ this.ctx=ctx; this.r=reglages; this.son=son||(()=>{}); this.type=type; this.file=[]; this.vus=new Set(); this.lots=new Map(); this.enCours=null; this.a=ANIMS_OBS.find(x=>x.id==="alerte"); }
  recevoir(ev){ let n=0; for(const al of alertesDepuisStreamlabs(ev)) if(this.ajouter(al)) n++; return n; }
  ajouter(al){
    if(al.type!==this.type) return false;
    if(al.id){ const cle=al.type+":"+al.id; if(this.vus.has(cle)) return false; this.vus.add(cle); if(this.vus.size>500) this.vus.delete(this.vus.values().next().value); }
    // Un lot d'abonnements offerts est annoncé une fois : les cadeaux du même lot ne se rejouent pas un par un.
    if(al.lot) this.lots.set(al.offreur,{reste:al.lot,fin:Date.now()+60000});
    else if(al.type==="cadeau"&&al.offreur){ const l=this.lots.get(al.offreur); if(l&&l.reste>0&&Date.now()<l.fin){ l.reste--; return false; } }
    if(this.file.length>=100) return false;
    this.file.push(al); return true; }
  params(al){ return {...paramsDefaut(this.a),...this.r,type:al.type,nom:al.nom,detail:al.detail||"",message:this.r.messages==="1"?al.message||"":""}; }
  image(now){
    const {ctx,a}=this;
    if(!this.enCours){ const al=this.file.shift(); if(!al) return; this.enCours={p:this.params(al),debut:now}; this.son(this.enCours.p); }
    const t=(now-this.enCours.debut)/1000, D=dureeObs(a,this.enCours.p);
    if(t<=D) dessinerObs(a,ctx,Math.max(0,t),this.enCours.p);
    else { ctx.clearRect(0,0,a.W,a.H); if(t>D+.5) this.enCours=null; } }
}

/* Liaison : etat("connexion"|"ok"|"coupee"|"refusee"|"erreur"). Se reconnecte seule. Renvoie une fonction pour couper. */
let _ioAlertes=null;
function chargerSocket(){ return _ioAlertes||(_ioAlertes=new Promise((ok,non)=>{ if(window.io) return ok(window.io); const s=document.createElement("script"); s.src="socket.io.js?v=18"; s.onload=()=>ok(window.io); s.onerror=()=>{ _ioAlertes=null; non(new Error("socket.io")); }; document.head.append(s); })); }
const jetonValide=j=>/^[\w.\-]{20,2000}$/.test(j||"");
const ADRESSE_STREAMLABS="https://sockets.streamlabs.com";
function relierStreamlabs(jeton,surEvenement,etat=()=>{},adresse=ADRESSE_STREAMLABS){
  let s=null, fini=false; etat("connexion");
  chargerSocket().then(io=>{ if(fini) return;
    s=io(adresse,{query:{token:jeton},transports:["websocket"],forceNew:true,reconnection:true,reconnectionDelay:2000,reconnectionDelayMax:30000});
    s.on("connect",()=>etat("ok"));
    s.on("event",surEvenement);
    s.on("error",()=>etat("refusee"));
    s.on("connect_error",()=>etat("coupee"));
    s.on("disconnect",r=>{ if(fini) return; if(r==="io server disconnect"){ etat("refusee"); setTimeout(()=>{ if(!fini) s.connect(); },30000); } else etat("coupee"); });
  }).catch(()=>etat("erreur"));
  return ()=>{ fini=true; if(s) s.close(); };
}
function lienAlerte(base,jeton,type,reglages){ const q=new URLSearchParams({a:"alerte",direct:"1",type,...reglages}); return base+"obs.html?"+q+"#jeton="+encodeURIComponent(jeton); }
