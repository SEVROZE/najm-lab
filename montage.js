"use strict";
/* =====================================================================
   OUTIL MONTAGE : intros, outros et transitions à personnaliser
   (fond, textes, couleur, format, vitesse, son) puis export vidéo.
   Dépend de moteur.js et du script principal (fondRS, calque, avecDaNoire…).
   ===================================================================== */
const MT_FORMATS={v:{n:"9:16 · TikTok, Reels",W:1080,H:1920},h:{n:"16:9 · YouTube",W:1920,H:1080},c:{n:"1:1 · Post",W:1080,H:1080}};
const MT_FONDS={nuit:"Nuit étoilée",violet:"Violet motif",noir:"Noir doré",noirpur:"Noir profond",or:"Or",image:"Ma photo",transparent:"Transparent"};
const MT_ENCRES={or:"Or",argent:"Argent",creme:"Crème"};
const MT_VITESSES={.75:"Lente",1:"Normale",1.35:"Rapide"};
/* Chaque modèle : durée (s), sons [id, instant], textes par défaut, dessin(ctx,W,H,t,o) */
const MT_MODELES=[
 {id:"etoile",bande:[{f:"riser_1",fin:1.11,g:.75},{f:"impact_3",t:1.09,g:.9},{f:"ding_1",t:1.1,g:.45},{f:"whoosh_2",t:1.24,g:.3}],cat:"Intros",nom:"Étoile animée",d:3,t1:"MANSUR ESPORT",t2:"PRÉSENTE",sons:[["whoosh",0],["impact",1.05],["etoile",1.1]],dessin:mtEtoile},
 {id:"noir",bande:[{f:"riser_2",fin:2.0,g:.45},{f:"impact_2",t:1.98,g:.65},{f:"ding_2",t:2.5,g:.35}],cat:"Intros",nom:"Écran noir",d:4.4,t1:"MANSUR ESPORT",t2:"PRÉSENTE",sons:[["whoosh",.9],["etoile",2]],dessin:mtNoir},
 {id:"cine",bande:[{f:"bass_1",t:.2,g:.7},{f:"whoosh_5",t:.1,g:.4},{f:"impact_3",t:.24,g:.85},{f:"ding_3",t:1.9,g:.28},{f:"whoosh_2",t:3.5,g:.4},{f:"riser_2",fin:3.55,g:.22}],cat:"Intros",nom:"Cinématique",d:4.4,t1:"MANSUR",t2:"ESPORT",t3:"PRÉSENTE",fond:"noirpur",encre:"argent",sons:[["impact",.25],["whoosh",.2],["ding",1.9],["whoosh",3.5]],dessin:mtCine},
 {id:"fixe",cat:"Intros",nom:"Logo fixe",d:2.5,t1:"MANSUR ESPORT",t2:"PRÉSENTE",sons:[],dessin:mtFixe},
 {id:"merci",bande:[{f:"whoosh_1",t:0,g:.55},{f:"ding_1",t:.55,g:.45},{f:"pop_1",t:.9,g:.45}],cat:"Outros",nom:"Merci d'avoir regardé",d:4,t1:"MERCI D'AVOIR REGARDÉ",t2:"REJOINS LE DISCORD MANSUR",sons:[["whoosh",0],["etoile",.55]],dessin:mtMerci},
 {id:"abonne",bande:[{f:"impact_2",t:.28,g:.55},{f:"pop_3",t:.33,g:.7},{f:"clic_2",t:.9,g:.45}],cat:"Outros",nom:"Abonne-toi",d:3.5,t1:"ABONNE-TOI",t2:"LIKE · COMMENTE · PARTAGE",sons:[["impact",.35],["level-up",.45]],dessin:mtAbonne},
 {id:"t-etoile",bande:[{f:"whoosh_6",t:.1,g:.7},{f:"whoosh_4",t:.55,g:.45}],cat:"Transitions",nom:"Étoile",d:1.1,fond:"transparent",sons:[["whoosh",0]],dessin:mtTEtoile},
 {id:"t-flash",bande:[{f:"impact_3",t:.18,g:.7}],cat:"Transitions",nom:"Flash or",d:.7,fond:"transparent",sons:[["impact",.2]],dessin:mtTFlash},
 {id:"t-diag",bande:[{f:"whoosh_5",t:0,g:.6}],cat:"Transitions",nom:"Diagonale",d:.9,fond:"transparent",sons:[["whoosh",0]],dessin:mtTDiag}
];
/* ---------- banque de vrais bruitages (CC0, enregistrés) ---------- */
let MT_SONS=null; const MT_SON_REEL={whoosh:"whoosh",impact:"impact",etoile:"ding",ding:"ding","level-up":"pop"}; const MT_BUF={};
async function mtChargerSons(){ if(MT_SONS) return MT_SONS; try{ MT_SONS=await (await fetch("sons/sons.json",{cache:"no-cache"})).json(); }catch(e){ MT_SONS=[]; } return MT_SONS; }
async function mtTampon(ac,url){ if(!MT_BUF[url]){ const ab=await (await fetch(url)).arrayBuffer(); MT_BUF[url]=await ac.decodeAudioData(ab); } return MT_BUF[url]; }
async function mtSonDe(id){ const cat=MT_SON_REEL[id]; const l=(await mtChargerSons()).filter(x=>x.categorie===cat); return l.length? "sons/"+l[0].fichier : null; }
let MT={modele:"etoile",format:"v",fond:"nuit",encre:"or",vitesse:1,son:true,reel:true,logo:true,t1:"",t2:"",t3:"",image:null};
let MT_ETOILE=null, MT_CENTRE=[.38,.38];
const MT_CACHE=new Map();
function mtCalque(img,S,k){ const c=img===RES.or?"o":img===RES.violet?"v":"e", cle=c+S+k; let r=MT_CACHE.get(cle); if(!r){ if(MT_CACHE.size>40) MT_CACHE.clear(); r=calque(img,S,k); MT_CACHE.set(cle,r); } return r; }
const mtLin=(t,a,b)=>clamp((t-a)/(b-a)), mtE=x=>easeOut(clamp(x));

/* ---------- calques du logo : corps et étoile séparés ---------- */
function mtPreparer(){
  if(MT_ETOILE||!RES.or||!RES.violet) return;
  const S=900, c=document.createElement("canvas"); c.width=c.height=S; const x=c.getContext("2d");
  x.drawImage(RES.or,0,0,S,S); x.globalCompositeOperation="destination-out"; x.drawImage(RES.violet,0,0,S,S);
  // ne garder que l'étoile (supprime le liseré du corps) : boîte des pixels bien opaques
  const d=x.getImageData(0,0,S,S).data; let x0=S,y0=S,x1=0,y1=0;
  for(let j=0;j<S;j+=2) for(let i=0;i<S;i+=2){ if(d[(j*S+i)*4+3]>220){ if(i<x0)x0=i; if(i>x1)x1=i; if(j<y0)y0=j; if(j>y1)y1=j; } }
  const m=10, e=document.createElement("canvas"); e.width=e.height=S; e.getContext("2d").drawImage(c,x0-m,y0-m,x1-x0+2*m,y1-y0+2*m,x0-m,y0-m,x1-x0+2*m,y1-y0+2*m);
  MT_ETOILE=e; MT_CENTRE=[(x0+x1)/2/S,(y0+y1)/2/S];
}
const mtCouleurLogo=o=>o.fond==="or"? "noir" : "or";
function mtLogo(ctx,cx,cy,L,o,p={}){
  if(!o.logo||!RES.or) return; mtPreparer(); const S=Math.max(2,Math.round(L)), k=mtCouleurLogo(o), a=p.alpha??1; if(a<=0) return;
  ctx.save(); ctx.globalAlpha*=a; ctx.translate(cx,cy); ctx.scale(p.z||1,p.z||1);
  if(p.halo){ ctx.save(); ctx.shadowColor=`rgba(242,214,140,${p.halo})`; ctx.shadowBlur=L*.22; ctx.drawImage(mtCalque(RES.or,S,k),-L/2,-L/2,L,L); ctx.restore(); }
  if(p.corps!==false){ ctx.save(); ctx.globalAlpha*=p.corpsA??1; ctx.drawImage(mtCalque(RES.violet,S,k),-L/2,-L/2,L,L); ctx.restore(); }
  if(MT_ETOILE){ const ex=(MT_CENTRE[0]-.5)*L, ey=(MT_CENTRE[1]-.5)*L, se=p.es??1;
    ctx.save(); ctx.globalAlpha*=p.etoileA??1; ctx.translate(ex,ey); ctx.rotate((p.rot||0)*Math.PI/180); ctx.scale(se,se); ctx.drawImage(mtCalque(MT_ETOILE,S,k),-L/2-ex,-L/2-ey,L,L); ctx.restore(); }
  ctx.restore();
}
function mtEncre(ctx,o,y,size){
  if(o.fond==="or") return "#0A0A0F";
  if(o.encre==="argent"){ const g=ctx.createLinearGradient(0,y-size*.8,0,y+size*.1); g.addColorStop(0,"#F4F4F8"); g.addColorStop(.55,"#A9A9B2"); g.addColorStop(1,"#3E3E46"); return g; }
  if(o.encre==="creme") return C.creme;
  return "or";
}
function mtTexte(ctx,s,x,y,size,o,p={}){ if(!s) return; T(ctx,s,x,y,{size,fam:p.fam||LOGO,w:p.w||400,ls:p.ls??.12,fill:p.fill||mtEncre(ctx,o,y,size),alpha:p.alpha??1,maxW:p.maxW,ombre:o.fond!=="or"&&o.fond!=="transparent"}); }
/* mise en page commune : logo + deux lignes, selon le format */
function mtPlace(W,H){ const port=H>W*1.2, carre=!port&&H>W*.8;
  if(port) return {cx:W/2,cy:H*.4,L:W*.7,y1:H*.4+W*.46,y2:H*.4+W*.55,s1:W*.058,s2:W*.068,maxW:W*.86};
  if(carre) return {cx:W/2,cy:H*.38,L:H*.5,y1:H*.74,y2:H*.83,s1:H*.055,s2:H*.064,maxW:W*.86};
  return {cx:W/2,cy:H*.38,L:H*.52,y1:H*.76,y2:H*.86,s1:H*.058,s2:H*.066,maxW:W*.7}; }
function mtFond(ctx,W,H,o){
  ctx.clearRect(0,0,W,H);
  if(o.fond==="transparent") return;
  if(o.fond==="noirpur"){ ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H); const g=ctx.createRadialGradient(W/2,H*.45,0,W/2,H*.45,Math.max(W,H)*.6); g.addColorStop(0,"rgba(40,36,60,.35)"); g.addColorStop(1,"rgba(0,0,0,0)"); ctx.fillStyle=g; ctx.fillRect(0,0,W,H); return; }
  if(o.fond==="image"&&o.image){ const im=o.image, k=Math.max(W/im.width,H/im.height); ctx.drawImage(im,(W-im.width*k)/2,(H-im.height*k)/2,im.width*k,im.height*k); ctx.fillStyle="rgba(10,10,15,.45)"; ctx.fillRect(0,0,W,H); return; }
  fondRS(ctx,W,H,{fond:o.fond==="image"?"nuit":o.fond});
}
function mtNoirAuDessus(ctx,W,H,a){ if(a<=0) return; ctx.save(); ctx.globalAlpha=clamp(a); ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H); ctx.restore(); }
function mtFinFondu(ctx,W,H,t,d,o){ if(o.fond!=="transparent") mtNoirAuDessus(ctx,W,H,mtLin(t,d-.25,d)); }

/* ---------- intros ---------- */
function mtEtoile(ctx,W,H,t,o,d){ const P=mtPlace(W,H), STOP=d*.37;
  mtFond(ctx,W,H,o);
  const rot= t<STOP? (3*360+45)*(1-Math.pow(1-t/STOP,3))-(3*360+45) : 7*Math.exp(-(t-STOP)*9)*Math.sin((t-STOP)*30);
  const fl= t>=STOP? Math.exp(-(t-STOP)*4):0, z= t>=STOP? 1+.035*Math.exp(-(t-STOP)*10) : 1;
  mtLogo(ctx,P.cx,P.cy,P.L,o,{rot,z,halo:.3+.6*fl,corpsA:mtE(t/(d*.15)),es:t<d*.23? .35+.65*mtE(t/(d*.23)) : 1,etoileA:mtE(t/(d*.08))});
  const a1=mtE((t-d*.42)/(d*.12)), a2=mtE((t-d*.48)/(d*.12));
  mtTexte(ctx,o.t1,P.cx,P.y1+30*(1-a1),P.s1,o,{alpha:a1,maxW:P.maxW});
  mtTexte(ctx,o.t2,P.cx,P.y2+30*(1-a2),P.s2,o,{fam:TITRE,w:800,ls:.22,alpha:a2,maxW:P.maxW});
  if(o.fond!=="transparent") mtNoirAuDessus(ctx,W,H,1-mtLin(t,0,.2)); mtFinFondu(ctx,W,H,t,d,o);
}
function mtNoir(ctx,W,H,t,o,d){ const P=mtPlace(W,H), r=d/4.4;
  ctx.clearRect(0,0,W,H); ctx.fillStyle="#000"; ctx.fillRect(0,0,W,H);
  const kf=mtLin(t,.8*r,2*r); if(kf>0){ ctx.save(); ctx.globalAlpha=kf; mtFond(ctx,W,H,{...o,fond:o.fond==="transparent"?"noirpur":o.fond}); const al=mtE((t-r)/(1.2*r)), z=1.06-.06*mtE((t-r)/(2.4*r));
    mtLogo(ctx,P.cx,P.cy,P.L,o,{alpha:al,z,halo:.3*al});
    const a1=mtE((t-2*r)/(.8*r)), a2=mtE((t-2.5*r)/(.8*r));
    mtTexte(ctx,o.t1,P.cx,P.y1+18*(1-a1),P.s1,o,{alpha:a1,maxW:P.maxW}); mtTexte(ctx,o.t2,P.cx,P.y2+18*(1-a2),P.s2,o,{fam:TITRE,w:800,ls:.22,alpha:a2,maxW:P.maxW}); ctx.restore(); }
  mtNoirAuDessus(ctx,W,H,mtLin(t,d-.3,d));
}
function mtCine(ctx,W,H,t,o,d){ const r=d/4.4, port=H>W*1.2, base=port? W : H*.9;
  mtFond(ctx,W,H,o);
  const off=document.createElement("canvas"); off.width=W; off.height=H; const x=off.getContext("2d");
  const y0=H*(port?.45:.47), s1=base*.115, s2=base*.23;
  T(x,o.t1,W/2,y0,{size:s1,fam:'"Times New Roman",Georgia,serif',w:700,ls:.08,fill:mtEncre(x,o,y0,s1),maxW:W*.86});
  T(x,o.t2,W/2,y0+s2*.95,{size:s2,fam:TITRE,w:900,ls:.02,fill:mtEncre(x,o,y0+s2*.95,s2),maxW:W*.86});
  // balayage en diagonale (de gauche à droite), puis sortie dans le même sens
  const ang=-Math.PI/3, dx=Math.cos(ang), dy=Math.sin(ang), L=W*Math.abs(dx)+H*Math.abs(dy), F=W*.22;
  const pos=-F+(L+2*F)*mtE((t-.25*r)/(1.5*r)), sortie=t>3.55*r? -F+(L+2*F)*mtE((t-3.55*r)/(.7*r)) : -1e9;
  const ox=W/2-dx*L/2, oy=H/2-dy*L/2, g=x.createLinearGradient(ox,oy,ox+dx*L,oy+dy*L), st=v=>clamp(v/L);
  const pts=[[sortie-F,0],[sortie,1],[pos-F,1],[pos,0]].map(([v,a])=>[st(v),a]).sort((a,b)=>a[0]-b[0]);
  if(sortie<-1e8){ g.addColorStop(0,"rgba(0,0,0,1)"); g.addColorStop(st(pos-F),"rgba(0,0,0,1)"); g.addColorStop(Math.max(st(pos-F),st(pos)),"rgba(0,0,0,0)"); g.addColorStop(1,"rgba(0,0,0,0)"); }
  else { g.addColorStop(0,"rgba(0,0,0,0)"); g.addColorStop(st(sortie-F),"rgba(0,0,0,0)"); g.addColorStop(Math.max(st(sortie-F),st(sortie)),"rgba(0,0,0,1)"); g.addColorStop(1,"rgba(0,0,0,1)"); }
  x.globalCompositeOperation="destination-in"; x.fillStyle=g; x.fillRect(0,0,W,H);
  // reflet qui traverse le texte
  if(t>1.6*r&&t<2.7*r){ const p=(L+F)*mtLin(t,1.6*r,2.7*r), gr=x.createLinearGradient(ox+dx*(p-F*.4),oy+dy*(p-F*.4),ox+dx*(p+F*.4),oy+dy*(p+F*.4));
    gr.addColorStop(0,"rgba(255,255,255,0)"); gr.addColorStop(.5,"rgba(255,255,255,.55)"); gr.addColorStop(1,"rgba(255,255,255,0)"); x.globalCompositeOperation="source-atop"; x.fillStyle=gr; x.fillRect(0,0,W,H); }
  const z=1+.035*t/d; ctx.save(); ctx.translate(W/2,H/2); ctx.scale(z,z); ctx.drawImage(off,-W/2,-H/2); ctx.restore();
  const a3=mtE((t-1.9*r)/(.6*r))*(1-mtLin(t,3.6*r,4*r)); if(o.t3) T(ctx,o.t3,W/2,y0+s2*.95+base*.12,{size:base*.042,fam:LOGO,w:400,ls:.14,fill:o.fond==="or"?"#0A0A0F":"or",alpha:a3,maxW:W*.86});
}
function mtFixe(ctx,W,H,t,o){ const P=mtPlace(W,H); mtFond(ctx,W,H,o); mtLogo(ctx,P.cx,P.cy,P.L,o,{halo:.3});
  mtTexte(ctx,o.t1,P.cx,P.y1,P.s1,o,{maxW:P.maxW}); mtTexte(ctx,o.t2,P.cx,P.y2,P.s2,o,{fam:TITRE,w:800,ls:.22,maxW:P.maxW}); }
/* ---------- outros ---------- */
function mtMerci(ctx,W,H,t,o,d){ const P=mtPlace(W,H), L=P.L*.62, cy=P.cy-P.L*.08;
  mtFond(ctx,W,H,o); const a=mtE(t/.5);
  mtLogo(ctx,P.cx,cy,L,o,{alpha:a,rot:t<1.1? -360*(1-mtE(t/1.1)) : 0,halo:.25+.2*Math.sin(t*3)**2});
  const a1=mtE((t-.5)/.5), a2=mtE((t-.9)/.5), y1=cy+L*.75, s=P.s2*1.1;
  mtTexte(ctx,o.t1,P.cx,y1+24*(1-a1),s,o,{fam:TITRE,w:800,ls:.06,alpha:a1,maxW:P.maxW});
  if(o.t2&&a2>0){ ctx.save(); ctx.globalAlpha=a2; ctx.font=`600 ${P.s1*.9}px ${SANS}`; const tw=Math.min(P.maxW,largeur(ctx,o.t2,P.s1*.9,.12)+P.s1*1.6), ph=P.s1*1.9, py=y1+s*1.1;
    rr(ctx,P.cx-tw/2,py,tw,ph,ph/2); ctx.fillStyle=o.fond==="or"?"#0A0A0F":degradeOr(ctx,py,py+ph); ctx.fill(); ctx.restore();
    T(ctx,o.t2,P.cx,py+ph*.64,{size:P.s1*.9,fam:SANS,w:700,ls:.12,fill:o.fond==="or"?C.creme:"#0A0A0F",alpha:a2,maxW:tw-P.s1}); }
  mtFinFondu(ctx,W,H,t,d,o);
}
function mtAbonne(ctx,W,H,t,o,d){ const P=mtPlace(W,H);
  mtFond(ctx,W,H,o); const k=easeBack(clamp((t-.2)/.35)), s=P.s2*2.2;
  mtLogo(ctx,P.cx,P.cy-P.L*.12,P.L*.5,o,{alpha:mtE(t/.3),halo:.3});
  ctx.save(); ctx.translate(P.cx,P.y1-s*.2); ctx.scale(k,k); mtTexte(ctx,o.t1,0,0,s,o,{fam:TITRE,w:900,ls:.03,maxW:P.maxW}); ctx.restore();
  const a2=mtE((t-.7)/.4); mtTexte(ctx,o.t2,P.cx,P.y1+s*.55,P.s1*.85,o,{fam:SANS,w:700,ls:.2,alpha:a2,fill:o.fond==="or"?"#0A0A0F":C.creme,maxW:P.maxW});
  // petite pulsation de la ligne or
  const lw=P.maxW*.5*mtE((t-.5)/.4); if(lw>0){ ctx.save(); ctx.fillStyle=o.fond==="or"?"#0A0A0F":degradeOr(ctx,0,10); ctx.fillRect(P.cx-lw/2,P.y1+s*.15,lw,Math.max(3,s*.025)); ctx.restore(); }
  mtFinFondu(ctx,W,H,t,d,o);
}
/* ---------- transitions (fond transparent par défaut : à poser entre deux plans) ---------- */
function mtTEtoile(ctx,W,H,t,o,d){ mtFond(ctx,W,H,o); mtPreparer(); if(!MT_ETOILE) return;
  const u=t/d, m=Math.max(W,H), s=m*(u<.5? 4.2*easeInOut(u*2) : 4.2*(1-easeInOut((u-.5)*2))), k=mtCouleurLogo(o);
  ctx.save(); ctx.translate(W/2,H/2); ctx.rotate(u*Math.PI*1.4); const S=Math.round(Math.min(1400,Math.max(8,s)));
  if(s>4){ const im=mtCalque(MT_ETOILE,S,k); ctx.drawImage(im,-s*MT_CENTRE[0],-s*MT_CENTRE[1],s,s); }
  ctx.restore();
  const plein=1-Math.abs(u-.5)/.12; if(plein>0){ ctx.save(); ctx.globalAlpha=clamp(plein); ctx.fillStyle=o.fond==="or"?"#0A0A0F":"#C9A45C"; ctx.fillRect(0,0,W,H); ctx.restore(); }
}
function mtTFlash(ctx,W,H,t,o,d){ mtFond(ctx,W,H,o); const u=t/d, a=u<.35? easeOut(u/.35) : 1-easeInOut((u-.35)/.65);
  const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.75); g.addColorStop(0,`rgba(255,248,225,${a})`); g.addColorStop(.45,`rgba(242,214,140,${a*.95})`); g.addColorStop(1,`rgba(201,164,92,${a*.8})`);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H); }
function mtTDiag(ctx,W,H,t,o,d){ mtFond(ctx,W,H,o); const u=easeInOut(t/d), D=W+H, l=D*1.1, p=u*(D+l);
  ctx.save(); ctx.beginPath(); ctx.moveTo(p-l,0); ctx.lineTo(p,0); ctx.lineTo(p-H,H); ctx.lineTo(p-H-l,H); ctx.closePath();
  ctx.fillStyle=o.fond==="or"?"#0A0A0F":"#1D1930"; ctx.fill(); ctx.lineWidth=Math.max(6,W*.012); ctx.strokeStyle=degradeOr(ctx,0,H); ctx.stroke(); ctx.restore();
  mtPreparer(); if(o.logo&&MT_ETOILE){ const cx=p-l/2-H/2, s=Math.min(W,H)*.9; if(cx>-s&&cx<W+s){ ctx.save(); ctx.translate(cx,H/2); ctx.rotate(t*6); ctx.drawImage(mtCalque(MT_ETOILE,Math.round(s),mtCouleurLogo(o)),-s*MT_CENTRE[0],-s*MT_CENTRE[1],s,s); ctx.restore(); } }
}

/* ---------- rendu, son, export ---------- */
const mtModele=()=>MT_MODELES.find(m=>m.id===MT.modele);
const mtDuree=()=>mtModele().d/MT.vitesse;
function mtDessiner(ctx,W,H,t){ const m=mtModele(); avecDaNoire(()=>m.dessin(ctx,W,H,Math.min(t*MT.vitesse,m.d),MT,m.d)); }
function mtNorm(b){ let pk=0; for(let c=0;c<b.numberOfChannels;c++){ const d=b.getChannelData(c); for(let i=0;i<d.length;i++) pk=Math.max(pk,Math.abs(d[i])); } const g=pk>.84? .84/pk : 1; if(g<1) for(let c=0;c<b.numberOfChannels;c++){ const d=b.getChannelData(c); for(let i=0;i<d.length;i++) d[i]*=g; } return b; }
async function mtMixSon(){
  const m=mtModele(), d=mtDuree(), sr=44100, out=new OfflineAudioContext(2,Math.ceil(sr*(d+.05)),sr);
  const maitre=out.createGain(); maitre.connect(out.destination); maitre.gain.setValueAtTime(1,Math.max(0,d-.18)); maitre.gain.linearRampToValueAtTime(0,d);
  if(MT.reel!==false&&m.bande){ let ok=0;
    for(const q of m.bande){ try{ const b=await mtTampon(out,"sons/mansur-son_"+q.f+".mp3"); let t0=(q.fin!=null? q.fin-b.duration : q.t)/MT.vitesse, off=0; if(t0<0){ off=-t0; t0=0; }
      const src=out.createBufferSource(), g=out.createGain(); g.gain.value=q.g??.7; src.buffer=b; src.connect(g); g.connect(maitre); src.start(t0,off); ok++; }catch(e){} }
    if(ok) return mtNorm(await out.startRendering()); }
  for(const [id,t] of m.sons){ let b=null; const url=MT.reel!==false? await mtSonDe(id) : null;
    if(url){ try{ b=await mtTampon(out,url); }catch(e){ b=null; } }
    if(!b){ const s=SONS.find(x=>x.id===id); if(!s) continue; b=await rendreSon(s); }
    const src=out.createBufferSource(), g=out.createGain(); g.gain.value=url? .9 : .8; src.buffer=b; src.connect(g); g.connect(maitre); src.start(t/MT.vitesse); }
  return mtNorm(await out.startRendering());
}
async function mtJouerSon(){ if(!MT.son||!(mtModele().sons.length||mtModele().bande)) return; try{ const b=await mtMixSon(); mtJouerSon.ac=mtJouerSon.ac||new AudioContext(); const ac=mtJouerSon.ac; if(ac.state==="suspended") await ac.resume(); const s=ac.createBufferSource(); s.buffer=b; s.connect(ac.destination); s.start(); }catch(e){} }
async function mtExporter(){
  const b=$("#mt-export"); if(!window.MediaRecorder){ toast("Export impossible sur ce navigateur : essaie Chrome"); return; }
  const f=MT_FORMATS[MT.format], cv=document.createElement("canvas"); cv.width=f.W; cv.height=f.H; const ctx=cv.getContext("2d");
  const transp=MT.fond==="transparent", avecSon=MT.son&&(mtModele().sons.length||mtModele().bande);
  const types= transp? ["video/webm;codecs=vp9"+(avecSon?",opus":""),"video/webm;codecs=vp8"+(avecSon?",opus":""),"video/webm"]
                     : ["video/mp4;codecs=avc1.640028,mp4a.40.2","video/mp4;codecs=avc1,mp4a","video/mp4","video/webm;codecs=vp9,opus","video/webm"];
  const mime=types.find(x=>MediaRecorder.isTypeSupported(x)); if(!mime){ toast("Export impossible sur ce navigateur"); return; }
  b.disabled=true; b.textContent="Enregistrement…";
  try{
    const flux=cv.captureStream(60); let ac=null;
    if(avecSon){ const buf=await mtMixSon(); ac=new AudioContext(); const dest=ac.createMediaStreamDestination(); dest.stream.getAudioTracks().forEach(tr=>flux.addTrack(tr)); mtExporter.src=()=>{ const s=ac.createBufferSource(); s.buffer=buf; s.connect(dest); s.start(); }; }
    const rec=new MediaRecorder(flux,{mimeType:mime,videoBitsPerSecond:16e6}), morceaux=[], D=mtDuree();
    const blob=await new Promise(ok=>{ rec.ondataavailable=e=>e.data.size&&morceaux.push(e.data); rec.onstop=()=>{ if(ac) ac.close(); ok(new Blob(morceaux,{type:mime.split(";")[0]})); };
      mtDessiner(ctx,f.W,f.H,0); rec.start(); const t0=performance.now(); if(ac) mtExporter.src();
      const pas=now=>{ const t=(now-t0)/1000; mtDessiner(ctx,f.W,f.H,Math.min(t,D)); if(t<D+.08) requestAnimationFrame(pas); else rec.stop(); }; requestAnimationFrame(pas); });
    telecharger(blob,`mansur_${MT.modele}_${MT.format==="v"?"9x16":MT.format==="h"?"16x9":"1x1"}.${mime.includes("mp4")?"mp4":"webm"}`); toast("Vidéo exportée");
  }catch(e){ toast("Export impossible : "+(e.message||e)); }
  b.disabled=false; b.textContent="Exporter la vidéo";
}
function mtPng(){ const f=MT_FORMATS[MT.format], cv=document.createElement("canvas"); cv.width=f.W; cv.height=f.H; mtDessiner(cv.getContext("2d"),f.W,f.H,mtDuree()*.85);
  cv.toBlob(b=>{ telecharger(b,`mansur_${MT.modele}.png`); toast("Image exportée"); },"image/png"); }

/* ---------- banque de sons : écoute et téléchargement ---------- */
const MT_NOM_SON={whoosh:"Whoosh",impact:"Impact",riser:"Montée",clic:"Clic",pop:"Pop",glitch:"Glitch",ding:"Ding",bass:"Basse",foule:"Foule",photo:"Photo",clavier:"Clavier"};
const mtTitre=x=>{ const t=String(x.titre).replace(/\.(wav|mp3|aiff?|flac|ogg)$/i,"").replace(/[_-]+/g," ").replace(/\s+/g," ").trim(); const d=Math.max(.1,x.duree_s).toFixed(1).replace(".",","); return `${d} s · ${t.length>24? t.slice(0,23)+"…" : t}`; };
async function construireBanqueSons(){
  const box=$("#mt-sons"); if(!box) return; const l=await mtChargerSons(); if(!l.length){ box.innerHTML='<p class="studio-info">Banque de sons indisponible.</p>'; return; }
  const cats=[...new Map(l.map(x=>[x.categorie,x.categorie_nom])).entries()];
  const play='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>', stop='<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="6" width="3.5" height="12" rx="1"/><rect x="13.5" y="6" width="3.5" height="12" rx="1"/></svg>';
  box.innerHTML=cats.map(([c,n])=>`<div class="sons-cat"><div class="lbl-m" style="margin:6px 0 10px">${n}</div><div class="sons-grille">${l.filter(x=>x.categorie===c).map(x=>`<div class="son carte"><button class="jouer" data-ecoute="sons/${x.fichier}" aria-label="Écouter ${x.titre}">${play}</button><div class="son-txt"><div class="nom">${MT_NOM_SON[c]||n} ${x.fichier.match(/_(\d+)\.mp3$/)[1]}</div><div class="d">${mtTitre(x)}</div></div><a class="wav" href="sons/${x.fichier}" download aria-label="Télécharger le son">MP3</a></div>`).join("")}</div></div>`).join("");
  let audio=null, actif=null;
  box.addEventListener("click",e=>{ const b=e.target.closest("[data-ecoute]"); if(!b) return;
    if(actif===b){ audio.pause(); b.innerHTML=play; actif=null; return; }
    if(audio){ audio.pause(); if(actif) actif.innerHTML=play; }
    audio=new Audio(b.dataset.ecoute); audio.play(); actif=b; b.innerHTML=stop; audio.onended=()=>{ b.innerHTML=play; actif=null; }; });
}
/* ---------- interface ---------- */
function mtChoisirModele(id){ const m=MT_MODELES.find(x=>x.id===id); MT.modele=id; MT.t1=m.t1||""; MT.t2=m.t2||""; MT.t3=m.t3||""; MT.fond=m.fond||(MT.fond==="transparent"||MT.fond==="noirpur"?"nuit":MT.fond); MT.encre=m.encre||(MT.encre==="argent"?"or":MT.encre); mtInterface(); mtRejouer(); }
function mtInterface(){
  const m=mtModele(), puces=(cle,obj)=>Object.entries(obj).map(([v,n])=>`<button data-mt="${cle}" data-v="${v}" aria-pressed="${String(MT[cle])===v}">${n}</button>`).join("");
  const cats=[...new Set(MT_MODELES.map(x=>x.cat))];
  $("#mt-modeles").innerHTML=cats.map(c=>`<div class="lbl-m" style="margin:4px 0 8px">${c}</div><div class="choix" style="margin-bottom:12px">${MT_MODELES.filter(x=>x.cat===c).map(x=>`<button data-mtm="${x.id}" aria-pressed="${x.id===MT.modele}">${x.nom}</button>`).join("")}</div>`).join("");
  $("#mt-fonds").innerHTML=puces("fond",MT_FONDS); $("#mt-encres").innerHTML=puces("encre",MT_ENCRES); $("#mt-formats").innerHTML=puces("format",Object.fromEntries(Object.entries(MT_FORMATS).map(([k,f])=>[k,f.n]))); $("#mt-vitesses").innerHTML=puces("vitesse",MT_VITESSES);
  const champ=(k,lbl)=>`<div class="champ"><label for="mt-${k}">${lbl}</label><input type="text" id="mt-${k}" data-mtt="${k}" value="${(MT[k]||"").replace(/"/g,"&quot;")}" maxlength="40"></div>`;
  const tr=m.cat==="Transitions";
  $("#mt-textes").innerHTML= tr? `<p class="studio-info" style="margin:0 0 14px">Transition : fond transparent conseillé, à poser entre deux plans de ta vidéo (export WebM).</p>` : champ("t1","Texte 1")+champ("t2","Texte 2")+(m.t3!==undefined?champ("t3","Texte 3"):"");
  $("#mt-photo").style.display= MT.fond==="image"? "" : "none";
  $("#mt-son").checked=MT.son; $("#mt-logo").checked=MT.logo; if($("#mt-reel")) $("#mt-reel").checked=MT.reel;
  const f=MT_FORMATS[MT.format], cv=$("#mt-toile"); cv.width=Math.round(f.W/2); cv.height=Math.round(f.H/2);
  cv.classList.toggle("transparent",MT.fond==="transparent"); $("#mt-scene").style.aspectRatio=`${f.W}/${f.H}`;
  $("#mt-info").textContent=`${m.nom} · ${mtDuree().toFixed(1).replace(".",",")} s · ${f.W}×${f.H} · ${MT.fond==="transparent"?"WebM transparent":"MP4 (ou WebM selon le navigateur)"}${MT.son&&m.sons.length?" · avec son":""}`;
}
let MT_T0=performance.now();
function mtRejouer(){ MT_T0=performance.now(); mtJouerSon(); }
function construireMontage(){
  mtChoisirModele("etoile"); construireBanqueSons();
  $("#v-montage").addEventListener("click",e=>{
    const a=e.target.closest("[data-mtm]"); if(a){ mtChoisirModele(a.dataset.mtm); return; }
    const b=e.target.closest("[data-mt]"); if(b){ const k=b.dataset.mt; MT[k]= k==="vitesse"? +b.dataset.v : b.dataset.v; if(k==="fond"&&MT.fond==="image"&&!MT.image) $("#mt-fichier").click(); mtInterface(); mtRejouer(); }
  });
  $("#v-montage").addEventListener("input",e=>{ const k=e.target.dataset&&e.target.dataset.mtt; if(k){ MT[k]=e.target.value.toUpperCase(); } });
  $("#mt-son").addEventListener("change",e=>{ MT.son=e.target.checked; mtInterface(); });
  $("#mt-logo").addEventListener("change",e=>{ MT.logo=e.target.checked; });
  const rl=$("#mt-reel"); if(rl) rl.addEventListener("change",e=>{ MT.reel=e.target.checked; mtRejouer(); });
  $("#mt-fichier").addEventListener("change",e=>{ const f=e.target.files&&e.target.files[0]; if(!f) return; const im=new Image(); im.onload=()=>{ MT.image=im; MT.fond="image"; mtInterface(); mtRejouer(); }; im.src=URL.createObjectURL(f); });
  $("#mt-jouer").addEventListener("click",mtRejouer); $("#mt-export").addEventListener("click",mtExporter); $("#mt-png").addEventListener("click",mtPng);
  const boucle=now=>{ if($("#v-montage").classList.contains("active")&&!document.hidden){ const cv=$("#mt-toile"), ctx=cv.getContext("2d"), D=mtDuree(), t=((now-MT_T0)/1000)%(D+.8);
      ctx.setTransform(1,0,0,1,0,0); ctx.save(); ctx.scale(.5,.5); mtDessiner(ctx,cv.width*2,cv.height*2,Math.min(t,D)); ctx.restore(); }
    requestAnimationFrame(boucle); };
  requestAnimationFrame(boucle);
}
