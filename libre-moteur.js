/* NAJM Lab · Éditeur libre, partie 1 : le moteur (v3.2)
   1. « Enreg » se fait passer pour un canvas : le modèle dessine dessus, et chaque tracé devient un élément séparé.
   2. dessinerDoc() redessine ces éléments, à n'importe quelle échelle.
   Les modèles d'origine ne sont jamais modifiés : on travaille toujours sur une copie. */
"use strict";

/* ---------- Polices proposées (les trois de MANSUR d'abord) ---------- */
const FONTES=[
  {fam:TITRE, nom:"Big Shoulders · titres MANSUR", poids:[600,700,800,900], club:true},
  {fam:LOGO, nom:"Michroma · logotype MANSUR", poids:[400], club:true},
  {fam:SANS, nom:"Instrument Sans · textes MANSUR", poids:[400,500,600,700], club:true},
  {fam:'"Cinzel"', nom:"Cinzel · élégant", poids:[400,700,900], g:"Cinzel:wght@400;700;900"},
  {fam:'"Inter"', nom:"Inter · neutre", poids:[400,600,800], g:"Inter:wght@400;600;800"},
  {fam:'"Montserrat"', nom:"Montserrat · moderne", poids:[400,600,800,900], g:"Montserrat:wght@400;600;800;900"},
  {fam:'"Anton"', nom:"Anton · affiche", poids:[400], g:"Anton"},
  {fam:'"Bebas Neue"', nom:"Bebas Neue · condensé", poids:[400], g:"Bebas+Neue"},
  {fam:'"Orbitron"', nom:"Orbitron · futuriste", poids:[400,700,900], g:"Orbitron:wght@400;700;900"},
  {fam:'"Press Start 2P"', nom:"Press Start · pixel", poids:[400], g:"Press+Start+2P"},
  {fam:'"Permanent Marker"', nom:"Permanent Marker · feutre", poids:[400], g:"Permanent+Marker"},
  {fam:'"Playfair Display"', nom:"Playfair · classique", poids:[400,700,900], g:"Playfair+Display:wght@400;700;900"}
];
const fonteDe=fam=>FONTES.find(f=>f.fam===fam)||FONTES[0];
const poidsProche=(fam,w)=>{ const p=fonteDe(fam).poids; return p.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a,p[0]); };
async function chargerFonte(fam,w){
  const f=fonteDe(fam);
  if(f.g && !f.lien){ f.lien=new Promise(r=>{ const l=document.createElement("link"); l.rel="stylesheet"; l.href=`https://fonts.googleapis.com/css2?family=${f.g}&display=swap`; l.onload=r; l.onerror=()=>{ f.lien=null; r(); }; document.head.appendChild(l); }); }
  if(f.lien) await f.lien;
  try{ await Promise.race([document.fonts.load(`${w||f.poids[0]} 40px ${fam}`,"Aéô"), new Promise(r=>setTimeout(r,4000))]); }catch(e){}
}

/* ---------- Couleurs et peintures ----------
   uni   {t:"uni",c}            lin {t:"lin",p:[x0,y0,x1,y1],s:[[pos,couleur]…]}   (positions en fraction de la boîte)
   motif {t:"motif",taille,…}   rad {t:"rad",p:[x0,y0,r0,x1,y1,r1],s}             null = aucun remplissage */
const RE_COUL=/^(#[0-9a-f]{3,8}|rgba?\([\d.,\s%]+\))$/i;
function couleurEn(c){ c=String(c||"#000000").trim(); const m=c.match(/^rgba?\(([^)]+)\)/i);
  if(m){ const v=m[1].split(",").map(parseFloat); return {hex:rgbHex(v[0]||0,v[1]||0,v[2]||0), a:v.length>3? v[3] : 1}; }
  if(/^#[0-9a-f]{8}$/i.test(c)) return {hex:c.slice(0,7), a:parseInt(c.slice(7),16)/255};
  return {hex:/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c)? rgbHex(...hexRgb(c)) : "#000000", a:1}; }
function couleurAvec(hex,a){ return a>=1? hex : `rgba(${hexRgb(hex).join(",")},${+a.toFixed(3)})`; }
const invisible=p=> !p || (p.t==="uni"? couleurEn(p.c).a===0 : p.s? p.s.every(s=>couleurEn(s[1]).a===0) : false);
const orLin=()=>({t:"lin",p:[0,0,0,1],s:[0,.45,.78,1].map((o,i)=>[o,DAS.noir.or[i]])});

/* ---------- Images du document : « assets/… » ou « i:xxx » (rangée dans doc.images) ---------- */
let numLibre=0;
const idLibre=()=>"e"+Date.now().toString(36)+(numLibre++).toString(36)+Math.floor(Math.random()*1296).toString(36);
const srcImage=(doc,s)=> s&&s.startsWith("i:")? doc.images[s.slice(2)] : s;
const imgsPretes=new Map();
function prendreImage(doc,s){ const src=srcImage(doc,s); if(!src) return Promise.resolve(null); if(imgsPretes.has(src)) return Promise.resolve(imgsPretes.get(src)); return chargerImg(src).then(i=>{ imgsPretes.set(src,i); return i; }); }
const imagePrete=(doc,s)=>imgsPretes.get(srcImage(doc,s))||null;
function rangerImage(doc,data){ for(const k in doc.images) if(doc.images[k]===data) return "i:"+k; const k=idLibre(); doc.images[k]=data; return "i:"+k; }
/* Copie une image (ou un canvas) dans le document : JPEG si elle est pleine, PNG si elle a de la transparence */
function enDonnees(img,max=2400){
  const w=img.naturalWidth||img.width||1000, h=img.naturalHeight||img.height||1000, k=Math.min(1,max/Math.max(w,h));
  const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(w*k)); c.height=Math.max(1,Math.round(h*k)); c.getContext("2d").drawImage(img,0,0,c.width,c.height);
  const t=document.createElement("canvas"); t.width=t.height=64; const x=t.getContext("2d"); x.drawImage(c,0,0,64,64);
  let plein=true; const d=x.getImageData(0,0,64,64).data; for(let i=3;i<d.length;i+=4) if(d[i]<250){ plein=false; break; }
  return {data: plein? c.toDataURL("image/jpeg",.92) : c.toDataURL("image/png"), w:c.width, h:c.height};
}

/* ---------- Tracés : listes ["M",x,y] ["L",x,y] ["C",…] ["Z"] ---------- */
function arcEnCourbes(cx,cy,rx,ry,a0,a1,sens){
  let d=a1-a0; const T2P=Math.PI*2;
  if(!sens){ if(d>=T2P) d=T2P; else { d%=T2P; if(d<0) d+=T2P; } } else { if(-d>=T2P) d=-T2P; else { d%=T2P; if(d>0) d-=T2P; } }
  const n=Math.max(1,Math.ceil(Math.abs(d)/(Math.PI/6))), p=d/n, k=4/3*Math.tan(p/4), out=[];
  for(let i=0;i<n;i++){ const a=a0+i*p, b=a+p, ca=Math.cos(a), sa=Math.sin(a), cb=Math.cos(b), sb=Math.sin(b);
    if(!i) out.push(["L",cx+rx*ca,cy+ry*sa]);
    out.push(["C",cx+rx*(ca-k*sa),cy+ry*(sa+k*ca),cx+rx*(cb+k*sb),cy+ry*(sb-k*cb),cx+rx*cb,cy+ry*sb]); }
  return out;
}
function rectEnTrace(x,y,w,h,r=0){ r=Math.max(0,Math.min(r,w/2,h/2)); if(!r) return [["M",x,y],["L",x+w,y],["L",x+w,y+h],["L",x,y+h],["Z"]]; const q=Math.PI/2;
  return [["M",x+r,y],["L",x+w-r,y],...arcEnCourbes(x+w-r,y+r,r,r,-q,0).slice(1),["L",x+w,y+h-r],...arcEnCourbes(x+w-r,y+h-r,r,r,0,q).slice(1),["L",x+r,y+h],...arcEnCourbes(x+r,y+h-r,r,r,q,2*q).slice(1),["L",x,y+r],...arcEnCourbes(x+r,y+r,r,r,2*q,3*q).slice(1),["Z"]]; }
function ellipseEnTrace(cx,cy,rx,ry){ const a=arcEnCourbes(cx,cy,rx,ry,0,Math.PI*2); a[0][0]="M"; a.push(["Z"]); return a; }
const transTrace=(d,f)=>d.map(c=>{ const o=[c[0]]; for(let i=1;i<c.length;i+=2){ const p=f(c[i],c[i+1]); o.push(p[0],p[1]); } return o; });
function tracer(ctx,d,sx=1,sy=1){ for(const c of d){ if(c[0]==="M") ctx.moveTo(c[1]*sx,c[2]*sy); else if(c[0]==="L") ctx.lineTo(c[1]*sx,c[2]*sy); else if(c[0]==="C") ctx.bezierCurveTo(c[1]*sx,c[2]*sy,c[3]*sx,c[4]*sy,c[5]*sx,c[6]*sy); else ctx.closePath(); } }
function boiteTrace(d){ let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0,px=0,py=0; const v=(x,y)=>{ x0=Math.min(x0,x); x1=Math.max(x1,x); y0=Math.min(y0,y); y1=Math.max(y1,y); };
  for(const c of d){ if(c[0]==="Z") continue; if(c[0]==="C") for(let i=1;i<8;i++){ const t=i/8,m=1-t; v(m*m*m*px+3*m*m*t*c[1]+3*m*t*t*c[3]+t*t*t*c[5], m*m*m*py+3*m*m*t*c[2]+3*m*t*t*c[4]+t*t*t*c[6]); }
    px=c[c.length-2]; py=c[c.length-1]; v(px,py); }
  return {x:x0,y:y0,w:x1-x0,h:y1-y0}; }

/* ---------- Textes ---------- */
const ctxMesure=document.createElement("canvas").getContext("2d");
const HAUT_T=.82, TOTAL_T=1.02; // boîte d'une ligne, en fraction de la taille
const texteDe=el=> el.maj? String(el.texte).toUpperCase() : String(el.texte);
function lignesTexte(el){
  const c=ctxMesure; c.font=`${el.poids} ${el.taille}px ${el.fam}`; const out=[];
  for(const para of texteDe(el).split("\n")){ if(!el.larg){ out.push(para); continue; }
    let l=""; for(const mot of para.split(/\s+/)){ const t=l? l+" "+mot : mot; if(l && largeur(c,t,el.taille,el.ls)>el.larg+.01){ out.push(l); l=mot; } else l=t; } out.push(l); }
  return out.map(s=>({s,w:largeur(c,s,el.taille,el.ls)}));
}
function mesurerTexte(el){ const l=lignesTexte(el); el.w=Math.max(4, el.larg||0, ...(el.larg? [0] : l.map(x=>x.w))); el.h=((l.length-1)*el.inter+TOTAL_T)*el.taille; return l; }
/* Change un texte sans qu'il « saute » : le haut et le bord d'alignement restent en place */
function changerTexte(el,fn){ const w0=el.w,h0=el.h; fn&&fn(el); mesurerTexte(el);
  const dx= el.align==="left"? (el.w-w0)/2 : el.align==="right"? (w0-el.w)/2 : 0, dy=(el.h-h0)/2, c=Math.cos(el.rot), s=Math.sin(el.rot); el.x+=dx*c-dy*s; el.y+=dx*s+dy*c; }

/* =====================================================================
   L'ENREGISTREUR : un faux canvas qui note chaque tracé
   ===================================================================== */
class Enreg{
  constructor(doc){ this.doc=doc; this.canvas={width:doc.W,height:doc.H}; this.pile=[]; this.d=[]; this.forme=null; this.groupes=[]; this.para=null; this.manques=new Set(); this.imageSmoothingQuality="high";
    this.e={m:[1,0,0,1,0,0],fillStyle:"#000",strokeStyle:"#000",lineWidth:1,lineCap:"butt",lineJoin:"miter",dash:[],globalAlpha:1,shadowColor:"rgba(0,0,0,0)",shadowBlur:0,shadowOffsetX:0,shadowOffsetY:0,font:"10px sans-serif",textAlign:"left",textBaseline:"alphabetic",clips:[],mode:"source-over"}; }
  save(){ this.pile.push({...this.e,m:[...this.e.m],clips:[...this.e.clips]}); }
  restore(){ if(this.pile.length) this.e=this.pile.pop(); ctxMesure.font=this.e.font; }
  mul(b){ const a=this.e.m; this.e.m=[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]]; }
  translate(x,y){ this.mul([1,0,0,1,x,y]); } rotate(a){ this.mul([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]); }
  scale(x,y=x){ if(Math.abs(x-y)>1e-6) this.manques.add("échelle déformée"); this.mul([x,0,0,y,0,0]); }
  setTransform(...m){ if(m.length===6) this.e.m=m; }
  pt(x,y,m=this.e.m){ return [m[0]*x+m[2]*y+m[4], m[1]*x+m[3]*y+m[5]]; }
  setLineDash(d){ this.e.dash=[...d]; } getLineDash(){ return this.e.dash; }
  get font(){ return this.e.font; } set font(f){ this.e.font=f; }
  measureText(s){ ctxMesure.font=this.e.font; return ctxMesure.measureText(s); }
  /* tracés */
  beginPath(){ this.d=[]; this.nomF=null; this.forme=null; this.fait=null; }
  moveTo(x,y){ this.d.push(["M",x,y]); this.forme=null; } lineTo(x,y){ this.d.push([this.d.length?"L":"M",x,y]); this.forme=null; }
  bezierCurveTo(...p){ this.d.push(["C",...p]); this.forme=null; }
  quadraticCurveTo(a,b,x,y){ const [px,py]=this.fin(); this.bezierCurveTo(px+(a-px)*2/3,py+(b-py)*2/3,x+(a-x)*2/3,y+(b-y)*2/3,x,y); }
  closePath(){ if(this.d.length) this.d.push(["Z"]); }
  fin(){ for(let i=this.d.length-1;i>=0;i--) if(this.d[i][0]!=="Z") return this.d[i].slice(-2); return [0,0]; }
  arc(cx,cy,r,a0,a1,s=false){ this.ellipse(cx,cy,r,r,0,a0,a1,s); }
  ellipse(cx,cy,rx,ry,rot,a0,a1,s=false){ const vide=!this.d.length; let c=arcEnCourbes(cx,cy,rx,ry,a0,a1,s);
    if(rot){ const k=Math.cos(rot),z=Math.sin(rot); c=transTrace(c,(x,y)=>[cx+(x-cx)*k-(y-cy)*z,cy+(x-cx)*z+(y-cy)*k]); }
    if(vide) c[0][0]="M"; this.d.push(...c); this.forme= vide&&!rot&&Math.abs(a1-a0)>=Math.PI*2-1e-6? {k:"ellipse",x:cx-rx,y:cy-ry,w:rx*2,h:ry*2} : null; }
  rect(x,y,w,h){ const vide=!this.d.length; this.d.push(...rectEnTrace(x,y,w,h)); this.forme=vide? {k:"rect",x,y,w,h,r:0} : null; }
  arcTo(x1,y1,x2,y2,r){ const [x0,y0]=this.fin(), a=Math.atan2(y0-y1,x0-x1), b=Math.atan2(y2-y1,x2-x1); let an=b-a; while(an>Math.PI) an-=2*Math.PI; while(an<-Math.PI) an+=2*Math.PI;
    if(!r || Math.abs(Math.sin(an))<1e-6) return this.lineTo(x1,y1); const t=r/Math.tan(Math.abs(an)/2), h=r/Math.sin(Math.abs(an)/2), mi=a+an/2, cx=x1+Math.cos(mi)*h, cy=y1+Math.sin(mi)*h;
    const pa=[x1+Math.cos(a)*t,y1+Math.sin(a)*t], pb=[x1+Math.cos(b)*t,y1+Math.sin(b)*t]; const s0=Math.atan2(pa[1]-cy,pa[0]-cx), s1=Math.atan2(pb[1]-cy,pb[0]-cx); this.d.push(...arcEnCourbes(cx,cy,r,r,s0,s1,an>0)); this.forme=null; }
  /* peintures */
  createLinearGradient(...p){ return degradeNote("lin",p); } createRadialGradient(...p){ return degradeNote("rad",p); }
  createPattern(c){ return {g:"motif",taille:c.width}; }
  peinture(s,b){ // b : boîte, en repère du modèle
    if(typeof s==="string") return {t:"uni",c:RE_COUL.test(s)? s : "#000000"};
    const k=Math.hypot(this.e.m[0],this.e.m[1]); if(s.g==="motif") return {t:"motif",taille:s.taille*k,px:-b.x*k,py:-b.y*k};
    const w=b.w||1,h=b.h||1,m=Math.max(w,h),p=s.p, fx=x=>(x-b.x)/w, fy=y=>(y-b.y)/h;
    return s.g==="lin"? {t:"lin",p:[fx(p[0]),fy(p[1]),fx(p[2]),fy(p[3])],s:s.s} : {t:"rad",p:[fx(p[0]),fy(p[1]),p[2]/m,fx(p[3]),fy(p[4]),p[5]/m],s:s.s};
  }
  ombre(){ const e=this.e; if(!(e.shadowBlur||e.shadowOffsetX||e.shadowOffsetY) || couleurEn(e.shadowColor).a===0) return null; return {c:e.shadowColor,b:e.shadowBlur,x:e.shadowOffsetX,y:e.shadowOffsetY}; }
  /* pose un élément à partir de sa boîte dans le repère courant */
  poser(b,plus){ const m=this.e.m, k=Math.hypot(m[0],m[1]), c=this.pt(b.x+b.w/2,b.y+b.h/2), el={id:idLibre(),x:c[0],y:c[1],w:b.w*k,h:b.h*k,rot:Math.atan2(m[1],m[0]),a:this.e.globalAlpha,...plus};
    if(this.groupes.length){ el.g=this.groupes[0].id; el.gn=this.groupes[0].nom; }
    this.decouper(el); this.doc.els.push(el); return el; }
  /* masques de découpe : gardés seulement s'ils cachent vraiment quelque chose */
  decouper(el){ const c=Math.cos(-el.rot), s=Math.sin(-el.rot);
    for(const cl of this.e.clips){ const d=transTrace(cl.d,(x,y)=>{ const p=this.pt(x,y,cl.m), dx=p[0]-el.x, dy=p[1]-el.y; return [dx*c-dy*s,dx*s+dy*c]; });
      const p2=new Path2D(); tracer(p2,d); const X=el.w/2-.6,Y=el.h/2-.6; if([[-X,-Y],[X,-Y],[X,Y],[-X,Y],[0,-Y],[0,Y],[-X,0],[X,0]].every(([x,y])=>ctxMesure.isPointInPath(p2,x,y))) continue;
      if(el.type==="image" && !el.clip){ // image recadrée : la boîte devient le cadre, l'image glisse à l'intérieur
        const b=boiteTrace(d), cx=b.x+b.w/2, cy=b.y+b.h/2; el.im=[-el.w/2-cx,-el.h/2-cy,el.w,el.h]; const r=Math.cos(el.rot),z=Math.sin(el.rot); el.x+=cx*r-cy*z; el.y+=cx*z+cy*r; el.w=b.w; el.h=b.h;
        el.clip={d:transTrace(d,(x,y)=>[x-cx,y-cy])}; el.w0=b.w; el.h0=b.h; }
      else if(!el.clip){ el.clip={d}; el.w0=el.w0||el.w; el.h0=el.h0||el.h; } else this.manques.add("double découpe"); } }
  verif(){ if(this.e.mode!=="source-over") this.manques.add("mélange "+this.e.mode); }
  set globalCompositeOperation(v){ this.e.mode=v; } get globalCompositeOperation(){ return this.e.mode; }
  peindre(quoi,arg){ this.verif(); const e=this.e, k=Math.hypot(e.m[0],e.m[1]); if(arg instanceof Path2D){ this.manques.add("tracé fermé"); return; } if(!this.d.length) return;
    const f=this.forme, b=f? {x:f.x,y:f.y,w:f.w,h:f.h} : boiteTrace(this.d);
    if(quoi==="stroke" && this.fait && this.fait.a===e.globalAlpha && this.doc.els[this.doc.els.length-1]===this.fait){ const el=this.fait; el.trait=this.peinture(e.strokeStyle,b); el.lw=e.lineWidth*k; el.join=e.lineJoin; el.cap=e.lineCap; if(e.dash.length) el.tirets=e.dash.map(x=>x*k); el.ombreT=this.ombre(); this.fait=null; return; }
    const pe=this.peinture(quoi==="fill"? e.fillStyle : e.strokeStyle,b); if(invisible(pe)) return;
    const el={fond:null,trait:null,lw:0,ombre:null};
    if(f){ el.type=f.k; if(f.k==="rect") el.r=(f.r||0)*k; el.nom=f.k==="rect"? "Rectangle" : "Cercle"; }
    else { const cx=b.x+b.w/2, cy=b.y+b.h/2; el.type="trace"; el.d=transTrace(this.d,(x,y)=>[(x-cx)*k,(y-cy)*k]); el.w0=b.w*k; el.h0=b.h*k; el.nom= this.nomF||(this.d.length===2? "Ligne" : "Forme"); if(arg==="evenodd") el.pair=1; }
    if(quoi==="fill") el.fond=pe; else { el.trait=pe; el.lw=e.lineWidth*k; el.join=e.lineJoin; el.cap=e.lineCap; if(e.dash.length) el.tirets=e.dash.map(x=>x*k); }
    el.ombre=this.ombre(); const p=this.poser(b,el); if(quoi==="fill") this.fait=p; }
  fill(a){ this.peindre("fill",a); } stroke(a){ this.peindre("stroke",a); }
  fillRect(x,y,w,h){ const g=[this.d,this.forme,this.fait]; this.beginPath(); this.rect(x,y,w,h); this.fill(); [this.d,this.forme,this.fait]=g; }
  strokeRect(x,y,w,h){ const g=[this.d,this.forme,this.fait]; this.beginPath(); this.rect(x,y,w,h); this.stroke(); [this.d,this.forme,this.fait]=g; }
  clearRect(){}
  clip(){ this.e.clips.push({d:this.d,m:[...this.e.m]}); }
  drawImage(img,...a){ this.verif(); if(!img) return; let sr=null,x,y,w,h; if(a.length===8){ sr=a.slice(0,4); [x,y,w,h]=a.slice(4); } else [x,y,w=img.width,h=img.height]=a;
    let src; const base=new URL("assets/",document.baseURI).href;
    if(img instanceof HTMLImageElement && img.src.startsWith(base)) src="assets/"+img.src.slice(base.length); else src=rangerImage(this.doc,enDonnees(img,4096).data);
    const nom=/joueurs\//.test(src)? "Photo" : /logo/.test(src)? "Logo" : "Image"; const el=this.poser({x,y,w,h},{type:"image",src,nom,ombre:this.ombre()}); if(sr) el.sr=sr; }
  fillText(s,x,y){ this.texteBrut(s,x,y,{fill:this.e.fillStyle}); } strokeText(s,x,y){ this.texteBrut(s,x,y,{contour:this.e.strokeStyle,lw:this.e.lineWidth}); }
  texteBrut(s,x,y,o){ const m=this.e.font.match(/^(\d+)?\s*([\d.]+)px\s+(.+)$/); if(!m) return; const size=+m[2], b=this.e.textBaseline; this.ecrire(s,x,b==="middle"? y+size*.35 : b==="top"? y+size*.78 : y,{size,fam:m[3],w:+(m[1]||400),align:this.e.textAlign,...o}); }
  /* T() du moteur : même calcul, mais on garde le texte entier et modifiable */
  ecrire(s,x,y,o={}){
    s=String(s??""); if(!s) return {w:0,size:0}; let size=o.size||40; const fam=o.fam||TITRE, w=o.w||(fam===TITRE?800:500), ls=o.ls||0, c=ctxMesure;
    c.font=`${w} ${size}px ${fam}`; let wid=largeur(c,s,size,ls); if(o.maxW&&wid>o.maxW){ size*=o.maxW/wid; c.font=`${w} ${size}px ${fam}`; wid=largeur(c,s,size,ls); } this.e.font=c.font;
    const align=o.align||"center", x0= align==="center"? x-wid/2 : align==="right"? x-wid : x, k=Math.hypot(this.e.m[0],this.e.m[1]);
    const fill= o.fill==="or"? {t:"lin",p:[0,0,0,1],s:[0,.45,.78,1].map((q,i)=>[q,DA.or[i]])} : typeof o.fill==="object"&&o.fill? this.peinture(o.fill,{x:x0,y:y-size*.78,w:wid,h:size*.83}) : {t:"uni",c:o.fill||C.creme};
    const a0=this.e.globalAlpha; this.e.globalAlpha*=o.alpha??1;
    const props={type:"texte",texte:s,fam,poids:w,taille:size*k,ls,align,inter:1.15,larg:0,fond:o.contour? null : fill,trait:o.contour? this.peinture(o.contour,{x:x0,y:y-size*.78,w:wid,h:size*.83}) : null,lw:(o.lw||2)*k*(o.contour?1:0),join:this.e.lineJoin,
      ombre: o.ombre? {c:DA.ombre||"rgba(0,0,0,.55)",b:size*.25,x:0,y:size*.06} : this.ombre()};
    // suite d'un paragraphe coupé en lignes : on recolle les lignes dans un seul texte
    const P=this.para; if(P){ const pareil=j=>P.out[j]===s||P.out[j].toUpperCase()===s;
      if(P.el && P.el===this.doc.els[this.doc.els.length-1]){ let j=P.i+1; while(j<P.out.length&&P.out[j]==="") j++;
        const n=j-P.i, el=P.el, dy=(y-P.y)/n, meme=JSON.stringify([props.taille,props.fond,props.trait,props.ombre,align,fam,w,ls]);
        if(j<P.out.length && pareil(j) && meme===P.meme && Math.abs(P.x-x)<.01 && dy>size*.8 && dy<size*2.2 && this.e.globalAlpha===el.a && (P.dy===undefined||Math.abs(P.dy-dy)<.01)){
          for(let q=P.i;q<j;q++) el.texte+= P.brk[q]? "\n" : " "; el.texte+=s; P.i=j; P.y=y; P.dy=dy; P.lignes.push(...Array(n-1).fill(""),s); el.inter=dy/size;
          el.larg=P.maxW*k; if(lignesTexte(el).map(l=>l.s).join("\n")!==P.lignes.join("\n")){ el.larg=0; el.texte=P.lignes.join("\n"); }
          mesurerTexte(el); const bx= align==="center"? x-el.w/k/2 : align==="right"? x-el.w/k : x, c2=this.pt(bx+el.w/k/2,P.y0-size*HAUT_T+el.h/k/2); el.x=c2[0]; el.y=c2[1];
          this.e.globalAlpha=a0; return {w:wid,size}; } }
      const i0=P.out.findIndex(l=>l!==""); if(!P.el && i0>=0 && pareil(i0)){ const el=this.poser({x:x0,y:y-size*HAUT_T,w:wid,h:size*TOTAL_T},props); Object.assign(P,{el,i:i0,x,y,y0:y,lignes:[s],meme:JSON.stringify([props.taille,props.fond,props.trait,props.ombre,align,fam,w,ls])}); this.e.globalAlpha=a0; return {w:wid,size}; } }
    this.poser({x:x0,y:y-size*HAUT_T,w:wid,h:size*TOTAL_T},props); this.e.globalAlpha=a0; return {w:wid,size};
  }
  groupe(nom,fn){ this.groupes.push({id:idLibre(),nom}); try{ const r=fn(); if(r&&r.then) return r.finally(()=>this.groupes.pop()); this.groupes.pop(); return r; }catch(e){ this.groupes.pop(); throw e; } }
}
for(const k of ["fillStyle","strokeStyle","lineWidth","lineCap","lineJoin","globalAlpha","shadowColor","shadowBlur","shadowOffsetX","shadowOffsetY","textAlign","textBaseline"])
  Object.defineProperty(Enreg.prototype,k,{get(){ return this.e[k]; },set(v){ this.e[k]=v; }});
function degradeNote(g,p){ return {g,p,s:[],addColorStop(o,c){ this.s.push([o,c]); }}; }

/* Branche l'enregistreur sur les aides de dessin. Avec un vrai canvas, chaque aide se comporte exactement comme avant. */
let librePret=false;
function brancherLibre(){
  if(librePret) return; librePret=true;
  const sur1=(f,g)=>function(ctx,...a){ return ctx instanceof Enreg? g(f,ctx,...a) : f(ctx,...a); };
  const grp=nom=>(f,ctx,...a)=>ctx.groupe(nom,()=>f(ctx,...a));
  T=sur1(T,(f,ctx,s,x,y,o)=>ctx.ecrire(s,x,y,o));
  rr=sur1(rr,(f,ctx,x,y,w,h,r)=>{ ctx.beginPath(); ctx.d.push(...rectEnTrace(x,y,w,h,r)); ctx.forme={k:"rect",x,y,w,h,r}; });
  lignes=sur1(lignes,(f,ctx,texte,maxW,...a)=>{ const out=[],brk=[]; for(const p of String(texte||"").split("\n")){ const l=f(ctx,p,maxW,...a); out.push(...l); l.forEach((_,i)=>brk.push(i===l.length-1)); } ctx.para={out,brk,maxW}; return out; });
  pilule=sur1(pilule,grp("Bouton")); medaillon=sur1(medaillon,grp("Médaillon")); photoJoueur=sur1(photoJoueur,grp("Photo")); etoile=sur1(etoile,grp("Étoile"));
  cheminEtoile=sur1(cheminEtoile,(f,ctx,...a)=>{ f(ctx,...a); ctx.nomF="Étoile"; });
  fondu=sur1(fondu,(f,ctx,...a)=>{ const n=ctx.doc.els.length; f(ctx,...a); ctx.doc.els.slice(n).forEach(e=>{ e.nom="Dégradé du bas"; e.verrou=1; }); });
  cadre=sur1(cadre,(f,ctx,...a)=>{ const n=ctx.doc.els.length; f(ctx,...a); const e=ctx.doc.els[n]; if(e&&e.type==="rect"&&!e.fond) e.nom="Cadre"; });
  fond=sur1(fond,(f,ctx,...a)=>{ const n=ctx.doc.els.length; f(ctx,...a); let rad=0;
    ctx.doc.els.slice(n).forEach(e=>{ e.verrou=1; e.fd=1; e.nom= e.type==="image"? "Logo en filigrane" : e.fond.t==="motif"? "Motif étoiles" : e.fond.t==="uni"? "Fond" : (rad++? "Lueur" : "Lumière du fond"); }); });
  // Un QR code reste un seul élément : séparer ses carrés le rendrait illisible. On garde son lien pour pouvoir le changer.
  qrDans=(f=>async function(ctx,url,x,y,taille){ if(!(ctx instanceof Enreg)) return f(ctx,url,x,y,taille); const q=await fabriquerQR(ctx.doc,url); if(!q) return; const p=taille*QR_MARGE;
    ctx.poser({x:x-p,y:y-p,w:taille+2*p,h:taille+2*p},{type:"image",src:q,nom:"QR code",qr:url,ombre:null}); })(qrDans);
  // Une mascotte est un personnage : un seul élément
  dessinerMascotte=sur1(dessinerMascotte,(f,ctx,m,P,t)=>{ const cv=document.createElement("canvas"); cv.width=1200; cv.height=1320; const x=cv.getContext("2d"); x.scale(3,3); f(x,m,P,t); ctx.drawImage(cv,0,0,400,440); });
}
const QR_MARGE=.08;
async function fabriquerQR(doc,url){ if(!matriceQR(url)) return null; const S=1000, t=S/(1+2*QR_MARGE), c=document.createElement("canvas"); c.width=c.height=S; await qrDans(c.getContext("2d"),url,t*QR_MARGE,t*QR_MARGE,t); return rangerImage(doc,c.toDataURL("image/png")); }

const couvrePage=(doc,e,k=.95)=>{ const b=boiteEl(e); return Math.min(b.x+b.w,doc.W)-Math.max(b.x,0)>=doc.W*k && Math.min(b.y+b.h,doc.H)-Math.max(b.y,0)>=doc.H*k; };
function docVide(fmt,nom){ const F=FORMATS[fmt]; return {app:"najm-lab-libre",v:1,id:idLibre(),nom:nom||"Sans titre",fmt,W:F.w,H:F.h,fond:{t:"uni",c:"#0A0A0F"},els:[],images:{},depart:null,modele:null,modif:Date.now()}; }

/* Transforme un modèle rempli en document modifiable */
async function decouperModele(m,fmt,valeurs){
  brancherLibre(); const doc=docVide(fmt,m.nom); doc.fond=null; doc.modele=m.id; const r=new Enreg(doc);
  await enFile(async()=>{ appliquerDA(m.transparent? "noir" : (valeurs.da||"noir"), valeurs.couleurFond, valeurs.couleurAccent); try{ await m.dessin(r,doc.W,doc.H,valeurs); } finally { appliquerDA("noir"); } });
  const e0=doc.els[0]; if(e0&&e0.type==="rect"&&e0.fond&&e0.fond.t!=="motif"&&!e0.trait&&!e0.r&&!e0.rot&&e0.a===1&&Math.abs(e0.w-doc.W)<.5&&Math.abs(e0.h-doc.H)<.5&&Math.abs(e0.x-doc.W/2)<.5&&Math.abs(e0.y-doc.H/2)<.5){ doc.fond=e0.fond; doc.els.shift(); }
  rangerElements(doc); doc.depart=JSON.parse(JSON.stringify({fond:doc.fond,els:doc.els})); doc.limites=[...r.manques]; return doc;
}
/* Regroupe ce qui va ensemble (cadre + photo, séries de petites formes) et verrouille les grands dégradés de fond */
function rangerElements(doc){
  const E=doc.els, proche=(a,b)=>Math.abs(a.x-b.x)<4&&Math.abs(a.y-b.y)<4&&Math.abs(a.w-b.w)<8&&Math.abs(a.h-b.h)<8;
  E.forEach((e,i)=>{ if(e.type!=="image"||!e.im||e.g) return; const g=idLibre(); [E[i-1],e,E[i+1]].forEach(x=>{ if(x&&!x.g&&(x===e||proche(x,e))){ x.g=g; x.gn="Photo"; } }); });
  for(let i=0;i<E.length;){ const e=E[i]; let j=i; if(!e.g&&!e.verrou&&["rect","ellipse","trace"].includes(e.type)) while(j<E.length&&E[j].type===e.type&&!E[j].g&&!E[j].verrou&&!!E[j].trait===!!e.trait) j++;
    if(j-i>=5){ const g=idLibre(); for(let k=i;k<j;k++){ E[k].g=g; E[k].gn="Décor"; } if(E.slice(i,j).some(x=>Math.max(x.w,x.h)>Math.max(doc.W,doc.H)*.5)) for(let k=i;k<j;k++) E[k].verrou=1; } i=Math.max(j,i+1); }
  E.forEach(e=>{ if(e.verrou||!["rect","ellipse"].includes(e.type)||!e.fond||e.fond.t==="uni") return; const voile=e.fond.s&&e.fond.s.some(s=>couleurEn(s[1]).a<.1); if(couvrePage(doc,e)||(voile&&!e.trait&&!e.r&&e.w*e.h>doc.W*doc.H*.05)){ e.verrou=1; if(e.nom==="Rectangle") e.nom= e.fond.t==="motif"? "Motif étoiles" : "Lueur"; } });
}

/* =====================================================================
   LE RENDU
   ===================================================================== */
const tuiles=new Map();
function tuile(taille,c){ const t=Math.max(24,Math.round(taille)), k=t+(c||""); if(!tuiles.has(k)){ if(tuiles.size>40) tuiles.clear(); const m=tuileMotif(t/120); if(c){ const x=m.getContext("2d"); x.globalCompositeOperation="source-in"; x.fillStyle=c; x.fillRect(0,0,t,t); } tuiles.set(k,m); } return tuiles.get(k); }
/* boîte b = {x,y,w,h} dans le repère courant */
function stylePeinture(ctx,p,b){
  if(p.t==="uni") return p.c;
  if(p.t==="motif"){ const t=tuile(p.taille,p.c), g=ctx.createPattern(t,"repeat"), k=p.taille/t.width; g.setTransform(new DOMMatrix([k,0,0,k,b.x+(p.px||0),b.y+(p.py||0)])); return g; }
  const X=v=>b.x+v*b.w, Y=v=>b.y+v*b.h, m=Math.max(b.w,b.h)||1, q=p.p, g= p.t==="lin"? ctx.createLinearGradient(X(q[0]),Y(q[1]),X(q[2]),Y(q[3])) : ctx.createRadialGradient(X(q[0]),Y(q[1]),Math.max(0,q[2]*m),X(q[3]),Y(q[4]),Math.max(0,q[5]*m));
  p.s.forEach(([o,c])=>g.addColorStop(Math.max(0,Math.min(1,o)),c)); return g;
}
function mettreOmbre(ctx,o,k){ if(o){ ctx.shadowColor=o.c; ctx.shadowBlur=o.b*k; ctx.shadowOffsetX=(o.x||0)*k; ctx.shadowOffsetY=(o.y||0)*k; } else { ctx.shadowColor="rgba(0,0,0,0)"; ctx.shadowBlur=ctx.shadowOffsetX=ctx.shadowOffsetY=0; } }
function cheminEl(ctx,el){ const w=el.w,h=el.h; ctx.beginPath();
  if(el.type==="rect"){ const r=Math.min(el.r||0,w/2,h/2); if(r>0) rr(ctx,-w/2,-h/2,w,h,r); else ctx.rect(-w/2,-h/2,w,h); }
  else if(el.type==="ellipse") ctx.ellipse(0,0,w/2,h/2,0,0,Math.PI*2);
  else if(el.type==="trace") tracer(ctx,el.d, el.w0>.01? w/el.w0 : 1, el.h0>.01? h/el.h0 : 1); }
function teinter(img,c,w,h){ const t=document.createElement("canvas"); t.width=Math.max(1,Math.min(3000,Math.ceil(w))); t.height=Math.max(1,Math.min(3000,Math.ceil(h))); const x=t.getContext("2d"); x.drawImage(img,0,0,t.width,t.height); x.globalCompositeOperation="source-in"; x.fillStyle=c; x.fillRect(0,0,t.width,t.height); return t; }
function dessinerEl(ctx,doc,el,k){
  if(el.cache) return; ctx.save(); ctx.globalAlpha=el.a??1; ctx.translate(el.x,el.y); if(el.rot) ctx.rotate(el.rot); if(el.mx||el.my) ctx.scale(el.mx?-1:1,el.my?-1:1);
  const sx=el.w0>.01? el.w/el.w0 : 1, sy=el.h0>.01? el.h/el.h0 : 1;
  if(el.type==="texte") dessinerTexte(ctx,el,k);
  else if(el.type==="image"){ let img=imagePrete(doc,el.src); if(img){
      const decoupe=()=>{ if(el.clip){ ctx.beginPath(); tracer(ctx,el.clip.d,sx,sy); } };
      if(el.clip && el.ombre){ ctx.save(); mettreOmbre(ctx,el.ombre,k); decoupe(); ctx.fillStyle="#000"; if(el.im) ctx.fill(); ctx.restore(); }
      if(el.clip){ decoupe(); ctx.clip(); } else mettreOmbre(ctx,el.ombre,k);
      const [x,y,w,h]= el.im? [el.im[0]*sx,el.im[1]*sy,el.im[2]*sx,el.im[3]*sy] : [-el.w/2,-el.h/2,el.w,el.h];
      if(el.teinte) img=teinter(img,el.teinte,w*k,h*k);
      el.sr&&!el.teinte? ctx.drawImage(img,...el.sr,x,y,w,h) : ctx.drawImage(img,x,y,w,h); } }
  else { if(el.clip){ ctx.beginPath(); tracer(ctx,el.clip.d,sx,sy); ctx.clip(); } const b={x:-el.w/2,y:-el.h/2,w:el.w,h:el.h}; cheminEl(ctx,el);
    if(el.fond){ mettreOmbre(ctx,el.ombre,k); ctx.fillStyle=stylePeinture(ctx,el.fond,b); el.pair? ctx.fill("evenodd") : ctx.fill(); }
    if(el.trait&&el.lw>0){ mettreOmbre(ctx,el.fond? el.ombreT : el.ombre,k); ctx.lineWidth=el.lw; ctx.lineJoin=el.join||"miter"; ctx.lineCap=el.cap||"butt"; if(el.tirets) ctx.setLineDash(el.tirets); ctx.strokeStyle=stylePeinture(ctx,el.trait,b); ctx.stroke(); } }
  ctx.restore();
}
function dessinerTexte(ctx,el,k){
  const L=lignesTexte(el), s=el.taille; if(el.clip){ ctx.beginPath(); tracer(ctx,el.clip.d,el.w/el.w0,el.h/el.h0); ctx.clip(); }
  ctx.font=`${el.poids} ${s}px ${el.fam}`; ctx.textAlign="left"; ctx.textBaseline="alphabetic"; ctx.lineJoin=el.join||"round";
  const passe=(trait)=>L.forEach((l,i)=>{ if(!l.s) return; const y=-el.h/2+(HAUT_T+i*el.inter)*s, x= el.align==="left"? -el.w/2 : el.align==="right"? el.w/2-l.w : -l.w/2, b={x,y:y-s*.78,w:l.w,h:s*.83};
    if(trait){ ctx.strokeStyle=stylePeinture(ctx,el.trait,b); ctx.lineWidth=el.lw; } else ctx.fillStyle=stylePeinture(ctx,el.fond,b);
    const f=trait? "strokeText" : "fillText"; if(!el.ls) ctx[f](l.s,x,y); else { let cx=x; for(const ch of l.s){ ctx[f](ch,cx,y); cx+=ctx.measureText(ch).width+el.ls*s; } } });
  mettreOmbre(ctx,el.ombre,k); if(el.trait&&el.lw>0){ passe(true); if(el.fond) mettreOmbre(ctx,null,k); } if(el.fond) passe(false);
}
function dessinerDoc(ctx,doc,k){ ctx.setTransform(k,0,0,k,0,0); ctx.clearRect(0,0,doc.W,doc.H); ctx.imageSmoothingQuality="high"; if(doc.fond){ ctx.fillStyle=stylePeinture(ctx,doc.fond,{x:0,y:0,w:doc.W,h:doc.H}); ctx.fillRect(0,0,doc.W,doc.H); } for(const el of doc.els) dessinerEl(ctx,doc,el,k); }
async function preparerDoc(doc,remesurer){ const f=new Map(); doc.els.forEach(e=>{ if(e.type==="texte") f.set(e.fam+e.poids,[e.fam,e.poids]); });
  await Promise.all([...[...f.values()].map(x=>chargerFonte(...x)),...doc.els.filter(e=>e.type==="image").map(e=>prendreImage(doc,e.src))]); if(remesurer) doc.els.forEach(e=>{ if(e.type==="texte") changerTexte(e); }); }
async function docEnCanvas(doc,k=1){ await preparerDoc(doc); const c=document.createElement("canvas"); c.width=Math.max(1,Math.round(doc.W*k)); c.height=Math.max(1,Math.round(doc.H*k)); dessinerDoc(c.getContext("2d"),doc,k); return c; }

/* ---------- Géométrie ---------- */
function coinsEl(el){ const c=Math.cos(el.rot),s=Math.sin(el.rot),w=el.w/2,h=el.h/2; return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,y])=>[el.x+x*c-y*s,el.y+x*s+y*c]); }
function boiteEl(el){ const p=coinsEl(el), xs=p.map(q=>q[0]), ys=p.map(q=>q[1]), x=Math.min(...xs), y=Math.min(...ys); return {x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}; }
function boiteDe(els){ const b=els.map(boiteEl), x=Math.min(...b.map(q=>q.x)), y=Math.min(...b.map(q=>q.y)); return {x,y,w:Math.max(...b.map(q=>q.x+q.w))-x,h:Math.max(...b.map(q=>q.y+q.h))-y}; }
function versLocal(el,X,Y){ const dx=X-el.x,dy=Y-el.y,c=Math.cos(el.rot),s=Math.sin(el.rot); return [dx*c+dy*s,-dx*s+dy*c]; }
/* Le point touche-t-il l'élément ? (un contour vide ne s'attrape que par son bord) */
function toucheEl(el,X,Y,tol){ const [x,y]=versLocal(el,X,Y), w=el.w/2,h=el.h/2; if(Math.abs(x)>w+tol||Math.abs(y)>h+tol) return false;
  if(el.type==="texte"||el.type==="image") return true; const b=Math.max(tol,el.lw/2+tol*.5);
  if(el.type==="rect") return !!el.fond || Math.abs(x)>w-b || Math.abs(y)>h-b;
  if(el.w<tol*3||el.h<tol*3) return true;
  const c=ctxMesure; c.save(); c.setTransform(1,0,0,1,0,0); cheminEl(c,el); c.lineWidth=b*2; const ok=(el.fond&&c.isPointInPath(x,y))||c.isPointInStroke(x,y); c.restore(); return ok; }
/* Agrandit un élément avec tout ce qui va avec (texte, contour, arrondi, ombre) */
function echelleEl(el,k){ el.w*=k; el.h*=k; if(el.lw) el.lw*=k; if(el.r) el.r*=k; if(el.tirets) el.tirets=el.tirets.map(x=>x*k); for(const o of [el.ombre,el.ombreT]) if(o){ o.b*=k; o.x*=k; o.y*=k; }
  if(el.fond&&el.fond.t==="motif"){ el.fond.taille*=k; el.fond.px*=k; el.fond.py*=k; } if(el.type==="texte"){ el.taille*=k; el.larg*=k; if(el.clip){ el.w0=el.w0||el.w; } } }

/* ---------- Lecture d'un fichier projet : on ne garde que ce qu'on connaît (le fichier vient peut-être d'ailleurs) ---------- */
function nettoyerDoc(o){
  if(!o||o.app!=="najm-lab-libre"||!Array.isArray(o.els)) throw new Error("fichier");
  const n=(v,d=0,a=-1e5,b=1e5)=>{ v=Number(v); return Number.isFinite(v)? Math.max(a,Math.min(b,v)) : d; }, t=(v,d="",l=80)=>String(v??d).slice(0,l), coul=(c,d="#C9A45C")=>RE_COUL.test(String(c))? String(c) : d;
  const nums=(v,l)=>Array.isArray(v)&&v.length===l? v.map(x=>n(x)) : null;
  const pe=p=>{ if(!p||typeof p!=="object") return null; if(p.t==="uni") return {t:"uni",c:coul(p.c)}; if(p.t==="motif") return {t:"motif",taille:n(p.taille,120,4,4000),px:n(p.px),py:n(p.py),...(p.c? {c:coul(p.c)} : {})};
    const q=nums(p.p,p.t==="rad"?6:4); if(!["lin","rad"].includes(p.t)||!q||!Array.isArray(p.s)) return null; return {t:p.t,p:q,s:p.s.slice(0,12).map(s=>[n(s&&s[0],0,0,1),coul(s&&s[1])])}; };
  const om=x=>x&&typeof x==="object"? {c:coul(x.c,"rgba(0,0,0,.5)"),b:n(x.b,0,0,2000),x:n(x.x),y:n(x.y)} : null;
  const tr=d=>Array.isArray(d)? d.slice(0,5000).map(c=>{ const l={M:2,L:2,C:6,Z:0}[c&&c[0]]; if(l===undefined) throw new Error("tracé"); return [c[0],...Array.from({length:l},(_,i)=>n(c[i+1]))]; }) : [];
  const images={}; for(const k of Object.keys(o.images||{}).slice(0,400)) if(/^[a-z0-9]{1,40}$/i.test(k)&&/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(o.images[k])) images[k]=o.images[k];
  const src=s=>{ s=String(s||""); return /^assets\/[\w./-]+$/.test(s)&&!s.includes("..")? s : s.startsWith("i:")&&images[s.slice(2)]? s : ""; };
  const lire=liste=>{ const g={}; return liste.slice(0,3000).map(e=>{ if(!e||!["texte","rect","ellipse","trace","image"].includes(e.type)) return null;
    const r={id:idLibre(),type:e.type,x:n(e.x),y:n(e.y),w:n(e.w,10,0),h:n(e.h,10,0),rot:n(e.rot),a:n(e.a,1,0,1),nom:t(e.nom),ombre:om(e.ombre)};
    for(const k of ["verrou","cache","fd","mx","my","prop","maj","pair"]) if(e[k]) r[k]=1; if(e.g){ const k="g"+t(e.g); r.g=g[k]||(g[k]=idLibre()); r.gn=t(e.gn,"Groupe"); }
    if(e.w0!==undefined){ r.w0=n(e.w0,0,0); r.h0=n(e.h0,0,0); } if(e.clip) r.clip={d:tr(e.clip.d)};
    if(e.type==="image"){ r.src=src(e.src); if(!r.src) return null; r.im=nums(e.im,4)||undefined; r.sr=nums(e.sr,4)||undefined; if(e.teinte) r.teinte=coul(e.teinte); if(e.qr) r.qr=t(e.qr,"",600); if(e.masque) r.masque=t(e.masque,"",12); return r; }
    r.fond=pe(e.fond); r.trait=pe(e.trait); r.lw=n(e.lw,0,0,2000); r.join=["round","bevel"].includes(e.join)? e.join : "miter"; r.cap=["round","square"].includes(e.cap)? e.cap : "butt"; r.ombreT=om(e.ombreT); if(Array.isArray(e.tirets)&&e.tirets.length) r.tirets=e.tirets.slice(0,8).map(x=>n(x,4,.1));
    if(e.type==="rect") r.r=n(e.r,0,0); if(e.type==="trace") r.d=tr(e.d);
    if(e.type==="texte"){ r.texte=t(e.texte,"",5000); r.fam=fonteDe(e.fam).fam; r.poids=poidsProche(r.fam,n(e.poids,800)); r.taille=n(e.taille,40,1,5000); r.ls=n(e.ls,0,-1,5); r.inter=n(e.inter,1.15,.3,5); r.larg=n(e.larg,0,0); r.align=["left","right"].includes(e.align)? e.align : "center"; }
    return r; }).filter(Boolean); };
  const fmt=FORMATS[o.fmt]? o.fmt : "post", F=FORMATS[fmt];
  return {app:"najm-lab-libre",v:1,id:idLibre(),nom:t(o.nom,"Sans titre"),fmt,W:F.w,H:F.h,fond:pe(o.fond),els:lire(o.els),images,depart:o.depart&&Array.isArray(o.depart.els)? {fond:pe(o.depart.fond),els:lire(o.depart.els)} : null,modele:o.modele? t(o.modele) : null,modif:Date.now()};
}
