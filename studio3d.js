/* =====================================================================
   NAJM Lab V3 · STUDIO 3D
   Créateur d'animations 3D aux couleurs de MANSUR (Three.js), chargé à la demande.
   - Objets de l'univers MANSUR : logo, étoile Najm, texte 3D, mascottes (3 pistes + atelier),
     carte joueur, trophée, socle, image importée (PNG/SVG → extrusion).
   - Recettes, matériaux DA, décors (néon validé, studio, ciel étoilé, transparent), 6 animations.
   - Exports : PNG HD, vidéo MP4 image par image (WebCodecs) ou WebM, projet JSON pour FORGE.
   Le calcul des animations (poser) est le même que dans outils/3d/scene3d.py (rendu Blender de FORGE) :
   toute modification ici doit être reportée là-bas.
   ===================================================================== */
import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Reflector } from "three/addons/objects/Reflector.js";

const $s = s => document.querySelector(s);
const VERSION_PROJET = 1, FPS = 30;

/* ---------- Données DA ---------- */
export const FORMATS3D = {
  "16:9": { w: 1920, h: 1080, fov: 28.5, k: 1.2, nom: "16:9 YouTube" },
  "1:1":  { w: 1080, h: 1080, fov: 38,   k: 1.2, nom: "1:1 Post" },
  "9:16": { w: 1080, h: 1920, fov: 52,   k: 1.45, nom: "9:16 TikTok · Reel" }
};
export const MATS = {
  or:         { nom: "Or",          c: "#E8B04F", m: 1,   r: .22 },
  orclair:    { nom: "Or clair",    c: "#F6D58A", m: 1,   r: .14 },
  chrome:     { nom: "Chrome",      c: "#EDEFF5", m: 1,   r: .06 },
  noir:       { nom: "Noir laqué",  c: "#0B0A0E", m: .3,  r: .25, cc: 1 },
  violet:     { nom: "Violet",      c: "#4A1FA0", m: .35, r: .25, cc: 1 },
  creme:      { nom: "Crème",       c: "#E9DDC0", m: .05, r: .32 },
  neonor:     { nom: "Néon or",     c: "#FFB547", m: 0,   r: .4,  e: 3 },
  neonviolet: { nom: "Néon violet", c: "#8A5CFF", m: 0,   r: .4,  e: 3 },
  verre:      { nom: "Verre",       c: "#FFFFFF", m: 0,   r: .04, tr: 1 }
};
export const PALETTES = [["or","orclair"],["noir","orclair"],["chrome","chrome"],["violet","orclair"],["creme","violet"],["neonor","neonviolet"]];
export const ANIMS = {
  revelation: "Révélation", approche: "Approche ciné", turntable: "Tour complet",
  flottement: "Flottement", rebond: "Chute + rebond", couleurs: "Toutes les couleurs"
};
export const DECORS = { neon: "Néon (validé)", studio: "Studio sombre", etoiles: "Ciel étoilé", transparent: "Transparent" };
const TYPES = {
  logo:     { nom: "Logo MANSUR",    h: 2.2, y: 1.35, mat: "or", mat2: "orclair", prof: .11 },
  etoile:   { nom: "Étoile Najm",    h: 1.6, y: 1.35, mat: "orclair", prof: .18 },
  texte:    { nom: "Texte 3D",       h: .55, y: .38, z: 1.1, mat: "or", prof: .09, texte: "MANSUR ESPORT" },
  mascotte: { nom: "Mascotte",       h: 2.3, y: 1.4, mat: "or", prof: .16, masc: 0, pose: "neutre" },
  creature: { nom: "Ma mascotte",    h: 2.3, y: 1.4, mat: "or", prof: .16 },
  carte:    { nom: "Carte joueur",   h: 2.2, y: 1.35, mat: "or", prof: .08, joueur: 0 },
  trophee:  { nom: "Trophée",        h: 1.7, y: 0, mat: "or", prof: 0 },
  socle:    { nom: "Socle",          h: .3, y: 0, mat: "noir", prof: 0 },
  image:    { nom: "Image importée", h: 2, y: 1.35, mat: "or", prof: .12 }
};

/* ---------- Animation : fonction pure, portée à l'identique dans scene3d.py ---------- */
const lisse = x => x * x * (3 - 2 * x), cl = x => Math.max(0, Math.min(1, x));
function interp(cles, u) {
  if (u <= cles[0][0]) return cles[0][1];
  for (let i = 1; i < cles.length; i++) {
    const [u1, v1] = cles[i];
    if (u <= u1) { const [u0, v0] = cles[i - 1]; const s = lisse((u - u0) / ((u1 - u0) || 1));
      return Array.isArray(v0) ? v0.map((a, j) => a + (v1[j] - a) * s) : v0 + (v1 - v0) * s; }
  }
  return cles[cles.length - 1][1];
}
const backOut = x => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const bounceOut = x => { const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75;
  if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; };
export function poser(P, t) {
  const u = cl(t / P.duree), n = P.objets.length;
  const R = { az: 0, dist: 5.6, h: 1.4, cible: [0, 1.35, 0], rot: 0, lumi: 1, balai: null, pal: null, objs: [] };
  for (let i = 0; i < n; i++) R.objs.push({ s: 1, dy: 0, rot: 0 });
  switch (P.anim) {
    case "revelation":
      R.az = interp([[0, -40], [1, 30]], u); R.dist = interp([[0, 6.4], [1, 5.6]], u); R.h = interp([[0, 1.0], [1, 1.3]], u);
      R.rot = interp([[0, 12], [1, -20]], u);
      R.objs.forEach((o, i) => { const x = cl((u - .06 * i) / .3); o.s = x <= 0 ? .001 : backOut(x); });
      R.balai = interp([[0, -6], [1, 6]], u); R.lumi = interp([[0, .2], [.25, 1]], u); break;
    case "turntable": R.rot = 360 * u; R.balai = interp([[0, -6], [1, 6]], u); break;
    case "approche": { const H = .55;
      R.az = interp([[0, -55], [H / 2, -25], [H, 0], [1, 6]], u); R.dist = interp([[0, 1.25], [H / 2, 1.6], [H, 5.2], [1, 4.9]], u);
      R.h = interp([[0, 2.1], [H / 2, 1.4], [H, 1.5], [1, 1.45]], u);
      R.cible = interp([[0, [-.5, 1.95, 0]], [H / 2, [.35, 1.0, 0]], [H, [0, 1.35, 0]], [1, [0, 1.35, 0]]], u);
      R.rot = interp([[0, -70], [H, -8], [1, 4]], u);
      R.lumi = u < H ? .15 : interp([[H, 1.6], [H + .1, 1]], u);
      R.balai = (u > H * .3 && u < H) ? interp([[H * .3, -6], [H, 6]], u) : null; break; }
    case "flottement":
      R.az = Math.sin(u * 2 * Math.PI) * 12; R.dist = 5.8; R.rot = Math.sin(u * 2 * Math.PI) * 15;
      R.objs.forEach((o, i) => { o.dy = Math.sin(u * 4 * Math.PI + i * 1.3) * .12; o.rot = Math.sin(u * 2 * Math.PI + i) * 6; });
      R.balai = interp([[0, -6], [1, 6]], u); break;
    case "rebond":
      R.az = interp([[0, -12], [1, 12]], u); R.dist = 6;
      R.objs.forEach((o, i) => { const x = cl((u - .08 * i) / .4); o.dy = (1 - bounceOut(x)) * 4; }); break;
    case "couleurs": { const N = PALETTES.length, seg = Math.min(N - 1, Math.floor(u * N)), f = u * N - seg;
      R.pal = seg; R.az = 20; R.dist = 5.6; R.rot = 360 * (seg + lisse(cl(f / .35))); R.balai = interp([[0, -6], [1, 6]], u); break; }
  }
  return R;
}

/* ---------- Contours : image → boucles (pixels) → formes normalisées ---------- */
function tracer(cv, { seuil = 110, maxCote = 420, lissage = true } = {}) {
  const k = Math.min(1, maxCote / Math.max(cv.width, cv.height));
  const w = Math.max(2, Math.round(cv.width * k)), h = Math.max(2, Math.round(cv.height * k));
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(cv, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  const plein = (i, j) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > seuil;
  const W1 = w + 1, sorties = new Map();
  const ajout = (x0, y0, x1, y1) => { const k0 = y0 * W1 + x0; let l = sorties.get(k0); if (!l) sorties.set(k0, l = []); l.push(y1 * W1 + x1); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (plein(i, j)) {
    if (!plein(i, j - 1)) ajout(i, j, i + 1, j);
    if (!plein(i + 1, j)) ajout(i + 1, j, i + 1, j + 1);
    if (!plein(i, j + 1)) ajout(i + 1, j + 1, i, j + 1);
    if (!plein(i - 1, j)) ajout(i, j + 1, i, j);
  }
  const boucles = [];
  while (sorties.size) {
    const depart = sorties.keys().next().value; let cur = depart, dx = 0, dy = 0; const pts = [];
    for (let garde = 0; garde < 1e6; garde++) {
      const l = sorties.get(cur); if (!l || !l.length) break;
      let idx = 0;
      if (l.length > 1) { // virage à droite d'abord (écran), puis tout droit, puis à gauche
        const cx = cur % W1, cy = (cur / W1) | 0, pref = [[-dy, dx], [dx, dy], [dy, -dx]];
        let best = 9; l.forEach((n, q) => { const ex = n % W1 - cx, ey = ((n / W1) | 0) - cy;
          const r = pref.findIndex(p => p[0] === ex && p[1] === ey); if (r >= 0 && r < best) { best = r; idx = q; } });
      }
      const nxt = l.splice(idx, 1)[0]; if (!l.length) sorties.delete(cur);
      const cx = cur % W1, cy = (cur / W1) | 0; dx = nxt % W1 - cx; dy = ((nxt / W1) | 0) - cy;
      pts.push([cx, cy]); cur = nxt; if (cur === depart) break;
    }
    if (pts.length > 3) boucles.push(pts);
  }
  // coins seulement, puis simplification (Ramer-Douglas-Peucker), puis lissage de Chaikin
  const coins = p => p.filter((q, i) => { const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length];
    return (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]) !== 0; });
  const rdp = (p, eps) => { if (p.length < 3) return p; let m = 0, im = 0; const [a, b] = [p[0], p[p.length - 1]];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    for (let i = 1; i < p.length - 1; i++) { const dd = Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (dd > m) { m = dd; im = i; } }
    return m > eps ? rdp(p.slice(0, im + 1), eps).slice(0, -1).concat(rdp(p.slice(im), eps)) : [a, b]; };
  const ferme = p => { const m = Math.floor(p.length / 2); return rdp(p.slice(0, m + 1), .85).slice(0, -1).concat(rdp(p.slice(m).concat([p[0]]), .85).slice(0, -1)); };
  const chaikin = p => p.flatMap((q, i) => { const r = p[(i + 1) % p.length]; return [[q[0] * .75 + r[0] * .25, q[1] * .75 + r[1] * .25], [q[0] * .25 + r[0] * .75, q[1] * .25 + r[1] * .75]]; });
  const aire = p => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
  let B = boucles.map(coins).map(ferme).filter(p => p.length >= 3 && Math.abs(aire(p)) > 6);
  if (lissage) B = B.map(chaikin);
  return { boucles: B.map(p => ({ p, a: aire(p) })), w, h };
}
function normaliser({ boucles, w, h }, hauteur = 1) {
  if (!boucles.length) return null;
  const signe = Math.sign(boucles.reduce((m, b) => Math.abs(b.a) > Math.abs(m.a) ? b : m).a);
  const ext = boucles.filter(b => Math.sign(b.a) === signe);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  ext.forEach(b => b.p.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = hauteur / ((y1 - y0) || 1);
  const r3 = v => Math.round(v * 1e4) / 1e4;
  return {
    boucles: boucles.map(b => ({ p: b.p.map(([x, y]) => [r3((x - cx) * s), r3(-(y - cy) * s)]), trou: Math.sign(b.a) !== signe })),
    map: { cx: cx / w, cy: cy / h, sx: 1 / (s * w), sy: 1 / (s * h) }
  };
}
function formesDepuis(geo) {
  const dedans = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi) c = !c; } return c; };
  const aireAbs = p => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2);
  const ext = geo.boucles.filter(b => !b.trou).map(b => ({ b, sh: new THREE.Shape(b.p.map(([x, y]) => new THREE.Vector2(x, y))), a: aireAbs(b.p) }));
  geo.boucles.filter(b => b.trou).forEach(t => {
    const hotes = ext.filter(e => dedans(t.p[0], e.b.p)).sort((a, b) => a.a - b.a);
    if (hotes[0]) hotes[0].sh.holes.push(new THREE.Path(t.p.map(([x, y]) => new THREE.Vector2(x, y))));
  });
  return ext.map(e => e.sh);
}

/* ---------- Matériaux ---------- */
function creerMat(id) { const m = new THREE.MeshPhysicalMaterial(); appliquerMat(m, id); return m; }
function appliquerMat(m, id) {
  const M = MATS[id] || MATS.or;
  m.color.set(M.e ? "#000000" : M.c); m.metalness = M.m; m.roughness = M.r; m.clearcoat = M.cc || 0; m.clearcoatRoughness = .08;
  m.emissive.set(M.e ? M.c : "#000000"); m.emissiveIntensity = M.e || 0;
  m.transmission = M.tr || 0; m.thickness = M.tr ? .6 : 0; m.ior = 1.5; m.envMapIntensity = M.m > .5 ? 1.25 : .9;
  m.needsUpdate = true;
}

/* ---------- Géométries ---------- */
function extrusion(formes, prof, biseau = .25) {
  const b = Math.min(.03, prof * biseau);
  const g = new THREE.ExtrudeGeometry(formes, { depth: Math.max(.001, prof - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b * .8, bevelSegments: 3, curveSegments: 6 });
  g.translate(0, 0, -(prof - 2 * b) / 2); return g;
}
function avecFace(g, map) {
  // UV de face = projection de l'image ; groupe 0 (couvercles) coupé en dos (2e matériau) et face (texture)
  const pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, map.cx + pos.getX(i) * map.sx, 1 - map.cy + pos.getY(i) * map.sy);
  uv.needsUpdate = true;
  const g0 = g.groups.find(q => q.materialIndex === 0), autres = g.groups.filter(q => q !== g0);
  const moitie = Math.round(g0.count / 6) * 3;
  g.clearGroups(); g.addGroup(g0.start, moitie, 1); g.addGroup(g0.start + moitie, g0.count - moitie, 0);
  autres.forEach(q => g.addGroup(q.start, q.count, 1));
  return g;
}
let LOGO_SHAPES = null;
async function formesLogo() {
  if (LOGO_SHAPES) return LOGO_SHAPES;
  const [full, corps] = await Promise.all(["assets/3d/full.svg", "assets/3d/corps.svg"].map(u => fetch(u).then(r => r.text())));
  const versFormes = txt => new SVGLoader().parse(txt).paths.flatMap(p => SVGLoader.createShapes(p));
  const F = versFormes(full), C = versFormes(corps);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  F.forEach(s => s.extractPoints(12).shape.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }));
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, k = 1 / Math.max(x1 - x0, y1 - y0);
  const tr = s => { const e = s.extractPoints(14), v = p => new THREE.Vector2((p.x - cx) * k, -(p.y - cy) * k);
    const sh = new THREE.Shape(e.shape.map(v)); e.holes.forEach(hh => sh.holes.push(new THREE.Path(hh.map(v)))); return sh; };
  return LOGO_SHAPES = { full: F.map(tr), corps: C.map(tr) };
}
function etoileForme(n = 8, ri = .46) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, r = i % 2 ? ri * .5 : .5; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return [s];
}
function trophee(mat) {
  const g = new THREE.Group(), prof = [[0, 0], [.42, 0], [.42, .07], [.3, .1], [.12, .2], [.08, .5], [.09, .62], [.16, .68], [.42, .86], [.5, 1.3], [.5, 1.36], [.46, 1.36], [.4, .92], [.15, .74], [0, .74]];
  const lat = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 64);
  g.add(new THREE.Mesh(lat, mat));
  [-1, 1].forEach(sx => { const a = new THREE.Mesh(new THREE.TorusGeometry(.2, .035, 16, 40, Math.PI), mat);
    a.position.set(sx * .47, 1.08, 0); a.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(a); });
  const med = new THREE.Mesh(extrusion(etoileForme(8, .46), .05), mat); med.scale.setScalar(.36); med.position.set(0, 1.08, .43); g.add(med);
  g.scale.setScalar(1.7 / 1.36); return g;
}
function socle(mat) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, .3, 96), mat); c.position.y = .15; g.add(c);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(1.16, .018, 12, 128), creerMat("neonor")); anneau.rotation.x = Math.PI / 2; anneau.position.y = .3; g.add(anneau);
  return g;
}

/* ---------- Sources 2D (canvas) des objets « image » ---------- */
const CR_K = "#15100A";
async function canvasPour(o) {
  if (o.type === "texte") {
    await document.fonts.load('900 220px "Big Shoulders Display"').catch(() => {});
    const txt = (o.texte || " ").toUpperCase(), c = document.createElement("canvas"), x = c.getContext("2d");
    x.font = '900 220px "Big Shoulders Display", "Arial Narrow", sans-serif';
    const lignes = txt.split("\n"), lw = Math.max(...lignes.map(l => x.measureText(l).width));
    c.width = Math.ceil(lw + 60); c.height = 230 * lignes.length + 40;
    x.font = '900 220px "Big Shoulders Display", "Arial Narrow", sans-serif'; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    lignes.forEach((l, i) => x.fillText(l, c.width / 2, 20 + 230 * i + 120));
    return { cv: c, tex: false, lissage: false, maxCote: 900 };
  }
  if (o.type === "mascotte") {
    const c = document.createElement("canvas"); c.width = 800; c.height = 880;
    const m = MASCOTTES[o.masc || 0]; rendreMascotte(c, m, { ...(POSES[o.pose] || POSES.neutre) }, .4);
    return { cv: c, tex: true };
  }
  if (o.type === "creature") {
    const c = document.createElement("canvas"); c.width = 800; c.height = 980; creaCanvas(c, { ...CR }, {});
    return { cv: c, tex: true };
  }
  if (o.type === "carte") {
    const J = REGLAGES.joueurs[o.joueur || 0], c = document.createElement("canvas"); c.width = 600; c.height = 840; const x = c.getContext("2d");
    const rr = (X, Y, W, H, R) => { x.beginPath(); x.roundRect(X, Y, W, H, R); };
    rr(0, 0, 600, 840, 56); const gr = x.createLinearGradient(0, 0, 0, 840); gr.addColorStop(0, "#2A2442"); gr.addColorStop(1, "#0A0A0F"); x.fillStyle = gr; x.fill();
    await document.fonts.load('900 120px "Big Shoulders Display"').catch(() => {});
    const img = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = J.photo; });
    x.save(); rr(24, 24, 552, 600, 40); x.clip();
    if (img) { const k = Math.max(552 / img.width, 600 / img.height); x.drawImage(img, 24 + (552 - img.width * k) / 2, 24 + (600 - img.height * k) / 2, img.width * k, img.height * k); }
    const fade = x.createLinearGradient(0, 380, 0, 624); fade.addColorStop(0, "rgba(10,10,15,0)"); fade.addColorStop(1, "rgba(10,10,15,.95)"); x.fillStyle = fade; x.fillRect(24, 380, 552, 244); x.restore();
    x.lineWidth = 10; x.strokeStyle = "#C9A45C"; rr(5, 5, 590, 830, 52); x.stroke();
    x.textAlign = "center"; x.fillStyle = "#F2DC8A"; x.font = '900 112px "Big Shoulders Display", sans-serif'; x.fillText(J.nom.toUpperCase(), 300, 720);
    x.fillStyle = "#F3EBD9"; x.font = '700 34px "Instrument Sans", sans-serif'; x.fillText((J.role || "").toUpperCase(), 300, 780);
    x.fillStyle = "#C9A45C"; x.font = '900 60px "Big Shoulders Display", sans-serif'; x.textAlign = "left"; x.fillText("#" + J.num, 50, 590);
    return { cv: c, tex: true, lissage: false, seuil: 10 };
  }
  if (o.type === "image" && o.src) {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = o.src; });
    const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement("canvas");
    c.width = Math.max(2, Math.round(img.width * k)); c.height = Math.max(2, Math.round(img.height * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return { cv: c, tex: o.couleurs !== false };
  }
  return null;
}
async function calculerGeo(o) {
  const S = await canvasPour(o); if (!S) return;
  const T = tracer(S.cv, { seuil: S.seuil ?? 110, maxCote: S.maxCote || 420, lissage: S.lissage !== false });
  const g = normaliser(T, 1); if (!g) { toast("Rien à extruder : l'image doit avoir un fond transparent"); return; }
  if (S.tex) { const t = document.createElement("canvas"); t.width = S.cv.width; t.height = S.cv.height; const x = t.getContext("2d");
    x.fillStyle = CR_K; x.fillRect(0, 0, t.width, t.height); x.drawImage(S.cv, 0, 0); g.tex = t.toDataURL("image/jpeg", .9); }
  o.geo = g;
}

/* =====================================================================
   MOTEUR
   ===================================================================== */
const ST = {
  P: null, sel: 0, t: 0, lecture: true, dernier: 0, pret: false, export: false,
  renderer: null, composer: null, bloom: null, scene: null, cam: null, racine: null, decor: null, lum: {}, meshes: [], cle: ""
};
const DEF = () => ({ v: VERSION_PROJET, nom: "Intro logo néon", format: "16:9", duree: 6, anim: "approche", decor: "neon", bloom: .5, zoom: 1, neon1: "#FFB547", neon2: "#7A4DFF",
  objets: [nouvelObjet("logo")] });
function nouvelObjet(type, extra = {}) {
  const T = TYPES[type]; return { id: Math.random().toString(36).slice(2, 8), type, mat: T.mat, mat2: T.mat2, x: 0, y: T.y, z: T.z || 0, echelle: 1, rot: 0, prof: T.prof,
    texte: T.texte, masc: T.masc, pose: T.pose, joueur: T.joueur, ...extra };
}
export const RECETTES = [
  { nom: "Intro logo néon", f: () => ({ anim: "approche", decor: "neon", format: "16:9", duree: 6, objets: [nouvelObjet("logo")] }) },
  { nom: "Logo toutes couleurs", f: () => ({ anim: "couleurs", decor: "neon", format: "16:9", duree: 9, objets: [nouvelObjet("logo")] }) },
  { nom: "Logo + nom", f: () => ({ anim: "revelation", decor: "neon", format: "16:9", duree: 6, objets: [nouvelObjet("logo", { y: 1.55, echelle: .9 }), nouvelObjet("texte", { y: .32, z: .9 })] }) },
  { nom: "Mascotte en vitrine", f: () => ({ anim: "turntable", decor: "neon", format: "1:1", duree: 8, objets: [nouvelObjet("socle"), nouvelObjet("mascotte", { y: 1.5 })] }) },
  { nom: "Annonce joueur", f: () => ({ anim: "revelation", decor: "neon", format: "9:16", duree: 6, objets: [nouvelObjet("carte", { y: 1.55 }), nouvelObjet("texte", { texte: "NOUVEAU JOUEUR", y: 3.05, z: .3, echelle: .8 })] }) },
  { nom: "Victoire", f: () => ({ anim: "rebond", decor: "etoiles", format: "1:1", duree: 6, objets: [nouvelObjet("trophee", { y: .3 }), nouvelObjet("socle"), nouvelObjet("texte", { texte: "VICTOIRE", y: 2.55, z: .2 })] }) },
  { nom: "Emote mascotte", f: () => ({ anim: "flottement", decor: "transparent", format: "1:1", duree: 4, objets: [nouvelObjet("mascotte", { pose: "victoire" })] }) }
];

function initRenderer() {
  const cv = $s("#s3-toile");
  let r; try { r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return false; }
  r.toneMapping = THREE.AgXToneMapping; r.toneMappingExposure = .95; r.outputColorSpace = THREE.SRGBColorSpace;
  r.setPixelRatio(1);
  const sc = new THREE.Scene(); const pm = new THREE.PMREMGenerator(r);
  sc.environment = pm.fromScene(new RoomEnvironment(), .04).texture; sc.environmentIntensity = .55;
  const cam = new THREE.PerspectiveCamera(28.5, 16 / 9, .05, 200);
  const rt = new THREE.WebGLRenderTarget(16, 16, { samples: 4, type: THREE.HalfFloatType });
  const comp = new EffectComposer(r, rt); comp.addPass(new RenderPass(sc, cam));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .15, 1.3); comp.addPass(bloom); comp.addPass(new OutputPass());
  const racine = new THREE.Group(); sc.add(racine);
  // lumières (mêmes rôles que logo3d.py : clé, deux contres or/violet, douche, balai)
  const L = {};
  const spot = (c, i, pos, ang = .5) => { const s = new THREE.SpotLight(c, i, 40, ang, .6, 1.2); s.position.set(...pos); s.target.position.set(0, 1.3, 0); sc.add(s, s.target); return s; };
  L.cle = spot("#FFEBCC", 90, [-3, 3.2, 5]); L.cle.castShadow = false;
  L.rimV = spot("#8C59FF", 70, [3.5, 2.5, -3]); L.rimO = spot("#FFC066", 75, [-3.5, 2.2, -3]);
  L.haut = spot("#FFE6BF", 60, [0, 7, .5], .45); L.balai = spot("#FFF2D9", 0, [-6, 3, 5], .18);
  L.amb = new THREE.HemisphereLight("#6b5a9a", "#0a0910", .35); sc.add(L.amb);
  Object.assign(ST, { renderer: r, composer: comp, bloom, scene: sc, cam, racine, lum: L });
  cv.addEventListener("pointerdown", e => {
    const b = cv.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(v, cam);
    const hit = ray.intersectObjects(ST.meshes.map(m => m.g), true)[0];
    if (hit) { let o = hit.object; while (o && !ST.meshes.some(m => m.g === o)) o = o.parent; const i = ST.meshes.findIndex(m => m.g === o); if (i >= 0) { ST.sel = i; construirePanneau(); } }
  });
  return true;
}

/* ---------- Décors ---------- */
function construireDecor() {
  const { scene: sc, P } = ST;
  if (ST.decor) { sc.remove(ST.decor); ST.decor.traverse(o => { o.geometry?.dispose?.(); if (o.material?.dispose) o.material.dispose(); }); }
  const D = new THREE.Group(); ST.decor = D; sc.add(D); sc.fog = null; sc.background = null; ST.poussiere = null;
  const neon = (c, i = 4) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), toneMapped: false });
  const fond = (haut, bas) => { const c = document.createElement("canvas"); c.width = 2; c.height = 256; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, haut); g.addColorStop(1, bas); x.fillStyle = g; x.fillRect(0, 0, 2, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  if (P.decor === "neon") {
    sc.background = new THREE.Color("#050408"); sc.fog = new THREE.FogExp2("#07060B", .045);
    const miroir = new Reflector(new THREE.PlaneGeometry(60, 60), { textureWidth: 1024, textureHeight: 1024, color: 0x2a2833 });
    miroir.rotation.x = -Math.PI / 2; D.add(miroir);
    const voile = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#07060B", roughness: .35, metalness: .2, transparent: true, opacity: .78 }));
    voile.rotation.x = -Math.PI / 2; voile.position.y = .002; D.add(voile);
    [2.2, 3.6, 5.4].forEach(r => { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .012, 8, 160), neon(P.neon1, 3)); t.rotation.x = -Math.PI / 2; t.position.y = .006; D.add(t); });
    const arche = new THREE.Mesh(new THREE.TorusGeometry(3.2, .03, 12, 200), neon(P.neon2, 4)); arche.position.set(0, 1.8, -4.5); D.add(arche);
    const arche2 = new THREE.Mesh(new THREE.TorusGeometry(3.9, .012, 8, 200), neon(P.neon2, 2)); arche2.position.set(0, 1.8, -5.2); D.add(arche2);
  } else if (P.decor === "studio") {
    sc.background = fond("#1D1930", "#050408"); sc.fog = new THREE.Fog("#0A0910", 9, 26);
    const sol = new THREE.Mesh(new THREE.CircleGeometry(30, 96), new THREE.MeshStandardMaterial({ color: "#0E0C14", roughness: .55, metalness: .1 }));
    sol.rotation.x = -Math.PI / 2; D.add(sol);
  } else if (P.decor === "etoiles") {
    sc.background = fond("#140F26", "#030207");
    const n = 1400, pos = new Float32Array(n * 3); let s = 7;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), r = 30 + rnd() * 20;
      pos.set([r * Math.sin(ph) * Math.cos(th), Math.abs(r * Math.cos(ph)) * .8 - 4, r * Math.sin(ph) * Math.sin(th)], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    D.add(new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color("#FFE2A8").multiplyScalar(2), size: .09, toneMapped: false })));
  }
  if (P.decor !== "transparent") { // poussière dorée qui dérive (déterministe)
    const n = 260, base = new Float32Array(n * 3); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) base.set([(rnd() - .5) * 12, rnd() * 4.5, (rnd() - .5) * 9 - 1], i * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(base.slice(), 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: new THREE.Color(P.neon1).multiplyScalar(1.6), size: .022, transparent: true, opacity: .8, toneMapped: false, depthWrite: false }));
    D.add(pts); ST.poussiere = { pts, base };
  }
}

/* ---------- Objets ---------- */
async function construireObjet(o) {
  const T = TYPES[o.type], m1 = creerMat(o.mat), m2 = creerMat(o.mat2 || o.mat), g = new THREE.Group(), pivot = new THREE.Group(); g.add(pivot);
  if (o.type === "logo") {
    const F = await formesLogo();
    const e = o.prof / T.h, etoile = new THREE.Mesh(extrusion(F.full, e, .2), m2), corps = new THREE.Mesh(extrusion(F.corps, e * 1.3, .2), m1);
    pivot.add(etoile, corps); pivot.scale.setScalar(T.h);
  } else if (o.type === "etoile") {
    pivot.add(new THREE.Mesh(extrusion(etoileForme(), o.prof / T.h, .3), m1)); pivot.scale.setScalar(T.h);
  } else if (o.type === "trophee") { pivot.add(trophee(m1));
  } else if (o.type === "socle") { pivot.add(socle(m1));
  } else {
    if (!o.geo) await calculerGeo(o);
    if (!o.geo) return null;
    const geo = extrusion(formesDepuis(o.geo), o.prof / T.h, o.type === "texte" ? .3 : .25);
    let mesh;
    if (o.geo.tex) {
      const tex = await new THREE.TextureLoader().loadAsync(o.geo.tex); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const face = new THREE.MeshPhysicalMaterial({ map: tex, roughness: .42, metalness: 0, clearcoat: .6, clearcoatRoughness: .2 });
      mesh = new THREE.Mesh(avecFace(geo, o.geo.map), [face, m1]); ST._tex = (ST._tex || []).concat(tex);
    } else mesh = new THREE.Mesh(geo, m1);
    pivot.add(mesh); pivot.scale.setScalar(T.h);
  }
  return { g, pivot, m1, m2, o };
}
async function construireScene() {
  const cle = JSON.stringify(ST.P.objets.map(o => [o.id, o.type, o.prof, o.texte, o.masc, o.pose, o.joueur, o.src ? o.src.length : 0, o.couleurs, !!o.geo]));
  if (cle === ST.cle) { appliquerMateriaux(); return; }
  ST.cle = cle; const jeton = (ST.jeton = (ST.jeton || 0) + 1);
  const nouveaux = [];
  for (const o of ST.P.objets) { const m = await construireObjet(o); if (jeton !== ST.jeton) return; if (m) nouveaux.push(m); }
  ST.meshes.forEach(m => { ST.racine.remove(m.g); m.g.traverse(x => { x.geometry?.dispose?.(); }); });
  ST.meshes = nouveaux; nouveaux.forEach(m => ST.racine.add(m.g));
  ST.cle = JSON.stringify(ST.P.objets.map(o => [o.id, o.type, o.prof, o.texte, o.masc, o.pose, o.joueur, o.src ? o.src.length : 0, o.couleurs, !!o.geo]));
  appliquerMateriaux(); sauver();
}
function appliquerMateriaux(pal) {
  ST.meshes.forEach(m => {
    const recolore = pal != null && ["logo", "etoile", "texte", "trophee"].includes(m.o.type);
    appliquerMat(m.m1, recolore ? PALETTES[pal][0] : m.o.mat); appliquerMat(m.m2, recolore ? PALETTES[pal][1] : (m.o.mat2 || m.o.mat));
  });
}

/* ---------- Image d'un instant t ---------- */
function poserScene(t) {
  const { P, cam, racine, lum: L } = ST, R = poser(P, t), F = FORMATS3D[P.format];
  const D = R.dist * F.k * (P.zoom || 1), a = R.az * Math.PI / 180, [cx, cy, cz] = R.cible;
  cam.fov = F.fov; cam.position.set(cx + Math.sin(a) * D, R.h + (cy - 1.35) * .5, cz + Math.cos(a) * D); cam.lookAt(cx, cy, cz); cam.updateProjectionMatrix();
  racine.rotation.y = R.rot * Math.PI / 180;
  ST.meshes.forEach((m, i) => { const o = m.o, r = R.objs[ST.P.objets.indexOf(o)] || { s: 1, dy: 0, rot: 0 };
    m.g.position.set(o.x, o.y + r.dy, o.z); m.g.scale.setScalar(Math.max(.001, o.echelle * r.s)); m.g.rotation.y = (o.rot + r.rot) * Math.PI / 180; });
  L.cle.intensity = 70 * R.lumi; L.haut.intensity = 45 * R.lumi;
  if (R.balai == null) L.balai.intensity = 0; else { L.balai.intensity = 600; L.balai.position.set(R.balai, 3, 5); }
  if (P.anim === "couleurs") { if (ST.palCourante !== R.pal) { ST.palCourante = R.pal; appliquerMateriaux(R.pal); } }
  else if (ST.palCourante != null) { ST.palCourante = null; appliquerMateriaux(); }
  if (ST.poussiere) { const { pts, base } = ST.poussiere, p = pts.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, base[i * 3] + Math.sin(t * .4 + i) * .15, base[i * 3 + 1] + ((t * .12 + i * .37) % 1) * .6, base[i * 3 + 2] + Math.cos(t * .3 + i * 1.7) * .15);
    p.needsUpdate = true; }
}
function rendre(w, h) {
  const { renderer: r, composer, bloom, cam, P, scene } = ST;
  r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  if (P.decor === "transparent") { r.setClearColor(0x000000, 0); scene.background = null; r.render(scene, cam); return; }
  composer.setSize(w, h); bloom.strength = P.bloom * .45; composer.render();
}
function tailleApercu() {
  const F = FORMATS3D[ST.P.format], cadre = $s("#s3-cadre");
  cadre.style.aspectRatio = `${F.w} / ${F.h}`;
  const b = cadre.getBoundingClientRect(), k = Math.min(1.5, devicePixelRatio || 1);
  return [Math.max(64, Math.round(b.width * k)), Math.max(64, Math.round(b.height * k))];
}
function boucle(now) {
  requestAnimationFrame(boucle);
  if (!ST.pret || ST.export || !$s("#v-studio3d.active") || document.hidden) { ST.dernier = now; return; }
  const dt = Math.min(.1, (now - (ST.dernier || now)) / 1000); ST.dernier = now;
  if (ST.lecture) { ST.t = (ST.t + dt) % ST.P.duree; }
  poserScene(ST.t); const [w, h] = tailleApercu(); rendre(w, h);
  const r = $s("#s3-temps"); if (r && ST.lecture) r.value = Math.round(ST.t / ST.P.duree * 1000);
  const tt = $s("#s3-t"); if (tt) tt.textContent = ST.t.toFixed(1).replace(".", ",") + " / " + ST.P.duree + " s";
}

/* =====================================================================
   EXPORTS
   ===================================================================== */
const nomFichier = ext => `mansur_3d_${(ST.P.nom || "scene").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}_${ST.P.format.replace(":", "x")}.${ext}`;
async function exporterPNG() {
  const F = FORMATS3D[ST.P.format]; ST.export = true;
  try { poserScene(ST.t); rendre(F.w, F.h); const b = await new Promise(ok => ST.renderer.domElement.toBlob(ok, "image/png")); telecharger(b, nomFichier("png")); toast("PNG HD téléchargé"); }
  finally { ST.export = false; }
}
async function exporterVideo(bouton) {
  const F = FORMATS3D[ST.P.format], N = Math.round(ST.P.duree * FPS), cv = ST.renderer.domElement, etat = $s("#s3-etat");
  ST.export = true; bouton.disabled = true;
  const prog = i => { etat.textContent = `Rendu ${Math.round(i / N * 100)} % · image ${i}/${N}`; };
  try {
    if (window.VideoEncoder) {
      const { Muxer, ArrayBufferTarget } = await import("https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm");
      const cfgs = ["avc1.640033", "avc1.640028", "avc1.4d0033"].map(codec => ({ codec, width: F.w, height: F.h, bitrate: 18e6, framerate: FPS }));
      let cfg = null; for (const c of cfgs) { if ((await VideoEncoder.isConfigSupported(c)).supported) { cfg = c; break; } }
      if (!cfg) throw new Error("H.264 indisponible");
      const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: "avc", width: F.w, height: F.h }, fastStart: "in-memory" });
      let erreur = null; const enc = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => erreur = e }); enc.configure(cfg);
      for (let i = 0; i < N; i++) {
        if (erreur) throw erreur;
        const t = i / FPS; poserScene(t); rendre(F.w, F.h);
        const fr = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); enc.encode(fr, { keyFrame: i % 60 === 0 }); fr.close();
        if (i % 3 === 0) { prog(i); await new Promise(r => setTimeout(r, 0)); }
        while (enc.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 5));
      }
      await enc.flush(); muxer.finalize();
      telecharger(new Blob([muxer.target.buffer], { type: "video/mp4" }), nomFichier("mp4")); toast("Vidéo MP4 téléchargée");
    } else {
      const types = ["video/webm;codecs=vp9", "video/webm"], type = types.find(x => MediaRecorder.isTypeSupported(x));
      const rec = new MediaRecorder(cv.captureStream(FPS), { mimeType: type, videoBitsPerSecond: 14e6 }), morceaux = [];
      rec.ondataavailable = e => e.data.size && morceaux.push(e.data); const fini = new Promise(r => rec.onstop = r); rec.start();
      const t0 = performance.now(); await new Promise(ok => { const pas = () => { const t = (performance.now() - t0) / 1000; poserScene(Math.min(t, ST.P.duree)); rendre(F.w, F.h); prog(Math.round(t * FPS));
        t < ST.P.duree ? requestAnimationFrame(pas) : ok(); }; requestAnimationFrame(pas); });
      rec.stop(); await fini; telecharger(new Blob(morceaux, { type: "video/webm" }), nomFichier("webm")); toast("Vidéo WebM téléchargée");
    }
  } catch (e) { console.error(e); toast("Export vidéo impossible : " + (e.message || e)); }
  finally { ST.export = false; bouton.disabled = false; etat.textContent = ""; }
}
function projetJSON() {
  return JSON.stringify({ ...ST.P, v: VERSION_PROJET, fps: FPS, genere: "NAJM Lab v3 · Studio 3D", resolution: FORMATS3D[ST.P.format],
    objets: ST.P.objets.map(o => ({ ...o, src: undefined, h: TYPES[o.type].h })) });
}
function exporterProjet() { telecharger(new Blob([projetJSON()], { type: "application/json" }), nomFichier("json"));
  toast("Projet téléchargé : donne-le à FORGE pour le rendu cinéma"); }
async function ouvrirProjet(fichier) {
  try { const P = JSON.parse(await fichier.text()); if (!P.objets) throw 0; ST.P = { ...DEF(), ...P }; ST.sel = 0; ST.cle = ""; await toutReconstruire(); toast("Projet ouvert"); }
  catch (e) { toast("Ce fichier n'est pas un projet Studio 3D"); }
}

/* =====================================================================
   PANNEAU
   ===================================================================== */
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const chips = (cle, obj, val) => `<div class="choix">${Object.entries(obj).map(([v, l]) => `<button data-s3="${cle}" data-v="${v}" aria-pressed="${String(val) === v}">${typeof l === "string" ? l : l.nom}</button>`).join("")}</div>`;
const glis = (cle, lab, val, min, max, pas, unite = "") => `<div class="champ s3-gl"><label>${lab} <b>${(+val).toFixed(pas < 1 ? (pas < .1 ? 2 : 1) : 0)}${unite}</b></label><input type="range" data-s3g="${cle}" min="${min}" max="${max}" step="${pas}" value="${val}"></div>`;
function construirePanneau() {
  const P = ST.P, o = P.objets[ST.sel], el = $s("#s3-ctl"); if (!el) return;
  const matsSans = Object.fromEntries(Object.entries(MATS));
  let h = `<div class="champ"><span class="lbl">Objets de la scène</span><div class="choix s3-liste">${P.objets.map((x, i) => `<button data-s3sel="${i}" aria-pressed="${i === ST.sel}">${TYPES[x.type].nom}${x.type === "texte" ? " · " + esc((x.texte || "").slice(0, 12)) : ""}</button>`).join("")}</div></div>
  <div class="champ"><span class="lbl">Ajouter</span><div class="choix">${Object.entries(TYPES).map(([k, T]) => `<button data-s3add="${k}">+ ${T.nom}</button>`).join("")}</div>
    <input type="file" id="s3-fichier" accept="image/png,image/svg+xml,image/webp" hidden></div>`;
  if (o) {
    h += `<div class="s3-objet"><div class="ligne-titre"><h3>${TYPES[o.type].nom}</h3><button class="btn ligne petit" data-s3del>Retirer</button></div>`;
    if (o.type === "texte") h += `<div class="champ"><label for="s3-texte">Texte</label><input type="text" id="s3-texte" maxlength="28" value="${esc(o.texte)}"></div>`;
    if (o.type === "mascotte") h += `<div class="champ"><span class="lbl">Mascotte</span>${chips("masc", Object.fromEntries(MASCOTTES.map((m, i) => [i, m.lettre + " · " + m.nom])), o.masc)}</div>
      <div class="champ"><span class="lbl">Pose</span>${chips("pose", Object.fromEntries(Object.entries(POSES).map(([k, p]) => [k, p.nom])), o.pose)}</div>`;
    if (o.type === "creature") h += `<p class="aide s3-aide">C'est la mascotte de l'Atelier (onglet Mascotte). Modifie-la là-bas puis <button class="lien-nv" data-s3maj>mets-la à jour ici</button>.</p>`;
    if (o.type === "carte") h += `<div class="champ"><span class="lbl">Joueur</span>${chips("joueur", Object.fromEntries(REGLAGES.joueurs.map((j, i) => [i, j.nom])), o.joueur)}</div>`;
    if (o.type === "image") h += `<div class="champ"><span class="lbl">Face avant</span>${chips("couleurs", { true: "Couleurs de l'image", false: "Matière seule" }, o.couleurs !== false)}</div>`;
    h += `<div class="champ"><span class="lbl">Matière${o.type === "logo" ? " du corps" : ""}</span>${chips("mat", matsSans, o.mat)}</div>`;
    if (o.type === "logo") h += `<div class="champ"><span class="lbl">Matière de l'étoile</span>${chips("mat2", matsSans, o.mat2)}</div>`;
    h += `<div class="s3-duo">${glis("echelle", "Taille", o.echelle, .2, 2.5, .05)}${glis("rot", "Rotation", o.rot, -180, 180, 1, "°")}
      ${glis("x", "Gauche · droite", o.x, -3, 3, .05)}${glis("y", "Hauteur", o.y, -1, 4, .05)}
      ${glis("z", "Avant · arrière", o.z, -3, 3, .05)}${o.prof ? glis("prof", "Épaisseur", o.prof, .02, .5, .01) : ""}</div></div>`;
  }
  h += `<div class="champ"><span class="lbl">Animation</span>${chips("anim", ANIMS, P.anim)}</div>
    <div class="champ"><span class="lbl">Décor</span>${chips("decor", DECORS, P.decor)}</div>
    <div class="champ"><span class="lbl">Format</span>${chips("format", Object.fromEntries(Object.entries(FORMATS3D).map(([k, F]) => [k, F.nom])), P.format)}</div>
    <div class="s3-duo">${glis("duree", "Durée", P.duree, 2, 20, 1, " s")}${glis("zoom", "Recul caméra", P.zoom || 1, .6, 1.8, .05)}${glis("bloom", "Halo néon", P.bloom, 0, 2, .05)}</div>
    <div class="s3-duo"><div class="champ"><label for="s3-n1">Néon 1</label><input type="color" id="s3-n1" value="${P.neon1}"></div><div class="champ"><label for="s3-n2">Néon 2</label><input type="color" id="s3-n2" value="${P.neon2}"></div></div>`;
  el.innerHTML = h;
}
async function toutReconstruire() { construireDecor(); construirePanneau(); await construireScene(); }
let minuteur = 0;
function sauver() { clearTimeout(minuteur); minuteur = setTimeout(() => { try { localStorage.setItem("najm3d", JSON.stringify({ ...ST.P, objets: ST.P.objets.map(o => ({ ...o, src: o.src && o.src.length < 1.5e6 ? o.src : undefined })) })); } catch (e) {} }, 400); }

function brancher() {
  const el = $s("#s3-ctl");
  el.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return; const P = ST.P, o = P.objets[ST.sel];
    if (b.dataset.s3sel) { ST.sel = +b.dataset.s3sel; construirePanneau(); return; }
    if (b.dataset.s3add) { const t = b.dataset.s3add; if (t === "image") { $s("#s3-fichier").click(); return; }
      const n = nouvelObjet(t); if (P.objets.length) { n.x = Math.min(2.4, P.objets.length * .9) * (P.objets.length % 2 ? 1 : -1); }
      P.objets.push(n); ST.sel = P.objets.length - 1; construirePanneau(); toast("Ajout de " + TYPES[t].nom + "…"); await construireScene(); return; }
    if (b.hasAttribute("data-s3del")) { P.objets.splice(ST.sel, 1); ST.sel = Math.max(0, ST.sel - 1); construirePanneau(); await construireScene(); return; }
    if (b.hasAttribute("data-s3maj") && o) { o.geo = null; ST.cle = ""; await construireScene(); toast("Mascotte mise à jour"); return; }
    const k = b.dataset.s3; if (!k) return; let v = b.dataset.v;
    if (["masc", "joueur"].includes(k)) v = +v; if (k === "couleurs") v = v === "true";
    if (["mat", "mat2", "masc", "pose", "joueur", "couleurs"].includes(k) && o) { o[k] = v; if (k !== "mat" && k !== "mat2") { o.geo = null; } }
    else P[k] = v;
    construirePanneau();
    if (k === "decor") construireDecor();
    if (k === "duree" || k === "anim") ST.t = 0;
    await construireScene(); sauver();
  });
  el.addEventListener("input", e => {
    const g = e.target.dataset.s3g, P = ST.P, o = P.objets[ST.sel];
    if (g) { const v = +e.target.value; if (["duree", "zoom", "bloom"].includes(g)) P[g] = v; else if (o) o[g] = v;
      const lb = e.target.previousElementSibling?.querySelector("b"); if (lb) lb.textContent = v.toFixed(+e.target.step < 1 ? (+e.target.step < .1 ? 2 : 1) : 0) + (g === "rot" ? "°" : g === "duree" ? " s" : "");
      if (g === "duree") ST.t = Math.min(ST.t, v); sauver(); return; }
    if (e.target.id === "s3-n1" || e.target.id === "s3-n2") { P[e.target.id === "s3-n1" ? "neon1" : "neon2"] = e.target.value; construireDecor(); sauver(); }
  });
  el.addEventListener("change", async e => {
    const g = e.target.dataset.s3g, o = ST.P.objets[ST.sel];
    if (g === "prof" && o) { if (o.type === "logo" || o.type === "etoile" || o.geo) { ST.cle = ""; await construireScene(); } }
    if (e.target.id === "s3-texte" && o) { o.texte = e.target.value || " "; o.geo = null; construirePanneau(); await construireScene(); }
    if (e.target.id === "s3-fichier" && e.target.files[0]) {
      const f = e.target.files[0]; if (f.size > 8e6) { toast("Image trop lourde (8 Mo max)"); return; }
      const src = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(f); });
      const n = nouvelObjet("image", { src, couleurs: true, nomFichier: f.name }); ST.P.objets.push(n); ST.sel = ST.P.objets.length - 1;
      construirePanneau(); toast("Modélisation de l'image…"); await construireScene(); }
  });
  $s("#s3-recettes").addEventListener("click", async e => {
    const b = e.target.closest("[data-rec]"); if (!b) return; const R = RECETTES[+b.dataset.rec];
    ST.P = { ...DEF(), ...R.f(), nom: R.nom }; ST.sel = 0; ST.t = 0; ST.cle = "";
    $$(".s3-rec button").forEach(x => x.setAttribute("aria-pressed", x === b)); toast(R.nom + "…"); await toutReconstruire();
  });
  $s("#s3-play").addEventListener("click", () => { ST.lecture = !ST.lecture; $s("#s3-play").textContent = ST.lecture ? "❚❚ Pause" : "▶ Lecture"; });
  $s("#s3-temps").addEventListener("input", e => { ST.lecture = false; $s("#s3-play").textContent = "▶ Lecture"; ST.t = e.target.value / 1000 * ST.P.duree; });
  $s("#s3-exports").addEventListener("click", e => {
    const b = e.target.closest("[data-s3x]"); if (!b) return; const x = b.dataset.s3x;
    if (x === "png") exporterPNG(); if (x === "video") exporterVideo(b); if (x === "forge") exporterProjet(); if (x === "ouvrir") $s("#s3-ouvrir").click();
  });
  $s("#s3-ouvrir").addEventListener("change", e => { if (e.target.files[0]) ouvrirProjet(e.target.files[0]); e.target.value = ""; });
}

/* ---------- Démarrage ---------- */
export async function demarrer() {
  if (ST.pret || ST.demarrage) return; ST.demarrage = true;
  $s("#s3-recettes").innerHTML = RECETTES.map((r, i) => `<button data-rec="${i}" aria-pressed="${i === 0}">${r.nom}</button>`).join("");
  if (!initRenderer()) { $s("#s3-charge").textContent = "La 3D n'est pas disponible sur cet appareil (WebGL désactivé)."; return; }
  try { const s = JSON.parse(localStorage.getItem("najm3d") || "null"); ST.P = s && s.objets ? { ...DEF(), ...s } : DEF(); } catch (e) { ST.P = DEF(); }
  brancher(); await toutReconstruire();
  $s("#s3-charge").hidden = true; ST.pret = true; requestAnimationFrame(boucle);
}
// accès pour les tests et l'export FORGE
window.STUDIO3D = { ST, poser, projetJSON, RECETTES, rendreA: (w, h, t) => { poserScene(t); rendre(w, h); } };
