"use strict";
/* =====================================================================
   FICHIER WEBM TRANSPARENT : range dans un même fichier l'image VP9, sa transparence (VP9 aussi) et le son Opus.
   images : [{t,cle,d,alpha}], sons : [{t,d}] ; t en microsecondes, d et alpha en Uint8Array.
   ===================================================================== */
function assemblerWebm({largeur,hauteur,fps,duree,images,sons=[],opus=null}){
  const oct=n=>{ const o=[]; do{ o.unshift(n%256); n=Math.floor(n/256); }while(n>0); return Uint8Array.from(o); };
  const fixe=n=>{ const b=new Uint8Array(8); new DataView(b.buffer).setBigUint64(0,BigInt(n)); return b; };
  const reel=x=>{ const b=new Uint8Array(8); new DataView(b.buffer).setFloat64(0,x); return b; };
  const txt=s=>new TextEncoder().encode(s), taille=n=>{ const b=fixe(n); b[0]=1; return b; };
  const long=x=>x instanceof Uint8Array? x.length : x.reduce((a,y)=>a+long(y),0);
  const el=(id,x)=>[oct(id),taille(long(x)),x]; // élément : identifiant, longueur sur 8 octets, contenu
  const plat=(x,out=[])=>{ if(x instanceof Uint8Array) out.push(x); else x.forEach(y=>plat(y,out)); return out; };
  const ms=us=>Math.round(us/1000);
  const entete=el(0x1A45DFA3,[el(0x4286,oct(1)),el(0x42F7,oct(1)),el(0x42F2,oct(4)),el(0x42F3,oct(8)),el(0x4282,txt("webm")),el(0x4287,oct(4)),el(0x4285,oct(2))]);
  const info=el(0x1549A966,[el(0x2AD7B1,oct(1e6)),el(0x4489,reel(duree*1000)),el(0x4D80,txt("NAJM Lab")),el(0x5741,txt("NAJM Lab"))]);
  const pistes=[el(0xAE,[el(0xD7,oct(1)),el(0x73C5,oct(1)),el(0x83,oct(1)),el(0x9C,oct(0)),el(0x86,txt("V_VP9")),el(0x23E383,oct(Math.round(1e9/fps))),el(0x55EE,oct(1)),el(0xE0,[el(0xB0,oct(largeur)),el(0xBA,oct(hauteur)),el(0x53C0,oct(1))])])];
  if(opus) pistes.push(el(0xAE,[el(0xD7,oct(2)),el(0x73C5,oct(2)),el(0x83,oct(2)),el(0x9C,oct(0)),el(0x86,txt("A_OPUS")),el(0x63A2,opus.entete),el(0x56AA,oct(Math.round((opus.entete[10]+opus.entete[11]*256)/48000*1e9))),el(0x56BB,oct(80000000)),el(0xE1,[el(0xB5,reel(48000)),el(0x9F,oct(2))])]));
  const piste=el(0x1654AE6B,pistes);
  // Un groupe par image clé ; le son est rangé avec les images du même moment
  const groupes=[]; let j=0; images.forEach((im,i)=>{ if(im.cle||!groupes.length) groupes.push({t:ms(im.t),x:[]}); const g=groupes[groupes.length-1], bloc=(n,t,f,d)=>{ const h=new Uint8Array(4); h[0]=128|n; new DataView(h.buffer).setInt16(1,ms(t)-g.t); h[3]=f; return [h,d]; };
    while(j<sons.length&&sons[j].t<=im.t){ g.x.push(el(0xA3,bloc(2,sons[j].t,128,sons[j].d))); j++; }
    g.x.push(el(0xA0,[el(0xA1,bloc(1,im.t,0,im.d)),el(0x75A1,el(0xA6,[el(0xEE,oct(1)),el(0xA5,im.alpha)])),el(0x9B,oct(ms(im.t+1e6/fps)-ms(im.t))),...(im.cle?[]:[el(0xFB,Uint8Array.of(256-Math.min(127,ms(im.t)-ms(images[i-1].t))))])]));
    if(i===images.length-1) while(j<sons.length){ g.x.push(el(0xA3,bloc(2,sons[j].t,128,sons[j].d))); j++; } });
  const blocs=groupes.map(g=>el(0x1F43B675,[el(0xE7,oct(g.t)),g.x]));
  const reperes=pos=>el(0x1C53BB6B,groupes.map((g,i)=>el(0xBB,[el(0xB3,fixe(g.t)),el(0xB7,[el(0xF7,oct(1)),el(0xF1,fixe(pos[i]))])])));
  let p=long(info)+long(piste)+long(reperes(groupes.map(()=>0))); const pos=blocs.map(b=>{ const q=p; p+=long(b); return q; });
  return new Blob(plat([entete,el(0x18538067,[info,piste,reperes(pos),blocs])]),{type:"video/webm"});
}
