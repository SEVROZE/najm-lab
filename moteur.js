/* NAJM Lab · moteur de dessin partagé (NAJM Lab et page OBS) */
"use strict";
/* =====================================================================
   OUTILS
   ===================================================================== */
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const TITRE = '"Big Shoulders Display"', LOGO = 'Michroma', SANS = '"Instrument Sans"';
const C = { noir:"#0A0A0F", nuit:"#09080D", violet:"#1D1930", lavande:"#2A2442", or:"#C9A45C", orClair:"#F2DC8A", orFonce:"#B8892E", creme:"#F3EBD9", blanc:"#E8E4DC" };
const ICONES = {
  creer:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.2 5.4L20 9l-4.4 3.8L17 18.5 12 15.6 7 18.5l1.4-5.7L4 9l5.8-.6z"/></svg>',
  twitch:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="13" rx="2.5"/><path d="M8 21h8M12 17v4"/><path d="m10 8.5 4.5 2-4.5 2z" fill="currentColor"/></svg>',
  mascotte:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5l2 4.2 4.6.6-3.3 3.2.8 4.5L12 12.8 7.9 15l.8-4.5L5.4 7.3l4.6-.6z"/><path d="M8 21c.5-2.5 2-3.8 4-3.8s3.5 1.3 4 3.8"/></svg>',
  evenements:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V4"/><path d="M4 4h12l-2 4 2 4H4"/></svg>',
  kit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="13.5" cy="6.5" r="1.6"/><circle cx="17.5" cy="10.5" r="1.6"/><circle cx="8.5" cy="7.5" r="1.6"/><circle cx="6.5" cy="12.5" r="1.6"/><path d="M12 2a10 10 0 1 0 0 20c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A5.6 5.6 0 0 0 22 9.8C22 5.5 17.5 2 12 2z"/></svg>',
  qr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/></svg>',
  demande:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>',
  image:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>'
};
function toast(msg){ const t=$("#toast"); t.textContent=msg; t.classList.add("on"); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.remove("on"),2200); }
function aujourdhui(){ const d=new Date(); return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}`; }
function slug(s){ return (s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,30); }

const cacheImg = new Map();
function chargerImg(src){
  if(!src) return Promise.resolve(null);
  if(cacheImg.has(src)) return cacheImg.get(src);
  const p = new Promise(res=>{ const i=new Image(); i.decoding="async"; i.onload=()=>res(i); i.onerror=()=>res(null); i.src=src; });
  cacheImg.set(src,p); return p;
}
function estDetouree(img){
  try{ const c=document.createElement("canvas"); c.width=c.height=40; const x=c.getContext("2d"); x.drawImage(img,0,0,40,40);
    const d=x.getImageData(0,0,40,40).data, a=(px,py)=>d[(py*40+px)*4+3];
    return [a(0,0),a(39,0),a(0,20),a(39,20)].filter(v=>v<20).length>=3; }catch(e){ return false; }
}

/* ---------- Dessin : texte, formes ---------- */
/* ---------- Directions artistiques (DA) ---------- */
const C0={...C};
const DAS={
  // DA officielle (Instagram) : noir uni #0A0A0F, tuiles étoile à 8 branches en contour or discret, logo or. Aucun violet.
  noir:   {nom:"Noir & or",   pastille:"radial-gradient(circle at 50% 40%,#1a1712,#09080D)", base:"#09080D", halo:["rgba(9,8,13,0)","rgba(9,8,13,0)"], glow:.07, motif:1, filigrane:.9,
           or:["#F6E7AE","#E2C47A","#C79F4E","#9E7733"], cadre:"rgba(201,164,92,.5)", pilule:"rgba(10,10,15,.85)", fondu:"10,10,15", c:{nuit:"#0A0A0F"}},
  nuit:   {nom:"Nuit violette",  pastille:"radial-gradient(circle at 50% 40%,#2A2442,#09080D)", base:"#09080D", halo:["rgba(42,36,66,.95)","rgba(29,25,48,.7)"], glow:.13, motif:1, filigrane:.85,
           or:["#F6E7AE","#E2C47A","#C79F4E","#9E7733"], cadre:"rgba(201,164,92,.55)", pilule:"rgba(10,10,15,.62)", fondu:"9,8,13", c:{}},
  royal:  {nom:"Violet royal",pastille:"radial-gradient(circle at 50% 40%,#8F5BD0,#1D1930)", base:"#120C22", halo:["rgba(106,62,161,.75)","rgba(58,34,98,.55)"], glow:.16, motif:1, filigrane:.55,
           or:["#F8EBB8","#E8CB80","#CFA552","#A27A35"], cadre:"rgba(242,220,138,.6)", pilule:"rgba(18,12,34,.7)", fondu:"18,12,34", c:{nuit:"#120C22"}},
  creme:  {nom:"Crème premium",pastille:"radial-gradient(circle at 50% 40%,#FFF8EA,#E6D9BE)", base:"#F3EBD9", halo:["rgba(255,250,238,.9)","rgba(243,235,217,.5)"], glow:.2, motif:.55, filigrane:.07,
           or:["#C9A24A","#B8892E","#94691F","#6E4F1C"], cadre:"rgba(150,110,40,.6)", pilule:"rgba(10,10,15,.92)", fondu:"243,235,217", c:{creme:"#0A0A0F", blanc:"#2A2442", nuit:"#F3EBD9"}, pilTexte:"#F3EBD9", ombre:"rgba(80,60,20,.16)"},
  minimal:{nom:"Noir minimal",pastille:"#050507", base:"#050507", halo:["rgba(20,18,28,.9)","rgba(10,10,15,.5)"], glow:.09, motif:0, filigrane:0,
           or:["#F6E7AE","#E2C47A","#C79F4E","#9E7733"], cadre:"rgba(201,164,92,.4)", pilule:"rgba(5,5,7,.8)", fondu:"5,5,7", c:{nuit:"#050507"}}
};
/* DA personnalisée : fond + accent au choix, le reste est déduit (dégradé, textes lisibles, cadre) */
function hexRgb(h){ h=String(h||"").replace("#",""); if(h.length===3) h=h.split("").map(c=>c+c).join(""); const n=parseInt(h,16)||0; return [n>>16&255,n>>8&255,n&255]; }
function rgbHex(r,g,b){ return "#"+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,"0")).join(""); }
function melange(h,vers,k){ const a=hexRgb(h), b=hexRgb(vers); return rgbHex(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k); }
function luminance(h){ const [r,g,b]=hexRgb(h).map(x=>{ x/=255; return x<=.03928? x/12.92 : Math.pow((x+.055)/1.055,2.4); }); return .2126*r+.7152*g+.0722*b; }
function daPerso(fond,acc){
  fond=fond||"#09080D"; acc=acc||"#C9A45C"; const clair=luminance(fond)>.4, [r,g,b]=hexRgb(acc), f=hexRgb(fond).join(",");
  return {nom:"Perso", base:fond, halo:["rgba(0,0,0,0)","rgba(0,0,0,0)"], glow:clair?.12:.09, glowRGB:`${r},${g},${b}`, motif:clair?.55:1, filigrane:clair?.07:.75,
    or:[melange(acc,"#FFFFFF",.55),melange(acc,"#FFFFFF",.22),acc,melange(acc,"#000000",.38)], cadre:`rgba(${r},${g},${b},.55)`,
    pilule: clair? "rgba(10,10,15,.9)" : `rgba(${f},.78)`, pilTexte: clair? "#F3EBD9" : undefined, fondu:f, ombre: clair? "rgba(0,0,0,.15)" : undefined,
    c:{creme: clair? "#0A0A0F" : "#F3EBD9", blanc: clair? "#2A2442" : "#E8E4DC", nuit:fond, or:acc}};
}
/* Effets globaux (Studio) : particules, motif, rayons, reflet, lueur */
const A=()=>hexRgb(DA.or[0]).join(",");
const FX={particules:true,motif:true,rayons:true,reflet:true,lueur:true};
function reglerFX(p){ const off=String(p&&p.fxoff||"").split(","); for(const k in FX) FX[k]=!off.includes(k); }
let DA=DAS.noir;
function appliquerDA(id,fond,acc){ DA= id==='perso'? daPerso(fond,acc) : (DAS[id]||DAS.noir); Object.assign(C,C0,DA.c); }
function degradeOr(ctx, y0, y1){
  const g=ctx.createLinearGradient(0,y0,0,y1), s=DA.or;
  g.addColorStop(0,s[0]); g.addColorStop(.45,s[1]); g.addColorStop(.78,s[2]); g.addColorStop(1,s[3]); return g;
}
/* File d'attente : un seul rendu à la fois (la DA est globale pendant le dessin) */
let fileRendu=Promise.resolve();
function enFile(fn){ const p=fileRendu.then(fn,fn); fileRendu=p.catch(()=>{}); return p; }
function largeur(ctx, s, size, ls){ return ctx.measureText(s).width + (ls ? ls*size*Math.max(0,[...s].length-1) : 0); }
/* Texte avec interlettrage manuel (compatible iPhone), réduction automatique si trop large */
function T(ctx, s, x, y, o={}){
  s = String(s ?? ""); if(!s) return {w:0,size:0};
  let size=o.size||40; const fam=o.fam||TITRE, w=o.w||(fam===TITRE?800:500), ls=o.ls||0;
  ctx.font=`${w} ${size}px ${fam}`; let wid=largeur(ctx,s,size,ls);
  if(o.maxW && wid>o.maxW){ size*=o.maxW/wid; ctx.font=`${w} ${size}px ${fam}`; wid=largeur(ctx,s,size,ls); }
  const align=o.align||"center"; let x0 = align==="center"? x-wid/2 : align==="right"? x-wid : x;
  ctx.save(); ctx.globalAlpha*= (o.alpha??1);
  ctx.fillStyle = o.fill==="or" ? degradeOr(ctx, y-size*.78, y+size*.05) : (o.fill||C.creme);
  if(o.ombre){ ctx.shadowColor=DA.ombre||"rgba(0,0,0,.55)"; ctx.shadowBlur=size*.25; ctx.shadowOffsetY=size*.06; }
  ctx.textAlign="left"; ctx.textBaseline="alphabetic";
  if(o.contour){ ctx.strokeStyle=o.contour; ctx.lineWidth=o.lw||2; }
  if(!ls){ o.contour? ctx.strokeText(s,x0,y) : ctx.fillText(s,x0,y); }
  else { let cx=x0; for(const ch of s){ o.contour? ctx.strokeText(ch,cx,y) : ctx.fillText(ch,cx,y); cx+=ctx.measureText(ch).width+ls*size; } }
  ctx.restore(); return {w:wid,size};
}
/* Ligne en deux couleurs (ex. « MATCH » crème + « DAY » or) */
function T2(ctx, a, b, x, y, o){
  let size=o.size; ctx.font=`800 ${size}px ${TITRE}`;
  const gap=size*.22; let wa=ctx.measureText(a).width, wb=ctx.measureText(b).width, tot=wa+gap+wb;
  if(o.maxW && tot>o.maxW){ size*=o.maxW/tot; ctx.font=`800 ${size}px ${TITRE}`; wa=ctx.measureText(a).width; wb=ctx.measureText(b).width; tot=wa+size*.22+wb; }
  const x0=x-tot/2;
  T(ctx,a,x0,y,{size,align:"left",fill:C.creme,ombre:true}); T(ctx,b,x0+wa+size*.22,y,{size,align:"left",fill:"or",ombre:true});
}
function lignes(ctx, texte, maxW, size, fam, w){
  ctx.font=`${w} ${size}px ${fam}`; const out=[];
  for(const para of String(texte||"").split("\n")){
    let l=""; for(const mot of para.split(/\s+/)){ const t=l?l+" "+mot:mot; if(ctx.measureText(t).width>maxW && l){ out.push(l); l=mot; } else l=t; }
    out.push(l);
  } return out;
}
function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }
function couvrir(ctx,img,x,y,w,h){ const k=Math.max(w/img.width,h/img.height), iw=img.width*k, ih=img.height*k; ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih); }
function contenir(ctx,img,x,y,w,h){ const k=Math.min(w/img.width,h/img.height), iw=img.width*k, ih=img.height*k; ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih); }
function pilule(ctx, texte, x, y, u, o={}){
  const size=(o.size||40)*u, fam=o.fam||TITRE, w=o.w||800, ls=o.ls||0;
  ctx.font=`${w} ${size}px ${fam}`; let tw=largeur(ctx,texte,size,ls); const maxW=o.maxW||Infinity;
  let s=size; if(tw>maxW-80*u){ s=size*(maxW-80*u)/tw; ctx.font=`${w} ${s}px ${fam}`; tw=largeur(ctx,texte,s,ls); }
  const ph=s*1.9, pw=tw+s*1.8; ctx.save();
  rr(ctx,x-pw/2,y-ph/2,pw,ph,ph/2); ctx.fillStyle=o.plein?degradeOr(ctx,y-ph/2,y+ph/2):DA.pilule; ctx.fill();
  if(!o.plein){ ctx.lineWidth=3*u; ctx.strokeStyle=C.or; ctx.shadowColor="rgba(201,164,92,.35)"; ctx.shadowBlur=26*u; ctx.stroke(); }
  ctx.restore();
  T(ctx,texte,x,y+s*.36,{size:s,fam,w,ls,fill:o.plein?C0.noir:(o.fill||DA.pilTexte||C.creme)});
}
function medaillon(ctx,x,y,r,u,{img,logo,texte}){
  ctx.save(); ctx.shadowColor="rgba(0,0,0,.6)"; ctx.shadowBlur=40*u; ctx.shadowOffsetY=14*u;
  ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); const g=ctx.createRadialGradient(x,y-r*.4,r*.1,x,y,r); g.addColorStop(0,"#2A2442"); g.addColorStop(1,"#120F1C"); ctx.fillStyle=g; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.clip();
  if(img) contenir(ctx,img,x-r*.68,y-r*.68,r*1.36,r*1.36);
  else if(logo) contenir(ctx,logo,x-r*.62,y-r*.62,r*1.24,r*1.24);
  else T(ctx,texte,x,y+r*.3,{size:r*.85,fill:C.creme});
  ctx.restore();
  ctx.save(); ctx.lineWidth=5*u; ctx.strokeStyle=degradeOr(ctx,y-r,y+r); ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.stroke();
  ctx.lineWidth=1.5*u; ctx.strokeStyle="rgba(201,164,92,.35)"; ctx.beginPath(); ctx.arc(x,y,r+16*u,0,Math.PI*2); ctx.stroke(); ctx.restore();
}
function initiales(s){ const m=(String(s||"").replace(/[^\p{L}\p{N}\s]/gu,"").trim()||"?").split(/\s+/); return (m.length>1? m[0][0]+m[1][0] : m[0].slice(0,2)).toUpperCase(); }

/* ---------- Fond commun MANSUR ---------- */
let RES = {};
async function chargerRessources(){
  const [or, violet, motif] = await Promise.all([chargerImg("assets/logos/logo-mansur_or.svg"), chargerImg("assets/logos/logo-mansur_violet-corps.svg"), chargerImg("assets/motif.svg")]);
  RES = {or, violet, motif};
}
function tuileMotif(u){
  const t=Math.max(24,Math.round(120*u)); const c=document.createElement("canvas"); c.width=c.height=t;
  if(RES.motif) c.getContext("2d").drawImage(RES.motif,0,0,t,t); return c;
}
function fond(ctx,W,H,u,o={}){
  ctx.fillStyle=DA.base; ctx.fillRect(0,0,W,H);
  let g=ctx.createRadialGradient(W/2,H*.62,0,W/2,H*.62,Math.max(W,H)*.85); g.addColorStop(0,DA.halo[0]); g.addColorStop(.55,DA.halo[1]); g.addColorStop(1,"rgba(0,0,0,0)");
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  if(DA.motif && FX.motif){ ctx.save(); const pat=ctx.createPattern(tuileMotif(u),"repeat"); ctx.fillStyle=pat; let m=DA.motif; while(m>0){ ctx.globalAlpha=Math.min(1,m); ctx.fillRect(0,0,W,H); m-=1; } ctx.restore(); }
  if(RES.violet && o.filigrane!==false && DA.filigrane){ const s=Math.max(W,H)*(W>H?.95:.9); ctx.save(); ctx.globalAlpha=DA.filigrane; ctx.drawImage(RES.violet, W>H? W*.42 : -W*.12, W>H? -H*.05 : H*.38, s, s); ctx.restore(); }
  g=ctx.createRadialGradient(W/2,H*.42,0,W/2,H*.42,Math.max(W,H)*.55); const gr=DA.glowRGB||"201,164,92"; g.addColorStop(0,`rgba(${gr},${DA.glow})`); g.addColorStop(.5,`rgba(${gr},${DA.glow*.3})`); g.addColorStop(1,`rgba(${gr},0)`);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
}
function cadre(ctx,W,H,u,o={}){
  ctx.save(); ctx.strokeStyle=DA.cadre; ctx.lineWidth=2*u; ctx.strokeRect(34*u,34*u,W-68*u,H-68*u); ctx.restore();
  const m=70*u, y=64*u, ls=56*u;
  if(RES.or){ ctx.save(); ctx.shadowColor="rgba(0,0,0,.5)"; ctx.shadowBlur=14*u; ctx.drawImage(RES.or,m,y,ls,ls); ctx.restore(); }
  T(ctx,"MANSUR ESPORT",m+ls+16*u,y+ls/2+8*u,{size:21*u,fam:LOGO,w:400,ls:.12,align:"left"});
  if(o.droite) T(ctx,o.droite.toUpperCase(),W-m,y+ls/2+6*u,{size:16*u,fam:SANS,w:600,ls:.3,fill:C.or,align:"right",maxW:W*.42});
  if(o.pied!==false) T(ctx,"PROGRESS · HAVE FUN · WIN",W/2,H-58*u,{size:16*u,fam:SANS,w:500,ls:.42,fill:C.blanc,alpha:.72});
}
function fondu(ctx,W,H,y0){ const g=ctx.createLinearGradient(0,y0,0,H), f=DA.fondu; g.addColorStop(0,`rgba(${f},0)`); g.addColorStop(.45,`rgba(${f},.86)`); g.addColorStop(1,`rgb(${f})`); ctx.fillStyle=g; ctx.fillRect(0,y0,W,H-y0); }


/* Étoile à 8 branches (l'étoile du logo) : deux carrés croisés, arrondis */
function cheminEtoile(ctx,x,y,r,rot=0){
  ctx.beginPath();
  for(let i=0;i<16;i++){ const a=rot+i*Math.PI/8-Math.PI/2, rr_=i%2? r*.74 : r; const px=x+Math.cos(a)*rr_, py=y+Math.sin(a)*rr_; i? ctx.lineTo(px,py) : ctx.moveTo(px,py); }
  ctx.closePath();
}
function etoile(ctx,x,y,r,o={}){
  ctx.save(); ctx.shadowColor=o.lueur||"rgba(242,220,138,.45)"; ctx.shadowBlur=r*.6;
  cheminEtoile(ctx,x,y,r,o.rot||0); ctx.fillStyle=o.fill||degradeOr(ctx,y-r,y+r); ctx.fill(); ctx.restore();
  if(o.trou!==false){ ctx.save(); ctx.beginPath(); ctx.arc(x,y,r*.3,0,Math.PI*2); ctx.fillStyle=o.trouFill||"#0A0A0F"; ctx.fill(); ctx.restore(); }
}

/* =====================================================================
   MASCOTTES (3 pistes : A Najm, B le Gardien, C le Faucon)
   Dessinées en vectoriel dans un repère 400 × 440, poses et animations paramétrées.
   ===================================================================== */
const MK="#15100A";
const ORM=(ctx,y0,y1)=>{ const g=ctx.createLinearGradient(0,y0,0,y1); g.addColorStop(0,"#FBEFC0"); g.addColorStop(.45,"#E6C778"); g.addColorStop(1,"#A97F34"); return g; };
const degCouleur=(ctx,y0,y1,c)=>lin(ctx,y0,y1,melange(c,"#FFFFFF",.38),melange(c,"#000000",.32));
const lin=(ctx,y0,y1,a,b)=>{ const g=ctx.createLinearGradient(0,y0,0,y1); g.addColorStop(0,a); g.addColorStop(1,b); return g; };
function trait(ctx,d,lw=6,col=MK){ ctx.lineWidth=lw; ctx.strokeStyle=col; ctx.lineJoin="round"; ctx.lineCap="round"; ctx.stroke(typeof d==="string"? new Path2D(d) : d); }
function remplir(ctx,d,fill,lw=6){ const p=typeof d==="string"? new Path2D(d) : d; ctx.fillStyle=fill; ctx.fill(p); if(lw) trait(ctx,p,lw); }
function bras(ctx,x,y,ang,len,w,fill,main,rm){ ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
  rr(ctx,-w/2,-w/2,w,len+w/2,w/2); ctx.fillStyle=fill; ctx.fill();
  ctx.lineWidth=5; ctx.strokeStyle=MK; ctx.stroke();
  ctx.beginPath(); ctx.arc(0,len,rm,0,Math.PI*2); ctx.fillStyle=main; ctx.fill(); ctx.lineWidth=5; ctx.stroke(); ctx.restore(); }
function aile(ctx,x,y,ang,cote){ ctx.save(); ctx.translate(x,y); ctx.rotate(ang); ctx.scale(cote,1);
  const p=new Path2D("M-16 -4 Q-40 70 -12 156 L-2 134 L6 160 L12 128 L22 146 Q30 70 18 -6 Z");
  remplir(ctx,p,aile.couleur? degCouleur(ctx,0,160,aile.couleur) : lin(ctx,0,160,"#C99A48","#7A5222"),5); trait(ctx,"M-4 40 Q-10 90 -4 130 M8 36 Q10 86 10 120",3,"rgba(21,16,10,.55)"); ctx.restore(); }
// ---------- visages
function yeuxStd(ctx,P,e1,e2,ey,{fondFonce=false}={}){
  const k=fondFonce? "#F2DC8A" : MK, y=P.yeux;
  const ouvert=(x)=>{ ctx.beginPath(); ctx.ellipse(x,ey,17,y==="rage"?18:y==="triste"?20:25,0,0,Math.PI*2); ctx.fillStyle=MK; ctx.fill(); ctx.beginPath(); ctx.arc(x+6,ey-(y==="rage"?6:10),6,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill(); };
  const arc=(x)=>{ ctx.beginPath(); ctx.arc(x,ey+8,16,Math.PI*1.15,Math.PI*1.85); ctx.lineWidth=7; ctx.strokeStyle=MK; ctx.lineCap="round"; ctx.stroke(); };
  const ferme=(x)=>{ ctx.beginPath(); ctx.moveTo(x-15,ey); ctx.lineTo(x+15,ey); ctx.lineWidth=7; ctx.strokeStyle=MK; ctx.lineCap="round"; ctx.stroke(); };
  const star=(x)=>{ cheminEtoile(ctx,x,ey,23); ctx.fillStyle=MK; ctx.fill(); ctx.beginPath(); ctx.arc(x+5,ey-6,5,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill(); };
  [[e1,0],[e2,1]].forEach(([x,i])=>{ if(y==="joie") arc(x); else if(y==="ferme") ferme(x); else if(y==="clin"&&i===1) arc(x); else if(y==="etoile") star(x); else ouvert(x+(y==="triste"?0:0)); });
  if(y==="rage"){ trait(ctx,`M${e1-22} ${ey-34} L${e1+16} ${ey-18} M${e2+22} ${ey-34} L${e2-16} ${ey-18}`,8); }
  if(y==="triste"){ trait(ctx,`M${e1-20} ${ey-22} L${e1+14} ${ey-34} M${e2+20} ${ey-22} L${e2-14} ${ey-34}`,7); }
}
function boucheStd(ctx,P,cx,my){
  const b=P.bouche;
  if(b==="ouverte"){ const p=new Path2D(`M${cx-32} ${my-4} Q${cx} ${my+52} ${cx+32} ${my-4} Z`); ctx.fillStyle=MK; ctx.fill(p); ctx.save(); ctx.clip(p); ctx.beginPath(); ctx.ellipse(cx,my+32,16,12,0,0,Math.PI*2); ctx.fillStyle="#B5474A"; ctx.fill(); ctx.restore(); trait(ctx,p,6); }
  else if(b==="colere") trait(ctx,`M${cx-24} ${my+18} Q${cx} ${my+2} ${cx+24} ${my+18}`,7);
  else if(b==="triste") trait(ctx,`M${cx-22} ${my+16} Q${cx} ${my+2} ${cx+22} ${my+16}`,6);
  else trait(ctx,`M${cx-28} ${my} Q${cx} ${my+28} ${cx+28} ${my}`,7);
}
// ---------- les 3 mascottes
const MASCOTTES=[
 { id:"najm", lettre:"A", nom:"Najm", titre:"Najm, l'étoile vivante", d:"L'étoile du logo prend vie, avec une cape noire et or.",
   yeux:[[168,205],[232,205]], tete:[200,215], cadre:[48,60,304,304], haut:62, larg:300, epauleD:[316,236,80], epauleG:[84,236,80],
   dessiner(ctx,P){
     remplir(ctx,"M120 150 Q60 300 95 395 Q200 360 305 395 Q340 300 280 150 Z","#141119");
     remplir(ctx,"M132 170 Q84 300 108 382 Q200 352 292 382 Q318 300 268 170 Z",P.accent||"#3A2D5C",0);
     trait(ctx,"M95 395 Q200 360 305 395",4,"#C9A45C");
     [[150],[216]].forEach(([x])=>{ ctx.beginPath(); rr(ctx,x,330,34,70,17); ctx.fillStyle=P.corps? degCouleur(ctx,330,400,P.corps) : ORM(ctx,330,400); ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle=MK; ctx.stroke(); });
     const cB=P.corps? degCouleur(ctx,200,330,P.corps) : ORM(ctx,200,320);
     bras(ctx,84,236,P.bg,80,26,cB,cB,18);
     bras(ctx,316,236,P.bd,80,26,cB,cB,18);
     cheminEtoile(ctx,200,215,150); ctx.fillStyle= P.teinte==="rage"? lin(ctx,65,365,"#F6B48C","#B4452E") : P.corps? degCouleur(ctx,65,365,P.corps) : ORM(ctx,65,365); ctx.fill(); ctx.lineWidth=7; ctx.strokeStyle=MK; ctx.lineJoin="round"; ctx.stroke();
     cheminEtoile(ctx,200,215,118); ctx.lineWidth=3; ctx.strokeStyle="rgba(255,246,210,.55)"; ctx.stroke();
     if(P.yeux!=="rage"){ [[140],[260]].forEach(([x])=>{ ctx.beginPath(); ctx.ellipse(x,242,14,8,0,0,Math.PI*2); ctx.fillStyle="rgba(232,144,122,.55)"; ctx.fill(); }); }
     yeuxStd(ctx,P,168,232,205); boucheStd(ctx,P,200,250);
   }},
 { id:"gardien", lettre:"B", nom:"Le Gardien", titre:"Le Gardien", d:"Petit chevalier au casque noir et or, étoile au front, cape violette.",
   yeux:[[162,200],[238,200]], larmes:[[162,236],[238,236]], tete:[200,165], cadre:[70,26,260,260], haut:40, larg:236, epauleD:[254,272,72], epauleG:[146,272,72],
   dessiner(ctx,P){
     remplir(ctx,"M118 250 Q80 360 110 400 L290 400 Q320 360 282 250 Z",P.accent||"#3A2D5C");
     [[150],[210]].forEach(([x])=>{ ctx.beginPath(); rr(ctx,x,378,40,32,10); ctx.fillStyle="#1A1722"; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle=MK; ctx.stroke(); });
     bras(ctx,146,272,P.bg,72,30,"#24202E",ORM(ctx,320,370),20);
     bras(ctx,254,272,P.bd,72,30,"#24202E",ORM(ctx,320,370),20);
     remplir(ctx,"M140 250 L260 250 L272 384 Q200 402 128 384 Z",P.corps? degCouleur(ctx,250,400,P.corps) : lin(ctx,250,400,"#2E2A3A","#100E16"));
     trait(ctx,"M134 352 L266 352",6,"#C9A45C");
     etoile(ctx,200,306,32,{lueur:"rgba(242,220,138,.35)"});
     ctx.beginPath(); ctx.arc(200,165,118,0,Math.PI*2); ctx.fillStyle= P.teinte==="rage"? lin(ctx,47,283,"#4A2020","#160A0A") : P.corps? degCouleur(ctx,47,283,P.corps) : lin(ctx,47,283,"#2E2A3A","#0F0D15"); ctx.fill(); ctx.lineWidth=7; ctx.strokeStyle=MK; ctx.stroke();
     trait(ctx,"M88 150 Q200 108 312 150",14,"#C9A45C");
     trait(ctx,"M200 44 Q222 6 260 16",10,P.accent||"#6A3EA1");
     etoile(ctx,200,76,38);
     ctx.beginPath(); rr(ctx,112,168,176,64,32); ctx.fillStyle="#06050A"; ctx.fill(); ctx.lineWidth=6; ctx.strokeStyle=MK; ctx.stroke();
     const g= P.teinte==="rage"? "#FF6A4D" : "#F2DC8A", y=P.yeux, ey=200;
     ctx.save(); ctx.shadowColor=g; ctx.shadowBlur=18; ctx.fillStyle=g; ctx.strokeStyle=g; ctx.lineCap="round";
     [[162,0],[238,1]].forEach(([x,i])=>{ ctx.lineWidth=9;
       if(y==="joie"||(y==="clin"&&i===1)){ ctx.beginPath(); ctx.arc(x,ey+8,14,Math.PI*1.15,Math.PI*1.85); ctx.stroke(); }
       else if(y==="ferme"){ ctx.beginPath(); ctx.moveTo(x-14,ey); ctx.lineTo(x+14,ey); ctx.stroke(); }
       else if(y==="etoile"){ cheminEtoile(ctx,x,ey,17); ctx.fill(); }
       else if(y==="rage"){ ctx.beginPath(); ctx.moveTo(x+(i?14:-14),ey-12); ctx.lineTo(x+(i?-14:14),ey+6); ctx.lineWidth=11; ctx.stroke(); }
       else if(y==="triste"){ ctx.beginPath(); ctx.moveTo(x+(i?14:-14),ey+8); ctx.lineTo(x+(i?-14:14),ey-6); ctx.lineWidth=9; ctx.stroke(); }
       else { ctx.beginPath(); ctx.ellipse(x,ey,15,11,0,0,Math.PI*2); ctx.fill(); } });
     ctx.restore();
     if(P.bouche==="ouverte"){ ctx.beginPath(); ctx.ellipse(200,252,22,8,0,0,Math.PI*2); ctx.fillStyle="#06050A"; ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle="#C9A45C"; ctx.stroke(); }
   }},
 { id:"faucon", lettre:"C", nom:"Le Faucon", titre:"Le Faucon", d:"Faucon pèlerin doré, rapace de la victoire, ruban violet et médaille étoile.",
   yeux:[[164,140],[236,140]], tete:[200,130], cadre:[92,30,216,216], haut:44, larg:178, epauleD:[268,238,110], epauleG:[132,238,110],
   dessiner(ctx,P){
     remplir(ctx,"M168 372 L200 432 L232 372 Z","#2A221A",5);
     [[180],[220]].forEach(([x])=>{ trait(ctx,`M${x} 380 L${x} 404 M${x} 404 L${x-12} 414 M${x} 404 L${x} 416 M${x} 404 L${x+12} 414`,7,"#E8B84A"); });
     aile.couleur=P.corps; aile(ctx,132,238,P.bg,1); aile(ctx,268,238,P.bd,-1); aile.couleur=null;
     remplir(ctx,"M200 168 C278 168 290 300 262 362 Q200 404 138 362 C110 300 122 168 200 168 Z",P.corps? degCouleur(ctx,168,400,P.corps) : lin(ctx,168,400,"#C99A48","#8E6328"),7);
     remplir(ctx,"M200 236 C244 236 254 318 240 350 Q200 374 160 350 C146 318 156 236 200 236 Z","#F3EBD9",4);
     trait(ctx,"M176 282 q8 7 16 0 M208 282 q8 7 16 0 M168 310 q8 7 16 0 M192 312 q8 7 16 0 M216 310 q8 7 16 0 M184 338 q8 7 16 0 M206 338 q8 7 16 0",3.5,"#6B4A22");
     remplir(ctx,"M156 222 Q200 244 244 222 L238 244 Q200 262 162 244 Z",P.accent||"#6A3EA1",4);
     etoile(ctx,200,262,24,{lueur:"rgba(242,220,138,.4)"});
     remplir(ctx,"M200 44 C270 44 294 100 288 150 C282 198 246 216 200 216 C154 216 118 198 112 150 C106 100 130 44 200 44 Z", P.teinte==="rage"? "#3A1A14" : "#2A221A",7);
     remplir(ctx,"M128 152 C140 122 170 114 200 120 C230 114 260 122 272 152 C276 192 240 214 200 214 C160 214 124 192 128 152 Z","#F3EBD9",0);
     remplir(ctx,"M146 150 C136 172 142 198 160 208 C168 188 168 166 166 150 Z","#2A221A",0);
     remplir(ctx,"M254 150 C264 172 258 198 240 208 C232 188 232 166 234 150 Z","#2A221A",0);
     const y=P.yeux, ey=140;
     [[164,0],[236,1]].forEach(([x,i])=>{
       if(y==="joie"||(y==="clin"&&i===1)){ ctx.beginPath(); ctx.arc(x,ey+8,15,Math.PI*1.15,Math.PI*1.85); ctx.lineWidth=7; ctx.strokeStyle="#F2C94C"; ctx.lineCap="round"; ctx.stroke(); return; }
       if(y==="ferme"){ trait(ctx,`M${x-14} ${ey} L${x+14} ${ey}`,7,"#F2C94C"); return; }
       ctx.beginPath(); ctx.arc(x,ey,21,0,Math.PI*2); ctx.fillStyle= P.teinte==="rage"? "#F07A4A" : "#F2C94C"; ctx.fill(); ctx.lineWidth=4; ctx.strokeStyle=MK; ctx.stroke();
       if(y==="etoile"){ cheminEtoile(ctx,x,ey,15); ctx.fillStyle=MK; ctx.fill(); }
       else { const dy= y==="triste"? 4 : 0, r= y==="rage"? 9 : 12; ctx.beginPath(); ctx.arc(x+(i?-2:2),ey+dy,r,0,Math.PI*2); ctx.fillStyle=MK; ctx.fill(); ctx.beginPath(); ctx.arc(x+(i?-2:2)+4,ey+dy-4,3.5,0,Math.PI*2); ctx.fillStyle="#fff"; ctx.fill(); }
     });
     const br = y==="rage"? [[138,110],[190,132]] : y==="triste"? [[140,128],[186,112]] : y==="joie"||y==="etoile"? [[142,112],[186,114]] : [[140,114],[188,124]];
     trait(ctx,`M${br[0][0]} ${br[0][1]} L${br[1][0]} ${br[1][1]} M${400-br[0][0]} ${br[0][1]} L${400-br[1][0]} ${br[1][1]}`,10,"#120E09");
     remplir(ctx,"M184 152 Q200 144 216 152 L214 164 Q200 160 186 164 Z","#F2C94C",4);
     if(P.bouche==="ouverte"){ remplir(ctx,"M190 174 Q200 196 210 174 Z","#B5474A",3); }
     remplir(ctx,"M188 162 Q200 156 212 162 Q215 184 200 202 Q195 188 190 180 Q186 172 188 162 Z","#3A3530",4);
   }}
];
const POSES={
  neutre:{nom:"Neutre",bg:.35,bd:-.35,yeux:"ouverts",bouche:"sourire"},
  salut:{nom:"Salut",bg:.35,bd:-2.6,yeux:"ouverts",bouche:"sourire"},
  victoire:{nom:"Victoire",bg:2.55,bd:-2.55,yeux:"joie",bouche:"ouverte",extra:"confetti"},
  gg:{nom:"GG",bg:.35,bd:-1.75,yeux:"clin",bouche:"sourire",extra:"gg"},
  hype:{nom:"Hype",bg:2.2,bd:-2.2,yeux:"etoile",bouche:"ouverte",extra:"etincelles"},
  rage:{nom:"Rage",bg:.95,bd:-.95,yeux:"rage",bouche:"colere",teinte:"rage",extra:"vapeur"},
  triste:{nom:"Triste",bg:.1,bd:-.1,yeux:"triste",bouche:"triste",extra:"larme"}
};
const EMOJIS_M=[["gg","GG"],["hype","HYPE"],["rage","RAGE"],["triste","SAD"],["victoire","WIN"],["salut","HI"]];
function extrasMascotte(ctx,m,P,t){
  const [tx,ty]=m.tete;
  if(P.extra==="gg"){ ctx.save(); ctx.translate(300,40); ctx.rotate(.12); remplir(ctx,"M0 0 h96 a14 14 0 0 1 14 14 v40 a14 14 0 0 1 -14 14 h-56 l-22 20 l4 -20 h-22 a14 14 0 0 1 -14 -14 v-40 a14 14 0 0 1 14 -14 Z",ORM(ctx,0,70),5);
    ctx.fillStyle=MK; ctx.font=`900 46px ${TITRE}`; ctx.textAlign="center"; ctx.fillText("GG",48,52); ctx.textAlign="left"; ctx.restore(); }
  if(P.extra==="confetti"){ for(let i=0;i<26;i++){ const x=alea(i)*400, y=((alea(i+5)*460+t*170)%480)-30, r=alea(i+2)*6+t*(2+alea(i)*3);
      ctx.save(); ctx.translate(x,y); ctx.rotate(r); ctx.fillStyle=["#F2DC8A","#C9A45C","#6A3EA1","#F3EBD9"][i%4]; ctx.fillRect(-5,-9,10,18); ctx.restore(); } }
  if(P.extra==="etincelles"){ [[70,90],[335,120],[60,250],[345,290],[110,30],[290,20]].forEach(([x,y],i)=>{ const s=(10+8*Math.abs(Math.sin(t*4+i)));
      ctx.save(); ctx.translate(x,y); ctx.beginPath(); for(let k=0;k<8;k++){ const a=k*Math.PI/4, rr_=k%2? s*.28 : s; k? ctx.lineTo(Math.cos(a)*rr_,Math.sin(a)*rr_) : ctx.moveTo(rr_,0); } ctx.closePath(); ctx.fillStyle="#F2DC8A"; ctx.shadowColor="#F2DC8A"; ctx.shadowBlur=12; ctx.fill(); ctx.restore(); }); }
  if(P.extra==="vapeur"){ [[-1],[1]].forEach(([c],i)=>{ const up=(t*40+i*20)%50; ctx.save(); ctx.globalAlpha=1-up/60; const x=tx+c*125, y=78-up*.6;
      remplir(ctx,`M${x-26} ${y} a16 16 0 0 1 16 -18 a18 18 0 0 1 32 4 a14 14 0 0 1 4 26 h-40 a14 14 0 0 1 -12 -12 Z`,"#E8E4DC",4); ctx.restore(); }); }
  if(P.extra==="larme"){ const [x,y]=(m.larmes||m.yeux)[0]; const dy=(t*30)%26; remplir(ctx,`M${x} ${y+18+dy} q-10 16 0 22 q10 -6 0 -22 Z`,"#8EC9F0",3); }
}
function accessoire(ctx,m,P){
  const a=P.acc; if(!a||a==="aucun") return; const [[x1,ey],[x2]]=m.yeux, cx=200, h=m.haut, w=m.larg;
  if(a==="couronne"){ const y=h-8, L=120; const p=new Path2D(`M${cx-L/2} ${y} L${cx-L/2-6} ${y-58} L${cx-L/4} ${y-26} L${cx} ${y-70} L${cx+L/4} ${y-26} L${cx+L/2+6} ${y-58} L${cx+L/2} ${y} Z`);
    remplir(ctx,p,ORM(ctx,y-70,y),5); [[cx,y-70],[cx-L/2-6,y-58],[cx+L/2+6,y-58]].forEach(([x,yy])=>{ ctx.beginPath(); ctx.arc(x,yy,7,0,Math.PI*2); ctx.fillStyle="#6A3EA1"; ctx.fill(); ctx.lineWidth=3; ctx.strokeStyle=MK; ctx.stroke(); }); }
  if(a==="lunettes"){ [x1,x2].forEach(x=>{ ctx.save(); rr(ctx,x-30,ey-20,60,40,14); ctx.fillStyle="#0A0A0F"; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle="#C9A45C"; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x-18,ey-8); ctx.lineTo(x-4,ey-14); ctx.lineWidth=4; ctx.strokeStyle="rgba(255,255,255,.55)"; ctx.stroke(); ctx.restore(); });
    trait(ctx,`M${x1+30} ${ey-6} Q${cx} ${ey-16} ${x2-30} ${ey-6}`,5,"#C9A45C"); }
  if(a==="casque"){ const r=w/2+10; trait(ctx,`M${cx-r} ${ey} C${cx-r} ${h-40} ${cx+r} ${h-40} ${cx+r} ${ey}`,14,"#1A1722"); trait(ctx,`M${cx-r} ${ey} C${cx-r} ${h-40} ${cx+r} ${h-40} ${cx+r} ${ey}`,5,"#C9A45C");
    [cx-r,cx+r].forEach(x=>{ ctx.save(); rr(ctx,x-22,ey-34,44,68,18); ctx.fillStyle="#1A1722"; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle=MK; ctx.stroke(); ctx.restore(); etoile(ctx,x,ey,12,{trou:false,lueur:"rgba(0,0,0,0)"}); });
    trait(ctx,`M${cx+r} ${ey+20} Q${cx+r-10} ${ey+70} ${cx+40} ${ey+66}`,5,"#1A1722"); ctx.beginPath(); ctx.arc(cx+38,ey+66,8,0,Math.PI*2); ctx.fillStyle="#1A1722"; ctx.fill(); }
  if(a==="bandeau"){ const y=ey-46; ctx.save(); rr(ctx,cx-w/2+6,y-14,w-12,28,12); ctx.fillStyle=P.accent||"#6A3EA1"; ctx.fill(); ctx.lineWidth=5; ctx.strokeStyle=MK; ctx.stroke(); ctx.restore();
    remplir(ctx,`M${cx+w/2-16} ${y} l40 18 l-8 -24 Z M${cx+w/2-16} ${y+4} l34 34 l0 -24 Z`,P.accent||"#6A3EA1",4); etoile(ctx,cx,y,12,{trou:false,lueur:"rgba(0,0,0,0)"}); }
  if(a==="trophee"){ const x=345, y=250; remplir(ctx,`M${x-26} ${y-40} h52 v20 q0 30 -26 34 q-26 -4 -26 -34 Z`,ORM(ctx,y-40,y+14),5); trait(ctx,`M${x-26} ${y-30} q-16 0 -14 14 q2 10 14 12 M${x+26} ${y-30} q16 0 14 14 q-2 10 -14 12`,5,"#C9A45C");
    remplir(ctx,`M${x-6} ${y+14} h12 v14 h12 v10 h-36 v-10 h12 Z`,ORM(ctx,y+14,y+40),4); }
}
function dessinerMascotte(ctx,m,P,t=0){
  const saut=P.saut||0;
  ctx.save(); ctx.globalAlpha=.35*(1-Math.min(saut,60)/120); ctx.beginPath(); ctx.ellipse(200,420,96*(1-saut/300),12,0,0,Math.PI*2); ctx.fillStyle="#000"; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(0,-saut+(P.respire||0)); m.dessiner(ctx,P); accessoire(ctx,m,P); extrasMascotte(ctx,m,P,t); ctx.restore();
}
/* Animations : repos (respiration + clignement), salut, célébration */
const ANIMS_M={
  repos:{nom:"Repos",dur:3,pose:t=>({...POSES.neutre, respire:Math.sin(t*Math.PI*2/1.5)*4, bg:.35+Math.sin(t*2.1)*.06, bd:-.35-Math.sin(t*2.1)*.06, yeux:(t%3)>2.75?"ferme":"ouverts"})},
  salut:{nom:"Salut",dur:2.4,pose:t=>({...POSES.salut, bd:-2.6+Math.sin(t*11)*.38, respire:Math.sin(t*4)*2})},
  fete:{nom:"Célébration",dur:2.4,pose:t=>{ const s=Math.abs(Math.sin(t*Math.PI/0.6)); return {...POSES.victoire, saut:s*46, bg:2.55+Math.sin(t*10)*.15, bd:-2.55-Math.sin(t*10)*.15}; }}
};
function rendreMascotte(cv,m,P,t,{taille,cadre}={}){
  const ctx=cv.getContext("2d"); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height);
  if(cadre){ const [x,y,w,h]=m.cadre, k=cv.width/w; ctx.setTransform(k,0,0,k,-x*k,-y*k); }
  else { const k=Math.min(cv.width/400,cv.height/440); ctx.setTransform(k,0,0,k,(cv.width-400*k)/2,(cv.height-440*k)/2); }
  dessinerMascotte(ctx,m,P,t);
}

/* =====================================================================
   TWITCH : BRUITAGES (synthèse maison, aucun son extérieur)
   Normalisés : RMS visé ≈ -14 dBFS, crête limitée à -1 dBFS.
   ===================================================================== */
const MID=m=>440*Math.pow(2,(m-69)/12);
function noteS(ac,dest,type,f,t0,len,g,att=.005,f1){
  const o=ac.createOscillator(), e=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t0); if(f1) o.frequency.exponentialRampToValueAtTime(f1,t0+len*.8);
  e.gain.setValueAtTime(0,t0); e.gain.linearRampToValueAtTime(g,t0+att); e.gain.exponentialRampToValueAtTime(.0001,t0+len);
  o.connect(e); e.connect(dest); o.start(t0); o.stop(t0+len+.05);
}
function bruitS(ac,dest,t0,len,{type="bandpass",f0=1000,f1,q=1,g=.5,att=.005}={}){
  const n=ac.createBuffer(1,Math.ceil(ac.sampleRate*(len+.05)),ac.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  const s=ac.createBufferSource(); s.buffer=n; const f=ac.createBiquadFilter(); f.type=type; f.Q.value=q; f.frequency.setValueAtTime(f0,t0); if(f1) f.frequency.exponentialRampToValueAtTime(f1,t0+len*.9);
  const e=ac.createGain(); e.gain.setValueAtTime(0,t0); e.gain.linearRampToValueAtTime(g,t0+att); e.gain.exponentialRampToValueAtTime(.0001,t0+len);
  s.connect(f); f.connect(e); e.connect(dest); s.start(t0); s.stop(t0+len+.05);
}
function kickS(ac,dest,t0,g=1){ const o=ac.createOscillator(), e=ac.createGain(); o.type="sine"; o.frequency.setValueAtTime(150,t0); o.frequency.exponentialRampToValueAtTime(42,t0+.3);
  e.gain.setValueAtTime(g,t0); e.gain.exponentialRampToValueAtTime(.0001,t0+.5); o.connect(e); e.connect(dest); o.start(t0); o.stop(t0+.55); }
function echoS(ac,dest,time=.16,fb=.32,mix=.35){ const i=ac.createGain(), d=ac.createDelay(1), f=ac.createGain(), m=ac.createGain(); d.delayTime.value=time; f.gain.value=fb; m.gain.value=mix;
  i.connect(dest); i.connect(d); d.connect(f); f.connect(d); d.connect(m); m.connect(dest); return i; }
function passeBas(ac,dest,fc){ const f=ac.createBiquadFilter(); f.type="lowpass"; f.frequency.value=fc; f.connect(dest); return f; }
const arpS=(ac,d,type,ms,t0,pas,len,g)=>ms.forEach((m,i)=>noteS(ac,d,type,MID(m),t0+i*pas,len,g));
const accS=(ac,d,type,ms,t0,len,g,att)=>ms.forEach(m=>noteS(ac,d,type,MID(m),t0,len,g,att));
const SONS=[
 // ---------- Alertes
 {id:"follow-sobre",cat:"Alertes",nom:"Follow",v:"Sobre",dur:1.1,f(ac,m){ const e=echoS(ac,m); noteS(ac,e,"sine",MID(84),0,.8,.5); noteS(ac,e,"sine",MID(91),.12,.9,.4); }},
 {id:"follow-epique",cat:"Alertes",nom:"Follow",v:"Épique",dur:1.8,f(ac,m){ const e=echoS(ac,m,.18,.35); arpS(ac,e,"triangle",[72,76,79,84],0,.08,1,.35); noteS(ac,m,"sine",MID(48),0,1.5,.4,.2); noteS(ac,e,"sine",MID(108),.34,.8,.05); }},
 {id:"follow-fun",cat:"Alertes",nom:"Follow",v:"Fun",dur:.7,f(ac,m){ noteS(ac,m,"sine",300,0,.35,.6,.005,900); noteS(ac,m,"triangle",MID(88),.3,.35,.35); }},
 {id:"sub-sobre",cat:"Alertes",nom:"Abonnement",v:"Sobre",dur:1.3,f(ac,m){ const e=echoS(ac,m); accS(ac,e,"triangle",[76,80,83],0,1.1,.25); noteS(ac,e,"sine",MID(88),.05,.9,.12); }},
 {id:"sub-epique",cat:"Alertes",nom:"Abonnement",v:"Épique",dur:2,f(ac,m){ const lp=passeBas(ac,m,2400); accS(ac,lp,"sawtooth",[67,72,76],0,.26,.12,.01); accS(ac,lp,"sawtooth",[72,76,79,84],.28,1.5,.11,.02); noteS(ac,m,"sine",MID(48),.28,1.4,.4); kickS(ac,m,.28,.7); }},
 {id:"sub-fun",cat:"Alertes",nom:"Abonnement",v:"Fun",dur:.9,f(ac,m){ arpS(ac,m,"square",[79,83,86,91,95],0,.06,.18,.13); }},
 {id:"resub-sobre",cat:"Alertes",nom:"Réabonnement",v:"Sobre",dur:1.2,f(ac,m){ const e=echoS(ac,m,.2,.3); noteS(ac,e,"triangle",MID(79),0,.9,.35); noteS(ac,e,"triangle",MID(86),.16,1,.32); }},
 {id:"resub-epique",cat:"Alertes",nom:"Réabonnement",v:"Épique",dur:2,f(ac,m){ const e=echoS(ac,m,.18,.4); arpS(ac,e,"triangle",[67,71,74,79,83,86],0,.07,1.1,.28); accS(ac,m,"sine",[43,55],0,1.8,.25,.1); for(let i=0;i<8;i++) noteS(ac,e,"sine",MID(96+((i*5)%12)),.5+i*.08,.4,.04); }},
 {id:"resub-fun",cat:"Alertes",nom:"Réabonnement",v:"Fun",dur:.9,f(ac,m){ [0,.18].forEach((t,i)=>noteS(ac,m,"square",MID(76+i*7),t,.22,.18,.005,MID(79+i*7))); noteS(ac,m,"sine",MID(96),.4,.4,.15); }},
 {id:"don-sobre",cat:"Alertes",nom:"Don / Bits",v:"Sobre",dur:1.4,f(ac,m){ const e=echoS(ac,m); noteS(ac,e,"sine",MID(88),0,1,.4); noteS(ac,e,"sine",MID(84),.28,1.1,.4); noteS(ac,e,"sine",MID(100),0,.5,.06); }},
 {id:"don-epique",cat:"Alertes",nom:"Don / Bits",v:"Épique",dur:2.2,f(ac,m){ const e=echoS(ac,m,.12,.45); for(let i=0;i<18;i++) noteS(ac,e,"sine",MID(84+((i*7)%24)),i*.06,.5,.08); accS(ac,m,"triangle",[60,64,67,72],.9,1.2,.16,.02); }},
 {id:"don-fun",cat:"Alertes",nom:"Don / Bits",v:"Fun",dur:1,f(ac,m){ bruitS(ac,m,0,.05,{type:"highpass",f0:3000,g:.6}); bruitS(ac,m,.07,.05,{type:"highpass",f0:3000,g:.5}); noteS(ac,m,"sine",MID(93),.14,.7,.45); noteS(ac,m,"sine",MID(105),.14,.4,.12); }},
 {id:"raid-sobre",cat:"Alertes",nom:"Raid",v:"Sobre",dur:3.2,f(ac,m){ [[110,1,3],[110*2.76,.45,1.8],[110*5.4,.25,1.1],[110*8.93,.12,.6]].forEach(([f,g,l])=>noteS(ac,m,"sine",f,0,l,g*.5,.004)); }},
 {id:"raid-epique",cat:"Alertes",nom:"Raid",v:"Épique",dur:2.6,f(ac,m){ [0,.25,.5,.62,.75].forEach(t=>kickS(ac,m,t,.9)); const lp=passeBas(ac,m,1800); accS(ac,lp,"sawtooth",[50,57,62,65],1,1.5,.13,.05); bruitS(ac,m,1,.9,{type:"lowpass",f0:800,g:.25}); }},
 {id:"raid-fun",cat:"Alertes",nom:"Raid",v:"Fun",dur:1.6,f(ac,m){ const lp=passeBas(ac,m,3000); [0,.4,.8].forEach(t=>noteS(ac,lp,"sawtooth",500,t,.38,.15,.02,1100)); }},
 {id:"hote-sobre",cat:"Alertes",nom:"Hôte",v:"Sobre",dur:1.8,f(ac,m){ const lp=passeBas(ac,m,1600); accS(ac,lp,"sawtooth",[62,66,69,74],0,1.7,.08,.35); }},
 {id:"hote-epique",cat:"Alertes",nom:"Hôte",v:"Épique",dur:2.1,f(ac,m){ bruitS(ac,m,0,1,{f0:300,f1:6000,q:1.2,g:.5,att:.8}); kickS(ac,m,1,1); const lp=passeBas(ac,m,2600); accS(ac,lp,"sawtooth",[62,69,74,78],1,1,.12,.01); }},
 {id:"hote-fun",cat:"Alertes",nom:"Hôte",v:"Fun",dur:1,f(ac,m){ arpS(ac,m,"triangle",[91,88,84,79,76,72],0,.07,.3,.25); }},
 // ---------- Moments
 {id:"round-gagne",cat:"Moments",nom:"Round gagné",v:"",dur:1.3,f(ac,m){ kickS(ac,m,0,.9); const lp=passeBas(ac,m,3000); accS(ac,lp,"sawtooth",[60,64,67,72],0,.9,.12,.01); noteS(ac,m,"sine",MID(84),.05,.8,.15); }},
 {id:"ace-clutch",cat:"Moments",nom:"Ace / Clutch",v:"",dur:2.6,f(ac,m){ kickS(ac,m,0,1.1); bruitS(ac,m,0,.6,{type:"lowpass",f0:600,g:.5}); const e=echoS(ac,m,.14,.4); arpS(ac,e,"triangle",[60,64,67,72,76,79,84,88],.25,.06,.9,.22); for(let i=0;i<10;i++) noteS(ac,e,"sine",MID(96+((i*7)%14)),.8+i*.07,.5,.05); }},
 {id:"defaite",cat:"Moments",nom:"Défaite",v:"Sobre",dur:1.8,f(ac,m){ const lp=passeBas(ac,m,1400); [[67,0],[63,.35],[60,.7]].forEach(([n,t])=>noteS(ac,lp,"triangle",MID(n),t,.9,.3,.02)); noteS(ac,m,"sine",MID(36),.7,1.1,.35,.05); }},
 {id:"debut-live",cat:"Moments",nom:"Début du live",v:"",dur:2.4,f(ac,m){ bruitS(ac,m,0,1.2,{f0:200,f1:4000,q:.9,g:.35,att:1}); kickS(ac,m,1.2,.4); const e=echoS(ac,m); accS(ac,e,"triangle",[60,67,72,76],1.2,1.1,.17,.01); }},
 {id:"pause",cat:"Moments",nom:"Pause",v:"",dur:1.5,f(ac,m){ const lp=passeBas(ac,m,1200); noteS(ac,lp,"triangle",MID(76),0,.7,.35,.02); noteS(ac,lp,"triangle",MID(72),.32,1,.35,.02); }},
 {id:"fin-live",cat:"Moments",nom:"Fin du live",v:"",dur:2.8,f(ac,m){ const lp=passeBas(ac,m,1800), e=echoS(ac,lp,.22,.3); accS(ac,e,"triangle",[53,57,60,65],0,.8,.11,.03); accS(ac,e,"triangle",[55,59,62,67],.7,.8,.11,.03); accS(ac,e,"triangle",[48,55,60,64,72],1.4,1.4,.11,.03); }},
 // ---------- Utilitaires
 {id:"jingle-mansur",cat:"Utilitaires",nom:"Jingle MANSUR",v:"2,8 s",dur:2.8,f(ac,m){ const e=echoS(ac,m,.15,.3); arpS(ac,e,"triangle",[67,72,76],0,.14,.5,.3); kickS(ac,m,.45,1); const lp=passeBas(ac,m,2600); accS(ac,lp,"sawtooth",[55,67,71,74,79],.45,1.9,.09,.01); noteS(ac,m,"sine",MID(43),.45,2,.35); for(let i=0;i<6;i++) noteS(ac,e,"sine",MID(96+i*2),.9+i*.09,.5,.05); }},
 {id:"whoosh",cat:"Utilitaires",nom:"Whoosh",v:"Transition",dur:.9,f(ac,m){ bruitS(ac,m,0,.8,{f0:300,f1:5000,q:1.4,g:.9,att:.28}); }},
 {id:"impact",cat:"Utilitaires",nom:"Impact",v:"",dur:1.3,f(ac,m){ kickS(ac,m,0,1.2); noteS(ac,m,"sine",55,0,1.2,.6,.002,35); bruitS(ac,m,0,.35,{type:"lowpass",f0:900,g:.6,att:.001}); }},
 {id:"ding",cat:"Utilitaires",nom:"Ding",v:"Notification",dur:1,f(ac,m){ noteS(ac,m,"sine",1760,0,.9,.5); noteS(ac,m,"sine",3520,0,.4,.1); }},
 {id:"compte",cat:"Utilitaires",nom:"Compte à rebours",v:"3, 2, 1",dur:3.6,f(ac,m){ [0,1,2].forEach(t=>noteS(ac,m,"square",880,t,.15,.14,.005)); noteS(ac,m,"square",1760,3,.5,.14,.005); }},
 {id:"applaudissements",cat:"Utilitaires",nom:"Applaudissements",v:"Synthétiques",dur:2.6,f(ac,m){ for(let i=0;i<150;i++){ const t=Math.random()*2.2*Math.pow(Math.random(),.3); bruitS(ac,m,t,.03+Math.random()*.04,{f0:900+Math.random()*1600,q:.9,g:(.12+Math.random()*.2)*(1-t/2.6),att:.001}); } }},
 {id:"level-up",cat:"Utilitaires",nom:"Level up",v:"",dur:1,f(ac,m){ arpS(ac,m,"square",[72,76,79,84,88,91,96],0,.055,.2,.12); noteS(ac,m,"triangle",MID(96),.38,.5,.25); }},
 {id:"etoile",cat:"Utilitaires",nom:"Étoile",v:"Carillon",dur:1.4,f(ac,m){ [1046.5,1318.5,1568,2093].forEach((f,i)=>{ noteS(ac,m,"triangle",f,i*.08,.9,.35); noteS(ac,m,"sine",f*2,i*.08,.5,.06); }); noteS(ac,m,"sine",4186,.32,.7,.05); }},
 {id:"piece",cat:"Utilitaires",nom:"Pièce d'or",v:"Bip",dur:.6,f(ac,m){ noteS(ac,m,"square",987.8,0,.08,.16); noteS(ac,m,"square",1318.5,.08,.4,.14); }}
];
const cacheSon={};
async function rendreSon(s){
  if(cacheSon[s.id]) return cacheSon[s.id];
  const ac=new OfflineAudioContext(1,Math.ceil(44100*s.dur),44100), m=ac.createGain(); m.gain.value=1; m.connect(ac.destination); s.f(ac,m);
  const buf=await ac.startRendering(), d=buf.getChannelData(0);
  let sq=0,pk=0; for(let i=0;i<d.length;i++){ sq+=d[i]*d[i]; pk=Math.max(pk,Math.abs(d[i])); }
  const rms=Math.sqrt(sq/d.length)||1e-6, g=Math.min(.2/rms, .89/(pk||1)); for(let i=0;i<d.length;i++) d[i]*=g;
  const fin=Math.min(d.length,Math.round(44100*.015)); for(let i=0;i<fin;i++) d[d.length-1-i]*=i/fin;
  return cacheSon[s.id]=buf;
}
function enWav(buf){
  const d=buf.getChannelData(0), n=d.length, ab=new ArrayBuffer(44+n*2), v=new DataView(ab), w=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
  w(0,"RIFF"); v.setUint32(4,36+n*2,true); w(8,"WAVE"); w(12,"fmt "); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,44100,true); v.setUint32(28,88200,true); v.setUint16(32,2,true); v.setUint16(34,16,true); w(36,"data"); v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){ const x=Math.max(-1,Math.min(1,d[i])); v.setInt16(44+i*2,x<0?x*0x8000:x*0x7fff,true); }
  return new Blob([ab],{type:"audio/wav"});
}

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), easeOut=t=>1-Math.pow(1-t,3), easeInOut=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const easeBack=t=>{ const c1=1.70158,c3=c1+1; return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2); };
function alea(i){ const x=Math.sin(i*127.1+311.7)*43758.5453; return x-Math.floor(x); }
function particulesOr(ctx,W,H,t,n,u){
  if(!FX.particules) return;
  for(let i=0;i<n;i++){ const sp=(40+alea(i)*90)*u, x=alea(i+7)*W, y=((alea(i+3)*H - t*sp) % H + H) % H, r=(1.2+alea(i+9)*2.6)*u, a=.35+.5*Math.abs(Math.sin(t*1.5+i));
    ctx.save(); ctx.globalAlpha=a; ctx.fillStyle=DA.or[0]; ctx.shadowColor=`rgba(${A()},.9)`; ctx.shadowBlur=10*u; ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fill(); ctx.restore(); }
}

/* =====================================================================
   ANIMATIONS OBS (noir et or, tuiles étoile) : utilisées par NAJM Lab et par obs.html
   Chaque animation : draw(ctx,W,H,t,p). Sons : banque de synthèse uniquement.
   ===================================================================== */
/* Boucle parfaite : sur D secondes, chaque mouvement fait un nombre entier de tours, donc la dernière image rejoint la première. */
const onde=(t,D,n,ph=0)=>Math.sin(t*Math.PI*2*n/D+ph);
const tourEtoile=(t,D,n)=>t*Math.PI/4*n/D; // l'étoile à 8 branches se superpose à elle-même tous les 45°
const LUTIN={}; // images préparées une fois (fond, lueurs), pour ne pas les recalculer 60 fois par seconde
function lutin(cle,w,h,f){ const k=cle+"|"+w+"x"+h; if(!LUTIN[k]){ const ks=Object.keys(LUTIN); if(ks.length>10) delete LUTIN[ks[0]]; const c=document.createElement("canvas"); c.width=Math.ceil(w); c.height=Math.ceil(h); f(c.getContext("2d")); LUTIN[k]=c; } return LUTIN[k]; }
const cleDA=()=>[DA.base,DA.or[0],FX.motif,FX.lueur,!!RES.or,!!RES.motif,document.fonts.check(`800 60px ${TITRE}`)&&document.fonts.check(`20px ${LOGO}`)&&document.fonts.check(`600 20px ${SANS}`)].join();
function logoLueur(ctx,cx,cy,s,g,u){ if(!RES.or) return; const c=lutin("logo"+cleDA(),600,600,x=>{ x.shadowColor=`rgba(${A()},1)`; x.shadowBlur=FX.lueur?90:0; x.shadowOffsetX=2000; x.drawImage(RES.or,-2000+185,185,230,230); });
  const k=s/230; ctx.save(); ctx.globalAlpha*=g; ctx.drawImage(c,cx-300*k,cy-300*k,600*k,600*k); ctx.restore(); ctx.drawImage(RES.or,cx-s/2,cy-s/2,s,s); }
function particulesBoucle(ctx,W,H,t,D,n,u){ if(!FX.particules) return;
  const c=lutin("grain"+cleDA(),64,64,x=>{ x.fillStyle=DA.or[0]; x.shadowColor=`rgba(${A()},.9)`; x.shadowBlur=20; x.beginPath(); x.arc(32,32,8,0,Math.PI*2); x.fill(); });
  const h=H+60*u; for(let i=0;i<n;i++){ const tours=1+i%3, x=alea(i+7)*W, y=(((alea(i+3)-t/D*tours)%1)+1)%1*h-30*u, r=(1.2+alea(i+9)*2.6)*u*4;
    ctx.save(); ctx.globalAlpha=.35+.5*Math.abs(onde(t,D,2+i%4,i)); ctx.drawImage(c,x-r,y-r,r*2,r*2); ctx.restore(); } }
const TXT_ALERTE={follow:["Nouveau follow","salut","follow-epique"],sub:["Nouvel abonné","hype","sub-epique"],raid:["Raid en approche","victoire","raid-epique"],don:["Merci pour le don","gg","don-epique"],resub:["Réabonnement","hype","resub-epique"],cadeau:["Abonnement offert","hype","sub-epique"],bits:["Merci pour les bits","gg","don-epique"]};
const TXT_MOMENT={ace:["ACE","Personne ne survit","ace-clutch"],clutch:["CLUTCH","Sang-froid total","ace-clutch"],victoire:["VICTOIRE","Le nom est une promesse","round-gagne"],defaite:["DÉFAITE","On revient plus forts","defaite"]};
function motifSur(ctx,W,H,u,n=2){ if(!FX.motif) return; ctx.save(); ctx.fillStyle=ctx.createPattern(tuileMotif(u),"repeat"); for(let i=0;i<n;i++) ctx.fillRect(0,0,W,H); ctx.restore(); }
function etoileContour(ctx,x,y,r,rot,a,lw){ ctx.save(); cheminEtoile(ctx,x,y,r,rot); ctx.lineWidth=lw; ctx.strokeStyle=`rgba(201,164,92,${a})`; ctx.stroke(); ctx.restore(); }
function mmss(s){ s=Math.max(0,Math.ceil(s)); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }
const MASC_OPT=[["najm","A · Najm"],["gardien","B · Le Gardien"],["faucon","C · Le Faucon"]];
const TXT_DERNIER={follow:"Dernier follow",sub:"Dernier abonné",don:"Dernier don",bits:"Derniers bits"};
function rebours(ctx,p,t,x,y,u,size){ const tot=(parseFloat(p.min)||0)*60, r=tot-(p._ecoule??t); if(tot>0) pilule(ctx, r>0? mmss(r) : "C'EST PARTI", x,y,u,{size,ls:.06}); }
function iconeDernier(ctx,type){ ctx.fillStyle="#0A0A0F"; ctx.beginPath();
  if(type==="sub"){ for(let i=0;i<10;i++){ const a=i*Math.PI/5-Math.PI/2, r=i%2?7:16; ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r+1); } }
  else if(type==="don"){ ctx.font=`800 32px ${TITRE}`; ctx.textAlign="center"; ctx.textBaseline="middle"; ctx.fillText("€",0,2); ctx.textAlign="left"; ctx.textBaseline="alphabetic"; return; }
  else if(type==="bits"){ ctx.moveTo(0,-17); ctx.lineTo(13,3); ctx.lineTo(0,17); ctx.lineTo(-13,3); }
  else { ctx.moveTo(0,15); ctx.bezierCurveTo(-24,-1,-14,-19,0,-7); ctx.bezierCurveTo(14,-19,24,-1,0,15); }
  ctx.closePath(); ctx.fill(); }
/* Chat : les derniers messages, du bas vers le haut. m = {nom,couleur,morceaux:[{t}|{e}]} */
const CHAT_EXEMPLE=[["NajmFan","#F2DC8A","Salut tout le monde !"],["Lina","#9B6BDB","On joue quoi ce soir ?"],["Neo","#6FB8EE","Trop belle la nouvelle scène"],["ChaineAmie","#7BD3A6","Force à MANSUR pour le prochain match"],["NajmFan","#F2DC8A","GG !"]].map(([nom,couleur,x])=>({nom,couleur,morceaux:x.split(" ").map(t=>({t}))}));
const EMOTES=new Map();
function imageEmote(id){ let i=EMOTES.get(id); if(!i){ if(EMOTES.size>200) EMOTES.delete(EMOTES.keys().next().value); i=new Image(); i.src=`https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/static/dark/2.0`; EMOTES.set(id,i); } return i; }
function couleurLisible(c){ if(!c) return C.or; for(let i=0;i<6&&luminance(c)<.22;i++) c=melange(c,"#FFFFFF",.25); return c; }
function dessinerChat(ctx,x,y,w,h,liste,u){ const fs=27*u, il=37*u, em=34*u, esp=8*u; ctx.save(); ctx.beginPath(); ctx.rect(x-4*u,y,w+8*u,h); ctx.clip(); ctx.textBaseline="alphabetic"; let bas=y+h;
  for(let i=liste.length-1;i>=0&&bas>y;i--){ const m=liste[i]; if(!m._l||m._w!==w){ const L=[[]]; let px=0; const poser=(o,l)=>{ if(px+l>w&&px>0){ L.push([]); px=0; } L[L.length-1].push({...o,x:px}); px+=l+esp; };
      ctx.font=`700 ${fs}px ${SANS}`; poser({t:m.nom,n:1},Math.min(w,ctx.measureText(m.nom).width)); ctx.font=`500 ${fs}px ${SANS}`;
      for(const q of m.morceaux){ if(q.e){ poser({e:q.e},em); continue; } let mot=[...q.t]; while(mot.length){ let n=mot.length; while(n>1&&ctx.measureText(mot.slice(0,n).join("")).width>w) n--; const s=mot.splice(0,n).join(""); poser({t:s},ctx.measureText(s).width); } }
      m._l=L.slice(0,6); m._w=w; }
    const haut=bas-m._l.length*il-12*u; if(haut<y&&i<liste.length-1) break; // jamais de message coupé en deux
    m._l.forEach((l,k)=>l.forEach(o=>{ const by=haut+k*il+28*u; if(o.e){ const im=imageEmote(o.e); if(im.complete&&im.naturalWidth) ctx.drawImage(im,x+o.x,by-26*u,em,em); }
      else { ctx.font=`${o.n?700:500} ${fs}px ${SANS}`; ctx.fillStyle=o.n?couleurLisible(m.couleur):C0.creme; ctx.fillText(o.t,x+o.x,by); } })); bas=haut; }
  ctx.restore(); }
const ANIMS_OBS=[
 {id:"stinger",nom:"Transition stinger",d:"Le volet noir et or balaie l'écran avec l'étoile et le logo. 1 s.",W:1920,H:1080,dur:1,coupe:500,params:[],
  draw(ctx,W,H,t){ const u=H/1080; ctx.clearRect(0,0,W,H);
    const pin=easeInOut(clamp(t/.42)), pout=easeInOut(clamp((t-.58)/.42)), off=W*.32, x0=-W-off+(W+off)*pin+(W+off)*pout;
    if(pin<=0||pout>=1) return;
    ctx.save(); ctx.beginPath(); ctx.moveTo(x0,0); ctx.lineTo(x0+W+off,0); ctx.lineTo(x0+W,H); ctx.lineTo(x0-off,H); ctx.closePath(); ctx.clip();
    ctx.fillStyle="#0A0A0F"; ctx.fillRect(0,0,W,H); motifSur(ctx,W,H,u,2);
    etoileContour(ctx,W/2,H/2,H*.62,t*1.6,.35,4*u); etoileContour(ctx,W/2,H/2,H*.42,-t*2.2,.22,3*u); ctx.restore();
    ctx.save(); ctx.lineWidth=12*u; ctx.strokeStyle=degradeOr(ctx,0,H); ctx.shadowColor=`rgba(${A()},.8)`; ctx.shadowBlur=30*u;
    ctx.beginPath(); ctx.moveTo(x0+W+off,0); ctx.lineTo(x0+W,H); ctx.moveTo(x0,0); ctx.lineTo(x0-off,H); ctx.stroke(); ctx.restore();
    const s=420*u*easeBack(clamp((t-.28)/.22))*(1-easeInOut(clamp((t-.62)/.14)));
    if(RES.or&&s>1){ ctx.save(); ctx.shadowColor=`rgba(${A()},.7)`; ctx.shadowBlur=90*u; ctx.drawImage(RES.or,W/2-s/2,H/2-s/2,s,s); ctx.restore(); } }},
 {id:"ecran",nom:"Écran animé",d:"Ça commence bientôt, pause ou fin du live. Boucle parfaite ; le compte à rebours marche avec le lien OBS (la vidéo est sans).",W:1920,H:1080,dur:20,boucle:true,plein:true,
  params:[{k:"etat",label:"Écran",def:"debut",options:[["debut","Ça commence bientôt"],["pause","Pause"],["fin","Fin du live"]]},{k:"min",label:"Compte à rebours (min)",def:"5"},{k:"prochain",label:"Prochain live (écran de fin)",def:"Samedi · 20h"}],
  draw(ctx,W,H,t,p){ const u=H/1080, cx=W/2, D=20;
    const L={debut:["ÇA COMMENCE","BIENTÔT"],pause:["PETITE","PAUSE"],fin:["MERCI D'AVOIR","REGARDÉ"]}[p.etat]||["",""];
    ctx.drawImage(lutin("ecran"+cleDA(),W,H,x=>{ fond(x,W,H,u,{filigrane:false}); cadre(x,W,H,u,{droite:"twitch.tv/mansuresport"}); }),0,0,W,H);
    etoileContour(ctx,cx,H*.42,H*.62,tourEtoile(t,D,3),.18,3*u); etoileContour(ctx,cx,H*.42,H*.45,-tourEtoile(t,D,4),.12,2*u); particulesBoucle(ctx,W,H,t,D,50,u);
    logoLueur(ctx,cx,250*u,230*u*(1+.03*onde(t,D,6)),.55+.3*onde(t,D,6),u);
    ctx.drawImage(lutin("titre"+p.etat+cleDA(),W,H,x=>{ T(x,L[0],cx,560*u,{size:150*u,fill:C.creme,ombre:true,maxW:W-300*u}); T(x,L[1],cx,700*u,{size:150*u,fill:"or",ombre:true,maxW:W-300*u}); }),0,0,W,H);
    if(p.etat==="fin"){ if(p.prochain) pilule(ctx,("PROCHAIN LIVE · "+p.prochain).toUpperCase(),cx,850*u,u,{size:40,ls:.04}); }
    else rebours(ctx,p,t,cx,850*u,u,64);
  }},
 {id:"intermede",nom:"Intermède",d:"Entre deux parties : la mascotte fait signe pendant que tu reviens. Boucle parfaite.",W:1920,H:1080,dur:20,boucle:true,plein:true,
  params:[{k:"titre",label:"Titre",def:"Intermède"},{k:"sous",label:"Sous-titre",def:"On revient vite"},{k:"m",label:"Mascotte",def:"najm",options:MASC_OPT},{k:"min",label:"Compte à rebours (min, 0 = aucun)",def:"0"}],
  draw(ctx,W,H,t,p){ const u=H/1080, D=20, mx=1420*u, my=560*u, mas=MASCOTTES.find(x=>x.id===p.m)||MASCOTTES[0];
    ctx.drawImage(lutin("ecran"+cleDA(),W,H,x=>{ fond(x,W,H,u,{filigrane:false}); cadre(x,W,H,u,{droite:"twitch.tv/mansuresport"}); }),0,0,W,H);
    etoileContour(ctx,mx,my,H*.44,tourEtoile(t,D,3),.32,4*u); etoileContour(ctx,mx,my,H*.34,-tourEtoile(t,D,4),.2,2*u); particulesBoucle(ctx,W,H,t,D,50,u);
    // La mascotte salue 2 fois par cycle de 10 s, respire et cligne des yeux
    const c=t%10, v=easeInOut(clamp(c/.6))*(1-easeInOut(clamp((c-4)/.6))), k=1.72*u;
    const P={...POSES.salut,bd:-.35+(-2.25+Math.sin(c*Math.PI*3)*.36)*v,bg:.35+.06*onde(t,D,7),respire:onde(t,D,10)*4,yeux:Math.abs(t%4-2)<.09?"ferme":"ouverts",bouche:v>.5?"ouverte":"sourire"};
    ctx.save(); ctx.translate(mx-200*k,my-215*k); ctx.scale(k,k); dessinerMascotte(ctx,mas,P,t); ctx.restore();
    const x=150*u; T(ctx,(p.titre||"").toUpperCase(),x,530*u,{size:210*u,align:"left",fill:"or",maxW:830*u,ombre:true}); T(ctx,(p.sous||"").toUpperCase(),x+4*u,640*u,{size:76*u,align:"left",fill:C.creme,maxW:820*u});
    // Trois étoiles d'attente, une onde qui passe toutes les 2 s
    if(parseFloat(p.min)>0) rebours(ctx,p,t,x+130*u,770*u,u,56); else for(let i=0;i<3;i++){ const a=.5+.5*onde(t,D,10,-i*.9); ctx.save(); ctx.globalAlpha=.35+.65*a; etoile(ctx,x+(26+i*66)*u,740*u,(15+7*a)*u,{trou:false,lueur:FX.lueur?undefined:"rgba(0,0,0,0)"}); ctx.restore(); }
  }},
 {id:"chatting",nom:"Just Chatting",d:"Grande caméra et chat de la chaîne affiché tout seul. L'intérieur du cadre caméra est transparent : mets ta caméra en dessous.",W:1920,H:1080,dur:16,boucle:true,
  params:[{k:"titre",label:"Titre",def:"Just Chatting"},{k:"nom",label:"Nom",def:"MANSUR ESPORT"},{k:"reseau",label:"Réseau",def:"@mansuresport"},{k:"chat",label:"Zone de chat",def:"direct",options:[["direct","Chat de la chaîne"],["vide","Cadre vide"]]},{k:"chaine",label:"Chaîne Twitch",def:"mansuresport"}],
  draw(ctx,W,H,t,p){ const u=H/1080, D=16; ctx.clearRect(0,0,W,H); const x=60*u,y=130*u,w=1220*u,h=686*u, cx=x+w+60*u, cw=W-cx-50*u, ch=h+74*u, r=.5+.5*onde(t,D,4);
    const cadreZone=(x,y,w,h)=>{ ctx.save(); if(FX.lueur){ ctx.shadowColor=`rgba(${A()},${.25+.45*r})`; ctx.shadowBlur=(12+20*r)*u; } rr(ctx,x-5*u,y-5*u,w+10*u,h+10*u,20*u); ctx.lineWidth=6*u; ctx.strokeStyle=degradeOr(ctx,y,y+h); ctx.stroke(); ctx.restore(); };
    const boite=(x,y,w,h,ry)=>{ ctx.save(); rr(ctx,x,y,w,h,ry); ctx.fillStyle="rgba(10,10,15,.94)"; ctx.fill(); ctx.lineWidth=2*u; ctx.strokeStyle=`rgba(${A()},.75)`; ctx.stroke(); ctx.restore(); };
    // Caméra
    cadreZone(x,y,w,h); [[x-5*u,y-5*u],[x+w+5*u,y-5*u],[x-5*u,y+h+5*u],[x+w+5*u,y+h+5*u]].forEach(([a,b],i)=>etoile(ctx,a,b,19*u,{rot:tourEtoile(t,D,i%2?8:-8),trou:false}));
    // Titre et témoin de direct
    if(RES.or) ctx.drawImage(RES.or,x-8*u,34*u,68*u,68*u); T(ctx,(p.titre||"").toUpperCase(),x+76*u,92*u,{size:70*u,align:"left",fill:"or",maxW:w-300*u,ombre:true});
    boite(x+w-186*u,46*u,190*u,46*u,23*u); ctx.save(); ctx.globalAlpha=.45+.55*r; ctx.fillStyle="#E05A4A"; ctx.beginPath(); ctx.arc(x+w-158*u,69*u,7*u,0,Math.PI*2); ctx.fill(); ctx.restore(); T(ctx,"EN DIRECT",x+w-138*u,76*u,{size:19*u,fam:SANS,w:700,ls:.14,align:"left",fill:C0.creme});
    // Plaque du nom, avec un reflet qui passe deux fois par boucle
    const py=y+h+22*u, ph=56*u; boite(x-5*u,py,w+10*u,ph,16*u); const sh=(t%8)/1.6; if(FX.reflet&&sh<1){ ctx.save(); rr(ctx,x-5*u,py,w+10*u,ph,16*u); ctx.clip(); const sx=x-150*u+sh*(w+300*u), g=ctx.createLinearGradient(sx-120*u,0,sx+120*u,0); g.addColorStop(0,`rgba(${A()},0)`); g.addColorStop(.5,`rgba(${A()},.3)`); g.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=g; ctx.fillRect(x,py,w,ph); ctx.restore(); }
    T(ctx,(p.nom||"").toUpperCase(),x+24*u,py+37*u,{size:21*u,fam:LOGO,w:400,ls:.1,align:"left",fill:C0.creme,maxW:w*.55}); T(ctx,p.reseau||"",x+w-22*u,py+37*u,{size:23*u,fam:SANS,w:700,align:"right",fill:C.or,maxW:w*.36});
    // Chat
    const direct=p.chat!=="vide"; if(direct){ ctx.save(); rr(ctx,cx-3*u,y-3*u,cw+6*u,ch+6*u,18*u); ctx.fillStyle="rgba(10,10,15,.88)"; ctx.fill(); ctx.clip(); motifSur(ctx,W,H,u*.8,1); ctx.restore(); }
    cadreZone(cx,y,cw,ch); T(ctx,"LE CHAT",cx+cw/2,92*u,{size:46*u,fill:C0.creme,ombre:true});
    if(direct) dessinerChat(ctx,cx+22*u,y+18*u,cw-44*u,ch-36*u,p._chat||CHAT_EXEMPLE,u); }},
 {id:"dernier",nom:"Dernier",d:"",W:460,H:120,dur:8,boucle:true,direct:true,params:[{k:"type",label:"Type",def:"follow"},{k:"nom",label:"Nom",def:""},{k:"detail",label:"Détail",def:""}],
  draw(ctx,W,H,t,p){ const u=H/120; ctx.clearRect(0,0,W,H); const x=6*u,y=8*u,w=W-12*u,h=104*u, n=p._maj??99, e=easeOut(clamp(n/.6)), L=TXT_DERNIER[p.type]||TXT_DERNIER.follow;
    ctx.save(); rr(ctx,x,y,w,h,22*u); ctx.fillStyle="rgba(10,10,15,.96)"; ctx.fill(); ctx.clip(); motifSur(ctx,W,H,u*.6,1);
    const sh=n<1.2? n/1.2 : (t%8)/1.4; if(FX.reflet&&sh<1){ const sx=x-120*u+sh*(w+240*u), g=ctx.createLinearGradient(sx-90*u,0,sx+90*u,0); g.addColorStop(0,`rgba(${A()},0)`); g.addColorStop(.5,`rgba(${A()},${n<1.2?.6:.25})`); g.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=g; ctx.fillRect(x,y,w,h); } ctx.restore();
    ctx.save(); rr(ctx,x,y,w,h,22*u); ctx.lineWidth=3.5*u; ctx.strokeStyle=degradeOr(ctx,y,y+h); ctx.stroke(); ctx.restore();
    const ix=x+56*u, iy=y+h/2, s=(1+.35*(1-clamp(n/.8)))*u; etoile(ctx,ix,iy,37*s,{rot:tourEtoile(t,8,1),trou:false}); ctx.save(); ctx.translate(ix,iy); ctx.scale(s,s); iconeDernier(ctx,p.type); ctx.restore();
    const tx=x+108*u; T(ctx,L.toUpperCase(),tx,y+36*u,{size:17*u,fam:SANS,w:700,ls:.2,align:"left",fill:C.or,maxW:w-128*u});
    ctx.save(); rr(ctx,x,y,w,h,22*u); ctx.clip(); ctx.globalAlpha=e; let dw=0; if(p.nom&&p.detail) dw=T(ctx,p.detail,x+w-20*u,y+82*u,{size:25*u,fam:SANS,w:700,align:"right",fill:C.or,maxW:130*u}).w||0;
    T(ctx,(p.nom||"À toi de jouer").toUpperCase(),tx,y+82*u+(1-e)*30*u,{size:46*u,align:"left",fill:p.nom?C0.creme:"rgba(243,235,217,.6)",maxW:w-126*u-(dw?dw+16*u:0)}); ctx.restore(); }},
 {id:"alerte",nom:"Alerte avec mascotte",d:"Follow, abonnement, raid, don : mascotte, reflet doré et son.",W:1000,H:420,dur:4.5,
  params:[{k:"type",label:"Alerte",def:"follow",options:[["follow","Follow"],["sub","Abonnement"],["raid","Raid"],["don","Don"],["resub","Réabonnement"],["cadeau","Abonnement offert"],["bits","Bits"]]},{k:"nom",label:"Texte",def:"{name}"},{k:"m",label:"Mascotte",def:"najm",options:[["najm","A · Najm"],["gardien","B · Le Gardien"],["faucon","C · Le Faucon"]]}],
  son:p=>(TXT_ALERTE[p.type]||TXT_ALERTE.follow)[2],
  draw(ctx,W,H,t,p){ const u=H/420; ctx.clearRect(0,0,W,H); const L=TXT_ALERTE[p.type]||TXT_ALERTE.follow, m=MASCOTTES.find(x=>x.id===p.m)||MASCOTTES[0];
    const ent=easeOut(clamp(t/.5)), sor=easeInOut(clamp((t-3.9)/.55)), dx=(1-ent)*-W*1.1+sor*W*1.1, x=250*u+dx, y=110*u, w=W-270*u, h=230*u;
    ctx.save(); ctx.shadowColor="rgba(0,0,0,.6)"; ctx.shadowBlur=30*u; rr(ctx,x,y,w,h,28*u); ctx.fillStyle="#0A0A0F"; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx,x,y,w,h,28*u); ctx.clip(); motifSur(ctx,W,H,u*.6,2);
    const sh=clamp((t-.9)/.7); if(FX.reflet&&sh>0&&sh<1){ const sx=x-200*u+sh*(w+400*u), gs=ctx.createLinearGradient(sx-120*u,0,sx+120*u,0); gs.addColorStop(0,`rgba(${A()},0)`); gs.addColorStop(.5,`rgba(${A()},.35)`); gs.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=gs; ctx.fillRect(x,y,w,h); }
    ctx.restore(); ctx.save(); rr(ctx,x,y,w,h,28*u); ctx.lineWidth=4*u; ctx.strokeStyle=degradeOr(ctx,y,y+h); ctx.stroke(); ctx.restore();
    const pp=easeBack(clamp((t-.3)/.5)); ctx.save(); ctx.globalAlpha=clamp(pp);
    T(ctx,(p.titre||L[0]).toUpperCase(),x+140*u,y+85*u,{size:28*u,fam:SANS,w:700,ls:.32,fill:C.or,align:"left",maxW:w-170*u});
    const plus=[p.detail,p.message].filter(Boolean).length; // montant, mois, viewers et mot du viewer (alertes reliées à Streamlabs)
    T(ctx,(p.nom||"{name}").toUpperCase(),x+138*u,y+(plus===2?150:plus?160:180)*u,{size:(plus===2?66:plus?76:90)*u*(.85+.15*pp),fill:C0.creme,align:"left",maxW:w-170*u});
    if(p.detail) T(ctx,p.detail,x+140*u,y+(plus===2?186:205)*u,{size:(plus===2?28:34)*u,fam:SANS,w:700,fill:C.or,align:"left",maxW:w-170*u});
    if(p.message){ let tm=24; ctx.save(); ctx.font=`500 ${tm*u}px ${SANS}`; const lm=ctx.measureText(p.message).width; ctx.restore(); if(lm>w-175*u) tm*=(w-175*u)/lm; // toujours dans le cadre
      T(ctx,p.message,x+140*u,y+(plus===2?215:205)*u,{size:tm*u,fam:SANS,w:500,fill:C0.creme,align:"left"}); } ctx.restore();
    const mp=easeBack(clamp((t-.15)/.55)), md=easeInOut(clamp((t-3.85)/.5)), my=(1-mp)*300*u+md*400*u;
    const P={...POSES[L[1]]}; if(L[1]==="salut") P.bd=-2.6+Math.sin(t*11)*.38; if(L[1]==="victoire"){ P.saut=Math.abs(Math.sin(t*Math.PI/.6))*30; }
    ctx.save(); ctx.translate(20*u,40*u+my); ctx.scale(.85*u,.85*u); dessinerMascotte(ctx,m,P,t); ctx.restore(); }},
 {id:"moment",nom:"Moment de match",d:"ACE, CLUTCH, VICTOIRE ou DÉFAITE en plein écran, 3 s.",W:1920,H:1080,dur:3,
  params:[{k:"type",label:"Moment",def:"ace",options:[["ace","ACE"],["clutch","CLUTCH"],["victoire","VICTOIRE"],["defaite","DÉFAITE"]]},{k:"joueur",label:"Joueur (facultatif)",def:""}],
  son:p=>(TXT_MOMENT[p.type]||TXT_MOMENT.ace)[2],
  draw(ctx,W,H,t,p){ const u=H/1080, cx=W/2, cy=H*.47, L=TXT_MOMENT[p.type]||TXT_MOMENT.ace, triste=p.type==="defaite"; ctx.clearRect(0,0,W,H);
    const a=clamp(t/.15)*(1-clamp((t-2.55)/.45));
    ctx.save(); ctx.globalAlpha=a; const v=ctx.createRadialGradient(cx,cy,H*.1,cx,cy,W*.7); v.addColorStop(0,"rgba(10,10,15,.55)"); v.addColorStop(1,"rgba(10,10,15,.92)"); ctx.fillStyle=v; ctx.fillRect(0,0,W,H); motifSur(ctx,W,H,u,1); ctx.restore();
    if(!triste&&FX.rayons){ ctx.save(); ctx.globalAlpha=a; ctx.translate(cx,cy); ctx.rotate(t*.35); const R=W;
      for(let i=0;i<24;i++){ ctx.rotate(Math.PI/12); ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(R,-R*.05); ctx.lineTo(R,R*.05); ctx.closePath(); const g=ctx.createLinearGradient(0,0,R*.6,0); g.addColorStop(0,`rgba(${A()},${i%2?.22:.1})`); g.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=g; ctx.fill(); } ctx.restore();
      const onde=clamp(t/.7); ctx.save(); ctx.globalAlpha=(1-onde)*a; ctx.lineWidth=14*u*(1-onde)+2; ctx.strokeStyle=DA.or[0]; ctx.beginPath(); ctx.arc(cx,cy,(200+900*onde)*u,0,Math.PI*2); ctx.stroke(); ctx.restore(); }
    const k= triste? .92+.08*easeOut(clamp(t/1.2)) : 1+2.2*(1-easeOut(clamp(t/.28))), sh= !triste&&t<.45? (Math.sin(t*90)*12*u*(1-t/.45)) : 0;
    ctx.save(); ctx.globalAlpha=a; ctx.translate(cx+sh,cy); ctx.scale(k,k);
    T(ctx,L[0],0,110*u,{size:(triste?240:330)*u,fill: triste? C0.creme : "or",ls:.04,ombre:true}); ctx.restore();
    const b=clamp((t-.45)/.4)*a; ctx.save(); ctx.globalAlpha=b;
    T(ctx,L[1].toUpperCase(),cx,cy+230*u,{size:46*u,fill: triste? "or" : C0.creme,ls:.04});
    if(p.joueur) T(ctx,p.joueur.toUpperCase(),cx,cy+300*u,{size:30*u,fam:SANS,w:700,ls:.4,fill:C.or}); ctx.restore();
    if(!triste&&RES.or){ const s=150*u*easeBack(clamp((t-.3)/.4)); ctx.save(); ctx.globalAlpha=a; ctx.drawImage(RES.or,cx-s/2,cy-330*u-s/2,s,s); ctx.restore(); } }},
 {id:"bandeau",nom:"Bandeau défilant",d:"Infos, réseaux, prochain match. Texte modifiable, 1920 × 90.",W:1920,H:90,dur:12,boucle:true,
  params:[{k:"texte",label:"Messages (séparés par |)",def:"Suis-nous @mansuresport|Prochain match : samedi 20h|Rejoins le Discord : discord.gg/ZQ3FxUECDw|Progress · Have fun · Win"},{k:"vitesse",label:"Vitesse",def:"120"}],
  draw(ctx,W,H,t,p){ const u=H/90; ctx.clearRect(0,0,W,H);
    ctx.save(); ctx.fillStyle="rgba(10,10,15,.94)"; ctx.fillRect(0,8*u,W,74*u); ctx.beginPath(); ctx.rect(0,8*u,W,74*u); ctx.clip(); motifSur(ctx,W,H,u*.6,1); ctx.restore();
    ctx.save(); ctx.fillStyle=degradeOr(ctx,0,H); ctx.fillRect(0,8*u,W,3*u); ctx.restore();
    const items=String(p.texte||"").split("|").map(s=>s.trim()).filter(Boolean), fs=34*u, gap=110*u; ctx.font=`800 ${fs}px ${TITRE}`;
    const largeurs=items.map(s=>ctx.measureText(s.toUpperCase()).width), tot=largeurs.reduce((a,b)=>a+b+gap,0)||1, x0=340*u, dec=(t*(parseFloat(p.vitesse)||120)*u)%tot;
    ctx.save(); ctx.beginPath(); ctx.rect(x0,8*u,W-x0,74*u); ctx.clip();
    for(let rep=0;rep<3;rep++){ let x=x0+rep*tot-dec; items.forEach((s,i)=>{ if(x<W&&x+largeurs[i]>x0-gap){ T(ctx,s.toUpperCase(),x,58*u,{size:fs,align:"left",fill:C0.creme}); etoile(ctx,x+largeurs[i]+gap/2,46*u,11*u,{trou:false,lueur:"rgba(0,0,0,0)"}); } x+=largeurs[i]+gap; }); }
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.moveTo(0,8*u); ctx.lineTo(310*u,8*u); ctx.lineTo(330*u,82*u); ctx.lineTo(0,82*u); ctx.closePath(); ctx.fillStyle=degradeOr(ctx,8*u,82*u); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha=.6+.4*Math.sin(t*4); ctx.fillStyle="#C0392B"; ctx.beginPath(); ctx.arc(34*u,45*u,9*u,0,Math.PI*2); ctx.fill(); ctx.restore();
    T(ctx,"MANSUR · LIVE",56*u,57*u,{size:32*u,align:"left",fill:C0.noir,ls:.06}); }},
 {id:"webcam",nom:"Cadre webcam",d:"Bordure or qui respire, étoiles aux coins, plaque du nom. 640 × 420.",W:640,H:420,dur:4,boucle:true,
  params:[{k:"nom",label:"Nom",def:"MANSUR ESPORT"},{k:"reseau",label:"Réseau",def:"@mansuresport"}],
  draw(ctx,W,H,t,p){ const u=W/640; ctx.clearRect(0,0,W,H); const x=20*u,y=20*u,w=600*u,h=338*u, r=.5+.5*Math.sin(t*Math.PI/2);
    ctx.save(); if(FX.lueur){ ctx.shadowColor=`rgba(${A()},${.35+.45*r})`; ctx.shadowBlur=(10+22*r)*u; } rr(ctx,x,y,w,h,18*u); ctx.lineWidth=(5+2*r)*u; ctx.strokeStyle=degradeOr(ctx,y,y+h); ctx.stroke(); ctx.restore();
    [[x,y],[x+w,y],[x,y+h],[x+w,y+h]].forEach(([a,b],i)=>etoile(ctx,a,b,16*u,{rot:t*(i%2?1:-1)*.8,trou:false}));
    const py=y+h+12*u; ctx.save(); rr(ctx,x+40*u,py,w-80*u,46*u,23*u); ctx.fillStyle="rgba(10,10,15,.94)"; ctx.fill(); ctx.lineWidth=2*u; ctx.strokeStyle="rgba(201,164,92,.8)"; ctx.stroke(); ctx.restore();
    if(RES.or) ctx.drawImage(RES.or,x+56*u,py+5*u,36*u,36*u);
    T(ctx,(p.nom||"").toUpperCase(),x+102*u,py+31*u,{size:19*u,fam:LOGO,w:400,ls:.1,align:"left",fill:C0.creme,maxW:250*u});
    T(ctx,p.reseau||"",x+w-60*u,py+30*u,{size:18*u,fam:SANS,w:700,align:"right",fill:C.or,maxW:180*u}); }},
 {id:"score",nom:"Habillage de score",d:"Se change depuis le chat : écris !score 2 1 ou !map Ascent (streamer et modérateurs seulement).",W:900,H:150,dur:5,boucle:true,
  params:[{k:"e1",label:"Équipe 1",def:"MANSUR"},{k:"e2",label:"Équipe 2",def:"ADVERSAIRE"},{k:"sa",label:"Score 1",def:"0"},{k:"sb",label:"Score 2",def:"0"},{k:"map",label:"Map",def:"Map 1"},{k:"chaine",label:"Chaîne Twitch",def:"mansuresport"}],
  draw(ctx,W,H,t,p){ const u=W/900; ctx.clearRect(0,0,W,H); const x=20*u,y=14*u,w=860*u,h=96*u;
    ctx.save(); ctx.shadowColor="rgba(0,0,0,.6)"; ctx.shadowBlur=24*u; rr(ctx,x,y,w,h,22*u); ctx.fillStyle="#0A0A0F"; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx,x,y,w,h,22*u); ctx.clip(); motifSur(ctx,W,H,u*.5,1);
    const sh=(t%5)/1.2; if(FX.reflet&&sh<1){ const sx=x-150*u+sh*(w+300*u), g=ctx.createLinearGradient(sx-90*u,0,sx+90*u,0); g.addColorStop(0,`rgba(${A()},0)`); g.addColorStop(.5,`rgba(${A()},.25)`); g.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=g; ctx.fillRect(x,y,w,h); }
    ctx.restore(); ctx.save(); rr(ctx,x,y,w,h,22*u); ctx.lineWidth=3*u; ctx.strokeStyle=degradeOr(ctx,y,y+h); ctx.stroke(); ctx.restore();
    const cx=W/2; ctx.save(); rr(ctx,cx-110*u,y-4*u,220*u,h+8*u,18*u); ctx.fillStyle=degradeOr(ctx,y,y+h); ctx.fill(); ctx.restore();
    T(ctx,`${p.sa||0}  –  ${p.sb||0}`,cx,y+h*.72,{size:66*u,fill:C0.noir});
    if(RES.or) ctx.drawImage(RES.or,x+18*u,y+18*u,60*u,60*u);
    T(ctx,(p.e1||"").toUpperCase(),cx-130*u,y+h*.66,{size:44*u,align:"right",fill:C0.creme,maxW:240*u});
    T(ctx,(p.e2||"").toUpperCase(),cx+130*u,y+h*.66,{size:44*u,align:"left",fill:C0.creme,maxW:300*u});
    if(p.map){ ctx.save(); rr(ctx,cx-90*u,y+h+6*u,180*u,30*u,15*u); ctx.fillStyle="rgba(10,10,15,.94)"; ctx.fill(); ctx.lineWidth=1.5*u; ctx.strokeStyle="rgba(201,164,92,.7)"; ctx.stroke(); ctx.restore();
      T(ctx,p.map.toUpperCase(),cx,y+h+27*u,{size:15*u,fam:SANS,w:700,ls:.3,fill:C.or}); } }},
 {id:"scene",nom:"Écran de scène animé",d:"Atelier, planning de stand, annonce ou pause, en boucle pour l'écran du festival.",W:1920,H:1080,dur:12,boucle:true,
  params:[{k:"mode",label:"Écran",def:"atelier",options:[["atelier","Atelier"],["planning","Planning de stand"],["annonce","Annonce"],["pause","Pause / fin"]]},
    {k:"titre",label:"Titre (| pour aller à la ligne)",def:"Atelier|Valorant 1v1"},{k:"sous",label:"Sous-titre",def:"Viens défier l'équipe MANSUR"},
    {k:"lignes",label:"Planning (Heure · Animation | …)",def:"10h · Ouverture du stand|11h · Atelier 1v1|14h · Défi réflexe|16h · Quiz Valorant|18h · Fermeture"},{k:"event",label:"Événement",def:"Japan Otaku Festival · Nice"}],
  draw(ctx,W,H,t,p){ const u=H/1080; fond(ctx,W,H,u);
    etoileContour(ctx,W*.74,H*.5,H*.58,t*.1,.2,3*u); etoileContour(ctx,W*.74,H*.5,H*.4,-t*.16,.14,2*u); particulesOr(ctx,W,H,t,60,u);
    cadre(ctx,W,H,u,{droite:p.event});
    const lx=W*.74, ly=H*.5+Math.sin(t*1.3)*14*u, ls=(p.mode==="planning"?380:500)*u*(.96+.04*Math.sin(t*2)), ap=easeBack(clamp(t/1));
    if(RES.or&&ap>0){ ctx.save(); ctx.globalAlpha=clamp(ap); ctx.shadowColor=`rgba(${A()},${.35+.25*Math.sin(t*2)})`; ctx.shadowBlur=FX.lueur?90*u:0; ctx.drawImage(RES.or,lx-ls*ap/2,ly-ls*ap/2,ls*ap,ls*ap); ctx.restore(); }
    const x=150*u, entre=(k)=>easeOut(clamp((t-.2-k*.18)/.6));
    if(p.mode==="planning"){
      const rows=String(p.lignes||"").split("|").map(l=>l.split(/\s*·\s*/)).filter(r=>r[0]&&r[0].trim()).slice(0,7), actif=Math.floor(t/2)%Math.max(rows.length,1);
      let e=entre(0); ctx.save(); ctx.globalAlpha=e; T(ctx,(p.sous||"Au stand MANSUR").toUpperCase(),x,250*u,{size:26*u,fam:SANS,w:600,ls:.4,fill:C.or,align:"left"}); T(ctx,"PLANNING DU STAND",x-(1-e)*80*u,360*u,{size:110*u,align:"left",fill:C.creme,ombre:true}); ctx.restore();
      rows.forEach(([h,a2],i)=>{ const e2=entre(i+1), y=420*u+i*86*u, on=i===actif;
        ctx.save(); ctx.globalAlpha=e2; ctx.translate(-(1-e2)*120*u,0); rr(ctx,x,y,980*u,70*u,18*u); ctx.fillStyle= on? degradeOr(ctx,y,y+70*u) : DA.pilule; ctx.fill(); ctx.lineWidth=1.5*u; ctx.strokeStyle=`rgba(${A()},.45)`; ctx.stroke();
        T(ctx,(h||"").toUpperCase(),x+30*u,y+48*u,{size:38*u,align:"left",fill: on? C0.noir : C.or}); T(ctx,(a2||"").toUpperCase(),x+200*u,y+48*u,{size:38*u,align:"left",fill: on? C0.noir : C.creme,maxW:740*u}); ctx.restore(); });
      return; }
    const lignesT= p.mode==="pause"? ["Petite pause","On revient vite"] : String(p.titre||"").split("|").filter(s=>s.trim());
    let y=(p.mode==="annonce"?420:400)*u; const fs=(p.mode==="annonce"?190:170)*u;
    lignesT.forEach((l,i)=>{ const e=entre(i); ctx.save(); ctx.globalAlpha=e; T(ctx,l.toUpperCase(),x-(1-e)*140*u,y,{size:fs,align:"left",fill:i===lignesT.length-1&&lignesT.length>1?"or":C.creme,maxW:1050*u,ombre:true}); ctx.restore(); y+=fs*.94; });
    if(FX.reflet){ const sw=((t%4)/1.4); if(sw<1){ ctx.save(); ctx.globalCompositeOperation="source-atop"; const sx=x-300*u+sw*1500*u, g=ctx.createLinearGradient(sx-140*u,0,sx+140*u,0); g.addColorStop(0,`rgba(${A()},0)`); g.addColorStop(.5,`rgba(255,250,230,.28)`); g.addColorStop(1,`rgba(${A()},0)`); ctx.fillStyle=g; ctx.fillRect(x,240*u,1100*u,y-240*u); ctx.restore(); } }
    const e=entre(lignesT.length); ctx.save(); ctx.globalAlpha=e; ctx.fillStyle=DA.or[1]; ctx.fillRect(x,y-fs*.5,140*u*e,4*u);
    T(ctx,(p.mode==="pause"? "Restez avec nous" : p.sous||"").toUpperCase(),x+4*u,y+10*u,{size:36*u,fam:SANS,w:700,ls:.3,fill:C.or,align:"left",maxW:1050*u}); ctx.restore(); }},
 {id:"tireur",nom:"Mascotte tireur",d:"La mascotte entre, vise, tire des rafales, puis repart. Toute seule, ou quand quelqu'un écrit !mansur dans le chat.",W:1920,H:1080,dur:20,boucle:true,durP:p=>Math.max(2,parseFloat(p.intervalle)||20),
  params:[{k:"m",label:"Mascotte",def:"najm",options:[["najm","A · Najm"],["gardien","B · Le Gardien"],["faucon","C · Le Faucon"]]},{k:"cote",label:"Côté",def:"gauche",options:[["gauche","Entre à gauche"],["droite","Entre à droite"]]},
    {k:"duree",label:"Reste à l'écran (s)",def:"7"},{k:"decl",label:"Apparition",def:"minuteur",options:[["minuteur","Toute seule"],["chat","Avec un mot dans le chat"]]},{k:"intervalle",label:"Toute seule : toutes les (s)",def:"20"},
    {k:"mot",label:"Chat : mot à écrire",def:"!mansur"},{k:"attente",label:"Chat : attente entre deux (s)",def:"30"},{k:"chaine",label:"Chat : chaîne Twitch",def:"mansuresport"}],
  draw(ctx,W,H,t,p){ ctx.clearRect(0,0,W,H);
    const iv=Math.max(2,parseFloat(p.intervalle)||20), du=Math.min(iv,Math.max(2.5,parseFloat(p.duree)||7)), cyc=p._passage||0, tc=t; if(tc>du) return;
    const mas=MASCOTTES.find(x=>x.id===p.m)||MASCOTTES[0], k=1.15*H/1080, droite=p.cote==="droite";
    const ent=easeOut(clamp(tc/.6)), sor=easeInOut(clamp((tc-(du-.6))/.6)), dec=(1-ent+sor)*560*k;
    const X0=(40*k)-dec, Y0=H-440*k+8*k;   // coin du repère mascotte (côté gauche, avant miroir)
    const versEcran=(mx,my)=>{ const sx=X0+mx*k; return [droite? W-sx : sx, Y0+my*k]; };
    const versMasc=(sx,sy)=>[((droite? W-sx : sx)-X0)/k,(sy-Y0)/k];
    // cibles de la rafale (différentes à chaque passage)
    const N=4, cibles=Array.from({length:N},(_,j)=>{ const cx=W*(.42+.5*alea(cyc*17+j*3+1)), cy=H*(.12+.42*alea(cyc*29+j*7+2)); return droite? [W-cx,cy] : [cx,cy]; });
    const debutVise=.7, finVise=du-.9, seg=Math.max(.3,(finVise-debutVise)/N), tv=tc-debutVise, j=Math.max(0,Math.min(N-1,Math.floor(tv/seg))), ts=tv-j*seg;
    const [ex,ey,lb]=mas.epauleD, epS=versEcran(ex,ey);
    const angVers=([cx,cy])=>{ const [mx,my]=versMasc(cx,cy); return Math.atan2(-(mx-ex),(my-ey)); };
    const repos=-1.25, aPrec= j===0? repos : angVers(cibles[j-1]), aCible=angVers(cibles[j]), avis= tv<0? repos : aPrec+(aCible-aPrec)*easeInOut(clamp(ts/(seg*.4)));
    const tirs=[]; if(tv>=0&&tc<finVise) for(let q=0;q<3;q++){ const tt=seg*.45+q*.11; if(ts>=tt&&ts<tt+.09) tirs.push(ts-tt); }
    const recul= tirs.length? 9 : 0, P={...POSES.neutre,yeux:"clin",bouche: tirs.length?"ouverte":"sourire",bd:avis,bg:avis+.35};
    // mascotte (miroir si elle entre à droite)
    ctx.save(); if(droite){ ctx.translate(W-X0,Y0); ctx.scale(-k,k); } else { ctx.translate(X0,Y0); ctx.scale(k,k); }
    dessinerMascotte(ctx,mas,P,tc);
    // fusil stylisé original (pas une arme du jeu), tenu dans l'axe du bras
    const hx=ex-Math.sin(avis)*lb, hy=ey+Math.cos(avis)*lb, dir=Math.atan2(Math.cos(avis),-Math.sin(avis));
    const G=1.35; ctx.save(); ctx.translate(hx,hy); ctx.rotate(dir); ctx.scale(G,G); ctx.translate(-recul,0);
    const fer="#1C1926", ln=MK; ctx.lineWidth=4; ctx.strokeStyle=ln; ctx.lineJoin="round";
    ctx.beginPath(); ctx.moveTo(-70,-8); ctx.lineTo(-30,-14); ctx.lineTo(-30,14); ctx.lineTo(-62,18); ctx.closePath(); ctx.fillStyle=fer; ctx.fill(); ctx.stroke();
    rr(ctx,-34,-18,124,30,8); ctx.fillStyle=fer; ctx.fill(); ctx.stroke();
    rr(ctx,88,-9,64,12,4); ctx.fillStyle="#2A2636"; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(18,10); ctx.quadraticCurveTo(30,46,16,58); ctx.lineTo(2,54); ctx.quadraticCurveTo(12,40,4,12); ctx.closePath(); ctx.fillStyle="#2A2636"; ctx.fill(); ctx.stroke();
    rr(ctx,10,-32,34,14,5); ctx.fillStyle="#2A2636"; ctx.fill(); ctx.stroke();
    ctx.fillStyle=degradeOr(ctx,-18,12); ctx.fillRect(-26,-4,104,5); etoile(ctx,60,-3,8,{trou:false,lueur:"rgba(0,0,0,0)"});
    if(tirs.length){ ctx.save(); ctx.translate(156,-3); ctx.rotate(tc*40); cheminEtoile(ctx,0,0,34); ctx.fillStyle=DA.or[0]; ctx.shadowColor=`rgba(${A()},1)`; ctx.shadowBlur=FX.lueur?40:0; ctx.fill(); cheminEtoile(ctx,0,0,16); ctx.fillStyle="#FFFFFF"; ctx.fill(); ctx.restore(); }
    ctx.restore(); ctx.restore();
    // bouche du canon en coordonnées écran, traçantes, impacts, douilles
    const bx=hx+Math.cos(dir)*(156-recul)*G+Math.sin(dir)*3*G, by=hy+Math.sin(dir)*(156-recul)*G-Math.cos(dir)*3*G, bouche=versEcran(bx,by);
    tirs.forEach(dt=>{ const [cx,cy]=cibles[j], a=1-dt/.09;
      ctx.save(); ctx.globalAlpha=a; ctx.lineCap="round"; ctx.strokeStyle=DA.or[0]; ctx.lineWidth=6*k; ctx.shadowColor=`rgba(${A()},.9)`; ctx.shadowBlur=FX.lueur?20:0;
      ctx.beginPath(); ctx.moveTo(...bouche); ctx.lineTo(bouche[0]+(cx-bouche[0])*(.55+dt*5),bouche[1]+(cy-bouche[1])*(.55+dt*5)); ctx.stroke(); ctx.restore(); });
    for(let q=0;q<3;q++){ const ti=seg*.45+q*.11+.07, d=ts-ti; if(tv>=0&&d>=0&&d<.5){ const [cx,cy]=cibles[j], r=(20+160*d)*k;
      ctx.save(); ctx.globalAlpha=1-d/.5; ctx.strokeStyle=DA.or[0]; ctx.lineWidth=5*k*(1-d/.5)+1; ctx.beginPath(); ctx.arc(cx,cy,r,0,Math.PI*2); ctx.stroke();
      if(FX.particules) for(let s2=0;s2<6;s2++){ const a2=s2*Math.PI/3+q; ctx.fillStyle=DA.or[0]; ctx.fillRect(cx+Math.cos(a2)*r*.9-3,cy+Math.sin(a2)*r*.9-3,6,6); } ctx.restore(); } }
    if(FX.particules) for(let q=0;q<9;q++){ const ti=seg*.45+(q%3)*.11+Math.floor(q/3)*seg, d=tv-ti; if(tv>=0&&d>=0&&d<.8){ const [sx,sy]=versEcran(hx,hy), vx=(droite?1:-1)*(120+60*alea(q+cyc))*k;
        ctx.save(); ctx.translate(sx+vx*d,sy-260*k*d+700*k*d*d); ctx.rotate(d*14); ctx.fillStyle=degradeOr(ctx,-8,8); ctx.fillRect(-4*k,-9*k,8*k,18*k); ctx.restore(); } }
  }}
];
const paramsDefaut=a=>Object.fromEntries((a.params||[]).map(x=>[x.k,x.def]));
/* Réglages globaux d'une animation (Studio + obs.html) : couleurs, vitesse, effets, son */
function avecReglages(a,p,fn){ reglerFX(p); if(p.acc||p.fond) appliquerDA("perso",p.fond||"#09080D",p.acc||"#C9A45C"); else appliquerDA("noir");
  try{ return fn(); } finally { appliquerDA("noir"); reglerFX({}); } }
const durBase=(a,p)=> a.durP? a.durP(p) : a.dur;
function dessinerObs(a,ctx,t,p){ const v=parseFloat(p.vit)||1; avecReglages(a,p,()=>a.draw(ctx,a.W,a.H,Math.min(t*v,durBase(a,p)),p)); }
const dureeObs=(a,p)=>durBase(a,p)/(parseFloat(p.vit)||1);
const sonObs=(a,p)=> p.sonperso==="aucun"? null : (p.sonperso || (a.son? a.son(p) : null));
function lienObs(a,p,base){ const q=new URLSearchParams({a:a.id,...p}); return (base||"")+"obs.html?"+q.toString(); }
