"use strict";
/* =====================================================================
   CHAT TWITCH EN LECTURE SEULE (sans compte ni clé) : utilisé par obs.html.
   Sert à la mascotte tireur, au score et à l'overlay Just Chatting. Rien n'est jamais écrit dans le chat.
   ===================================================================== */
const chaineTwitch=s=>String(s||"").trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?twitch\.tv\//,"").replace(/^[@#]/,"").replace(/[^a-z0-9_].*$/,"").slice(0,25);
function lireLigneTwitch(l){
  const m=/^(?:@(\S+) )?(?::(\S+) )?([A-Z]+|\d{3})(?: (.*))?$/.exec(l); if(!m) return null;
  const tags={}; for(const x of (m[1]||"").split(";")){ const i=x.indexOf("="); if(i>0) tags[x.slice(0,i)]=x.slice(i+1); }
  const r=m[4]||"", k=r.startsWith(":")?0:r.indexOf(" :"), texte=k<0?"":r.slice(k+(r.startsWith(":")?1:2));
  return {tags,auteur:(m[2]||"").split("!")[0],cmd:m[3],texte};
}
const NOIR_CHAT=/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g;
/* Découpe un message en textes et en emotes Twitch (positions comptées en caractères complets) */
function morceauxChat(texte,emotes){
  const c=[...texte], pos=[], out=[]; for(const e of String(emotes||"").split("/")){ const [id,l]=e.split(":"); if(!l||!/^[\w]+$/.test(id)) continue; for(const x of l.split(",")){ const [a,b]=x.split("-").map(Number); if(b>=a&&b<c.length) pos.push([a,b,id]); } }
  pos.sort((a,b)=>a[0]-b[0]); let i=0; const mots=s=>{ for(const w of s.replace(NOIR_CHAT," ").split(/\s+/)) if(w) out.push({t:w}); };
  for(const [a,b,id] of pos){ if(a<i) continue; mots(c.slice(i,a).join("")); out.push({e:id}); i=b+1; } mots(c.slice(i).join("")); return out;
}
/* sur : {message({id,nom,login,couleur,texte,morceaux,modo}), effacer({id|login|tout})}. Se reconnecte seul. */
function relierChat(chaine,sur,adresse="wss://irc-ws.chat.twitch.tv:443"){
  chaine=chaineTwitch(chaine); if(!chaine) return ()=>{}; let ws, fini=false, essai=0, garde=0;
  const ouvrir=()=>{ if(fini) return; ws=new WebSocket(adresse);
    const vivant=()=>{ clearTimeout(garde); garde=setTimeout(()=>ws.close(),7*60000); }; // Twitch envoie un signe de vie toutes les 5 min environ
    ws.onopen=()=>{ vivant(); ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); ws.send("NICK justinfan"+(10000+Math.floor(Math.random()*80000))); ws.send("JOIN #"+chaine); };
    ws.onmessage=e=>{ vivant(); for(const l of String(e.data).split("\r\n")){ const m=l&&lireLigneTwitch(l); if(!m) continue;
        if(m.cmd==="PING") ws.send("PONG :"+m.texte);
        else if(m.cmd==="RECONNECT") ws.close();
        else if(m.cmd==="366"||m.cmd==="ROOMSTATE") essai=0;
        else if(m.cmd==="CLEARMSG") sur.effacer&&sur.effacer({id:m.tags["target-msg-id"]});
        else if(m.cmd==="CLEARCHAT") sur.effacer&&sur.effacer(m.texte?{login:m.texte}:{tout:true});
        else if(m.cmd==="PRIVMSG"){ const action=/^\u0001ACTION (.*)\u0001$/.exec(m.texte), texte=action?action[1]:m.texte, b=m.tags.badges||"";
          sur.message&&sur.message({id:m.tags.id,login:m.auteur,nom:(m.tags["display-name"]||m.auteur).replace(NOIR_CHAT,"").slice(0,25),couleur:/^#[0-9a-f]{6}$/i.test(m.tags.color||"")?m.tags.color:"",texte,morceaux:morceauxChat(texte,m.tags.emotes),modo:/(^|,)(broadcaster|moderator|lead_moderator)\//.test(b)||m.tags.mod==="1"}); } } };
    ws.onclose=()=>{ clearTimeout(garde); if(!fini) setTimeout(ouvrir,Math.min(30000,1000*2**essai++)); }; };
  ouvrir(); return ()=>{ fini=true; clearTimeout(garde); ws&&ws.close(); };
}
/* Twitch garde pour lui ce qui commence par « / » : /mansur n'arrive jamais dans le chat. On écoute donc !mansur. */
const motChat=s=>String(s||"").trim().toLowerCase().split(/\s+/)[0].replace(/^\//,"!");
const contientMot=(texte,mot)=>{ mot=motChat(mot); return !!mot&&String(texte).toLowerCase().split(/\s+/).some(w=>w===mot||w.replace(/[.,;:!?…]+$/,"")===mot); };
/* « !score 2 1 » et « !map Ascent », réservés au streamer et aux modérateurs */
function commandeScore(m,p){ if(!m.modo) return false; let x;
  if((x=/^!score\s+(\d{1,3})\s*[-: ]\s*(\d{1,3})\s*$/i.exec(m.texte))){ p.sa=String(+x[1]); p.sb=String(+x[2]); return true; }
  if((x=/^!map\s+(.{1,20})/i.exec(m.texte))){ p.map=x[1].trim(); return true; } return false; }
/* Garde les valeurs quand OBS recharge la source ; si le lien change, on repart des valeurs du lien. */
function memoireObs(cle,depart){ const sig=JSON.stringify(depart); let v=null; try{ const g=JSON.parse(localStorage.getItem(cle)); if(g&&g.sig===sig) v=g.v; }catch(e){}
  return {lire:()=>v,garder:x=>{ v=x; try{ localStorage.setItem(cle,JSON.stringify({sig,v:x})); }catch(e){} }}; }
