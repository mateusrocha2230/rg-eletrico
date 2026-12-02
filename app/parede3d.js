/* =====================================================================
   SALA EM 3D (ambiente fechado): gire a sala e toque onde quer furar.
   Mostra as 4 paredes de uma vez, com tinta, rodapé, tomadas e quadro, as áreas com fio
   em vermelho listrado e as áreas livres em verde. Ao tocar, mostra o ponto, as
   distâncias e se pode ou não furar. Usa three.js (já carregado pela página).
   Dois modos: "dentro da sala" (arraste para girar, como num panorama) e "de cima"
   (a sala aberta, como uma casa de bonecas).
   ===================================================================== */
const W3 = { FOLGA_DIST: .15 };
const SIDE_SHORT = { N: "Frente (rua)", S: "Fundo", W: "Esquerda", E: "Direita" };

function w3Ok() {
  try {
    if (!window.THREE || !THREE.OrbitControls || !window.WebGLRenderingContext) return false;
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl") || c.getContext("experimental-webgl"));
  } catch (e) { return false; }
}

/* regra única de "pode ou não furar", usada pelo 3D, pelo campo de medidas e pelo mapa simples */
function wallCheck(w, u, z) {
  const H = PE;
  const hit = w.bands.find(b => u >= b.u0 && u <= b.u1 && z >= b.z0 && z <= b.z1) || null;
  const laje = z >= H - .2;
  let near = null, nd = Infinity;
  w.bands.forEach(b => {
    const du = Math.abs(u - b.u), dz = z >= b.z ? 0 : b.z - z, half = b.qd ? .17 : .0125;
    const d = Math.max(0, Math.hypot(Math.max(0, du - half), dz));
    if (d < nd) { nd = d; near = b; }
  });
  return { bad: !!hit || laje, hit, laje, near, dist: nd === Infinity ? null : nd };
}
function wallVerdictHTML(w, u, z) {
  const r = wallCheck(w, u, z), nomeP = (SIDES[w.side] || "").toLowerCase(), pos = `${fmt(u * 100)} cm do canto esquerdo e ${fmt(z * 100)} cm do chão`;
  if (r.bad) {
    const what = r.hit ? `Há um eletroduto aqui (${esc(r.hit.nome.toLowerCase())}, circuito ${esc(r.hit.c)}).` : "Perto do teto passam os eletrodutos, dentro da laje.";
    return `<div class="verdict bad">${IC_BAD}<div><b>Não fure aqui</b><p>${what} Escolha outro ponto, em área verde.</p><small>Ponto marcado na ${nomeP}: a ${pos}.</small></div></div>`;
  }
  const far = r.dist === null ? "Não há fios nesta parede pelo projeto." : `O fio mais perto fica a ${fmt(r.dist * 100)} cm.`;
  const tight = r.dist !== null && r.dist < W3.FOLGA_DIST ? " É bem perto. Se puder, afaste mais." : "";
  return `<div class="verdict ok">${IC_OK}<div><b>Pode furar aqui</b><p>Pelo projeto, não há fio neste ponto. ${far}${tight}</p><small>Ponto marcado na ${nomeP}: a ${pos}. Confirme com um detector de fios.</small></div></div>`;
}
function wallZoneText(z) {
  const cods = [...new Set(z.items.map(b => b.c === "QD" ? "quadro" : b.c))].join(", ");
  return `Fios entre ${fmt(z.u0 * 100)} e ${fmt(z.u1 * 100)} cm do canto esquerdo, do teto até ${fmt(Math.max(0, z.z0) * 100)} cm do chão (${cods}).`;
}

/* ---------- peças de desenho ---------- */
function w3Tex(cw, ch, draw, rep) {
  const c = document.createElement("canvas"); c.width = cw; c.height = ch;
  draw(c.getContext("2d"), cw, ch);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function w3Sprite(draw, cw, ch, sx, sy) {
  const t = w3Tex(cw, ch, draw), m = new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false });
  const sp = new THREE.Sprite(m); sp.scale.set(sx, sy, 1); sp.renderOrder = 30; return sp;
}
function w3Pill(text, bg, fg = "#fff", sx = .62) {
  return w3Sprite((g, cw, ch) => { g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, cw - 8, ch - 8, 40) : g.rect(4, 4, cw - 8, ch - 8); g.fill(); g.fillStyle = fg; g.font = "700 62px Montserrat, Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, cw / 2, ch / 2 + 3, cw - 30); }, 300, 102, sx, sx * .34);
}
function w3Badge(kind, size = .34) {
  const col = kind === "ok" ? "#2EA860" : "#D32F2F";
  return w3Sprite((g, cw) => {
    g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.arc(cw / 2 + 2, cw / 2 + 4, cw * .4, 0, 7); g.fill();
    g.fillStyle = "#fff"; g.beginPath(); g.arc(cw / 2, cw / 2, cw * .4, 0, 7); g.fill();
    g.lineWidth = 10; g.strokeStyle = col; g.stroke(); g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 12; g.beginPath();
    if (kind === "ok") { g.moveTo(cw * .32, cw * .52); g.lineTo(cw * .45, cw * .65); g.lineTo(cw * .69, cw * .37); }
    else { g.moveTo(cw * .36, cw * .36); g.lineTo(cw * .64, cw * .64); g.moveTo(cw * .64, cw * .36); g.lineTo(cw * .36, cw * .64); }
    g.stroke();
  }, 128, 128, size, size);
}
function w3Line(pts, color, dashed) {
  const g = new THREE.BufferGeometry().setFromPoints(pts.map(p => new THREE.Vector3(...p)));
  const m = dashed ? new THREE.LineDashedMaterial({ color, dashSize: .06, gapSize: .04 }) : new THREE.LineBasicMaterial({ color });
  const l = new THREE.Line(g, m); if (dashed) l.computeLineDistances(); return l;
}
const w3Paint = () => w3Tex(512, 512, (g, cw, ch) => {
  const gr = g.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, "#F6F3ED"); gr.addColorStop(1, "#EAE6DD"); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 6000; i++) { g.fillStyle = Math.random() < .5 ? "rgba(255,255,255,.06)" : "rgba(120,108,90,.04)"; g.fillRect(Math.random() * cw, Math.random() * ch, 2, 2); }
});
const w3Wood = rep => w3Tex(512, 512, (g, cw, ch) => {
  const tints = ["#C9A878", "#BF9D6D", "#D2B183", "#C4A271", "#B99665"], rows = 8, ph = ch / rows;
  for (let r = 0; r < rows; r++) { let x = -Math.random() * 200; while (x < cw) { const pw = 190 + Math.random() * 150; g.fillStyle = tints[Math.floor(Math.random() * tints.length)]; g.fillRect(x, r * ph, pw, ph); g.fillStyle = "rgba(60,40,15,.35)"; g.fillRect(x, r * ph, 2, ph); x += pw; } g.fillStyle = "rgba(60,40,15,.4)"; g.fillRect(0, r * ph, cw, 2); }
  for (let i = 0; i < 1500; i++) { g.fillStyle = "rgba(90,60,25,.07)"; g.fillRect(Math.random() * cw, Math.random() * ch, 22, 1); }
}, rep);

/* ---------- a sala ---------- */
function room3D(host, rid) {
  if (!w3Ok()) return null;
  const r = room(rid), [x1, y1, x2, y2] = r.r, Wx = x2 - x1, Dy = y2 - y1, H = PE, ab = r.aberto || "";
  const W = host.clientWidth || 360, Hp = host.clientHeight || 380;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(W, Hp);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xD9D6CF);
  const camera = new THREE.PerspectiveCamera(72, W / Hp, .03, 80);
  scene.add(new THREE.AmbientLight(0xffffff, .64));
  const lamp = new THREE.PointLight(0xfff3df, .55, 0, 2); lamp.position.set(Wx / 2, H - .3, Dy / 2); scene.add(lamp);
  const sun = new THREE.DirectionalLight(0xfff4e0, .3); sun.position.set(Wx, 6, Dy * 1.5); scene.add(sun);

  /* piso e teto */
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(Wx, Dy), new THREE.MeshStandardMaterial({ map: w3Wood([Math.max(1, Wx / 1.6), Math.max(1, Dy / 1.6)]), roughness: .6 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(Wx / 2, 0, Dy / 2); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(Wx, Dy), new THREE.MeshBasicMaterial({ color: 0xE6E3DC })); ceil.rotation.x = Math.PI / 2; ceil.position.set(Wx / 2, H, Dy / 2); scene.add(ceil);

  /* materiais comuns */
  const pipeBase = new THREE.MeshStandardMaterial({ color: 0x9AA2AD, roughness: .4, metalness: .35, transparent: true, opacity: .85 });
  const white = new THREE.MeshStandardMaterial({ color: 0xFBFAF7, roughness: .38 }), dark = new THREE.MeshStandardMaterial({ color: 0x2A2A2C, roughness: .6 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xFFFFFF, roughness: .5 });
  const box = (sx, sy, sz, mat, x, y, zz) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat); m.position.set(x, y, zz); return m; };
  const hatchBase = w3Tex(64, 64, (g, cw, ch) => { g.clearRect(0, 0, cw, ch); g.strokeStyle = "rgba(211,47,47,.95)"; g.lineWidth = 9; for (let i = -cw; i < cw * 2; i += 22) { g.beginPath(); g.moveTo(i, ch); g.lineTo(i + cw, 0); g.stroke(); } });
  const hatch = (ww, hh) => { const t = hatchBase.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(ww / .16, hh / .16); return t; };
  const plane = (ww, hh, mat, x, y, zz) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), mat); m.position.set(x, y, zz); return m; };
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x2EA860, transparent: true, opacity: .2, depthWrite: false });

  const XF = {
    N: g => { g.position.set(0, 0, 0); g.rotation.y = 0; },
    S: g => { g.position.set(Wx, 0, Dy); g.rotation.y = Math.PI; },
    W: g => { g.position.set(0, 0, Dy); g.rotation.y = Math.PI / 2; },
    E: g => { g.position.set(Wx, 0, 0); g.rotation.y = -Math.PI / 2; }
  };
  const walls = {}, planes = [], pulse = [], pipes = [], greens = [], wallMats = [];

  function buildWall(side) {
    const w = wallInfo(rid, side), L = w.L, g = new THREE.Group(); XF[side](g);
    const wm = new THREE.MeshStandardMaterial({ map: w3Paint(), roughness: .96 }); wallMats.push(wm);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(L, H), wm); pl.position.set(L / 2, H / 2, 0); pl.userData = { side }; g.add(pl); planes.push(pl);
    g.add(box(L, .1, .016, baseMat, L / 2, .05, .008));
    /* eletrodutos e aparelhos */
    w.bands.forEach(b => {
      if (!b.qd) { const len = Math.max(.05, H - .04 - b.z), pm = pipeBase.clone(), p = new THREE.Mesh(new THREE.CylinderGeometry(.0125, .0125, len, 12), pm); p.position.set(b.u, b.z + len / 2, .012); g.add(p); pipes.push({ p, pm, cor: b.cor }); }
      const d = new THREE.Group(); d.position.set(b.u, b.z, 0);
      if (b.qd) {
        d.add(box(.34, .56, .12, new THREE.MeshStandardMaterial({ color: 0xB9BEC6, metalness: .45, roughness: .42 }), 0, 0, .06));
        d.add(box(.3, .52, .012, new THREE.MeshStandardMaterial({ color: 0xD3D8DE, metalness: .4, roughness: .38 }), 0, 0, .125)); d.add(box(.025, .08, .02, dark, .12, 0, .14));
      } else if (b.t === "int") {
        d.add(box(.088, .088, .012, white, 0, 0, .006)); d.add(box(.028, .05, .008, new THREE.MeshStandardMaterial({ color: 0xEDEAE2, roughness: .4 }), 0, 0, .016));
      } else if (b.t === "arand") {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .1, 18), new THREE.MeshStandardMaterial({ color: 0x8E959F, roughness: .4, metalness: .5 })); c.rotation.x = Math.PI / 2; c.position.z = .05; d.add(c);
        const s = new THREE.Mesh(new THREE.SphereGeometry(.04, 16, 12), new THREE.MeshBasicMaterial({ color: 0xFFD66B })); s.position.z = .11; d.add(s);
      } else if (b.t === "ac") {
        d.add(box(.84, .27, .2, white, 0, 0, .1)); d.add(box(.78, .02, .01, dark, 0, -.07, .205)); d.add(box(.78, .006, .01, new THREE.MeshStandardMaterial({ color: 0xC8CDD4 }), 0, .09, .205));
      } else if (b.t === "ch") {
        const s = new THREE.Mesh(new THREE.SphereGeometry(.08, 18, 14), new THREE.MeshStandardMaterial({ color: 0xE8EAEE, roughness: .3, metalness: .3 })); s.position.set(0, -.02, .1); d.add(s);
      } else {
        d.add(box(.088, .088, .012, white, 0, 0, .006));
        [-.016, .016].forEach(x => { const h = new THREE.Mesh(new THREE.CylinderGeometry(.0068, .0068, .004, 12), dark); h.rotation.x = Math.PI / 2; h.position.set(x, .009, .013); d.add(h); });
        const e = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .004, 10), dark); e.rotation.x = Math.PI / 2; e.position.set(0, -.022, .013); d.add(e);
      }
      g.add(d);
    });
    /* áreas verdes e vermelhas */
    const zones = wallZones(w), gaps = []; let cur = 0;
    zones.forEach(z => { if (z.u0 > cur + .01) gaps.push([cur, z.u0]); cur = z.u1; });
    if (L > cur + .01) gaps.push([cur, L]);
    const gg = new THREE.Group(); g.add(gg); greens.push(gg);
    gaps.forEach(q => gg.add(plane(q[1] - q[0], H - .3, greenMat, (q[0] + q[1]) / 2, .1 + (H - .3) / 2, .012)));
    zones.forEach(z => { if (z.z0 > .3) gg.add(plane(z.u1 - z.u0, z.z0 - .1, greenMat, (z.u0 + z.u1) / 2, .1 + (z.z0 - .1) / 2, .012)); });
    g.add(plane(L, .2, new THREE.MeshBasicMaterial({ map: hatch(L, .2), transparent: true, opacity: .5, depthWrite: false }), L / 2, H - .1, .016));
    const zc = [];
    zones.forEach((z, i) => {
      const zw = z.u1 - z.u0, zh = H - z.z0, cx = (z.u0 + z.u1) / 2, cy = z.z0 + zh / 2;
      g.add(plane(zw, zh, new THREE.MeshBasicMaterial({ color: 0xD32F2F, transparent: true, opacity: .16, depthWrite: false }), cx, cy, .018));
      const hm = new THREE.MeshBasicMaterial({ map: hatch(zw, zh), transparent: true, opacity: .9, depthWrite: false }); g.add(plane(zw, zh, hm, cx, cy, .02)); pulse.push(hm);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(zw, zh)), new THREE.LineBasicMaterial({ color: 0xD32F2F })); edge.position.set(cx, cy, .022); g.add(edge);
      const bz = Math.min(H - .45, Math.max(z.z0 + .4, 1.55)), bx = w3Badge("bad", .26); bx.position.set(cx, bz, .08); g.add(bx);
      const codes = [...new Set(z.items.map(b => b.c))].join(" "), pp = w3Pill(codes.length > 9 ? codes.slice(0, 9) : codes, "#D32F2F", "#fff", .4); pp.position.set(cx, bz - .24, .08); g.add(pp);
      zc.push({ u: cx, z: bz });
    });
    gaps.forEach(q => { if (q[1] - q[0] >= .5) { const b = w3Badge("ok", .26); b.position.set((q[0] + q[1]) / 2, H * .56, .08); g.add(b); } });
    const tag = w3Pill(SIDE_SHORT[side], "rgba(2,36,73,.82)", "#fff", .5); tag.position.set(L / 2, H - .5, .03); g.add(tag);
    const wp = w3Pill(fmt(L, 2) + " m", "#022449", "#fff", .42); wp.position.set(L / 2, .2, .04); g.add(wp);
    scene.add(g);
    walls[side] = { w, g, L, zones, zc };
  }
  ["N", "S", "W", "E"].forEach(s => { if (!ab.includes(s)) buildWall(s); });

  /* marcador */
  const marker = new THREE.Group(); marker.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2EA860, depthTest: false, transparent: true });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.05, .072, 40), ringMat); ring.renderOrder = 25; marker.add(ring);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(.014, 16), ringMat); dot.renderOrder = 25; marker.add(dot);
  let extras = [];
  function clearM() { extras.forEach(o => o.parent && o.parent.remove(o)); extras = []; }
  function setMarker(side, u, z) {
    const wd = walls[side]; if (!wd) return null;
    u = Math.min(wd.L, Math.max(0, u)); z = Math.min(H, Math.max(0, z));
    const res = wallCheck(wd.w, u, z), col = res.bad ? 0xD32F2F : 0x2EA860;
    clearM(); wd.g.add(marker); ringMat.color.setHex(col); marker.position.set(u, z, .035); marker.visible = true;
    const mk = (a, b) => { const l = w3Line([a, b], col, true); l.material.depthTest = false; l.renderOrder = 24; wd.g.add(l); extras.push(l); };
    mk([0, z, .035], [Math.max(0, u - .07), z, .035]); mk([u, 0, .035], [u, Math.max(0, z - .07), .035]);
    const lab = (t, x, y) => { const p = w3Pill(t, res.bad ? "#D32F2F" : "#1B7F46", "#fff", .4); p.position.set(x, y, .06); wd.g.add(p); extras.push(p); };
    if (u > .35) lab(fmt(u * 100) + " cm", u / 2, z + .1);
    if (z > .3) lab(fmt(z * 100) + " cm", u + .02, z / 2);
    return { side, u, z, res };
  }
  function hideMarker() { marker.visible = false; clearM(); }

  /* câmera */
  const eye = new THREE.Vector3(Wx / 2, 1.5, Dy / 2), view = { yaw: 0, pitch: -.06, fov: 72 };
  let mode = "dentro", controls = null, tw = null, tw2 = null, alive = true;
  const sideYaw = { N: 0, S: Math.PI, W: Math.PI / 2, E: -Math.PI / 2 };
  const first = ["N", "E", "S", "W"].filter(s => walls[s]).sort((a, b) => walls[b].zones.length - walls[a].zones.length)[0] || "N";
  view.yaw = sideYaw[first];
  const applyInside = () => { camera.position.copy(eye); camera.rotation.set(view.pitch, view.yaw, 0, "YXZ"); if (camera.fov !== view.fov) { camera.fov = view.fov; camera.updateProjectionMatrix(); } };
  const shortest = (a, b) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d; };
  function tweenView(yaw, pitch, fov) { tw = { y0: view.yaw, y1: shortest(view.yaw, yaw), p0: view.pitch, p1: pitch, f0: view.fov, f1: fov, k: 0 }; }
  function setMode(m) {
    mode = m;
    if (m === "cima") {
      if (!controls) { controls = new THREE.OrbitControls(camera, renderer.domElement); controls.enablePan = false; controls.enableDamping = true; controls.dampingFactor = .1; controls.maxPolarAngle = Math.PI / 2 - .12; controls.minPolarAngle = .15; }
      const d = Math.max(Wx, Dy) * 1.0 + 1.1;
      camera.fov = 45; camera.updateProjectionMatrix(); camera.rotation.set(0, 0, 0);
      camera.position.set(Wx / 2 + d * .55, d * .95, Dy / 2 + d * .8); controls.target.set(Wx / 2, H * .35, Dy / 2);
      controls.minDistance = 1.5; controls.maxDistance = d * 2; controls.enabled = true; controls.update(); ceil.visible = false;
    } else { if (controls) controls.enabled = false; ceil.visible = true; view.fov = 72; applyInside(); }
  }
  const api = {
    setMode, setMarker, hideMarker, onPick: null, sides: () => Object.keys(walls), wall: s => walls[s], mode: () => mode,
    reset() { if (mode !== "dentro") setMode("dentro"); tweenView(sideYaw[first], -.06, 72); },
    turn(dir) { if (mode === "cima" && controls) { const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(new THREE.Vector3(0, 1, 0), dir * Math.PI / 2); tw2 = { p0: camera.position.clone(), p1: controls.target.clone().add(off), t0: controls.target.clone(), t1: controls.target.clone(), k: 0 }; return; } tweenView(view.yaw + dir * Math.PI / 2, view.pitch, view.fov); },
    zoom(f) { if (mode === "dentro") tweenView(view.yaw, view.pitch, Math.min(90, Math.max(30, view.fov * f))); else if (controls) { const off = camera.position.clone().sub(controls.target); off.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, off.length() * f))); camera.position.copy(controls.target.clone().add(off)); } },
    setXray(on) { wallMats.forEach(m => { m.transparent = on; m.opacity = on ? .2 : 1; m.depthWrite = !on; }); pipes.forEach(o => { o.pm.color.set(on ? o.cor : "#9AA2AD"); o.pm.opacity = on ? 1 : .85; o.p.scale.set(on ? 2.4 : 1, 1, on ? 2.4 : 1); }); greens.forEach(gr => gr.visible = !on); },
    focus(side, u, z) {
      const wd = walls[side]; if (!wd) return;
      const p = wd.g.localToWorld(new THREE.Vector3(u, z, 0));
      if (mode === "cima" && controls) { const n = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[side], d = Math.max(Wx, Dy) * .85 + 1; tw2 = { p0: camera.position.clone(), p1: new THREE.Vector3(p.x + n[0] * d, p.y + d * .7, p.z + n[1] * d), t0: controls.target.clone(), t1: p.clone(), k: 0 }; return; }
      const dx = p.x - eye.x, dz = p.z - eye.z;
      tweenView(Math.atan2(-dx, -dz), Math.max(-.8, Math.min(.8, Math.atan2(p.y - eye.y, Math.hypot(dx, dz)))), 52);
    },
    dispose() { alive = false; try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} }
  };

  /* gestos: arrastar gira, pinça/rolagem aproxima, toque marca o ponto */
  const el = renderer.domElement, ptrs = new Map(); let moved = 0, last = null, pinch = 0;
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  el.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; last = { x: e.clientX, y: e.clientY }; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  el.addEventListener("pointermove", e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === "dentro") {
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { view.fov = Math.min(90, Math.max(30, view.fov * pinch / d)); } pinch = d; moved = 99; return; }
      const dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy); tw = null;
      const k = view.fov / 72 * .0062; view.yaw += dx * k; view.pitch = Math.max(-.9, Math.min(.9, view.pitch + dy * k)); last = { x: e.clientX, y: e.clientY };
    } else moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0);
  });
  const up = e => {
    const had = ptrs.delete(e.pointerId); if (!had) return; pinch = 0;
    if (moved > 8) return;
    const rc = el.getBoundingClientRect(); v2.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1); ray.setFromCamera(v2, camera);
    const h = ray.intersectObjects(planes, false)[0]; if (!h) return;
    const side = h.object.userData.side, lp = walls[side].g.worldToLocal(h.point.clone()), out = setMarker(side, lp.x, lp.y);
    if (out && api.onPick) api.onPick(out.side, out.u, out.z);
  };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", e => { ptrs.delete(e.pointerId); });
  el.addEventListener("wheel", e => { if (mode === "dentro") { e.preventDefault(); view.fov = Math.min(90, Math.max(30, view.fov + e.deltaY * .04)); } }, { passive: false });
  new ResizeObserver(() => { const w2 = host.clientWidth, h2 = host.clientHeight; if (!w2 || !h2) return; renderer.setSize(w2, h2); camera.aspect = w2 / h2; camera.updateProjectionMatrix(); }).observe(host);

  setMode("cima");
  const t0 = performance.now();
  (function loop() {
    if (!alive) return;
    if (!host.isConnected) { api.dispose(); return; }
    requestAnimationFrame(loop);
    const t = (performance.now() - t0) / 1000;
    pulse.forEach(m => m.opacity = .74 + .2 * Math.sin(t * 2.4));
    if (tw) { tw.k = Math.min(1, tw.k + .06); const e = 1 - Math.pow(1 - tw.k, 3); view.yaw = tw.y0 + (tw.y1 - tw.y0) * e; view.pitch = tw.p0 + (tw.p1 - tw.p0) * e; view.fov = tw.f0 + (tw.f1 - tw.f0) * e; if (tw.k >= 1) tw = null; }
    if (tw2 && controls) { tw2.k = Math.min(1, tw2.k + .06); const e = 1 - Math.pow(1 - tw2.k, 3); camera.position.lerpVectors(tw2.p0, tw2.p1, e); controls.target.lerpVectors(tw2.t0, tw2.t1, e); if (tw2.k >= 1) tw2 = null; }
    if (marker.visible) { const s = 1 + .12 * Math.sin(t * 5); ring.scale.set(s, s, 1); }
    if (mode === "dentro") applyInside(); else if (controls) controls.update();
    renderer.render(scene, camera);
  })();
  return api;
}
