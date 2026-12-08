/* NAJM Lab · Atelier mascotte : moteur de mascottes modulaires (100 % original).
   Un seul dessin, deux sorties : canvas (aperçu, PNG, WebM) et SVG (vectoriel).
   Repère 400 × 440. */
"use strict";
const CR_K="#15100A";
/* ---------- formes en chemins SVG ---------- */
const cerc=(cx,cy,r)=>`M${cx-r} ${cy}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const ell=(cx,cy,rx,ry)=>`M${cx-rx} ${cy}a${rx} ${ry} 0 1 0 ${2*rx} 0a${rx} ${ry} 0 1 0 ${-2*rx} 0Z`;
const rrect=(x,y,w,h,r)=>`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;
function etoileD(cx,cy,r,n=5,ri=.48,rot=-Math.PI/2){ let d=""; for(let i=0;i<n*2;i++){ const a=rot+i*Math.PI/n, q=i%2?r*ri:r; d+=(i?"L":"M")+(cx+Math.cos(a)*q).toFixed(1)+" "+(cy+Math.sin(a)*q).toFixed(1); } return d+"Z"; }
/* ---------- rendu double : canvas ou SVG ---------- */
function creaRendu(ctx){
  const svg=[];
  return { svg,
    p(d,fill,o={}){ const lw=o.lw??6, st=o.st??CR_K, op=o.op??1;
      if(ctx){ const P=new Path2D(d); ctx.save(); ctx.globalAlpha*=op; if(fill&&fill!=="none"){ ctx.fillStyle=fill; ctx.fill(P,o.eo?"evenodd":"nonzero"); }
        if(lw>0&&st!=="none"){ ctx.lineWidth=lw; ctx.strokeStyle=st; ctx.lineJoin="round"; ctx.lineCap="round"; ctx.stroke(P); } ctx.restore(); }
      else svg.push(`<path d="${d}" fill="${fill||"none"}"${lw>0&&st!=="none"?` stroke="${st}" stroke-width="${lw}" stroke-linejoin="round" stroke-linecap="round"`:""}${op<1?` opacity="${op}"`:""}${o.eo?' fill-rule="evenodd"':""}/>`); },
    g(t,fn){ const {x=0,y=0,r=0,sx=1,sy=1}=t;
      if(ctx){ ctx.save(); ctx.translate(x,y); if(r) ctx.rotate(r); if(sx!==1||sy!==1) ctx.scale(sx,sy); fn(); ctx.restore(); }
      else { svg.push(`<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)})${r?` rotate(${(r*180/Math.PI).toFixed(2)})`:""}${sx!==1||sy!==1?` scale(${sx.toFixed(3)} ${sy.toFixed(3)})`:""}">`); fn(); svg.push("</g>"); } } };
}
/* ---------- palettes ---------- */
const CR_PAL=[["#C9A45C","Or"],["#F2DC8A","Or clair"],["#F3EBD9","Crème"],["#FFFFFF","Blanc"],["#9B6BDB","Lavande"],["#6A3EA1","Violet vif"],["#4E3F73","Violet maillot"],["#2A2442","Violet nuit"],["#1A1722","Noir"]];
const fonce=(c,k=.25)=>melange(c,"#000000",k), clair=(c,k=.3)=>melange(c,"#FFFFFF",k);
/* ---------- bases (silhouettes originales) ---------- */
const TETE_STD={cx:200,cy:165,haut:60,larg:210,ey:165,es:38,my:214,epaules:[[140,280],[260,280]]};
const CR_BASES={
  felin:{nom:"Félin",oreilles:"pointues",queue:"felin",...TETE_STD,
    tete(R,c){ R.p("M90 170C90 95 145 60 200 60C255 60 310 95 310 170C310 235 260 270 200 270C140 270 90 235 90 170Z",c.p); R.p(ell(200,207,50,32),c.s,{lw:0}); R.p("M190 196L210 196L200 207Z",fonce(c.p,.6),{lw:3});
      R.p("M150 205L112 198M150 214L114 218M250 205L288 198M250 214L286 218",null,{lw:3,st:fonce(c.p,.5)}); }},
  renard:{nom:"Renard",oreilles:"longues",queue:"renard",...TETE_STD,
    tete(R,c){ R.p("M85 150C95 90 150 62 200 62C250 62 305 90 315 150C318 190 270 255 200 270C130 255 82 190 85 150Z",c.p); R.p("M110 175C150 175 175 200 200 228C225 200 250 175 290 175C285 220 245 260 200 268C155 260 115 220 110 175Z",c.s,{lw:0}); R.p(ell(200,226,11,8),CR_K,{lw:0}); }},
  oiseau:{nom:"Oiseau",oreilles:"plumes",queue:"oiseau",...TETE_STD,my:226,
    tete(R,c){ R.p(cerc(200,165,106),c.p); R.p(ell(200,214,62,40),c.s,{lw:0}); R.p("M178 200Q200 190 222 200L200 232Z",c.a,{lw:4}); }},
  dragon:{nom:"Dragon",oreilles:"cornes",queue:"dragon",ailes:true,...TETE_STD,my:226,
    tete(R,c){ R.p("M95 175C95 100 145 65 200 65C255 65 305 100 305 175C305 240 255 272 200 272C145 272 95 240 95 175Z",c.p); R.p(ell(200,220,58,36),c.s,{lw:4}); R.p(ell(185,212,5,4)+ell(215,212,5,4),fonce(c.s,.6),{lw:0});
      R.p("M150 82L160 64L170 82M230 82L240 64L250 82",c.a,{lw:4}); }},
  robot:{nom:"Robot",oreilles:"antenne",queue:null,robot:true,...TETE_STD,es:42,ey:158,my:198,
    tete(R,c){ R.p(rrect(92,64,216,196,44),c.p); R.p(rrect(114,92,172,128,28),"#0B0912",{lw:5}); R.p(cerc(100,165,12)+cerc(300,165,12),c.a,{lw:4}); R.p(rrect(170,234,60,10,5),fonce(c.p,.3),{lw:0}); }},
  esprit:{nom:"Esprit",oreilles:"aucune",queue:null,libre:true,sansJambes:true,cx:200,cy:240,haut:44,larg:220,ey:226,es:40,my:276,epaules:[[112,268],[288,268]],
    tete(R,c){ R.p("M200 40C250 110 312 150 302 250C294 340 248 396 200 396C152 396 106 340 98 250C88 150 150 110 200 40Z",c.p);
      R.p("M200 120C232 170 262 196 256 262C250 320 226 352 200 352C174 352 150 320 144 262C138 196 168 170 200 120Z",clair(c.p,.35),{lw:0,op:.55}); R.p("M120 380Q140 410 160 388Q180 416 200 392Q220 416 240 388Q260 410 280 380",null,{lw:6,st:c.p}); }},
  ours:{nom:"Ours",oreilles:"rondes",queue:null,...TETE_STD,my:224,
    tete(R,c){ R.p(cerc(200,168,108),c.p); R.p(ell(200,214,46,34),c.s,{lw:0}); R.p(ell(200,200,16,11),CR_K,{lw:0}); }},
  chibi:{nom:"Chibi",oreilles:"aucune",queue:null,chibi:true,...TETE_STD,
    tete(R,c){ R.p(cerc(200,168,104),c.s==="#1A1722"?"#F1D2B6":"#F1D2B6"); R.p("M96 160C92 92 140 56 200 56C262 56 310 92 304 160C290 128 262 112 236 116C226 136 200 140 178 128C160 118 138 126 124 140C112 150 102 156 96 160Z",c.p); }},
  rond:{nom:"Forme ronde",oreilles:"aucune",queue:null,libre:true,cx:200,cy:255,haut:105,larg:300,ey:232,es:48,my:288,epaules:[[60,268],[340,268]],
    tete(R,c){ R.p(cerc(200,255,150),c.p); R.p(ell(200,312,90,60),c.s,{lw:0,op:.85}); }},
  goutte:{nom:"Goutte",oreilles:"aucune",queue:null,libre:true,cx:200,cy:260,haut:60,larg:250,ey:250,es:42,my:300,epaules:[[82,290],[318,290]],
    tete(R,c){ R.p("M200 50C232 110 330 180 330 280C330 352 272 404 200 404C128 404 70 352 70 280C70 180 168 110 200 50Z",c.p); R.p(ell(200,330,70,46),c.s,{lw:0,op:.85}); }},
  etoile:{nom:"Étoile",oreilles:"aucune",queue:null,libre:true,cx:200,cy:250,haut:70,larg:250,ey:240,es:40,my:288,epaules:[[70,236],[330,236]],
    tete(R,c){ R.p(etoileD(200,256,182,5,.56),c.p,{lw:7}); R.p(cerc(200,262,72),c.s,{lw:0,op:.55}); }}
};
/* ---------- pièces ---------- */
const CR_OREILLES={aucune:"Aucune",pointues:"Pointues",rondes:"Rondes",longues:"Longues",cornes:"Cornes",antenne:"Antenne",plumes:"Plumes"};
function crOreilles(R,b,c,v){
  const cx=b.cx, h=b.haut, dx=Math.min(78,b.larg*.33);
  const paire=fn=>[[-1,-.42],[1,.42]].forEach(([s,r])=>R.g({x:cx+s*dx,y:h+26,r,sx:s,sy:1},fn));
  if(v==="pointues") paire(()=>{ R.p("M-34 24L-2 -58L32 20Z",c.p); R.p("M-18 14L-2 -30L16 12Z",c.s,{lw:0}); });
  if(v==="rondes") paire(()=>{ R.p(cerc(0,-6,34),c.p); R.p(cerc(0,-6,17),c.s,{lw:0}); });
  if(v==="longues") paire(()=>{ R.p("M-36 26L-8 -86L32 20Z",c.p); R.p("M-20 14L-8 -50L14 12Z",c.s,{lw:0}); R.p("M-12 -58L-8 -86L-2 -60Z",fonce(c.p,.55),{lw:0}); });
  if(v==="cornes") paire(()=>{ R.p("M-16 18C-22 -24 -8 -52 20 -74C6 -42 10 -12 18 14Z",c.a); });
  if(v==="antenne"){ R.p(`M${cx} ${h+4}L${cx} ${h-46}`,null,{lw:8}); R.p(cerc(cx,h-54,14),c.a); }
  if(v==="plumes") [-26,0,26].forEach((x,i)=>R.g({x:cx+x,y:h+10,r:(i-1)*.35},()=>R.p("M0 10C-16 -20 -8 -52 0 -64C8 -52 16 -20 0 10Z",i===1?c.a:c.p)));
}
function crQueue(R,b,c){
  if(b.queue==="felin") R.p("M262 360C320 360 344 320 330 280C322 258 344 246 352 262C366 300 340 384 262 380Z",c.p);
  if(b.queue==="renard"){ R.p("M258 352C330 380 380 330 360 262C350 228 320 230 330 262C344 310 310 336 262 330Z",c.p); R.p("M352 250C368 270 372 292 360 300C346 290 334 270 338 252Z",c.s,{lw:4}); }
  if(b.queue==="oiseau") [-24,0,24].forEach((x,i)=>R.g({x:200+x,y:388,r:(i-1)*.4},()=>R.p("M-12 0L0 40L12 0Z",i===1?c.a:c.p)));
  if(b.queue==="dragon"){ R.p("M250 370C320 390 360 360 372 320L390 330L380 300C360 320 320 350 262 348Z",c.p); }
}
function crAiles(R,b,c){ if(!b.ailes) return; [-1,1].forEach(s=>R.g({x:200+s*60,y:270,sx:s},()=>R.p("M0 0C40 -50 100 -60 120 -30C100 -28 96 -10 108 6C88 2 76 18 84 36C60 24 30 26 0 30Z",c.a))); }
function crCorps(R,b,c){ if(b.libre) return; R.p("M138 255C128 302 132 360 150 392Q200 410 250 392C268 360 272 302 262 255Q200 238 138 255Z",c.p);
  if(b.robot){ R.p(rrect(165,290,70,60,12),fonce(c.p,.25),{lw:4}); R.p(cerc(185,310,6)+cerc(215,310,6),c.a,{lw:0}); } else R.p(ell(200,330,40,46),c.s,{lw:0}); }
function crJambes(R,b,c){ if(b.sansJambes) return; const y= b.libre? (b.id==="rond"?392:b.id==="goutte"?392:392) : 376;
  R.p(rrect(156,y,38,34,14)+rrect(206,y,38,34,14),b.libre? fonce(c.p,.2) : c.p); }
const CR_TENUES={aucune:"Aucune",maillot:"Maillot MANSUR",hoodie:"Hoodie",cape:"Cape"};
function crCape(R,b,c,t){ if(t!=="cape") return; R.p("M126 250Q80 352 104 404Q200 384 296 404Q320 352 274 250Z",c.a); R.p("M104 404Q200 384 296 404",null,{lw:5,st:"#C9A45C"}); }
function crCapuche(R,b,c,t){ if(t!=="hoodie"||b.libre) return; R.p("M80 175C76 80 140 40 200 40C260 40 324 80 320 175C322 230 300 262 200 270C100 262 78 230 80 175Z",fonce(c.s,.08)); }
function crTenue(R,b,c,t){ if(b.libre||t==="aucune"||t==="cape") return;
  if(t==="maillot"){ R.p("M140 256C132 290 132 320 138 345Q200 356 262 345C268 320 268 290 260 256Q200 240 140 256Z",c.s); R.p("M178 252L200 282L222 252",null,{lw:6,st:"#C9A45C"}); R.p(etoileD(200,312,16,8,.72,0),"#C9A45C",{lw:3}); R.p(cerc(200,312,5),CR_K,{lw:0}); }
  if(t==="hoodie"){ R.p("M138 255C128 302 132 360 150 392Q200 410 250 392C268 360 272 302 262 255Q200 238 138 255Z",c.s); R.p(rrect(165,320,70,40,14),fonce(c.s,.12),{lw:4}); R.p("M186 262L182 300M214 262L218 300",null,{lw:4,st:c.a}); }
}
function crBras(R,b,c,ang){ const [[gx,gy],[dx,dy]]=b.epaules, col= b.libre? c.p : c.p;
  [[gx,gy,ang.g],[dx,dy,ang.d]].forEach(([x,y,a])=>R.g({x,y,r:a},()=>{ R.p(rrect(-12,-12,24,74,12),col,{lw:5}); R.p(cerc(0,62,15),clair(col,.15),{lw:5}); })); }
/* ---------- visage ---------- */
const CR_YEUX={neutre:"Neutre",joie:"Joie",rage:"Rage",clin:"Clin d'œil",choc:"Choc",gg:"GG",dodo:"Dodo"};
const CR_BOUCHES={sourire:"Sourire",ouverte:"Ouverte",crocs:"Crocs",chat:"Chat",neutre:"Neutre",langue:"Langue"};
function crYeux(R,b,c,v){ const ey=b.ey, x1=b.cx-b.es, x2=b.cx+b.es, enc= b.robot? c.a : CR_K;
  const ouv=(x)=>{ R.p(ell(x,ey,14,19),enc,{lw:0}); if(!b.robot) R.p(cerc(x+5,ey-8,5),"#FFFFFF",{lw:0}); };
  const arc=(x)=>R.p(`M${x-15} ${ey+6}Q${x} ${ey-14} ${x+15} ${ey+6}`,null,{lw:7,st:enc});
  if(v==="joie"){ arc(x1); arc(x2); }
  else if(v==="clin"){ ouv(x1); arc(x2); }
  else if(v==="rage"){ R.p(ell(x1,ey+4,12,13)+ell(x2,ey+4,12,13),enc,{lw:0}); R.p(`M${x1-22} ${ey-26}L${x1+14} ${ey-12}M${x2+22} ${ey-26}L${x2-14} ${ey-12}`,null,{lw:8,st:enc}); }
  else if(v==="choc"){ R.p(cerc(x1,ey,20)+cerc(x2,ey,20),"#FFFFFF",{lw:5,st:enc}); R.p(cerc(x1,ey,6)+cerc(x2,ey,6),enc,{lw:0}); R.p(`M${x1-18} ${ey-34}Q${x1} ${ey-44} ${x1+16} ${ey-34}M${x2-16} ${ey-34}Q${x2} ${ey-44} ${x2+18} ${ey-34}`,null,{lw:6,st:enc}); }
  else if(v==="gg"){ R.p(etoileD(x1,ey,20,5,.5)+etoileD(x2,ey,20,5,.5),c.a,{lw:4,st:enc}); }
  else if(v==="dodo"){ R.p(`M${x1-14} ${ey}L${x1+14} ${ey}M${x2-14} ${ey}L${x2+14} ${ey}`,null,{lw:7,st:enc}); }
  else { ouv(x1); ouv(x2); }
  if(!b.robot&&v!=="rage") R.p(ell(x1-14,ey+34,14,8)+ell(x2+14,ey+34,14,8),"#E8907A",{lw:0,op:.5});
}
function crBouche(R,b,c,v){ const x=b.cx, y=b.my, enc= b.robot? c.a : CR_K;
  if(v==="ouverte"){ R.p(`M${x-24} ${y-4}Q${x} ${y+40} ${x+24} ${y-4}Z`,CR_K,{lw:5}); R.p(ell(x,y+18,10,7),"#C25156",{lw:0}); }
  else if(v==="crocs"){ R.p(`M${x-26} ${y}Q${x} ${y+24} ${x+26} ${y}`,null,{lw:6,st:enc}); R.p(`M${x-14} ${y+7}L${x-9} ${y+20}L${x-4} ${y+9}ZM${x+4} ${y+9}L${x+9} ${y+20}L${x+14} ${y+7}Z`,"#FFFFFF",{lw:3}); }
  else if(v==="chat") R.p(`M${x-22} ${y}Q${x-11} ${y+14} ${x} ${y}Q${x+11} ${y+14} ${x+22} ${y}`,null,{lw:6,st:enc});
  else if(v==="neutre") R.p(`M${x-16} ${y+6}L${x+16} ${y+6}`,null,{lw:6,st:enc});
  else if(v==="langue"){ R.p(`M${x-22} ${y}Q${x} ${y+18} ${x+22} ${y}`,null,{lw:6,st:enc}); R.p(`M${x-4} ${y+9}Q${x+6} ${y+30} ${x+14} ${y+8}Z`,"#C25156",{lw:4}); }
  else R.p(`M${x-24} ${y}Q${x} ${y+26} ${x+24} ${y}`,null,{lw:7,st:enc});
}
/* ---------- accessoires et motif ---------- */
const CR_ACC={aucun:"Aucun",casque:"Casque gaming",couronne:"Couronne",bandeau:"Bandeau",lunettes:"Lunettes",micro:"Micro",echarpe:"Écharpe"};
function crAccessoire(R,b,c,v){ const cx=b.cx, h=b.haut, ey=b.ey, x1=cx-b.es, x2=cx+b.es, w=b.larg;
  if(v==="couronne"){ const y=h+4, L=110; R.p(`M${cx-L/2} ${y}L${cx-L/2-6} ${y-56}L${cx-L/4} ${y-26}L${cx} ${y-68}L${cx+L/4} ${y-26}L${cx+L/2+6} ${y-56}L${cx+L/2} ${y}Z`,"#C9A45C",{lw:5}); R.p(cerc(cx,y-68,7)+cerc(cx-L/2-6,y-56,7)+cerc(cx+L/2+6,y-56,7),"#6A3EA1",{lw:3}); }
  if(v==="lunettes"){ R.p(rrect(x1-30,ey-20,60,40,14)+rrect(x2-30,ey-20,60,40,14),"#0A0A0F",{lw:5,st:"#C9A45C"}); R.p(`M${x1+30} ${ey-4}Q${cx} ${ey-16} ${x2-30} ${ey-4}`,null,{lw:5,st:"#C9A45C"}); R.p(`M${x1-18} ${ey-8}L${x1-4} ${ey-14}M${x2-18} ${ey-8}L${x2-4} ${ey-14}`,null,{lw:4,st:"#FFFFFF",op:.6}); }
  if(v==="casque"||v==="micro"){ const r=w/2+8; R.p(`M${cx-r} ${ey}C${cx-r} ${h-40} ${cx+r} ${h-40} ${cx+r} ${ey}`,null,{lw:14,st:"#1A1722"}); R.p(`M${cx-r} ${ey}C${cx-r} ${h-40} ${cx+r} ${h-40} ${cx+r} ${ey}`,null,{lw:5,st:"#C9A45C"});
    R.p(rrect(cx-r-22,ey-34,44,68,18)+rrect(cx+r-22,ey-34,44,68,18),"#1A1722",{lw:5}); R.p(etoileD(cx-r,ey,11,8,.72,0)+etoileD(cx+r,ey,11,8,.72,0),"#C9A45C",{lw:0});
    if(v==="micro"){ R.p(`M${cx-r+6} ${ey+24}Q${cx-r+20} ${b.my+30} ${cx-34} ${b.my+20}`,null,{lw:6,st:"#1A1722"}); R.p(ell(cx-30,b.my+19,12,9),"#C9A45C",{lw:4}); } }
  if(v==="bandeau"){ const y=ey-46; R.p(rrect(cx-w/2+8,y-13,w-16,26,12),c.a,{lw:5}); R.p(`M${cx+w/2-18} ${y}l40 18l-8 -24ZM${cx+w/2-18} ${y+4}l34 34l0 -24Z`,c.a,{lw:4}); R.p(etoileD(cx,y,11,8,.72,0),"#C9A45C",{lw:0}); }
  if(v==="echarpe"&&!b.libre){ R.p("M140 250Q200 276 260 250L262 272Q200 296 138 272Z",c.a,{lw:5}); R.p("M236 268L250 326L272 322L258 262Z",c.a,{lw:5}); }
  if(v==="echarpe"&&b.libre){ R.p(`M${cx-90} ${b.my+40}Q${cx} ${b.my+70} ${cx+90} ${b.my+40}L${cx+90} ${b.my+62}Q${cx} ${b.my+92} ${cx-90} ${b.my+62}Z`,c.a,{lw:5}); }
}
const CR_MOTIFS={aucun:"Aucun",torse:"Torse",front:"Front",joues:"Joues",partout:"Partout"};
function crMotif(R,b,c,v){ const st=(x,y,r)=>R.p(etoileD(x,y,r,8,.72,0),"#C9A45C",{lw:3}), cx=b.cx;
  if(v==="torse"&&!b.libre) st(200,330,22);
  if(v==="torse"&&b.libre) st(cx,b.my+52,20);
  if(v==="front") st(cx,b.ey-50,14);
  if(v==="joues"){ st(cx-b.es-16,b.ey+34,9); st(cx+b.es+16,b.ey+34,9); }
  if(v==="partout") [[-60,-30],[50,-60],[70,40],[-70,60],[0,90],[-20,-80]].forEach(([dx,dy],i)=>R.p(etoileD(cx+dx,(b.libre?b.cy:300)+dy*.8,6+i%3*2,5,.5),"#C9A45C",{lw:0,op:.85}));
}
/* ---------- assemblage ---------- */
const CR_DEFAUT={base:"felin",oreilles:"pointues",yeux:"neutre",bouche:"sourire",tenue:"maillot",acc:"aucun",motif:"aucun",p:"#C9A45C",s:"#F3EBD9",a:"#6A3EA1",nom:"Ma mascotte"};
function creaDessiner(R,st,anim={}){
  const b={...CR_BASES[st.base], id:st.base}, c={p:st.p,s:st.s,a:st.a}, oreilles= st.oreilles||b.oreilles;
  const ang={g:anim.g??.42,d:anim.d??-.42}, dy=anim.dy||0, sq=anim.sq||0;
  R.p(ell(200,420,96*(1-dy/-300),12),"#000000",{lw:0,op:.3*(1+dy/200)});
  R.g({x:200,y:420+dy,sx:1+sq,sy:1-sq},()=>R.g({x:-200,y:-420},()=>{
    crCape(R,b,c,st.tenue); crQueue(R,b,c); crAiles(R,b,c); crJambes(R,b,c); crCorps(R,b,c); crTenue(R,b,c,st.tenue); crBras(R,b,c,ang);
    crCapuche(R,b,c,st.tenue); if(oreilles!=="antenne") crOreilles(R,b,c,oreilles); b.tete(R,c); if(oreilles==="antenne") crOreilles(R,b,c,oreilles);
    crMotif(R,b,c,st.motif); crYeux(R,b,c,st.yeux); crBouche(R,b,c,st.bouche); crAccessoire(R,b,c,st.acc); }));
}
function creaCanvas(cv,st,anim,{fond,cadre}={}){ const ctx=cv.getContext("2d"); ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); if(fond){ ctx.fillStyle=fond; ctx.fillRect(0,0,cv.width,cv.height); }
  let k,ox,oy; if(cadre){ const b=CR_BASES[st.base], box=b.libre? [b.cx-140,b.haut-30,280] : [72,24,256]; k=cv.width/box[2]; ox=-box[0]*k; oy=-box[1]*k; }
  else { k=Math.min(cv.width/400,cv.height/490)*.96; ox=(cv.width-400*k)/2; oy=(cv.height-490*k)/2+46*k; }
  ctx.setTransform(k,0,0,k,ox,oy); creaDessiner(creaRendu(ctx),st,anim); ctx.setTransform(1,0,0,1,0,0); }
function creaSvg(st){ const R=creaRendu(null); creaDessiner(R,st,{}); return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -46 400 490" width="2048" height="2509">${R.svg.join("")}</svg>`; }
const CR_ANIMS={rebond:{nom:"Rebond",dur:1.6,f:t=>{ const s=Math.sin(t*Math.PI/.8); return {dy:-Math.abs(s)*46,sq:(Math.abs(s)<.15?.06:-.02)}; }},
  salut:{nom:"Salut",dur:2,f:t=>({d:-2.55+Math.sin(t*11)*.38,dy:Math.sin(t*4)*-3})},
  fete:{nom:"Célébration",dur:2,f:t=>{ const s=Math.abs(Math.sin(t*Math.PI/.5)); return {g:2.5+Math.sin(t*10)*.15,d:-2.5-Math.sin(t*10)*.15,dy:-s*36}; }}};
