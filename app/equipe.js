/* =====================================================================
   ENTRADA (QR Code), ÁREA DA EQUIPE VOLTEC e ARQUIVOS
   Protótipo sem servidor: o que a equipe registra fica neste navegador (localStorage e
   IndexedDB). O botão "Baixar dados.js" gera o arquivo definitivo para o repositório.
   ===================================================================== */

/* ---------- arquivos grandes (fotos, planta, modelo 3D) ---------- */
const IDB = {
  _db: null,
  db() { if (!IDB._db) IDB._db = new Promise((res, rej) => { try { const r = indexedDB.open("rg-arquivos", 1); r.onupgradeneeded = () => r.result.createObjectStore("f"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); return IDB._db; },
  async put(k, blob) { const d = await IDB.db(); return new Promise((res, rej) => { const t = d.transaction("f", "readwrite"); t.objectStore("f").put(blob, RG.id + ":" + k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
  async get(k) { const d = await IDB.db(); return new Promise((res, rej) => { const q = d.transaction("f").objectStore("f").get(RG.id + ":" + k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async del(k) { const d = await IDB.db(); return new Promise((res, rej) => { const t = d.transaction("f", "readwrite"); t.objectStore("f").delete(RG.id + ":" + k); t.oncomplete = res; t.onerror = () => rej(t.error); }); },
  async url(k) { try { const b = await IDB.get(k); return b ? URL.createObjectURL(b) : null; } catch (e) { return null; } }
};
async function hydrateIDB(root) { for (const img of root.querySelectorAll("img[data-idb]")) { const u = await IDB.url(img.dataset.idb); if (u) img.src = u; } }
function saveFile(name, data, type = "text/plain") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
}
const AO = {
  key: () => "rg-ovr-" + RG.id,
  get() { return LS.get(AO.key(), {}) || {}; },
  patch(p) { const o = AO.get(); Object.keys(p).forEach(k => { if (p[k] === undefined) delete o[k]; else o[k] = p[k]; }); LS.set(AO.key(), o); return o; },
  clear() { LS.set(AO.key(), {}); try { localStorage.removeItem(AO.key()); } catch (e) {} }
};
const getPath = (o, p) => p.split(".").reduce((a, k) => a == null ? a : a[k], o);
const setPath = (o, p, v) => { const ks = p.split("."); ks.slice(0, -1).forEach(k => o = o[k] = o[k] || {}); o[ks[ks.length - 1]] = v; };
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 14) || "comodo";
const titleCase = s => s.toLowerCase().replace(/(^|\s)(\S)/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(E|De|Da|Do)\b/g, x => x.toLowerCase());

/* ---------- modelo 3D realista (GLB) ---------- */
function real3D(host, url) {
  if (!w3Ok() || !THREE.GLTFLoader) { host.innerHTML = `<p class="hint" style="padding:16px">Este aparelho não consegue mostrar o modelo 3D.</p>`; return null; }
  const W = host.clientWidth || 360, Hp = host.clientHeight || 420;
  const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, Hp); host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xE8E9EB);
  const camera = new THREE.PerspectiveCamera(42, W / Hp, .05, 500), controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enablePan = false; controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8b8b8b, .95)); const sun = new THREE.DirectionalLight(0xffffff, .7); sun.position.set(8, 14, 6); scene.add(sun);
  new THREE.GLTFLoader().load(url, gltf => {
    scene.add(gltf.scene);
    const b = new THREE.Box3().setFromObject(gltf.scene), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), d = Math.max(s.x, s.y, s.z) * 1.4 + 1;
    controls.target.copy(c); camera.position.set(c.x + d * .6, c.y + d * .55, c.z + d * .9); controls.minDistance = d * .25; controls.maxDistance = d * 3; controls.update();
  }, null, () => { host.innerHTML = `<p class="hint" style="padding:16px">Não consegui abrir este modelo. Salve como .glb e envie de novo.</p>`; });
  new ResizeObserver(() => { const w2 = host.clientWidth, h2 = host.clientHeight; if (w2 && h2) { renderer.setSize(w2, h2); camera.aspect = w2 / h2; camera.updateProjectionMatrix(); } }).observe(host);
  (function loop() { if (!host.isConnected) { try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} return; } requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
  return renderer;
}
SCREENS.casareal = { title: "Modelo realista", sub: "Arraste para girar", draw(v) {
  v.innerHTML = `<div class="w3" id="real" style="flex:1;min-height:320px"></div><p class="hint">Arraste para girar. Use dois dedos para aproximar.</p>${DISC}`;
  IDB.url("modelo3d").then(u => { if (!u) { $("#real", v).innerHTML = `<p class="hint" style="padding:16px">Modelo não encontrado neste navegador.</p>`; return; } real3D($("#real", v), u); });
} };
SCREENS.fotoquadro = { title: "Foto do quadro", sub: "Quadro real", scroll: true, draw(v) {
  v.innerHTML = `<div class="card"><img data-idb="fotoquadro" alt="Foto do quadro real" style="width:100%;border-radius:10px;display:block"></div><p class="hint">Esta é a foto do quadro instalado. Compare com o desenho do quadro.</p>${DISC}`;
  hydrateIDB(v);
} };

/* ---------- entrada (QR Code) ---------- */
const LOGO_SVG = `<svg viewBox="262 342 500 430" aria-hidden="true"><path d="M 650,466 L 506,696 Q 471.5,751 438,696 L 296,462 Q 272,423 312,423 L 372,423 Q 385,423 393,437 L 497,616" fill="none" stroke="#FFFFFF" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="M 493,519 L 546,424 Q 557,405 579,405 L 705,400" fill="none" stroke="#FDB50B" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><circle cx="713" cy="397" r="38" fill="#FDB50B"/></svg>`;
SCREENS.entrada = { title: "RG Elétrico", sub: "", draw(v) {
  v.innerHTML = `<div class="entrada">
    <div class="en-top"><div class="en-brand"><span class="en-logo">${LOGO_SVG}</span><h1>RG Elétrico</h1><p>Seu projeto, na palma da mão</p></div>${mascot("body", 190)}</div>
    <div class="en-card"><span class="label">Imóvel${RG.demo ? " (demo)" : ""}</span><b>${esc(RG.cliente)}</b><span class="en-code">${esc(RG.id)}</span></div>
    <button class="btn pri en-btn" id="en-go">Acessar</button>
    <button class="btn en-btn ghost" id="en-adm"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Acesso restrito Voltec</button>
    <p class="en-foot">Voltec Soluções Elétricas · ${esc(zapNum())}</p></div>`;
  $("#en-go", v).onclick = () => tab("inicio");
  $("#en-adm", v).onclick = () => open("admin");
} };

/* ---------- planta DXF: leitura e geração dos dados ---------- */
function dxfGeo(txt) {
  const L = txt.replace(/\r/g, "").split("\n"), pr = [];
  for (let i = 0; i + 1 < L.length; i += 2) pr.push([L[i].trim(), L[i + 1].trim()]);
  let sec = "", units = null, e = null; const ents = [], fin = () => { if (e) ents.push(e); e = null; };
  for (let i = 0; i < pr.length; i++) {
    const [c, v] = pr[i];
    if (c === "0" && v === "SECTION") { fin(); sec = pr[i + 1] ? pr[i + 1][1] : ""; continue; }
    if (c === "0" && v === "ENDSEC") { fin(); sec = ""; continue; }
    if (sec === "HEADER" && c === "9" && v === "$INSUNITS" && pr[i + 1]) units = +pr[i + 1][1];
    if (sec !== "ENTITIES") continue;
    if (c === "0") { fin(); e = { t: v, l: "", pts: [], text: "", closed: false }; continue; }
    if (!e) continue;
    const n = parseFloat(v);
    if (c === "8") e.l = v; else if (c === "1") e.text = v; else if (c === "70") e.closed = (+v & 1) === 1;
    else if (c === "10") e.pts.push([n, 0]); else if (c === "20") { const p = e.pts[e.pts.length - 1]; if (p) p[1] = n; }
    else if (c === "11") e.p2 = [n, 0]; else if (c === "21") { if (e.p2) e.p2[1] = n; } else if (c === "40") e.r = n;
  }
  fin(); return { units, ents };
}
const distSeg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0; return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); };
const PALETA = ["#C98F00", "#E0651A", "#A16207", "#2563EB", "#0284C7", "#7C3AED", "#DB2777", "#DC2626", "#E11D48", "#047857", "#0F9488", "#4D7C0F"];

/* descobre os cômodos pelas paredes: pinta as paredes numa grade, fecha as portas e enche cada nome de ambiente */
function dxfRooms(segs, labels) {
  const xs = segs.flatMap(s => [s[0][0], s[1][0]]), ys = segs.flatMap(s => [s[0][1], s[1][1]]);
  const minX = Math.min(...xs) - .6, maxX = Math.max(...xs) + .6, minY = Math.min(...ys) - .6, maxY = Math.max(...ys) + .6;
  const cs = Math.max(.05, Math.max(maxX - minX, maxY - minY) / 700), nx = Math.ceil((maxX - minX) / cs) + 1, ny = Math.ceil((maxY - minY) / cs) + 1;
  const wall = new Uint8Array(nx * ny);
  const mark = (x, y) => { const i = Math.round((x - minX) / cs), j = Math.round((y - minY) / cs); if (i >= 0 && j >= 0 && i < nx && j < ny) wall[j * nx + i] = 1; };
  segs.forEach(([a, b]) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cs / 2))); for (let k = 0; k <= n; k++) mark(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); });
  const dil = (src, r) => {
    const tmp = new Uint8Array(nx * ny), out = new Uint8Array(nx * ny);
    for (let j = 0; j < ny; j++) { const b = j * nx; let last = -1e9; for (let i = 0; i < nx; i++) { if (src[b + i]) last = i; if (i - last <= r) tmp[b + i] = 1; } last = 1e9; for (let i = nx - 1; i >= 0; i--) { if (src[b + i]) last = i; if (last - i <= r) tmp[b + i] = 1; } }
    for (let i = 0; i < nx; i++) { let last = -1e9; for (let j = 0; j < ny; j++) { if (tmp[j * nx + i]) last = j; if (j - last <= r) out[j * nx + i] = 1; } last = 1e9; for (let j = ny - 1; j >= 0; j--) { if (tmp[j * nx + i]) last = j; if (last - j <= r) out[j * nx + i] = 1; } }
    return out;
  };
  const out = new Array(labels.length).fill(null);
  for (const gap of [.4, .55, .7, .9]) {
    if (out.every(Boolean)) break;
    const rr = Math.max(1, Math.round(gap / cs)), D = dil(wall, rr), free = D.reduce((a, v) => a + (v ? 0 : 1), 0), seen = new Uint8Array(nx * ny);
    labels.forEach((lb, idx) => {
      if (out[idx]) return;
      let si = Math.round((lb.p[0] - minX) / cs), sj = Math.round((lb.p[1] - minY) / cs);
      if (si < 0 || sj < 0 || si >= nx || sj >= ny) return;
      if (D[sj * nx + si] || seen[sj * nx + si]) {
        let f = null;
        for (let r = 1; r < 40 && !f; r++) for (let a = -r; a <= r && !f; a++) for (const [ii, jj] of [[si + a, sj - r], [si + a, sj + r], [si - r, sj + a], [si + r, sj + a]]) if (ii >= 0 && jj >= 0 && ii < nx && jj < ny && !D[jj * nx + ii] && !seen[jj * nx + ii]) { f = [ii, jj]; break; }
        if (!f) return; [si, sj] = f;
      }
      const q = [sj * nx + si]; seen[sj * nx + si] = 1; let i0 = si, i1 = si, j0 = sj, j1 = sj;
      for (let h = 0; h < q.length; h++) {
        const c = q[h], ci = c % nx, cj = (c - ci) / nx; if (ci < i0) i0 = ci; if (ci > i1) i1 = ci; if (cj < j0) j0 = cj; if (cj > j1) j1 = cj;
        if (q.length > free * .3) break;
        for (const n of [c - 1, c + 1, c - nx, c + nx]) { if (n < 0 || n >= nx * ny || seen[n] || D[n]) continue; if ((n === c - 1 && ci === 0) || (n === c + 1 && ci === nx - 1)) continue; seen[n] = 1; q.push(n); }
      }
      if (q.length > free * .3 || q.length < 12) { q.forEach(c => { seen[c] = 0; }); return; }
      out[idx] = { n: lb.n, x1: minX + (i0 - rr) * cs, x2: minX + (i1 + rr) * cs, y1: minY + (j0 - rr) * cs, y2: minY + (j1 + rr) * cs, approx: false };
    });
  }
  /* áreas abertas (garagem, varanda, piscina...): caixa provisória para a equipe ajustar */
  labels.forEach((lb, idx) => { if (!out[idx]) out[idx] = { n: lb.n, x1: lb.p[0] - 1.5, x2: lb.p[0] + 1.5, y1: lb.p[1] - 1.5, y2: lb.p[1] + 1.5, approx: true }; });
  return out;
}

function dxfToRG(txt) {
  const g = dxfGeo(txt), S = { 4: .001, 5: .01, 6: 1 }[g.units] || 1, ents = g.ents, pt = p => [p[0] * S, p[1] * S];
  const lay = re => ents.filter(e => re.test(e.l));
  const cen = ps => [ps.reduce((a, p) => a + p[0], 0) / ps.length, ps.reduce((a, p) => a + p[1], 0) / ps.length];
  const segs = [];
  lay(/^PAREDES?(_|$)|^WALLS?(_|$)/i).forEach(e => {
    if (e.t === "LINE" && e.pts[0] && e.p2) segs.push([pt(e.pts[0]), pt(e.p2)]);
    else if (e.t === "LWPOLYLINE") { for (let i = 1; i < e.pts.length; i++) segs.push([pt(e.pts[i - 1]), pt(e.pts[i])]); if (e.closed && e.pts.length > 2) segs.push([pt(e.pts[e.pts.length - 1]), pt(e.pts[0])]); }
  });
  const labels = lay(/^(AMBIENTES?|COMODOS?|ROOMS?)(_|$)/i).filter(e => (e.t === "TEXT" || e.t === "MTEXT") && e.pts[0] && e.text.trim()).map(e => ({ n: e.text.trim(), p: pt(e.pts[0]) }));
  if (!segs.length) throw new Error("Não achei as paredes (camada PAREDES).");
  if (!labels.length) throw new Error("Não achei os nomes dos ambientes (camada AMBIENTES).");
  const found = dxfRooms(segs, labels);
  if (!found.length) throw new Error("Não consegui separar os cômodos pelas paredes. Confira se as paredes fecham os ambientes.");
  /* coordenadas do RG: x para a direita, y de cima para baixo */
  const X0 = Math.min(...found.map(r => r.x1)), Y1 = Math.max(...found.map(r => r.y2)), r2 = n => Math.round(n * 20) / 20;
  const used = new Set(), comodos = found.map(r => { let id = slug(r.n), k = 2; while (used.has(id)) id = slug(r.n) + k++; used.add(id); return Object.assign({ id, nome: titleCase(r.n), r: [r2(r.x1 - X0), r2(Y1 - r.y2), r2(r.x2 - X0), r2(Y1 - r.y1)] }, r.approx ? { aprox: true } : {}); });
  const cad = r => ({ x1: r.x1, x2: r.x2, y1: r.y1, y2: r.y2 });
  const toPlan = p => [r2(p[0] - X0), r2(Y1 - p[1])];
  const roomOf = p => { let best = null, bd = 1e9; found.forEach((r, i) => { const dx = Math.max(r.x1 - p[0], 0, p[0] - r.x2), dy = Math.max(r.y1 - p[1], 0, p[1] - r.y2), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = i; } }); return best; };
  const snap = p => { const i = roomOf(p), r = found[i], d = [[p[0] - r.x1, 0], [r.x2 - p[0], 1], [p[1] - r.y1, 2], [r.y2 - p[1], 3]].sort((a, b) => a[0] - b[0])[0];
    if (d[0] > .5) return p; return [d[1] === 0 ? r.x1 + .06 : d[1] === 1 ? r.x2 - .06 : p[0], d[1] === 2 ? r.y1 + .06 : d[1] === 3 ? r.y2 - .06 : p[1]]; };
  const texts = ents.filter(e => (e.t === "TEXT" || e.t === "MTEXT") && e.pts[0]).map(e => ({ s: e.text, p: pt(e.pts[0]) }));
  const nearTxt = (p, re, d) => { let best = null, bd = d; texts.forEach(t => { const m = re.exec(t.s); if (!m) return; const dd = Math.hypot(t.p[0] - p[0], t.p[1] - p[1]); if (dd < bd) { bd = dd; best = m; } }); return best; };
  const raw = [], centre = e => e.t === "CIRCLE" ? pt(e.pts[0]) : e.pts.length ? cen(e.pts.map(pt)) : null;
  lay(/^(LUZ|ILUM\w*)(_|$)/i).forEach(e => { const p = centre(e); if (p) { const m = nearTxt(p, /(\d+)\s*W\b/i, .5); raw.push({ t: "luz", p, va: m ? +m[1] : 100 }); } });
  lay(/^TOMADAS?(_|$)/i).forEach(e => { const p = centre(e); if (p) { const m = nearTxt(p, /(\d{3,4})\s*(VA|W)\b/i, .5), va = m ? +m[1] : 100; raw.push({ t: va >= 600 ? "tm" : "tb", p, va }); } });
  lay(/^INTERRUPT\w*(_|$)/i).forEach(e => { const p = centre(e); if (p) raw.push({ t: "int", p, va: 0 }); });
  if (!raw.length) throw new Error("Não achei pontos de luz, tomadas ou interruptores.");
  /* circuitos: uma camada E1, E2... por circuito */
  const eg = {}; lay(/^E\d+(_|$)/i).forEach(e => { const n = +/^E(\d+)/i.exec(e.l)[1]; (eg[n] = eg[n] || []); for (let i = 1; i < e.pts.length; i++) eg[n].push([pt(e.pts[i - 1]), pt(e.pts[i])]); if (e.t === "LINE" && e.pts[0] && e.p2) eg[n].push([pt(e.pts[0]), pt(e.p2)]); });
  const nums = Object.keys(eg).map(Number).sort((a, b) => a - b);
  if (!nums.length) throw new Error("Não achei as camadas dos circuitos (E1, E2, E3...).");
  const pontos = raw.map(q => {
    let cn = nums[0], bd = 1e9; nums.forEach(n => { const d = Math.min(...eg[n].map(([a, b]) => distSeg(q.p, a, b))); if (d < bd) { bd = d; cn = n; } });
    const ri = roomOf(q.p), pp = toPlan(q.t === "luz" ? q.p : snap(q.p));
    return { c: "C" + cn, t: q.t, x: pp[0], y: pp[1], va: q.va, com: comodos[ri].id };
  });
  const used2 = [...new Set(pontos.map(p => p.c))].sort((a, b) => +a.slice(1) - +b.slice(1));
  const circuitos = used2.map((id, k) => {
    const ps = pontos.filter(p => p.c === id), nomesC = [...new Set(ps.map(p => comodos.find(c => c.id === p.com).nome))].slice(0, 3);
    const tem = t => ps.some(p => p.t === t), soLuz = ps.every(p => p.t === "luz" || p.t === "int"), muito = ps.some(p => p.va >= 3500);
    const tipo = muito ? "Chuveiro (TUE)" : soLuz ? "Iluminação" : "Tomadas de uso geral (TUG)", disj = muito ? 32 : soLuz ? 10 : tem("tm") ? 20 : 16, cabo = muito ? 6 : soLuz ? 1.5 : 2.5;
    const base = muito ? "Chuveiro" : soLuz ? "Iluminação" : "Tomadas";
    return { id, nome: `${base} de ${nomesC.join(", ")}`, curto: (base + " " + nomesC[0]).slice(0, 18), tipo, fase: k % 2 ? "B" : "A", disj, cabo, cor: PALETA[k % PALETA.length] };
  });
  let qd = { x: 1, y: 1, local: "a definir" };
  const qe = lay(/^(QUADRO|QD)(_|$)/i)[0];
  if (qe) { const c = qe.pts.length ? cen(qe.pts.map(pt)) : null; if (c) { const s = snap(c), pp = toPlan(s), ro = comodos[roomOf(c)]; qd = { x: pp[0], y: pp[1], local: `no cômodo ${ro.nome}, a 1,50 m do chão` }; } }
  const aparelhos = circuitos.filter(c => /Chuveiro|Ar-cond/.test(c.tipo)).map(c => ({ nome: c.nome, c: c.id }));
  return { comodos, pontos, circuitos, qd, aparelhos, resumo: { aprox: comodos.filter(c => c.aprox).length, comodos: comodos.length, luz: pontos.filter(p => p.t === "luz").length, tomadas: pontos.filter(p => p.t === "tb" || p.t === "tm").length, interruptores: pontos.filter(p => p.t === "int").length, circuitos: circuitos.length } };
}
const aparelhosDe = cs => cs.filter(c => /Chuveiro|Ar-cond/.test(c.tipo)).map(c => ({ nome: c.nome, c: c.id }));

/* ---------- área da equipe ---------- */
const ADM_TABS = [["resumo", "Resumo"], ["dados", "Dados da casa"], ["planta", "Planta (DXF)"], ["circuitos", "Circuitos e quadro"], ["modelo", "Modelo 3D"], ["fotos", "Fotos da obra"], ["paredes", "Paredes"], ["servicos", "Serviços"], ["publicar", "Publicar"]];
let admTab2 = "resumo", plantaTxt = null, plantaRes = null, plantaMsg = "";
const reloadApp = () => { try { location.reload(); } catch (e) {} };
const okBox = t => `<div class="verdict ok" style="margin-top:8px">${IC_OK}<div><b>${t}</b></div></div>`;

const ADM2 = {
  resumo(b) {
    const o = AO.get(), fotos = (o.fotos || []).length;
    const itens = [["Dados da casa", !!o.dados], ["Planta (cômodos, pontos e quadro)", !!o.comodos], ["Circuitos", true], ["Layout do quadro", !!(o.quadro || o.fotoQuadro)], ["Modelo 3D realista", !!o.modelo3d], [`Fotos da obra (${fotos})`, fotos > 0]];
    b.innerHTML = `${RG._ovrErro ? `<div class="bad-box">${esc(RG._ovrErro)}</div>` : ""}
      <div class="card"><span class="label">RG em edição</span><div class="bigtxt" style="font-size:1.3rem">${esc(RG.cliente)}</div><p class="hint">Código ${esc(RG.id)} · ${RG.comodos.length} cômodos · ${RG.circuitos.length} circuitos · ${RG.pontos.length} pontos</p></div>
      <div class="card"><b>O que já foi adicionado</b><div class="plist">${itens.map(([n, ok]) => `<div><span>${n}</span><b><span class="status ${ok ? "ok" : "warn"}"><i></i>${ok ? "Feito" : "Falta"}</span></b></div>`).join("")}</div></div>
      <button class="btn pri wide" data-open="inicio">Ver como o dono vê</button>
      <button class="btn wide" id="ad-dl">Baixar dados.js</button>
      <button class="btn wide" id="ad-clear">Apagar alterações deste navegador</button><p class="hint" id="ad-msg"></p>`;
    $("#ad-dl", b).onclick = () => saveFile("dados.js", exportDados(), "text/javascript");
    $("#ad-clear", b).onclick = async () => { AO.clear(); try { for (const k of ["modelo3d", "fotoquadro", "planta"]) await IDB.del(k); for (const f of (o.fotos || [])) if (f.idb) await IDB.del(f.idb); } catch (e) {} $("#ad-msg", b).textContent = "Alterações apagadas. Recarregando."; setTimeout(reloadApp, 500); };
  },
  dados(b) {
    const campos = [["cliente", "Nome do imóvel ou do cliente"], ["endereco", "Endereço"], ["emissao", "Emissão (ex.: Novembro de 2026)"], ["responsavel", "Executado por"], ["responsavelCargo", "Cargo"], ["whatsapp", "WhatsApp da Voltec (só números, com 55)"], ["entrega.data", "Data da entrega (dd/mm/aaaa)"], ["qd.local", "Onde fica o quadro (texto)"], ["geral.In", "Disjuntor geral (A)"], ["dr.In", "DR: corrente (A)"], ["dr.idn", "DR: sensibilidade (mA)"], ["dps.qtd", "DPS: quantidade"], ["dps.uc", "DPS: tensão (V)"], ["dps.imax", "DPS: corrente (kA)"]];
    b.innerHTML = campos.map(([p, l]) => `<label class="fldl">${l}<input class="fld" data-p="${p}" value="${esc(String(getPath(RG, p) ?? ""))}"></label>`).join("") + `<button class="btn pri wide" id="ad-save">Salvar e atualizar</button><p class="hint" id="ad-msg"></p>`;
    $("#ad-save", b).onclick = () => {
      const d = {}; $$("[data-p]", b).forEach(i => { const p = i.dataset.p, orig = getPath(RG, p); setPath(d, p, typeof orig === "number" ? (parseFloat(String(i.value).replace(",", ".")) || 0) : i.value.trim()); });
      const w = String(d.whatsapp || "").replace(/\D/g, ""); d.whatsapp = w; d.whatsappTexto = w.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3") || w;
      const o = AO.get(); AO.patch({ dados: Object.assign({}, o.dados || {}, d) }); $("#ad-msg", b).textContent = "Salvo. Atualizando."; setTimeout(reloadApp, 400);
    };
  },
  planta(b) {
    const o = AO.get();
    b.innerHTML = `<p class="hint">Envie o DXF do projeto no padrão Voltec (camadas PAREDES, AMBIENTES, QUADRO, LUZ, TOMADAS, INTERRUPTORES e E1, E2, E3...). O arquivo é lido só neste navegador.</p>
      ${o.planta ? `<div class="card"><span class="label">Planta atual</span><p><b>${esc(o.planta.nome)}</b></p></div>` : ""}
      <input type="file" id="dxf-in" accept=".dxf" class="fld" style="padding-top:11px"><div id="dxf-out">${dxfRep ? repHTML(dxfRep) : ""}</div><div id="dxf-gen"></div>
      <div class="card"><b>Cômodos</b><p class="hint">Confira os nomes e as medidas em metros. Altere se o desenho automático errou.</p><div class="tbl"><table><thead><tr><th>Nome</th><th>x1</th><th>y1</th><th>x2</th><th>y2</th><th>Aberto</th></tr></thead><tbody id="rt">${RG.comodos.map(r => `<tr data-id="${esc(r.id)}"><td><input class="tin" data-k="nome" value="${esc(r.nome)}"></td>${r.r.map((n, i) => `<td><input class="tin num" data-k="r${i}" value="${n}"></td>`).join("")}<td><input class="tin" data-k="aberto" value="${esc(r.aberto || "")}" size="3" placeholder="N,S,L,O"></td></tr>`).join("")}</tbody></table></div><button class="btn wide" id="rt-save" style="margin-top:10px">Salvar cômodos</button><p class="hint" id="rt-msg"></p></div>`;
    const show = () => { $("#dxf-gen", b).innerHTML = plantaRes ? `<div class="card"><b>Resultado da leitura</b><p class="hint">${plantaRes.resumo.comodos} cômodos${plantaRes.resumo.aprox ? ` (${plantaRes.resumo.aprox} em área aberta, com medida provisória)` : ""}, ${plantaRes.resumo.luz} pontos de luz, ${plantaRes.resumo.tomadas} tomadas, ${plantaRes.resumo.interruptores} interruptores e ${plantaRes.resumo.circuitos} circuitos.</p><p class="hint">Os cômodos saem das paredes e podem precisar de ajuste. Os circuitos vêm com disjuntor e cabo sugeridos: confira na aba Circuitos e quadro.</p><button class="btn pri wide" id="dxf-apply">Aplicar neste RG</button></div>` : plantaMsg ? `<div class="bad-box">${esc(plantaMsg)}</div>` : ""; const ap = $("#dxf-apply", b); if (ap) ap.onclick = async () => { const R = plantaRes; AO.patch({ comodos: R.comodos, pontos: R.pontos, circuitos: R.circuitos, qd: R.qd, aparelhos: R.aparelhos, reservas: 2, quadro: undefined, planta: { nome: dxfRep ? dxfRep.nome : "planta.dxf" }, fotos: [] }); try { await IDB.put("planta", new Blob([plantaTxt], { type: "image/vnd.dxf" })); } catch (e) {} $("#dxf-gen", b).innerHTML = okBox("Planta aplicada. Atualizando."); setTimeout(reloadApp, 600); }; };
    show();
    $("#dxf-in", b).onchange = async e => {
      const f = e.target.files[0]; if (!f) return; plantaRes = null; plantaMsg = "";
      try { plantaTxt = await f.text(); dxfRep = analyseDXF(plantaTxt, f.name); } catch (er) { dxfRep = { nome: f.name, ver: "", errs: ["Não consegui ler este arquivo. Exporte de novo como DXF."], warns: [], oks: [], layers: [] }; }
      $("#dxf-out", b).innerHTML = repHTML(dxfRep);
      if (!dxfRep.errs.length) { try { plantaRes = dxfToRG(plantaTxt); } catch (er) { plantaMsg = er.message; } } else plantaMsg = "Corrija os erros acima antes de gerar o RG.";
      show();
    };
    $("#rt-save", b).onclick = () => {
      const cs = RG.comodos.map(r => { const tr = $(`tr[data-id="${r.id}"]`, b), g = k => $(`[data-k="${k}"]`, tr).value.trim(), ab = g("aberto").toUpperCase().replace("L", "E").replace("O", "W").replace(/[^NSWE]/g, "");
        const c = { id: r.id, nome: g("nome") || r.nome, r: [0, 1, 2, 3].map(i => parseFloat(g("r" + i).replace(",", ".")) || 0) }; if (ab) c.aberto = ab; return c; });
      if (cs.some(c => c.r[2] <= c.r[0] || c.r[3] <= c.r[1])) { $("#rt-msg", b).textContent = "Cada cômodo precisa de x2 maior que x1 e y2 maior que y1."; return; }
      AO.patch({ comodos: cs, pontos: RG.pontos.map(p => ({ c: p.c, t: p.t, x: p.x, y: p.y, va: p.va, com: p.com, ...(p.obs ? { obs: p.obs } : {}) })), circuitos: RG.circuitos, qd: RG.qd, aparelhos: RG.aparelhos, reservas: RG.reservas, fotos: (AO.get().fotos || []) });
      $("#rt-msg", b).textContent = "Salvo. Atualizando."; setTimeout(reloadApp, 500);
    };
  },
  circuitos(b) {
    const tipos = ["Iluminação", "Tomadas de uso geral (TUG)", "Chuveiro (TUE)", "Ar-condicionado (TUE)", "Outro (TUE)"], rails = QRAILS();
    b.innerHTML = `<div class="card"><b>Circuitos</b><div class="tbl"><table><thead><tr><th>Circ.</th><th>Nome</th><th>Tipo</th><th>Fase</th><th>Disj. (A)</th><th>Cabo (mm²)</th></tr></thead><tbody id="ct">${RG.circuitos.map(c => `<tr data-id="${c.id}"><td><b>${c.id}</b></td><td><input class="tin" data-k="nome" value="${esc(c.nome)}"></td><td><select class="tin" data-k="tipo">${tipos.map(t => `<option ${t === c.tipo ? "selected" : ""}>${t}</option>`).join("")}</select></td><td><select class="tin" data-k="fase"><option ${c.fase === "A" ? "selected" : ""}>A</option><option ${c.fase === "B" ? "selected" : ""}>B</option></select></td><td><input class="tin num" data-k="disj" value="${c.disj}"></td><td><input class="tin num" data-k="cabo" value="${c.cabo}"></td></tr>`).join("")}</tbody></table></div></div>
      <div class="card"><b>Ordem no quadro</b><p class="hint">Uma linha por fileira de disjuntores, da esquerda para a direita. Separe com vírgula. Use R para vaga reservada. Máximo de 8 por fileira. A 1ª fileira do quadro é o geral e a 2ª é o DR com os DPS.</p><div id="fl">${rails.map((r, i) => `<label class="fldl">Fileira ${i + 3}<input class="fld" data-r value="${esc(r.map(x => x || "").join(", "))}"></label>`).join("")}</div><button class="btn" id="fl-add" style="margin-top:8px">Adicionar fileira</button></div>
      <div class="card"><b>Foto do quadro real</b><p class="hint">A foto aparece no RG, ao lado do desenho. Compare e ajuste a ordem acima até ficar igual.</p>${AO.get().fotoQuadro ? `<img data-idb="fotoquadro" alt="Quadro" style="width:100%;border-radius:10px;margin-bottom:8px">` : ""}<input type="file" id="fq-in" accept="image/*" class="fld" style="padding-top:11px"></div>
      <button class="btn pri wide" id="ct-save">Salvar circuitos e quadro</button><p class="hint" id="ct-msg"></p>`;
    hydrateIDB(b);
    $("#fl-add", b).onclick = () => { const l = document.createElement("label"); l.className = "fldl"; l.innerHTML = `Fileira ${$$("[data-r]", b).length + 3}<input class="fld" data-r value="">`; $("#fl", b).appendChild(l); };
    $("#fq-in", b).onchange = async e => { const f = e.target.files[0]; if (!f) return; await IDB.put("fotoquadro", f); AO.patch({ fotoQuadro: { nome: f.name } }); $("#ct-msg", b).textContent = "Foto do quadro salva."; setTimeout(() => render("admin"), 400); };
    $("#ct-save", b).onclick = () => {
      const cs = RG.circuitos.map(c => { const tr = $(`tr[data-id="${c.id}"]`, b), g = k => $(`[data-k="${k}"]`, tr).value; return Object.assign({}, c, { nome: g("nome").trim() || c.nome, tipo: g("tipo"), fase: g("fase"), disj: parseFloat(g("disj").replace(",", ".")) || c.disj, cabo: parseFloat(g("cabo").replace(",", ".")) || c.cabo }); });
      const ids = new Set(cs.map(c => c.id)), fil = $$("[data-r]", b).map(i => i.value.split(",").map(s => s.trim().toUpperCase()).filter(Boolean)).filter(r => r.length), usados = fil.flat().filter(x => x !== "R");
      const bad = usados.find(x => !ids.has(x)) || [...new Set(usados.filter((x, i) => usados.indexOf(x) !== i))][0];
      if (fil.some(r => r.length > 8)) { $("#ct-msg", b).textContent = "Cada fileira aceita no máximo 8 posições."; return; }
      if (bad) { $("#ct-msg", b).textContent = `"${bad}" não existe ou aparece duas vezes na ordem do quadro.`; return; }
      const falta = cs.filter(c => !usados.includes(c.id)).map(c => c.id); if (falta.length) { $("#ct-msg", b).textContent = `Faltam na ordem do quadro: ${falta.join(", ")}.`; return; }
      const base = { comodos: RG.comodos, pontos: RG.pontos.map(p => ({ c: p.c, t: p.t, x: p.x, y: p.y, va: p.va, com: p.com, ...(p.obs ? { obs: p.obs } : {}) })), qd: RG.qd, reservas: fil.flat().filter(x => x === "R").length };
      AO.patch(Object.assign(base, { circuitos: cs, aparelhos: aparelhosDe(cs), quadro: { fileiras: fil }, fotos: AO.get().fotos || [] }));
      $("#ct-msg", b).textContent = "Salvo. Atualizando."; setTimeout(reloadApp, 500);
    };
  },
  modelo(b) {
    const o = AO.get();
    b.innerHTML = `<p class="hint">Envie o modelo 3D realista da casa em formato <b>.glb</b>. Faça o modelo em metros, com a origem (0,0,0) no canto da casa marcado na planta. Ele aparece no RG como "Modelo realista", dentro de "Casa em 3D".</p>
      ${o.modelo3d ? `<div class="card"><span class="label">Modelo atual</span><p><b>${esc(o.modelo3d.nome)}</b> · ${fmt(o.modelo3d.tam / 1048576, 1)} MB</p><button class="btn" id="m-del">Remover modelo</button></div>` : ""}
      <input type="file" id="m-in" accept=".glb,model/gltf-binary" class="fld" style="padding-top:11px"><p class="hint" id="m-msg"></p>`;
    $("#m-in", b).onchange = async e => { const f = e.target.files[0]; if (!f) return; if (!/\.glb$/i.test(f.name)) { $("#m-msg", b).textContent = "Use um arquivo .glb."; return; } try { await IDB.put("modelo3d", f); AO.patch({ modelo3d: { nome: f.name, tam: f.size } }); $("#m-msg", b).textContent = "Modelo salvo."; setTimeout(() => render("admin"), 400); } catch (er) { $("#m-msg", b).textContent = "Não consegui guardar este arquivo neste navegador."; } };
    if ($("#m-del", b)) $("#m-del", b).onclick = async () => { await IDB.del("modelo3d"); AO.patch({ modelo3d: undefined }); render("admin"); };
  },
  fotos(b) {
    const o = AO.get(), lista = o.fotos || [], etapas = ["Marcação", "Eletrodutos", "Caixas", "Fiação", "Quadro", "Aterramento", "Acabamento", "Entrega"];
    b.innerHTML = `<p class="hint">Fotografe a parede de frente, com a trena aparecendo, antes do reboco. Escolha o cômodo e a etapa.</p>
      <label class="fldl">Foto<input type="file" id="f-in" accept="image/*" class="fld" style="padding-top:11px"></label>
      <label class="fldl">Título<input class="fld" id="f-t" placeholder="Ex.: Eletrodutos na parede da cozinha"></label>
      <div class="chk"><label>Cômodo<select class="fld" id="f-c">${RG.comodos.map(r => `<option value="${r.id}">${esc(r.nome)}</option>`).join("")}</select></label><label>Etapa<select class="fld" id="f-e">${etapas.map(e => `<option>${e}</option>`).join("")}</select></label></div>
      <label class="fldl">Data<input class="fld" id="f-d" value="${hoje()}"></label><label class="fldl">Descrição<textarea class="fld" id="f-s"></textarea></label>
      <button class="btn pri wide" id="f-add">Adicionar foto</button><p class="hint" id="f-msg"></p>
      ${lista.length ? `<div class="card"><b>Fotos adicionadas (${lista.length})</b><div class="plist">${lista.map((f, i) => `<div><span>${esc(f.titulo)}<br><small class="muted">${esc(f.etapa)} · ${esc(f.data)}</small></span><b><button class="chip" data-del="${i}">Remover</button></b></div>`).join("")}</div></div>` : ""}`;
    $("#f-add", b).onclick = async () => {
      const file = $("#f-in", b).files[0], t = $("#f-t", b).value.trim(); if (!file || !t) { $("#f-msg", b).textContent = "Escolha a foto e escreva o título."; return; }
      const c = $("#f-c", b).value, r = RG.comodos.find(x => x.id === c), key = "foto-" + Date.now();
      try { await IDB.put(key, file); } catch (e) { $("#f-msg", b).textContent = "Não consegui guardar esta foto."; return; }
      const nova = { etapa: $("#f-e", b).value, titulo: t, data: $("#f-d", b).value.trim() || hoje(), com: c, local: [(r.r[0] + r.r[2]) / 2, (r.r[1] + r.r[3]) / 2, 1.4], idb: key, desc: $("#f-s", b).value.trim() };
      AO.patch({ fotos: (AO.get().fotos || []).concat([nova]) }); $("#f-msg", b).textContent = "Foto adicionada."; setTimeout(() => render("admin"), 400);
    };
    $$("[data-del]", b).forEach(x => x.onclick = async () => { const l = (AO.get().fotos || []).slice(), f = l.splice(+x.dataset.del, 1)[0]; if (f && f.idb) await IDB.del(f.idb); AO.patch({ fotos: l }); render("admin"); });
  },
  paredes(b) { ADM.paredes(b); },
  servicos(b) { ADM.hist(b); },
  publicar(b) {
    const o = AO.get(), arqs = [];
    if (o.planta) arqs.push(["planta", "planta.dxf"]); if (o.fotoQuadro) arqs.push(["fotoquadro", "fotos/quadro-" + (o.fotoQuadro.nome || "foto.jpg")]); if (o.modelo3d) arqs.push(["modelo3d", "modelo.glb"]); (o.fotos || []).forEach(f => arqs.push([f.idb, "fotos/" + fotoNome(f)]));
    b.innerHTML = `<p class="hint">Hoje o site não tem servidor. Para deixar as alterações valendo para todo mundo, baixe os arquivos e coloque na pasta do RG no repositório.</p>
      <ol class="olist"><li><span>Baixe o <b>dados.js</b> abaixo.</span></li><li><span>Baixe também os arquivos da lista (fotos, modelo 3D, planta).</span></li><li><span>Na pasta <b>rg/${esc(RG.id.replace(/^RG-/, ""))}/</b>, troque o dados.js e coloque os outros arquivos nas pastas indicadas.</span></li><li><span>Envie ao GitHub (git add, git commit, git push).</span></li></ol>
      <button class="btn pri wide" id="pb-dados">Baixar dados.js</button>
      ${arqs.length ? `<div class="card"><b>Outros arquivos</b><div class="plist">${arqs.map(([k, n]) => `<div><span>${esc(n)}</span><b><button class="chip" data-dl="${esc(k)}" data-n="${esc(n.split("/").pop())}">Baixar</button></b></div>`).join("")}</div></div>` : ""}
      <div class="card"><span class="label">Endereço deste RG (vai no QR Code do adesivo)</span><p style="word-break:break-all;margin-top:6px"><b>${esc(location.href.split("#")[0])}</b></p></div>
      <button class="btn wide" data-print="1">Gerar PDF para imprimir</button>`;
    $("#pb-dados", b).onclick = () => saveFile("dados.js", exportDados(), "text/javascript");
    $$("[data-dl]", b).forEach(x => x.onclick = async () => { const bl = await IDB.get(x.dataset.dl); if (bl) saveFile(x.dataset.n, bl); });
  }
};
const fotoNome = f => (f.idb || "foto") + ".jpg";
function exportDados() {
  const R = JSON.parse(JSON.stringify(RG)); delete R._ovr; delete R._ovrErro;
  R.pontos.forEach(p => { delete p.i; });
  (R.fotos || []).forEach(f => { if (f.idb) { f.src = "fotos/" + fotoNome(f); delete f.idb; } });
  return `/* Dados do RG ${RG.id}. Gerado pela Área da equipe Voltec. */\nconst RG = ${JSON.stringify(R, null, 2)};\n`;
}

SCREENS.admin = { title: "Equipe Voltec", sub: "Acesso restrito", scroll: true, draw(v) {
  try { if (!adminOk && sessionStorage.getItem("rg-adm") === "1") adminOk = true; } catch (e) {}
  if (!adminOk) {
    v.innerHTML = `<div class="warn-box">Área da equipe Voltec. Aqui se adiciona planta, modelo 3D, quadro e fotos ao RG. Nada é enviado a servidor: o que você registra fica neste navegador.</div>
      <label class="fldl">Senha da equipe<input class="fld" id="ad-pin" type="password" autocomplete="off"></label><button class="btn pri wide" id="ad-go">Entrar</button><p class="chk-res bad" id="ad-msg"></p><p class="hint">Teste: senha <b>${ADM_PIN}</b>. Na versão real, o acesso terá login próprio.</p>`;
    const go = () => { if ($("#ad-pin", v).value === ADM_PIN) { adminOk = true; try { sessionStorage.setItem("rg-adm", "1"); } catch (e) {} render("admin"); } else $("#ad-msg", v).textContent = "Senha incorreta."; };
    $("#ad-go", v).onclick = go; $("#ad-pin", v).onkeydown = e => { if (e.key === "Enter") go(); }; return;
  }
  v.innerHTML = `<div class="chips">${ADM_TABS.map(([k, n]) => `<button class="chip ${admTab2 === k ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div><div id="ad-body" style="display:flex;flex-direction:column;gap:12px"></div>`;
  $$("[data-t]", v).forEach(x => x.onclick = () => { admTab2 = x.dataset.t; render("admin"); });
  ADM2[admTab2]($("#ad-body", v));
} };
