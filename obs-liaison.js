"use strict";
/* =====================================================================
   INSTALLATION AUTOMATIQUE DANS OBS (serveur WebSocket intégré à OBS 28 et plus)
   La liaison ne sort jamais de l'ordinateur (127.0.0.1) et le mot de passe n'est pas enregistré.
   ===================================================================== */
const SCENE_ALERTES="Alertes MANSUR", SCENE_DERNIERS="Derniers MANSUR";
class ErreurObs extends Error{ constructor(code,m){ super(m||code); this.code=code; } }
async function empreinte64(s){ const h=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s))); return btoa(String.fromCharCode(...h)); }

function relierObs(motDePasse,port=4455){
  return new Promise((ok,non)=>{
    let ws, n=0, pret=false; const attente=new Map();
    const rater=e=>{ clearTimeout(garde); attente.forEach(a=>{ clearTimeout(a.t); a.non(e); }); attente.clear(); non(e); try{ ws&&ws.close(); }catch(x){} };
    const garde=setTimeout(()=>rater(new ErreurObs("absent")),20000); // le navigateur peut d'abord demander une autorisation
    try{ ws=new WebSocket(`ws://127.0.0.1:${port}`); }catch(e){ return rater(new ErreurObs("absent")); }
    ws.onclose=e=>rater(new ErreurObs(e.code===4009?"motdepasse":pret?"coupee":"absent"));
    const demander=(type,donnees={})=>new Promise((o,x)=>{ if(ws.readyState!==1) return x(new ErreurObs("coupee")); const id="nl"+(++n);
      attente.set(id,{ok:o,non:x,t:setTimeout(()=>{ attente.delete(id); x(new ErreurObs("lent",type)); },10000)}); ws.send(JSON.stringify({op:6,d:{requestType:type,requestId:id,requestData:donnees}})); });
    ws.onmessage=async e=>{ let m; try{ m=JSON.parse(e.data); }catch(x){ return; } const d=m.d||{};
      if(m.op===0){ const r={rpcVersion:1,eventSubscriptions:0};
        if(d.authentication){ if(!motDePasse) return rater(new ErreurObs("motdepasse")); r.authentication=await empreinte64(await empreinte64(motDePasse+d.authentication.salt)+d.authentication.challenge); }
        ws.send(JSON.stringify({op:1,d:r})); }
      else if(m.op===2){ pret=true; clearTimeout(garde); ok({demander,fermer:()=>{ ws.onclose=null; ws.close(); }}); }
      else if(m.op===7){ const a=attente.get(d.requestId); if(!a) return; attente.delete(d.requestId); clearTimeout(a.t); d.requestStatus&&d.requestStatus.result? a.ok(d.responseData||{}) : a.non(new ErreurObs("demande",`${d.requestType} : ${(d.requestStatus||{}).comment||(d.requestStatus||{}).code}`)); } };
  });
}
const scenesObs=async o=>(await o.demander("GetSceneList")).scenes.map(s=>s.sceneName).reverse();

/* alertes : [{nom,url}]. Crée ou met à jour les sources sans rien supprimer ; une source déjà placée garde sa position. */
async function installerDansObs(o,alertes,dansScenes=[],{W=1000,H=420,scene=SCENE_ALERTES,bas=false}={}){
  const ecran=await o.demander("GetVideoSettings"), scenes=await scenesObs(o), entrees=(await o.demander("GetInputList")).inputs, bilan={creees:0,majs:0,scenes:0};
  if(!scenes.includes(scene)){ if(entrees.some(x=>x.inputName===scene)) throw new ErreurObs("nompris",scene); await o.demander("CreateScene",{sceneName:scene}); }
  const contenu=async s=>(await o.demander("GetSceneItemList",{sceneName:s})).sceneItems.map(x=>x.sourceName);
  const places=await contenu(scene), cols=ecran.baseWidth>=ecran.baseHeight?(bas?4:3):1, lignes=Math.ceil(alertes.length/cols), cw=ecran.baseWidth/cols, ch=bas?cw*H/W:ecran.baseHeight/Math.max(lignes,cols===3?3:1), y0=bas?ecran.baseHeight-ch*lignes-ecran.baseHeight*.02:0, k=Math.min(cw*.96/W,ch*.96/H);
  for(let i=0;i<alertes.length;i++){ const inputName=`MANSUR · ${alertes[i].nom}`, inputSettings={url:alertes[i].url,width:W,height:H,fps_custom:true,fps:60,reroute_audio:true,shutdown:false,restart_when_active:false}, deja=entrees.find(x=>x.inputName===inputName);
    if(deja&&!String(deja.unversionedInputKind||deja.inputKind).startsWith("browser_source")) throw new ErreurObs("nompris",inputName);
    let id=null;
    if(deja){ await o.demander("SetInputSettings",{inputName,inputSettings,overlay:true}); bilan.majs++; if(!places.includes(inputName)) id=(await o.demander("CreateSceneItem",{sceneName:scene,sourceName:inputName})).sceneItemId; }
    else { id=(await o.demander("CreateInput",{sceneName:scene,inputName,inputKind:"browser_source",inputSettings})).sceneItemId; bilan.creees++; }
    if(id!=null) await o.demander("SetSceneItemTransform",{sceneName:scene,sceneItemId:id,sceneItemTransform:{positionX:Math.round((i%cols)*cw+(cw-W*k)/2),positionY:Math.round(y0+Math.floor(i/cols)*ch+(ch-H*k)/2),scaleX:k,scaleY:k}}); }
  for(const s of dansScenes){ if(s===scene||!scenes.includes(s)||(await contenu(s)).includes(scene)) continue; await o.demander("CreateSceneItem",{sceneName:s,sourceName:scene}); bilan.scenes++; }
  return bilan;
}

/* Mise à jour en direct : change des réglages dans l'adresse des sources NAJM Lab déjà présentes dans OBS.
   Seuls les réglages changés bougent ; la clé après le # et tout le reste sont gardés. Marche aussi pour un lien collé à la main. */
const CLES_TYPE=["etat","type","mode"]; // plusieurs sources de la même animation se distinguent par là (début, pause, fin…)
async function sourcesNajm(o){ const out=[];
  for(const x of (await o.demander("GetInputList")).inputs){ if(!String(x.unversionedInputKind||x.inputKind).startsWith("browser_source")) continue;
    let u; try{ u=new URL((await o.demander("GetInputSettings",{inputName:x.inputName})).inputSettings.url); }catch(e){ if(e.code==="coupee") throw e; continue; }
    if(!/\/obs\.html$/.test(u.pathname)||!["sevroze.github.io","localhost","127.0.0.1"].includes(u.hostname)) continue;
    const q=u.searchParams; if(q.has("sa")&&q.has("sb")&&q.get("a")!=="score"){ q.set("e1",q.get("a")||""); q.set("e2",q.get("b")||""); q.delete("b"); q.set("a","score"); } // anciens liens de score
    out.push({nom:x.inputName,u}); }
  return out; }
async function majDansObs(o,{a,direct,type},chg,actuel={}){ let l=(await sourcesNajm(o)).filter(x=>x.u.searchParams.get("a")===a&&(x.u.searchParams.get("direct")==="1")===!!direct&&(!type||x.u.searchParams.get("type")===type));
  if(!type&&l.length>1){ const cle=CLES_TYPE.find(k=>k in actuel); if(cle){ if(cle in chg) return 0; l=l.filter(x=>(x.u.searchParams.get(cle)||"")===String(actuel[cle])); } }
  let n=0; for(const x of l){ const avant=x.u.href, q=x.u.searchParams; for(const [k,v] of Object.entries(chg)) v===undefined||v===""&&k!=="map"&&k!=="nom"? q.delete(k) : q.set(k,v);
    if(x.u.href!==avant){ await o.demander("SetInputSettings",{inputName:x.nom,inputSettings:{url:x.u.href},overlay:true}); n++; } }
  return n; }
