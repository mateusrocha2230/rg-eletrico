/* ===================== FIM DOS DADOS: daqui para baixo é o motor ===================== */

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const fmt = (n, d = 0) => n.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });
const fmtCabo = c => fmt(c, c % 1 ? 1 : 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const TIPOS = {
  luz: { n: "Ponto de luz no teto", z: 2.8, g: "luz" }, arand: { n: "Luminária de parede", z: 2.2, g: "luz" }, int: { n: "Interruptor", z: 1.1, g: null },
  tb: { n: "Tomada baixa", z: 0.3, g: "tomada" }, tm: { n: "Tomada média", z: 1.1, g: "tomada" }, ta: { n: "Tomada alta", z: 2.2, g: "tomada" },
  ch: { n: "Chuveiro", z: 2.2, g: "chuveiro" }, ac: { n: "Ar-condicionado", z: 2.2, g: "ar-condicionado" }
};
const PE = 2.8, RHO = 0.0178;
const IZ2 = { 1.5: 17.5, 2.5: 24, 4: 32, 6: 41, 10: 57, 16: 76, 25: 101 };
const IZ3 = { 1.5: 15.5, 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89 };
const room = id => RG.comodos.find(r => r.id === id);
const circ = id => RG.circuitos.find(c => c.id === id);
RG.pontos.forEach((p, i) => { p.i = i; p.z = p.z ?? TIPOS[p.t].z; });
const zapURL = msg => `https://wa.me/${RG.whatsapp}?text=${encodeURIComponent(msg)}`;
const zapNum = () => RG.whatsapp ? RG.whatsapp.replace(/^55(\d{2})(\d{5})(\d{4})$/, "($1) $2-$3") : RG.whatsappTexto;
const ICON = {
  chev: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg>`,
  prev: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg>`,
};

/* ---------- Rotas e cálculos ---------- */
const QDZ = 1.95;
function route(p) { const ci = RG.circuitos.findIndex(c => c.id === p.c), h = PE - 0.04 - ci * 0.018, q = RG.qd;
  return [[q.x, q.y, QDZ], [q.x, q.y, h], [p.x, q.y, h], [p.x, p.y, h], [p.x, p.y, p.t === "luz" ? PE : p.z]]; }
const segLen = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const pathLen = pts => pts.slice(1).reduce((s, b, i) => s + segLen(pts[i], b), 0);
const ALIM = [[RG.padrao.x, RG.padrao.y, 1.3], [RG.padrao.x, RG.padrao.y, -0.25], [RG.qd.x - 0.25, RG.padrao.y, -0.25], [RG.qd.x - 0.25, RG.qd.y, -0.25], [RG.qd.x, RG.qd.y, -0.25], [RG.qd.x, RG.qd.y, 1.05]];
function fdIlumTug(kva) { for (const [lim, f] of [[1, .86], [2, .75], [3, .66], [4, .59], [5, .52], [6, .45], [7, .40], [8, .35], [9, .31], [10, .27]]) if (kva <= lim) return f; return .24; }
const fdQtd = n => [1, 1, 1, .84, .76, .70, .65, .60, .57, .54][Math.min(n, 9)] ?? .54;
const CALC = (() => {
  const V = RG.tensao;
  const cs = RG.circuitos.map((c, idx) => { const pts = RG.pontos.filter(p => p.c === c.id), va = pts.reduce((s, p) => s + p.va, 0), I = va / V;
    const L = Math.max(...pts.map(p => pathLen(route(p)))) + 1, dv = 200 * RHO * L * I / (c.cabo * V), Iz = IZ2[c.cabo];
    return { ...c, idx, pts, va, I, L, dv, Iz, ok: I <= c.disj && c.disj <= Iz, coms: [...new Set(pts.map(p => p.com))] }; });
  const total = cs.reduce((s, c) => s + c.va, 0), g = t => cs.filter(c => c.tipo.startsWith(t));
  const ilTug = [...g("Ilum"), ...g("Tomadas")].reduce((s, c) => s + c.va, 0), fIT = fdIlumTug(ilTug / 1000);
  const ch = g("Chuveiro"), ac = g("Ar"), chVA = ch.reduce((s, c) => s + c.va, 0), acVA = ac.reduce((s, c) => s + c.va, 0);
  const fCh = fdQtd(ch.length), fAc = 1, dem = ilTug * fIT + chVA * fCh + acVA * fAc;
  const fase = { A: 0, B: 0 }; cs.forEach(c => fase[c.fase] += c.va);
  const Ifase = dem / (2 * V), IzAlim = IZ3[RG.geral.cabo];
  return { cs, total, ilTug, fIT, chVA, fCh, nCh: ch.length, acVA, fAc, nAc: ac.length, dem, fase, Ifase, IzAlim, geralOk: Ifase <= RG.geral.In && RG.geral.In <= IzAlim };
})();
const CS = id => CALC.cs.find(c => c.id === id);
const situacao = () => RG.etapas.every(e => e.status === "done") ? { t: "Obra concluída", cls: "ok" } : { t: "Obra em execução", cls: "warn" };
function where(id) {
  if (id === "geral") return "o disjuntor de alavanca vermelha larga, na 1ª fileira (a de cima)";
  if (id === "dr") return "o 1º da esquerda na 2ª fileira, com o botão azul T";
  if (id === "dps") return "os 3 da direita na 2ª fileira";
  const p = railPos(id);
  return `na ${p.fila}ª fileira, o ${p.pos}º da esquerda`;
}
function feedsText(c) {
  const by = {};
  c.pts.forEach(p => { const g = TIPOS[p.t].g; if (!g) return; (by[p.com] = by[p.com] || {}); by[p.com][g] = (by[p.com][g] || 0) + 1; });
  const w = { luz: ["luz", "luzes"], tomada: ["tomada", "tomadas"], chuveiro: ["chuveiro", "chuveiros"], "ar-condicionado": ["ar-condicionado", "aparelhos de ar"] };
  return Object.entries(by).map(([r, o]) => `<b>${esc(room(r).nome)}</b>: ${Object.entries(o).map(([g, n]) => n + " " + w[g][n > 1 ? 1 : 0]).join(", ")}`).join(" · ");
}

/* O desenho do quadro fica em quadro.js */

/* =================== NAVEGAÇÃO =================== */
const SCREENS = {};
const ROOT = { inicio: "inicio", emergencia: "inicio", obra: "inicio", raiox: "inicio", furar: "inicio", ligar: "inicio", cuidados: "inicio", tecnica: "inicio", planta: "inicio", calculos: "inicio", sobre: "inicio", historico: "inicio", entrega: "inicio", admin: "inicio",
  disjuntores: "disjuntores", resultado: "disjuntores", desarmou: "disjuntores", quadro: "disjuntores", casa3d: "casa3d", escolher: "casa3d", ajuda: "ajuda", transferir: "ajuda", dicas: "ajuda", faq: "ajuda", entrada: "inicio", fotoquadro: "disjuntores", casareal: "casa3d" };
let stack = [], cur = null;
function render(name, arg) {
  const s = SCREENS[name]; if (!s) return render("inicio");
  cur = { name, arg };
  const view = $("#view");
  stop3D(); parkViewer();
  view.className = "view" + (s.scroll ? "" : " fill");
  $("#app").classList.toggle("gate", name === "entrada");
  view.innerHTML = "";
  s.draw(view, arg);
  view.scrollTop = 0;
  $("#tb-title").textContent = typeof s.title === "function" ? s.title(arg) : s.title;
  const FL = { emergencia: "Emergência", disjuntores: "Folha 01", resultado: "Folha 01", desarmou: "Folha 01", quadro: "Folha 01", furar: "Folha 02", casa3d: "Folha 03", escolher: "Folha 03", obra: "Folha 04", raiox: "Folha 04", ligar: "Folha 05", cuidados: "Folha 06", ajuda: "Folha 07", transferir: "Folha 07", dicas: "Folha 07", faq: "Folha 07", tecnica: "Folhas 08 a 10", planta: "Folha 08", calculos: "Folha 09", sobre: "Folha 10", historico: "Folha 10", entrega: "Folha 10", admin: "Equipe Voltec" }[name];
  $("#tb-sub").textContent = s.sub || "Voltec · RG Elétrico";
  const isRoot = stack.length === 0;
  $("#tb-back").hidden = isRoot; $("#tb-brand").hidden = !isRoot;
  $$(".nav button").forEach(b => { if (b.dataset.tab === ROOT[name]) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
}
function open(name, arg) { if (cur) stack.push(cur); render(name, arg); try { history.pushState({ d: stack.length }, "", "#" + name); } catch (e) {} }
function back() { const p = stack.pop(); if (p) render(p.name, p.arg); else render("inicio"); }
function tab(name) { stack = []; render(name); try { history.pushState({ d: 0 }, "", "#" + name); } catch (e) {} }
$("#tb-back").onclick = () => { try { history.back(); } catch (e) { back(); } };
window.addEventListener("popstate", () => back());
$$(".nav button").forEach(b => b.onclick = () => tab(b.dataset.tab));
document.addEventListener("click", e => { const g = e.target.closest("[data-open]"); if (!g) return; e.preventDefault(); open(g.dataset.open, g.dataset.arg); });
(function () {
  let on = false; try { on = localStorage.getItem("rg-big") === "1"; } catch (e) {}
  const set = v => { document.documentElement.classList.toggle("big", v); $("#tb-font").setAttribute("aria-pressed", v); $("#tb-font").textContent = v ? "A−" : "A+"; try { localStorage.setItem("rg-big", v ? "1" : "0"); } catch (e) {} };
  set(on); $("#tb-font").onclick = () => set(!document.documentElement.classList.contains("big"));
})();

/* =================== TELAS =================== */
const ARROW = `<svg class="arr" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="square"><path d="M7 17L17 7M9 7h8v8"/></svg>`;
const sheet = (to, n, t, sub, ic) => `<button class="sheet" data-open="${to}"><span class="sh-top"><span class="sh-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></span><span class="fl">FL. ${n}</span></span><span class="sh-b"><b>${t}</b><small>${sub}</small></span></button>`;
SCREENS.inicio = { title: "RG Elétrico", sub: "Voltec · Soluções Elétricas", draw(v) {
  const s = situacao();
  v.innerHTML = `
  <section class="carimbo one" aria-label="Identificação do imóvel">
    <div class="cb-row">
      <div class="cb-logo"><svg viewBox="222 302 580 560" aria-hidden="true"><path d="M 650,466 L 506,696 Q 471.5,751 438,696 L 296,462 Q 272,423 312,423 L 372,423 Q 385,423 393,437 L 497,616" fill="none" stroke="#022449" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="M 493,519 L 546,424 Q 557,405 579,405 L 705,400" fill="none" stroke="#FDB50B" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/><circle cx="713" cy="397" r="38" fill="#FDB50B"/></svg></div>
      <div class="cb-cell cb-main"><span class="cb-l">Imóvel${RG.demo ? " (demo)" : ""}</span><span class="cb-v big">${esc(RG.cliente)}</span></div>
      <div class="cb-cell cb-code"><span class="cb-l">Código</span><span class="cb-v mono">${esc(RG.id)}</span></div>
    </div>
  </section>
  <button class="em" data-open="emergencia"><span class="em-ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5" stroke-linecap="round"/></svg></span><span class="em-t"><b>Em caso de emergência</b><small>Como desligar a energia da casa</small></span>${ARROW}</button>
  <nav class="sheets" aria-label="Folhas do RG">
    ${sheet("disjuntores", "01", "O que apagou?", "Qual disjuntor desliga", '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>')}
    ${sheet("furar", "02", "Segurança para furar", "Veja onde é seguro", '<circle cx="12" cy="12" r="8"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>')}
    ${sheet("casa3d", "03", "Casa em 3D", "Caminho dos eletrodutos", '<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>')}
    ${sheet("obra", "04", "Raio-X e fotos", "A parede antes do reboco", '<path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13.5" r="3.5"/>')}
    ${sheet("ligar", "05", "Posso ligar isso?", "Capacidade do circuito", '<path d="M9 3v5M15 3v5"/><path d="M6 8h12v3a6 6 0 0 1-12 0z"/><path d="M12 17v4"/>')}
    ${sheet("cuidados", "06", "Cuidados e garantia", "Testes, DR e prazos", '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>')}
  </nav>
  ${homeHelperHTML()}
  <button class="techlink" data-open="tecnica"><span><span class="fl">FL. 08–10</span> Documentação técnica</span>${ARROW}</button>`;
  $$(".sheet, .em, .techlink", v).forEach(b => b.addEventListener("click", e => { e.stopPropagation(); open(b.dataset.open); }));
  const fitDeco = () => { const d = $(".deco", v); if (d) { d.style.display = "flex"; d.style.display = d.clientHeight < 40 ? "none" : "flex"; } };
  requestAnimationFrame(fitDeco); window.addEventListener("resize", fitDeco);
  wireHomeHelper(v);
} };

function unifilarDeco() {
  // Corte da casa em traço fino, com os eletrodutos (tracejado dourado) saindo do quadro
  const drops = [[80, 128, "tb"], [140, 98, "int"], [228, 128, "tb"], [268, 98, "int"], [328, 112, "tm"]];
  let g = `<svg viewBox="0 0 360 156" preserveAspectRatio="xMidYMid meet"><g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">
    <path d="M0 140H360"/>
    <path d="M48 64L198 20L350 64"/><path d="M60 60V140M340 60V140M60 60H340"/>
    <path d="M150 60V140M250 60V140"/>
    <rect x="94" y="98" width="26" height="42"/><rect x="176" y="80" width="42" height="28"/><path d="M197 80V108M176 94H218"/>
    <rect x="280" y="80" width="40" height="28"/><path d="M300 80V108M280 94H320"/>
    <path d="M22 140V44M14 44H30"/><rect x="15" y="70" width="14" height="18"/>
    <rect x="160" y="86" width="14" height="20"/>
  </g>
  <g fill="none" stroke="#FDB50B" stroke-width="1.8" stroke-dasharray="4 3">
    <path d="M22 140V148H167V106"/>
    <path d="M167 86V68M76 68H334"/>
    ${drops.map(([x, y]) => `<path d="M${x} 68V${y}"/>`).join("")}
  </g>
  <g fill="none" stroke="currentColor" stroke-width="1.3">
    ${[105, 205, 300].map(x => `<circle cx="${x}" cy="66" r="5"/><path d="M${x - 3.5} 62.5l7 7M${x + 3.5} 62.5l-7 7"/>`).join("")}
    ${drops.map(([x, y, t]) => t === "int" ? `<rect x="${x - 3}" y="${y}" width="6" height="8"/>` : `<path d="M${x} ${y}l5 9h-10z"/>`).join("")}
  </g>
  <g fill="currentColor" font-family="Montserrat, sans-serif" font-size="9" letter-spacing=".6">
    <text x="22" y="38" text-anchor="middle">PADRÃO</text><text x="167" y="120" text-anchor="middle">QD</text>
  </g></svg>`;
  return g;
}
/* Emergência: passo a passo */
SCREENS.emergencia = { title: "Emergência", sub: "Passo a passo", draw(v, arg) {
  const i = +(arg || 0), N = 3;
  const steps = [
    { h: "Vá até o quadro de luz", p: `O quadro fica <b>${esc(RG.qd.local)}</b>. O medidor fica <b>${esc(RG.medidor)}</b>.`,
      art: `<div class="wz-ic"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8v3M12 8v3M16 8v3M8 15v2M12 15v2"/></svg></div>` },
    { h: "Desligue o disjuntor GERAL", p: `É o <b>maior</b>, ${where("geral")}. Abaixe a alavanca. A casa inteira fica sem energia.`,
      art: panelHTML(["geral"], { onlyTop: true }) },
    { h: "Não toque nos fios", p: `Se alguém levou choque ou há fogo, ligue para os números abaixo. <b>Nunca jogue água</b> em fogo perto de fios ou do quadro.`,
      art: `<div class="bignums"><div><span class="label">SAMU</span><b>192</b></div><div><span class="label">Bombeiros</span><b>193</b></div></div>
        <a class="btn zap wide" href="${zapURL(`Emergência no imóvel ${RG.id}. Preciso de atendimento.`)}" target="_blank" rel="noopener">Chamar a Voltec no WhatsApp</a>` }
  ];
  const s = steps[i];
  v.innerHTML = `<div class="wizard">
    <span class="wz-step">PASSO ${i + 1} DE ${N}</span>
    <div class="wz-body">${i < 2 ? s.art : ""}<h2>${s.h}</h2><p>${s.p}</p>${i === 2 ? s.art : ""}</div>
    <div class="dots">${steps.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("")}</div>
    <div class="row2"><button class="btn" id="w-prev" ${i === 0 ? "disabled" : ""}>${ICON.prev}Anterior</button>
      ${i < N - 1 ? `<button class="btn pri" id="w-next">Próximo passo${ICON.chev}</button>` : `<button class="btn pri" id="w-end">Concluir</button>`}</div></div>`;
  $$("[data-brk]", v).forEach(b => b.disabled = true);
  const go = k => { cur.arg = k; render("emergencia", k); };
  $("#w-prev", v).onclick = () => go(i - 1);
  if ($("#w-next", v)) $("#w-next", v).onclick = () => go(i + 1);
  if ($("#w-end", v)) $("#w-end", v).onclick = () => { try { history.back(); } catch (e) { back(); } };
} };

/* Qual disjuntor desliga */
let modoEscolha = "comodo";
SCREENS.disjuntores = { title: "O que apagou?", draw(v) {
  const list = modoEscolha === "comodo" ? RG.comodos.map(r => ({ k: "r:" + r.id, n: r.nome })) : RG.aparelhos.map((a, i) => ({ k: "a:" + i, n: a.nome }));
  v.innerHTML = `
    <div class="seg" role="tablist"><button role="tab" data-m="comodo" aria-selected="${modoEscolha === "comodo"}">Por cômodo</button><button role="tab" data-m="aparelho" aria-selected="${modoEscolha === "aparelho"}">Por aparelho</button></div>
    ${helperRow("Toque no " + (modoEscolha === "comodo" ? "<b>cômodo</b>" : "<b>aparelho</b>") + " que apagou ou que você quer desligar.")}
    <div class="choices">${list.map(x => `<button class="choice" data-k="${x.k}">${esc(x.n)}</button>`).join("")}</div>
    <button class="btn wide" data-open="quadro">Ver todos os disjuntores</button>`;
  $$("[data-m]", v).forEach(b => b.onclick = () => { modoEscolha = b.dataset.m; render("disjuntores"); });
  $$("[data-k]", v).forEach(b => b.onclick = () => open("resultado", b.dataset.k));
} };
SCREENS.resultado = { title: arg => { const [t, id] = arg.split(":"); return t === "r" ? room(id).nome : RG.aparelhos[+id].nome; }, sub: "Qual disjuntor desliga", draw(v, arg) {
  const [t, id] = arg.split(":");
  const ids = t === "r" ? CALC.cs.filter(c => c.pts.some(p => p.com === id)).map(c => c.id) : [RG.aparelhos[+id].c];
  const nome = t === "r" ? room(id).nome : RG.aparelhos[+id].nome;
  const shared = t === "a" && !/Chuveiro|Ar/.test(CS(ids[0]).tipo);
  const PIN = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`;
  v.innerHTML = `<div class="result">
    <div class="r-head"><span class="label">Para desligar</span><h2 class="r-title">${esc(nome)}</h2>
      <p class="hint">Desligue ${ids.length > 1 ? `estes <b>${ids.length} disjuntores</b>` : "este <b>disjuntor</b>"} no quadro de luz:</p></div>
    <div class="r-list">${ids.map(i => { const c = CS(i); return `<button class="r-row" data-q="${c.id}"><span class="code" style="background:${c.cor}">${c.id}</span><span class="r-txt"><b>${esc(c.nome)}</b><span class="r-pos">${PIN}${where(c.id)}</span></span>${ICON.chev}</button>`; }).join("")}</div>
    ${shared ? `<p class="hint">Atenção: este disjuntor também desliga outras tomadas.</p>` : ""}
    <div class="r-panel"><span class="label">Onde fica no quadro (em amarelo)</span>${panelHTML(ids, { onlyBottom: true })}</div>
  </div>
  <div class="row2 r-again"><button class="btn" id="r-back">${ICON.prev}Escolher outro</button>${ids.length === 1 ? `<button class="btn pri" id="r-des">Desarmou?</button>` : `<button class="btn" data-open="quadro">Ver o quadro</button>`}</div>`;
  $$("[data-brk]", v).forEach(b => b.disabled = true);
  $$("[data-q]", v).forEach(b => b.onclick = () => open("quadro", b.dataset.q));
  $("#r-back", v).onclick = () => { try { history.back(); } catch (e) { back(); } };
  if ($("#r-des", v)) $("#r-des", v).onclick = () => open("desarmou", ids[0]);
} };

/* Quadro com detalhe paginado */
const QORDER = ["geral", "dr", "dps", ...RG.circuitos.map(c => c.id)];
function qInfo(id) {
  if (id === "geral") return { cor: "#B42318", lab: "GERAL", t: "Disjuntor geral", txt: `Desliga <b>a casa inteira</b>. Use em emergência ou antes de qualquer reparo.`, specs: [["Corrente", `${RG.geral.In} A`], ["Cabo", `${RG.geral.cabo} mm²`]] };
  if (id === "dr") return { cor: "#2563EB", lab: "DR", t: "DR · proteção contra choque", txt: `Desliga a energia sozinho quando alguém leva choque. Teste <b>uma vez por mês</b> apertando o botão T.`, specs: [["Sensibilidade", `${RG.dr.idn} mA`], ["Corrente", `${RG.dr.In} A`]] };
  if (id === "dps") return { cor: "#64748B", lab: "DPS", t: "DPS · proteção contra raios", txt: `Protege os aparelhos contra raios e picos de energia. Se a janelinha ficar <b>vermelha</b>, precisa trocar.`, specs: [["Unidades", RG.dps.qtd], ["Classe", "II"]] };
  const c = CS(id);
  return { cor: c.cor, lab: c.id, t: c.nome, txt: `Liga: ${feedsText(c)}.`, specs: [["Disjuntor", `${c.disj} A`], ["Cabo", `${fmtCabo(c.cabo)} mm²`]], c };
}
SCREENS.quadro = { title: "Quadro de luz", sub: "Toque em um disjuntor", draw(v, arg) {
  let id = QORDER.includes(arg) ? arg : "geral", offOn = false, offFor = null;
  v.innerHTML = `${helperRow("Toque num disjuntor do quadro para saber o que ele liga.")}<div id="q-panel"></div><div class="detail" id="q-det"></div>
    ${RG._ovr && RG._ovr.fotoQuadro ? `<button class="btn wide" data-open="fotoquadro">Ver a foto do quadro real</button>` : ""}
    <div class="pager"><button class="btn" id="q-prev">${ICON.prev}Anterior</button><span class="pos" id="q-pos"></span><button class="btn" id="q-next">Próximo${ICON.chev}</button></div>`;
  const draw = () => {
    cur.arg = id;
    if (id !== offFor) offOn = false; offFor = id;
    $("#q-panel", v).innerHTML = panelHTML([id], { off: offOn ? [id] : [] }).replace(' dim"', '"');
    $$("#q-panel [data-brk]", v).forEach(b => b.onclick = () => { id = b.dataset.brk; draw(); });
    const k = qInfo(id), i = QORDER.indexOf(id);
    $("#q-det", v).innerHTML = `<div class="dt-h"><span class="code" style="background:${k.cor}">${k.lab}</span><b>${esc(k.t)}</b></div>
      <div class="dt-where">${where(id).replace(/^./, m => m.toUpperCase())} · ${k.specs.map(([a, b]) => `${a.toLowerCase()} <b>${b}</b>`).join(" · ")}</div>
      <div class="dt-text">${offOn ? `<b>Desligado.</b> Apaga: ${k.c ? feedsText(k.c) : id === "geral" ? "a casa inteira" : id === "dr" ? "todos os circuitos" : "nada"}.` : k.txt}</div>${id === "dps" ? "" : `<button class="btn wide" id="q-off">${offOn ? "Ligar de novo" : "Desligar para ver o que apaga"}</button>`}
      ${k.c ? `<div class="row2"><button class="btn" id="q-3d">Ver na casa 3D</button><a class="btn zap" href="${zapURL(`Olá, Voltec. Preciso de atendimento no imóvel ${RG.id}, circuito ${k.c.id} (${k.c.nome}).`)}" target="_blank" rel="noopener">Pedir ajuda</a></div><button class="btn wide" id="q-des">Desarmou? Veja o que fazer</button>` : ""}`;
    if ($("#q-off", v)) $("#q-off", v).onclick = () => { offOn = !offOn; draw(); };
    if ($("#q-3d", v)) $("#q-3d", v).onclick = () => open("casa3d", "c:" + id);
    if ($("#q-des", v)) $("#q-des", v).onclick = () => open("desarmou", id);
    $("#q-pos", v).textContent = `${i + 1} de ${QORDER.length}`;
    $("#q-prev", v).disabled = i === 0; $("#q-next", v).disabled = i === QORDER.length - 1;
  };
  $("#q-prev", v).onclick = () => { id = QORDER[Math.max(0, QORDER.indexOf(id) - 1)]; draw(); };
  $("#q-next", v).onclick = () => { id = QORDER[Math.min(QORDER.length - 1, QORDER.indexOf(id) + 1)]; draw(); };
  draw();
} };

/* Casa 3D */
SCREENS.casa3d = { title: "Casa em 3D", sub: "Arraste para girar", draw(v, arg) {
  v.innerHTML = `<div id="v3-slot" style="flex:1;min-height:0;display:flex"></div>
    <div class="vchips" role="group" aria-label="Vistas da casa"><button class="vchip" data-view="frente">Frente</button><button class="vchip" data-view="lateral">Lateral</button><button class="vchip" data-view="tras">Trás</button><button class="vchip" data-view="cima">De cima</button>${RG._ovr && RG._ovr.modelo3d ? `<button class="vchip" data-open="casareal">Modelo realista</button>` : ""}</div>
    <div class="ctrl">
      <button class="cbtn" id="z-in"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/></svg>Aproximar</button>
      <button class="cbtn" id="z-out"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M8 11h6"/></svg>Afastar</button>
      <button class="cbtn" id="r-right"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v4h-4"/></svg>Girar</button>
      <button class="cbtn" id="v-reset"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/></svg>Casa toda</button>
    </div>
    <div class="ctrl2">
      <button class="cbtn" id="t-risk" aria-pressed="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>Onde não furar</button>
      <button class="cbtn" data-open="escolher"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 8v3M12 8v3M16 8v3"/></svg>Ver um disjuntor</button>
    </div>`;
  $("#v3-slot", v).appendChild($("#v3"));
  start3D();
  if (!T) return;
  $("#z-in", v).onclick = () => zoom(.62); $("#z-out", v).onclick = () => zoom(1.55);
  $$("[data-view]", v).forEach(b => b.onclick = () => view3D(b.dataset.view));
  $("#r-right", v).onclick = () => rotate(Math.PI / 4);
  $("#v-reset", v).onclick = () => { isolate(null); T.marker.visible = false; flyTo(T.iso.pos.clone(), T.iso.tgt.clone()); };
  const rb = $("#t-risk", v); rb.setAttribute("aria-pressed", T.risk.visible);
  rb.onclick = () => { const on = !T.risk.visible; T.risk.visible = on; rb.setAttribute("aria-pressed", on); if (on) info({ kind: "risk" }); else $("#v-info").hidden = true; };
  if (arg && arg.startsWith("c:")) { isolate(arg.slice(2), true); cur.arg = null; }
  else if (arg && arg.startsWith("f:")) { focusPhoto(RG.fotos[+arg.slice(2)]); cur.arg = null; }
} };
SCREENS.escolher = { title: "Ver um disjuntor", sub: "Casa em 3D", draw(v) {
  v.innerHTML = `<p class="hint">Toque no disjuntor para ver só os fios dele na casa.</p>
    <div class="cgrid">${RG.circuitos.map(c => `<button class="cpick" data-c="${c.id}"><span class="code" style="background:${c.cor}">${c.id}</span>${esc(c.curto)}</button>`).join("")}</div>
    <button class="btn wide" data-c="">Mostrar todos</button>`;
  $$("[data-c]", v).forEach(b => b.onclick = () => { pendingIso = b.dataset.c || "none"; try { history.back(); } catch (e) { back(); } });
} };

/* Fotos */
SCREENS.obra = { title: "Raio-X e fotos", sub: "Antes do reboco", draw(v, arg) {
  let i = +(arg || 0);
  v.innerHTML = `<div class="photo" id="ph"></div>
    <div class="pager"><button class="btn" id="p-prev">${ICON.prev}Anterior</button><span class="pos" id="p-pos"></span><button class="btn" id="p-next">Próxima${ICON.chev}</button></div>`;
  const draw = () => { cur.arg = i; const f = RG.fotos[i];
    $("#ph", v).innerHTML = `<div class="ph-img">${f.idb ? `<img data-idb="${esc(f.idb)}" alt="${esc(f.titulo)}">` : f.src ? `<img src="${esc(f.src)}" alt="${esc(f.titulo)}">` : `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><rect width="400" height="300" fill="var(--sunk)"/><g transform="translate(200 138)"><rect x="-34" y="-24" width="68" height="48" rx="8" fill="none" stroke="var(--muted)" stroke-width="3"/><circle r="12" fill="none" stroke="var(--muted)" stroke-width="3"/><rect x="-14" y="-32" width="20" height="8" rx="2" fill="var(--muted)"/></g><text x="200" y="200" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" font-weight="600" fill="var(--muted)">Foto a ser anexada</text></svg>`}<span class="tag">${esc(f.etapa)}</span></div>
      <div class="ph-b"><b>${esc(f.titulo)}</b><small>${esc(f.data)} · ${esc(room(f.com)?.nome || "")}</small><p>${esc(f.desc)}</p>
      <div class="row2" style="margin-top:6px"><button class="btn" id="p-3d">Ver na casa 3D</button><button class="btn pri" id="p-rx">Raio-X da parede</button></div></div>`;
    hydrateIDB($("#ph", v));
    $("#p-3d", v).onclick = () => open("casa3d", "f:" + i);
    $("#p-rx", v).onclick = () => open("raiox", f.com);
    $("#p-pos", v).textContent = `${i + 1} de ${RG.fotos.length}`;
    $("#p-prev", v).disabled = i === 0; $("#p-next", v).disabled = i === RG.fotos.length - 1; };
  $("#p-prev", v).onclick = () => { i = Math.max(0, i - 1); draw(); };
  $("#p-next", v).onclick = () => { i = Math.min(RG.fotos.length - 1, i + 1); draw(); };
  draw();
} };

/* Cuidados e garantia (abas) */
let cuidAba = "cuidados";
SCREENS.cuidados = { title: "Cuidados e garantia", draw(v) {
  const abas = [["cuidados", "Cuidados"], ["dr", "Testar DR"], ["garantia", "Garantia"]];
  let body = "";
  if (cuidAba === "cuidados") body = `<div class="card"><div class="plist">${RG.testes.map(t => `<div><span>${esc(t.o)}</span><b>${esc(t.q)}</b></div>`).join("")}</div></div>`;
  if (cuidAba === "dr") body = `<div class="card"><p class="hint" style="margin-bottom:12px">O DR desliga a energia quando alguém leva choque. Teste todo mês:</p>
    <ol class="olist"><li><span>Abra o quadro e ache o <b>DR</b>, ao lado do geral.</span></li><li><span>Aperte o botão <b>T</b>. A alavanca deve descer.</span></li><li><span>Suba a alavanca. A energia volta.</span></li><li><span><b>Não desceu?</b> Chame a Voltec.</span></li></ol><button class="btn pri wide" id="dr-ics" style="margin-top:14px">Lembrete mensal no calendário</button><p class="hint" id="dr-msg" style="margin-top:8px"></p></div>`;
  if (cuidAba === "garantia") body = `<div class="warn-box" style="margin-bottom:10px"><b>Antes de mexer, fale com a Voltec.</b> Furar parede, trocar fio, ligar aparelho grande ou abrir o quadro. A garantia cobre só mão de obra e se perde com mau uso ou se outra pessoa mexer.</div><div class="card"><dl class="kv">${[["Prazo", RG.garantia.prazo], ["Cobre", RG.garantia.cobre], ["Não cobre", RG.garantia.naoCobre], ["Como pedir", RG.garantia.acionar], ["Código", RG.id]].map(([k, x]) => `<dt>${k}</dt><dd>${esc(x)}</dd>`).join("")}</dl></div>`;
  v.innerHTML = `<div class="seg" role="tablist">${abas.map(([k, n]) => `<button role="tab" data-a="${k}" aria-selected="${cuidAba === k}">${n}</button>`).join("")}</div>
    <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:flex-start">${body}</div>
    <a class="btn zap wide" href="${zapURL(`Olá, Voltec. Preciso de atendimento no imóvel ${RG.id} (manutenção/garantia).`)}" target="_blank" rel="noopener">Pedir atendimento</a>`;
  $$("[data-a]", v).forEach(b => b.onclick = () => { cuidAba = b.dataset.a; render("cuidados"); });
  if ($("#dr-ics", v)) $("#dr-ics", v).onclick = () => drReminder($("#dr-msg", v));
} };

/* Ajuda: veja mais abaixo */

/* =====================================================================
   NOVAS TELAS DO PROTÓTIPO: acesso por código, Vou furar, Raio-X, Posso ligar isso?,
   Desarmou?, Histórico, Registro de entrega, Transferir, PDF e área da equipe.
   Tudo roda só no navegador. Na versão real, código, banco e área da equipe ficam no servidor.
   ===================================================================== */
const MEM = {};
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); if (v) return JSON.parse(v); } catch (e) {} return k in MEM ? MEM[k] : d; },
  set(k, v) { MEM[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const DISC = `<p class="disc">Documentação da instalação feita pela Voltec. Não substitui laudo nem TRT.</p>`;
const hoje = () => new Date().toLocaleDateString("pt-BR");
function parseBR(s) { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(s || ""); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; }
const addMonths = (d, n) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
const waBtn = msg => `<a class="btn zap wide" href="${zapURL(msg)}" target="_blank" rel="noopener">Falar com a Voltec no WhatsApp</a>`;

/* ---------- Paredes: faixas com fio ---------- */
const TOL = .15, FOLGA = .10;
const SIDES = { N: "Parede da frente", S: "Parede do fundo", W: "Parede da esquerda", E: "Parede da direita" };
function wallInfo(rid, side) {
  const r = room(rid), [x1, y1, x2, y2] = r.r, horiz = side === "N" || side === "S";
  const L = horiz ? x2 - x1 : y2 - y1, line = { N: y1, S: y2, W: x1, E: x2 }[side];
  const U = p => ({ N: p.x - x1, S: x2 - p.x, W: y2 - p.y, E: p.y - y1 }[side]);
  const on = p => horiz ? Math.abs(p.y - line) < TOL && p.x >= x1 - TOL && p.x <= x2 + TOL : Math.abs(p.x - line) < TOL && p.y >= y1 - TOL && p.y <= y2 + TOL;
  const bands = [];
  RG.pontos.filter(p => p.t !== "luz" && on(p)).forEach(p => { const c = circ(p.c), u = U(p);
    bands.push({ u0: Math.max(0, u - FOLGA), u1: Math.min(L, u + FOLGA), z0: Math.max(0, p.z - FOLGA), z1: PE, c: c.id, cor: c.cor, nome: TIPOS[p.t].n, t: p.t, u, z: p.z }); });
  if (on({ x: RG.qd.x, y: RG.qd.y })) { const u = U(RG.qd); bands.push({ u0: Math.max(0, u - .35), u1: Math.min(L, u + .35), z0: 1.0, z1: PE, c: "QD", cor: "#022449", nome: "Quadro de luz", u, z: 1.5, qd: true }); }
  return { r, side, L, bands, n: bands.length };
}
const wallConf = w => LS.get("rg-conf-" + RG.id, {})[w.r.id + ":" + w.side] || null;
function wallChip(w) {
  const cf = wallConf(w);
  if (!cf) return `<span class="status warn"><i></i>Ainda não conferida com a foto</span>`;
  return cf.s === "ok" ? `<span class="status ok"><i></i>Conferida com a foto em ${esc(cf.d)}</span>` : `<span class="status warn"><i></i>Obra diferente do projeto (${esc(cf.d)})</span>`;
}
function wallSVG(w, o = {}) {
  const { L, bands } = w, padL = .5, W = L + padL + .15, H = PE + .6, X = u => padL + u, Y = z => .05 + (PE - z), raio = o.mode === "raiox", frac = o.frac ?? .5, f2 = n => n.toFixed(3);
  let s = `<svg viewBox="0 0 ${f2(W)} ${f2(H)}" xmlns="http://www.w3.org/2000/svg" font-family="Montserrat, sans-serif" role="img" aria-label="${SIDES[w.side]} de ${esc(w.r.nome)}, vista de dentro">
  <defs><pattern id="hch" width=".14" height=".14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2=".14" stroke="#A61B1B" stroke-width=".04"/></pattern>
  <pattern id="tj" width=".5" height=".25" patternUnits="userSpaceOnUse"><rect width=".5" height=".25" fill="#C98A66"/><path d="M0 0H.5M0 .125H.5M.25 0V.125M0 .125V.25" stroke="#8E5B3F" stroke-width=".02" fill="none"/></pattern>
  <clipPath id="cl"><rect id="clr" x="${X(0)}" y="0" width="${f2(L * frac)}" height="${H}"/></clipPath></defs>`;
  s += raio ? `<rect x="${X(0)}" y="${Y(PE)}" width="${f2(L)}" height="${PE}" fill="#EFEBE2" stroke="#B9BCC2" stroke-width=".02"/>`
            : `<rect x="${X(0)}" y="${Y(PE)}" width="${f2(L)}" height="${PE}" style="fill:var(--ok-bg)" stroke="#15703A" stroke-width=".02"/>`;
  if (!raio) {
    s += `<rect x="${X(0)}" y="${Y(PE)}" width="${f2(L)}" height=".2" fill="url(#hch)"/>`;
    bands.forEach(b => { s += `<rect x="${f2(X(b.u0))}" y="${f2(Y(b.z1))}" width="${f2(b.u1 - b.u0)}" height="${f2(b.z1 - b.z0)}" fill="#A61B1B" fill-opacity=".38" stroke="#A61B1B" stroke-width=".015"/><text x="${f2(X(b.u))}" y="${f2(Y(b.z0) + .17)}" text-anchor="middle" font-size=".13" font-weight="700" style="fill:var(--fg)">${esc(b.c)}</text>`; });
  } else {
    s += `<g clip-path="url(#cl)"><rect x="${X(0)}" y="${Y(PE)}" width="${f2(L)}" height="${PE}" fill="url(#tj)"/>`;
    const us = bands.filter(b => !b.qd).map(b => b.u);
    if (us.length) s += `<line x1="${f2(X(Math.min(...us)))}" y1="${Y(PE - .06)}" x2="${f2(X(Math.max(...us)))}" y2="${Y(PE - .06)}" stroke="#5B6575" stroke-width=".05" stroke-linecap="round"/>`;
    bands.forEach(b => { s += `<line x1="${f2(X(b.u))}" y1="${Y(PE - .06)}" x2="${f2(X(b.u))}" y2="${f2(Y(b.z))}" stroke="${b.cor}" stroke-width=".05" stroke-linecap="round"/>` +
      (b.qd ? `<rect x="${f2(X(b.u) - .15)}" y="${f2(Y(1.8))}" width=".3" height=".6" fill="#022449" stroke="#FDB50B" stroke-width=".03"/>` : `<rect x="${f2(X(b.u) - .05)}" y="${f2(Y(b.z) - .05)}" width=".1" height=".1" fill="#fff" stroke="#222" stroke-width=".015"/>`); });
    s += `<rect x="${X(0)}" y="${Y(.1)}" width="${f2(L)}" height=".1" fill="#FDB50B"/>`;
    for (let i = 0; i <= L * 10; i++) s += `<line x1="${f2(X(i / 10))}" y1="${Y(.1)}" x2="${f2(X(i / 10))}" y2="${Y(i % 5 === 0 ? .02 : .06)}" stroke="#222" stroke-width=".008"/>`;
    s += `</g><line id="rxl" x1="${f2(X(L * frac))}" y1="${Y(PE)}" x2="${f2(X(L * frac))}" y2="${Y(0)}" stroke="#022449" stroke-width=".04"/><circle id="rxc" cx="${f2(X(L * frac))}" cy="${f2(Y(PE / 2))}" r=".13" fill="#FDB50B" stroke="#022449" stroke-width=".03"/>`;
  }
  s += `<line x1="${X(-.1)}" y1="${Y(0)}" x2="${f2(X(L) + .1)}" y2="${Y(0)}" style="stroke:var(--fg)" stroke-width=".04"/>`;
  for (let m = 0; m <= Math.floor(L); m++) s += `<line x1="${X(m)}" y1="${Y(0)}" x2="${X(m)}" y2="${f2(Y(0) + .08)}" style="stroke:var(--muted)" stroke-width=".015"/><text x="${X(m)}" y="${f2(Y(0) + .26)}" text-anchor="middle" font-size=".13" style="fill:var(--muted)">${m} m</text>`;
  [0, 1, 2].forEach(m => s += `<text x="${f2(X(0) - .08)}" y="${f2(Y(m) + .04)}" text-anchor="end" font-size=".13" style="fill:var(--muted)">${m} m</text>`);
  if (o.mark) { const c = o.mark.bad ? "#A61B1B" : "#15703A"; s += `<g stroke="${c}" stroke-width=".035"><line x1="${f2(X(o.mark.u) - .12)}" y1="${f2(Y(o.mark.z))}" x2="${f2(X(o.mark.u) + .12)}" y2="${f2(Y(o.mark.z))}"/><line x1="${f2(X(o.mark.u))}" y1="${f2(Y(o.mark.z) - .12)}" x2="${f2(X(o.mark.u))}" y2="${f2(Y(o.mark.z) + .12)}"/></g><circle cx="${f2(X(o.mark.u))}" cy="${f2(Y(o.mark.z))}" r=".08" fill="none" stroke="${c}" stroke-width=".035"/>`; }
  return s + `</svg>`;
}
function pickRoomWall(v, screen, arg, intro, done) {
  const [rid, side] = (arg || "").split(":");
  if (!rid || !room(rid)) {
    v.innerHTML = `<p class="hint">${intro}<br>Escolha o <b>cômodo</b>:</p><div class="choices">${RG.comodos.map(r => `<button class="choice" data-r="${r.id}">${esc(r.nome)}</button>`).join("")}</div>`;
    $$("[data-r]", v).forEach(b => b.onclick = () => open(screen, b.dataset.r)); return;
  }
  if (!SIDES[side]) {
    v.innerHTML = `<p class="hint">Em <b>${esc(room(rid).nome)}</b>. Fique de frente para a parede e escolha:</p><div class="choices">${Object.keys(SIDES).map(s => { const n = wallInfo(rid, s).n; return `<button class="choice" data-s="${s}">${SIDES[s]}<small>${n ? n + (n > 1 ? " trechos com fio" : " trecho com fio") : "nenhum fio pelo projeto"}</small></button>`; }).join("")}</div>
      <p class="hint">As paredes são as da planta. "Frente" é o lado da rua.</p>`;
    $$("[data-s]", v).forEach(b => b.onclick = () => open(screen, rid + ":" + b.dataset.s)); return;
  }
  done(wallInfo(rid, side));
}
const wallTitle = def => arg => arg && room(arg.split(":")[0]) ? room(arg.split(":")[0]).nome : def;

/* ---------- Ajudante Voltec (bonequinho) ---------- */
/* A imagem fica em app/img/mascote.png. Se o arquivo não existir, aparece um desenho provisório. */
const MASCOTE_SRC = "../../app/img/mascote.png";
const MASCOTE_FALLBACK = `<svg viewBox="0 0 100 100" role="img" aria-label="Ajudante da Voltec"><rect width="100" height="100" fill="#EEF1F5"/><path d="M14 100c0-24 15-34 36-34s36 10 36 34z" fill="#0A2B4E"/><path d="M42 68l8 9 8-9" fill="#fff" fill-opacity=".9"/><circle cx="50" cy="48" r="20" fill="#F2B98E"/><path d="M27 44c0-17 10-26 23-26s23 9 23 26z" fill="#fff" stroke="#9AA3B2" stroke-width="2"/><rect x="22" y="42" width="56" height="7" rx="3.5" fill="#fff" stroke="#9AA3B2" stroke-width="2"/><path d="M44 28l6 9 9-13" stroke="#022449" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="43" cy="55" r="2.2" fill="#3A2A1E"/><circle cx="57" cy="55" r="2.2" fill="#3A2A1E"/><path d="M42 62q8 7 16 0" stroke="#7A3E1E" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`;
function mascotFallback(img) { const t = document.createElement("template"); t.innerHTML = MASCOTE_FALLBACK; img.replaceWith(t.content.firstChild); }
const mascot = (kind = "head", size = 54) => `<span class="mascot ${kind}" style="--s:${size}px"><img src="${MASCOTE_SRC}" alt="Ajudante da Voltec" onerror="mascotFallback(this)"></span>`;
const helperRow = (text, id) => `<div class="hrow">${mascot("head", 56)}<p class="hbub2"${id ? ` id="${id}" role="status"` : ""}>${text}</p></div>`;

const HELP_TIPS = [
  "Teste o DR todo mês. Aperte o botão T e a alavanca deve descer.",
  "Antes de furar a parede, veja as áreas vermelhas em \"Segurança para furar\".",
  "Chuveiro e ar-condicionado têm circuito próprio. Fale com a Voltec antes de ligar outro aparelho grande.",
  "Cheiro de queimado ou faísca? Desligue o disjuntor geral e chame a Voltec.",
  "Salve o WhatsApp da Voltec. Qualquer dúvida, é só chamar."
];
const homeHelperHTML = () => `<section class="hhelp" aria-label="Ajudante da Voltec"><button class="mascot-btn" id="hh-m" aria-label="Toque para ouvir uma dica">${mascot("body", 190)}</button><div class="hbub" id="hh-b"></div></section>`;
function wireHomeHelper(v) {
  const box = $(".hhelp", v); if (!box) return;
  let tip = -1;
  const bind = () => {
    $$("[data-go]", box).forEach(b => b.onclick = () => open(b.dataset.go));
    $$("[data-act]", box).forEach(b => b.onclick = () => b.dataset.act === "next" ? showTip() : ask());
  };
  const ask = () => {
    tip = -1;
    $("#hh-b", box).innerHTML = `<b>Oi! Em que posso ajudar?</b><div class="hchips"><button data-go="disjuntores">Algo apagou</button><button data-go="furar">Vou furar a parede</button><button data-go="ligar">Vou ligar um aparelho</button></div>`;
    bind();
  };
  const showTip = () => {
    tip = (tip + 1) % HELP_TIPS.length;
    $("#hh-b", box).innerHTML = `<b>Dica ${tip + 1} de ${HELP_TIPS.length}</b><p>${HELP_TIPS[tip]}</p><div class="hchips two"><button data-act="next">Outra dica</button><button data-act="ask">Voltar</button></div>`;
    bind();
  };
  $("#hh-m", box).onclick = () => { box.classList.remove("wave"); void box.offsetWidth; box.classList.add("wave"); showTip(); };
  ask();
}

/* ---------- Segurança para furar (mapa da parede) ---------- */
const SHIELD = `<svg width="68" height="68" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M32 4 8 12v18c0 15 10 26 24 30 14-4 24-15 24-30V12z" fill="#FDB50B" stroke="#022449" stroke-width="3" stroke-linejoin="round"/><path d="M21 32l8 8 15-17" stroke="#022449" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_OK = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2EA860"/><path d="M6.5 12.5l4 4 7-8" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const IC_BAD = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#D32F2F"/><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;
const IC_INF = `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1F6FD1"/><path d="M12 10.5v6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="7.2" r="1.6" fill="#fff"/></svg>`;

function wallZones(w) {
  const zs = [];
  w.bands.slice().sort((a, b) => a.u0 - b.u0).forEach(b => {
    const z = zs[zs.length - 1];
    if (z && b.u0 <= z.u1 + .02) { z.u1 = Math.max(z.u1, b.u1); z.z0 = Math.min(z.z0, b.z0); z.items.push(b); }
    else zs.push({ u0: b.u0, u1: b.u1, z0: b.z0, items: [b] });
  });
  return zs;
}
function wallDevice(b, X, Y) {
  const x = X(b.u), y = Y(b.z), f = n => n.toFixed(3);
  if (b.qd) return `<rect x="${f(x - .17)}" y="${f(Y(1.78))}" width=".34" height=".56" rx=".02" fill="#B9BEC6" stroke="#6B7380" stroke-width=".02"/><rect x="${f(x - .13)}" y="${f(Y(1.7))}" width=".26" height=".4" rx=".015" fill="#CDD2D9" stroke="#8D949E" stroke-width=".012"/><rect x="${f(x + .08)}" y="${f(Y(1.5))}" width=".03" height=".08" rx=".01" fill="#5E6672"/>`;
  if (b.t === "int") return `<rect x="${f(x - .045)}" y="${f(y - .045)}" width=".09" height=".09" rx=".012" fill="#fff" stroke="#B9B5AB" stroke-width=".012"/><rect x="${f(x - .02)}" y="${f(y - .03)}" width=".04" height=".06" rx=".01" fill="#E8E5DE" stroke="#B9B5AB" stroke-width=".008"/>`;
  if (b.t === "arand") return `<circle cx="${f(x)}" cy="${f(y)}" r=".09" fill="#FDB50B" fill-opacity=".35"/><rect x="${f(x - .035)}" y="${f(y - .07)}" width=".07" height=".14" rx=".02" fill="#8E959E" stroke="#5E6672" stroke-width=".01"/>`;
  if (b.t === "ac") return `<rect x="${f(x - .42)}" y="${f(y - .14)}" width=".84" height=".27" rx=".04" fill="#F7F8FA" stroke="#B3B9C2" stroke-width=".015"/><path d="M${f(x - .36)} ${f(y + .05)}H${f(x + .36)}" stroke="#C3C8CF" stroke-width=".02"/>`;
  if (b.t === "ch") return `<circle cx="${f(x)}" cy="${f(y)}" r=".085" fill="#E6E8EC" stroke="#8E959E" stroke-width=".015"/>`;
  return `<rect x="${f(x - .045)}" y="${f(y - .045)}" width=".09" height=".09" rx=".012" fill="#fff" stroke="#B9B5AB" stroke-width=".012"/><circle cx="${f(x - .016)}" cy="${f(y)}" r=".008" fill="#555"/><circle cx="${f(x + .016)}" cy="${f(y)}" r=".008" fill="#555"/>`;
}
function wallMap(w, o = {}) {
  const L = w.L, H = PE, zones = wallZones(w), mini = !!o.mini, fl = .32;
  const pL = mini ? .06 : .8, pR = mini ? .06 : .12, pT = .1, pB = mini ? .06 : .72, T = pT + H + fl + pB;
  const X = u => pL + u, Y = z => pT + H - z, f = n => (+n).toFixed(3);
  const vb = o.crop ? `${f(X(o.crop[0]))} 0 ${f(o.crop[1] - o.crop[0])} ${f(T)}` : `0 0 ${f(pL + L + pR)} ${f(T)}`;
  let s = `<svg class="wmap" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" font-family="Montserrat, sans-serif" role="img" aria-label="${SIDES[w.side]} de ${esc(w.r.nome)}, vista de dentro">
  <defs>
    <pattern id="hR" width=".16" height=".16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2=".16" stroke="#D32F2F" stroke-width=".05"/></pattern>
    <linearGradient id="wW" x1="0" x2="1"><stop offset="0" stop-color="#F6F4EF"/><stop offset=".6" stop-color="#ECE9E2"/><stop offset="1" stop-color="#E0DDD5"/></linearGradient>
    <linearGradient id="wF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CDBA9C"/><stop offset="1" stop-color="#A89478"/></linearGradient>
    <linearGradient id="wP" x1="0" x2="1"><stop offset="0" stop-color="#B9BFC8"/><stop offset=".5" stop-color="#E4E7EB"/><stop offset="1" stop-color="#A5ACB6"/></linearGradient>
  </defs>
  <rect x="${f(X(0) - .06)}" y="0" width="${f(L + .12)}" height="${f(pT)}" fill="#DDDAD3"/>
  <rect x="${f(X(0))}" y="${f(Y(H))}" width="${f(L)}" height="${H}" fill="url(#wW)" stroke="#CFCBC2" stroke-width=".015"/>
  <rect x="${f(X(0))}" y="${f(Y(0))}" width="${f(L)}" height="${fl}" fill="url(#wF)"/><path d="M${f(X(0))} ${f(Y(0) + .16)}H${f(X(L))}" stroke="#8E7B5F" stroke-opacity=".5" stroke-width=".012"/>
  <rect x="${f(X(0))}" y="${f(Y(.1))}" width="${f(L)}" height=".1" fill="#FFFFFF" stroke="#D5D1C8" stroke-width=".012"/>`;
  /* áreas verdes */
  const G = (u0, u1, z0, z1, i) => `<rect data-green="${i}" x="${f(X(u0))}" y="${f(Y(z1))}" width="${f(u1 - u0)}" height="${f(z1 - z0)}" fill="#2EA860" fill-opacity=".32" stroke="#2EA860" stroke-width=".02"/>`;
  const gaps = []; let cur = 0;
  zones.forEach(z => { if (z.u0 > cur + .01) gaps.push([cur, z.u0]); cur = z.u1; });
  if (L > cur + .01) gaps.push([cur, L]);
  gaps.forEach(g => s += G(g[0], g[1], .1, H - .2, "g"));
  zones.forEach(z => { if (z.z0 > .3) s += G(z.u0, z.u1, .1, z.z0, "g"); });
  s += `<rect x="${f(X(0))}" y="${f(Y(H))}" width="${f(L)}" height=".2" fill="url(#hR)" fill-opacity=".6"/>`;
  /* áreas vermelhas */
  zones.forEach((z, i) => {
    const top = Y(H), h = H - z.z0, mid = (z.u0 + z.u1) / 2;
    s += `<g class="zone" data-zone="${i}" tabindex="0" role="button" aria-label="Área vermelha ${i + 1}. Toque para ver os detalhes."><rect x="${f(X(z.u0))}" y="${f(top)}" width="${f(z.u1 - z.u0)}" height="${f(h)}" fill="#D32F2F" fill-opacity=".16"/><rect x="${f(X(z.u0))}" y="${f(top)}" width="${f(z.u1 - z.u0)}" height="${f(h)}" fill="url(#hR)" stroke="#D32F2F" stroke-width=".03"/>`;
    z.items.forEach(b => { if (!b.qd) s += `<rect x="${f(X(b.u) - .017)}" y="${f(top)}" width=".034" height="${f(Y(b.z) - top)}" fill="url(#wP)" stroke="#6B7380" stroke-width=".006"/>`; });
    z.items.forEach(b => s += wallDevice(b, X, Y));
    if (!mini) {
      const bz = Math.min(H - .45, Math.max(z.z0 + .4, 1.6)), codes = [...new Set(z.items.map(b => b.c))].join(" ");
      s += `<circle cx="${f(X(mid))}" cy="${f(Y(bz))}" r=".19" fill="#fff" stroke="#D32F2F" stroke-width=".05"/><path d="M${f(X(mid) - .08)} ${f(Y(bz) - .08)}l.16 .16M${f(X(mid) + .08)} ${f(Y(bz) - .08)}l-.16 .16" stroke="#D32F2F" stroke-width=".05" stroke-linecap="round"/>
        <rect x="${f(X(mid) - .26)}" y="${f(Y(bz) + .24)}" width=".52" height=".19" rx=".09" fill="#D32F2F"/><text x="${f(X(mid))}" y="${f(Y(bz) + .375)}" text-anchor="middle" font-size=".135" font-weight="700" fill="#fff">${esc(codes.length > 7 ? codes.slice(0, 7) : codes)}</text>`;
    }
    s += `</g>`;
  });
  /* selos verdes */
  if (!mini) gaps.forEach(g => { if (g[1] - g[0] >= .45) { const cx = X((g[0] + g[1]) / 2), cy = Y(H * .55); s += `<circle cx="${f(cx)}" cy="${f(cy)}" r=".19" fill="#fff" stroke="#2EA860" stroke-width=".05"/><path d="M${f(cx - .09)} ${f(cy)}l.065 .07 .115 -.15" stroke="#2EA860" stroke-width=".055" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`; } });
  /* medidas */
  if (!mini) {
    const ax = .4, ay = Y(0) + fl + .36;
    const pill = (cx, cy, t) => `<rect x="${f(cx - .37)}" y="${f(cy - .14)}" width=".74" height=".28" rx=".08" fill="#022449"/><text x="${f(cx)}" y="${f(cy + .06)}" text-anchor="middle" font-size=".19" font-weight="700" fill="#fff">${t}</text>`;
    s += `<g stroke="#022449" stroke-width=".035" fill="#022449"><path d="M${ax} ${f(Y(H) + .02)}V${f(Y(0))}" fill="none"/><path d="M${ax} ${f(Y(H))}l-.07 .14h.14zM${ax} ${f(Y(0))}l-.07 -.14h.14z" stroke="none"/><path d="M${f(X(0))} ${f(ay)}H${f(X(L))}" fill="none"/><path d="M${f(X(0))} ${f(ay)}l.14 -.07v.14zM${f(X(L))} ${f(ay)}l-.14 -.07v.14z" stroke="none"/></g>`;
    s += pill(ax, Y(H / 2), fmt(H, 2) + " m") + pill(X(L / 2), ay, fmt(L, 2) + " m");
  }
  return s + `</svg>`;
}

function furarRooms(v) {
  v.innerHTML = `<div class="fintro">${SHIELD}<h2>Segurança para furar</h2><p>Veja onde você pode furar com segurança na sua parede.</p></div>
    <div class="legrows"><p>${IC_OK}<span><b>Áreas verdes:</b> pode furar</span></p><p>${IC_BAD}<span><b>Áreas vermelhas:</b> não fure</span></p><p>${IC_INF}<span><b>Sempre confira</b> antes de furar</span></p></div>
    ${helperRow("Toque no cômodo onde você quer furar.")}
    <div class="choices">${RG.comodos.map(r => `<button class="choice" data-r="${r.id}">${esc(r.nome)}</button>`).join("")}</div>`;
  $$("[data-r]", v).forEach(b => b.onclick = () => open("furar", b.dataset.r));
}
function furarWalls(v, rid) {
  v.innerHTML = `<p class="hint">Em <b>${esc(room(rid).nome)}</b>. Fique de frente para a parede e escolha:</p>
    <div class="wgrid">${Object.keys(SIDES).map(s => { const w = wallInfo(rid, s), n = wallZones(w).length;
      return `<button class="wcard" data-s="${s}"><span class="wthumb">${wallMap(w, { mini: true })}</span><b>${SIDES[s]}</b><small>${n ? n + (n > 1 ? " áreas vermelhas" : " área vermelha") : "nenhum fio pelo projeto"}</small></button>`; }).join("")}</div>
    <p class="hint">As paredes são as da planta. "Frente" é o lado da rua.</p>`;
  $$("[data-s]", v).forEach(b => b.onclick = () => open("furar", rid + ":" + b.dataset.s));
}
function furarRoom(v, rid) {
  const r = room(rid), Wx = r.r[2] - r.r[0], Dy = r.r[3] - r.r[1], ab = r.aberto || "";
  const infos = ["N", "S", "W", "E"].filter(s => !ab.includes(s)).map(s => { const w = wallInfo(rid, s); return { side: s, w, zs: wallZones(w) }; });
  const nz = infos.reduce((a, i) => a + i.zs.length, 0);
  const idle = `<div class="verdict idle">${IC_INF}<div><b>Toque na parede onde você quer furar.</b><p>Eu mostro se pode e a que distância ficam os fios.</p></div></div>`;
  v.innerHTML = `<div class="r-head"><span class="label">${esc(r.nome)}</span><p class="hint" style="margin:2px 0 0">${fmt(Wx, 2)} m × ${fmt(Dy, 2)} m · pé-direito ${fmt(PE, 2)} m</p></div>
    <div class="w3" id="w3" style="aspect-ratio:1 / 1.1"></div>
    <div class="w3tools"><button class="chip on" data-mode="cima">Visão geral</button><button class="chip" data-mode="dentro">Dentro da sala</button><button class="chip" id="w3-xray" aria-pressed="false">Ver os fios</button></div>
    <div class="w3tools"><button class="chip" id="w3-l">◀ Girar</button><button class="chip" id="w3-r">Girar ▶</button><button class="chip" id="w3-in">Aproximar</button></div>
    <p class="hint" id="w3hint" style="margin:0">Arraste para girar a sala e ver tudo de uma vez. Toque na parede onde você quer furar.</p>
    <div id="fverd">${idle}</div>
    <div class="legline"><span><i style="background:#2EA860"></i>Verde: pode furar</span><span><i style="background:#D32F2F"></i>Vermelho: não fure</span></div>
    ${nz ? `<div class="card zlist"><b>Onde passam os fios</b>${infos.filter(i => i.zs.length).map(i => `<span class="zwall">${SIDES[i.side]}</span>${i.zs.map((z, k) => `<button class="zrow" data-s="${i.side}" data-zi="${k}"><span class="zi">${IC_BAD}</span><span>${esc(wallZoneText(z))}</span>${ICON.chev}</button>`).join("")}`).join("")}</div>` : `<div class="infobox">${IC_OK}<span>Nenhum fio nas paredes deste cômodo pelo projeto.</span></div>`}
    <div class="infobox">${IC_INF}<span>Medida aproximada, com folga de ${FOLGA * 100} cm. Mostra só a parte elétrica. Água, esgoto e gás não aparecem. Em caso de dúvida, consulte a Voltec.</span></div>
    <details class="card fdet"><summary>Medir um ponto da parede</summary><div class="chk" style="margin-top:10px"><label style="grid-column:1/-1">Parede<select class="fld" id="in-s">${infos.map(i => `<option value="${i.side}">${SIDES[i.side]}</option>`).join("")}</select></label><label>Distância do canto esquerdo (cm)<input class="fld" id="in-u" type="number" inputmode="numeric" min="0"></label><label>Altura do chão (cm)<input class="fld" id="in-z" type="number" inputmode="numeric" min="0" max="280"></label><button class="btn pri" id="in-go">Conferir este ponto</button></div></details>
    <button class="btn wide" id="f-back">Voltar</button>
    ${waBtn(`Olá, Voltec. Vou furar uma parede em ${r.nome} no imóvel ${RG.id}. Podem me ajudar?`)}${DISC}`;
  const sc = room3D($("#w3", v), rid);
  if (!sc) { furarWalls(v, rid); return; }
  const verd = (side, u, z) => { $("#fverd", v).innerHTML = wallVerdictHTML(wallInfo(rid, side), u, z); };
  sc.onPick = verd;
  $$("[data-mode]", v).forEach(b => b.onclick = () => { sc.setMode(b.dataset.mode); $$("[data-mode]", v).forEach(x => x.classList.toggle("on", x === b)); $("#w3hint", v).textContent = b.dataset.mode === "cima" ? "Arraste para girar a sala e ver tudo de uma vez. Toque na parede onde você quer furar." : "Arraste para olhar em volta, de dentro da sala. Toque na parede onde você quer furar."; });
  $("#w3-xray", v).onclick = e => { const on = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", on); e.currentTarget.classList.toggle("on", on); sc.setXray(on); };
  $("#w3-l", v).onclick = () => sc.turn(1); $("#w3-r", v).onclick = () => sc.turn(-1); $("#w3-in", v).onclick = () => sc.zoom(.75);
  $$("[data-zi]", v).forEach(b => b.onclick = () => {
    const i = infos.find(x => x.side === b.dataset.s), z = i.zs[+b.dataset.zi], u = (z.u0 + z.u1) / 2, h = Math.max(z.z0 + .4, 1.55);
    sc.focus(i.side, u, h); sc.setMarker(i.side, u, h); verd(i.side, u, h); $("#w3", v).scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("#f-back", v).onclick = () => { try { history.back(); } catch (e) { back(); } };
  $("#in-go", v).onclick = () => {
    const side = $("#in-s", v).value, u = parseFloat($("#in-u", v).value) / 100, z = parseFloat($("#in-z", v).value) / 100;
    if (isNaN(u) || isNaN(z)) { $("#fverd", v).innerHTML = `<div class="verdict idle">${IC_INF}<div><b>Preencha as duas medidas.</b></div></div>`; return; }
    sc.focus(side, u, z); sc.setMarker(side, u, z); verd(side, u, z); $("#fverd", v).scrollIntoView({ behavior: "smooth", block: "center" });
  };
}
/* parede em desenho simples (usada só se o aparelho não mostrar 3D) */
function furarMap(v, w) {
  const cf = wallConf(w), dev = cf && cf.s === "dev", rid = w.r.id, zs = wallZones(w);
  v.innerHTML = `<div class="r-head"><span class="label">${SIDES[w.side]} · vista de dentro</span>${wallChip(w)}</div>
    ${dev ? `<div class="bad-box"><b>Esta parede foi feita diferente do projeto.</b> Não fure. Fale com a Voltec antes.</div>` : ""}
    <div class="fmap" id="fmap">${wallMap(w)}</div>
    <div id="fverd">${helperRow(zs.length ? "Toque numa área vermelha para ver o que tem dentro da parede." : "Nenhum fio pelo projeto nesta parede.")}</div>
    <div class="legline"><span><i style="background:#2EA860"></i>Verde: pode furar</span><span><i style="background:#D32F2F"></i>Vermelho: não fure</span></div>
    <div class="infobox">${IC_INF}<span>Medida aproximada, com folga de ${FOLGA * 100} cm. Mostra só a parte elétrica. Água, esgoto e gás não aparecem. Em caso de dúvida, consulte a Voltec.</span></div>
    ${dev ? "" : `<details class="card fdet"><summary>Medir um ponto da parede</summary><div class="chk" style="margin-top:10px"><label>Distância do canto esquerdo (cm)<input class="fld" id="in-u" type="number" inputmode="numeric" min="0"></label><label>Altura do chão (cm)<input class="fld" id="in-z" type="number" inputmode="numeric" min="0" max="280"></label><button class="btn pri" id="in-go">Conferir este ponto</button></div></details>`}
    <button class="btn wide" id="f-back">Voltar</button>${waBtn(`Olá, Voltec. Vou furar a ${SIDES[w.side].toLowerCase()} de ${w.r.nome} no imóvel ${RG.id}. Podem me ajudar?`)}${DISC}`;
  $$("[data-zone]", v).forEach(g => g.onclick = () => open("furar", `${rid}:${w.side}:z${g.dataset.zone}`));
  $$("[data-green]", v).forEach(g => g.onclick = () => { $("#fverd", v).innerHTML = helperRow("Área verde: sem interferência identificada pelo projeto. Confira com detector antes de furar."); });
  $("#f-back", v).onclick = () => { try { history.back(); } catch (e) { back(); } };
  const go = $("#in-go", v);
  if (go) go.onclick = () => { const u = parseFloat($("#in-u", v).value) / 100, z = parseFloat($("#in-z", v).value) / 100; if (isNaN(u) || isNaN(z)) return; $("#fverd", v).innerHTML = wallVerdictHTML(w, u, z); };
}
function furarZoom(v, w, i) {
  const z = wallZones(w)[i];
  if (!z) { render("furar", w.r.id + ":" + w.side); return; }
  v.innerHTML = `<div class="fmap fzoom">${wallMap(w, { crop: [Math.max(0, z.u0 - .75), Math.min(w.L, z.u1 + .75)] })}<span class="fbadge">${IC_BAD}Não furar</span></div>
    <div class="infobox bad">${IC_INF}<span><b>Existe um eletroduto nesta região.</b> Não fure dentro da área vermelha.</span></div>
    <div class="card"><dl class="kv">${z.items.map(b => `<dt>${esc(b.c === "QD" ? "Quadro" : "Circuito " + b.c)}</dt><dd>${esc(b.nome)} · a ${fmt(b.u * 100)} cm do canto esquerdo${b.qd ? "" : ", caixa a " + fmt(b.z * 100) + " cm do chão"}</dd>`).join("")}</dl></div>
    <button class="btn wide" id="fz-close">Fechar zoom</button>${DISC}`;
  $("#fz-close", v).onclick = () => { try { history.back(); } catch (e) { back(); } };
}
SCREENS.furar = { title: arg => { const [rid, , zq] = (arg || "").split(":"); return !rid || !room(rid) ? "Segurança para furar" : zq ? "Detalhes da parede" : room(rid).nome; }, sub: "Veja onde é seguro", scroll: true, draw(v, arg) {
  const [rid, side, zq] = (arg || "").split(":");
  if (!rid || !room(rid)) return furarRooms(v);
  if (!SIDES[side]) return w3Ok() ? furarRoom(v, rid) : furarWalls(v, rid);
  const w = wallInfo(rid, side);
  if (zq && zq[0] === "z") return furarZoom(v, w, +zq.slice(1));
  return furarMap(v, w);
} };

/* ---------- Ajuda, dicas e perguntas ---------- */
const TELHREF = () => "tel:+" + RG.whatsapp;
SCREENS.ajuda = { title: "Ajuda", draw(v) {
  const row = (to, t, s, ic) => `<button class="mrow" data-open="${to}"><span class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg></span><span class="t"><b>${t}</b><small>${s}</small></span>${ICON.chev}</button>`;
  v.innerHTML = `<div class="help-hero">${mascot("body", 165).replace("mascot body", "mascot body pop")}<div><h2>Dúvidas?</h2><p>Aqui você encontra o que precisa para usar a sua instalação elétrica com segurança.</p></div></div>
    <div class="menu">
      ${row("dicas", "Dicas de segurança", "O que fazer e o que evitar", '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>')}
      ${row("faq", "Perguntas frequentes", "Respostas rápidas", '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.5"/>')}
      ${row("transferir", "Casa vendida?", "O RG fica com o imóvel", '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>')}
    </div>
    <div class="card contactcard"><span class="label">Fale com a Voltec</span><div class="bigtxt num">${esc(zapNum())}</div>
      <a class="btn zap wide" href="${zapURL(`Olá, Voltec. Preciso de atendimento no imóvel ${RG.id}.`)}" target="_blank" rel="noopener">Abrir conversa no WhatsApp</a>
      <a class="btn wide" href="${TELHREF()}">Ligar agora</a></div>
    <div class="bignums"><div><span class="label">SAMU</span><b>192</b></div><div><span class="label">Bombeiros</span><b>193</b></div></div>
    <button class="btn wide" data-print="1">PDF para imprimir</button>
    <p class="hint" style="text-align:center">Código do imóvel <b>${esc(RG.id)}</b>. Informe ao pedir atendimento.<br>Executado por <b>${esc(RG.responsavel)}</b></p>`;
} };
SCREENS.dicas = { title: "Dicas de segurança", sub: "Ajuda", scroll: true, draw(v) {
  const tips = [["Antes de furar, veja a parede", "Abra \"Segurança para furar\" e confira as áreas vermelhas. Use também um detector de fios."], ["Teste o DR todo mês", "Aperte o botão T. A alavanca deve descer. Se não descer, chame a Voltec."], ["Não encha a tomada", "Evite benjamim e extensão com aparelho grande. Chuveiro, ar-condicionado e forno têm circuito próprio."], ["Cheiro de queimado ou faísca", "Desligue o disjuntor geral e chame a Voltec. Não jogue água."], ["Mão molhada", "Nunca mexa em tomada, interruptor ou quadro com a mão molhada."], ["Antes de mexer, fale com a Voltec", "A garantia cobre só a mão de obra e se perde se outra pessoa mexer na instalação."]];
  v.innerHTML = tips.map(([t, d]) => `<div class="card tip"><span>${IC_OK}</span><div><b>${t}</b><p class="hint">${d}</p></div></div>`).join("") + waBtn(`Olá, Voltec. Tenho uma dúvida sobre segurança no imóvel ${RG.id}.`) + DISC;
} };
SCREENS.faq = { title: "Perguntas frequentes", sub: "Ajuda", scroll: true, draw(v) {
  const q = [["O disjuntor desarmou. O que faço?", "Abra \"O que apagou?\", escolha o cômodo ou o aparelho e toque em \"Desarmou?\". Se desarmar de novo, chame a Voltec."],
    ["O que é o DR?", "É a proteção contra choque. Ele desliga a energia sozinho quando alguém leva um choque. Teste uma vez por mês no botão T."],
    ["Posso ligar um aparelho novo?", "Veja em \"Posso ligar isso?\". Aparelho grande, como chuveiro e ar-condicionado, precisa de circuito próprio. Fale com a Voltec antes."],
    ["As medidas da parede são exatas?", `Não. São aproximadas, com folga de ${FOLGA * 100} cm. Mostram só a parte elétrica. Use sempre um detector de fios.`],
    ["O que a garantia cobre?", "Só a mão de obra, por 6 meses. Se perde com mau uso ou se outra pessoa mexer na instalação."],
    ["O que é o RG Elétrico?", "É o registro da sua instalação elétrica: circuitos, caminho dos eletrodutos, fotos da obra e cuidados. Documentação feita pela Voltec."]];
  v.innerHTML = q.map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`).join("") + DISC;
} };

/* ---------- Vistas da casa em 3D ---------- */
function view3D(n) {
  if (!T) return;
  isolate(null); T.marker.visible = false;
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cy = (BOUNDS.y0 + BOUNDS.y1) / 2, d = Math.max(BOUNDS.x1 - BOUNDS.x0, BOUNDS.y1 - BOUNDS.y0) * 1.05;
  const pos = { frente: P3(cx, BOUNDS.y0 - d * .85, d * .6), tras: P3(cx, BOUNDS.y1 + d * .85, d * .6), lateral: P3(BOUNDS.x1 + d * .85, cy, d * .6), cima: P3(cx + .01, cy + .01, d * 1.2) }[n];
  flyTo(pos, P3(cx, cy, 1));
}

SCREENS.raiox = { title: wallTitle("Raio-X da parede"), sub: "Antes do reboco", scroll: true, draw(v, arg) {
  pickRoomWall(v, "raiox", arg, "Veja a parede como ela era antes do reboco.", w => {
    v.innerHTML = `<div class="r-head"><span class="label">${SIDES[w.side]} · vista de dentro</span>${wallChip(w)}</div>
      <div class="svgbox wallbox">${wallSVG(w, { mode: "raiox", frac: .5 })}</div>
      <div class="rx-lab"><span>◀ Antes do reboco</span><span>Hoje ▶</span></div>
      <input class="rx-range" type="range" min="0" max="100" value="50" aria-label="Arraste para comparar a parede antes do reboco e hoje">
      <p class="hint">Ilustração feita pelo projeto. A foto real da parede, com a trena, entra aqui quando a equipe anexar.</p>
      <button class="btn wide" id="rx-f">Ver onde não furar nesta parede</button>${DISC}`;
    const rng = $(".rx-range", v);
    rng.oninput = () => { const f = rng.value / 100, x = .5 + w.L * f; $("#clr", v).setAttribute("width", w.L * f); $("#rxl", v).setAttribute("x1", x); $("#rxl", v).setAttribute("x2", x); $("#rxc", v).setAttribute("cx", x); };
    $("#rx-f", v).onclick = () => open("furar", w.r.id + ":" + w.side);
  });
} };

/* ---------- Posso ligar isso? ---------- */
const APARELHOS = [
  { n: "Geladeira", w: "150 a 400 W" }, { n: "Micro-ondas", w: "1.200 a 1.500 W" }, { n: "Televisão", w: "80 a 250 W" }, { n: "Ventilador", w: "60 a 200 W" },
  { n: "Computador", w: "100 a 400 W" }, { n: "Máquina de lavar roupa", w: "500 a 1.000 W" }, { n: "Ferro de passar", w: "1.000 a 1.500 W" }, { n: "Air fryer", w: "1.200 a 1.800 W" },
  { n: "Chuveiro elétrico", g: 1 }, { n: "Ar-condicionado", g: 1 }, { n: "Forno elétrico", g: 1 }, { n: "Bomba d'água", g: 1 }, { n: "Aquecedor ou boiler", g: 1 }, { n: "Carregador de carro elétrico", g: 1 }
];
SCREENS.ligar = { title: arg => arg && arg.startsWith("a:") ? APARELHOS[+arg.split(":")[1]].n : "Posso ligar isso?", sub: "Capacidade do circuito", scroll: true, draw(v, arg) {
  const [, i, rid] = (arg || "").split(":"), ap = APARELHOS[+i];
  if (!ap) {
    v.innerHTML = `${helperRow("Toque no aparelho que você quer ligar.")}<div class="choices">${APARELHOS.map((a, k) => `<button class="choice" data-a="${k}">${esc(a.n)}${a.g ? "<small>Fale com a Voltec antes</small>" : ""}</button>`).join("")}</div>`;
    $$("[data-a]", v).forEach(b => b.onclick = () => open("ligar", "a:" + b.dataset.a)); return;
  }
  if (ap.g) {
    v.innerHTML = `<div class="bad-box"><b>${esc(ap.n)} usa muita energia.</b> Precisa de circuito e cabo próprios, dimensionados para ele. Ligar numa tomada comum pode queimar o fio e o aparelho.</div>
      <p class="hint">Antes de comprar ou instalar, fale com a Voltec. A gente confere o quadro e diz o que precisa ser feito.</p>${waBtn(`Olá, Voltec. Quero instalar: ${ap.n}, no imóvel ${RG.id}. O que precisa ser feito?`)}${DISC}`; return;
  }
  if (!rid) {
    const rs = RG.comodos.filter(r => CALC.cs.some(c => c.tipo.startsWith("Tomadas") && c.pts.some(p => p.com === r.id)));
    v.innerHTML = `<p class="hint">${esc(ap.n)} costuma usar <b>${ap.w}</b>. Veja a etiqueta do aparelho.<br>Em qual <b>cômodo</b> você vai ligar?</p><div class="choices">${rs.map(r => `<button class="choice" data-r="${r.id}">${esc(r.nome)}</button>`).join("")}</div>`;
    $$("[data-r]", v).forEach(b => b.onclick = () => open("ligar", "a:" + i + ":" + b.dataset.r)); return;
  }
  const cs = CALC.cs.filter(c => c.tipo.startsWith("Tomadas") && c.pts.some(p => p.com === rid));
  v.innerHTML = `<div class="r-head"><span class="label">Tomadas de ${esc(room(rid).nome)}</span><h2 class="r-title">Capacidade do circuito</h2></div>
    ${cs.map(c => { const obs = [...new Set(c.pts.map(p => p.obs).filter(Boolean))]; return `<div class="card"><div class="dt-h"><span class="code" style="background:${c.cor}">${c.id}</span><b>${esc(c.nome)}</b></div>
      <dl class="kv" style="margin-top:10px"><dt>Disjuntor</dt><dd>${c.disj} A</dd><dt>Máximo do circuito</dt><dd>${fmt(c.disj * RG.tensao)} VA</dd><dt>Cabo</dt><dd>${fmtCabo(c.cabo)} mm²</dd>${obs.length ? `<dt>Previstos no projeto</dt><dd>${esc(obs.join(", "))}</dd>` : ""}</dl></div>`; }).join("")}
    <div class="warn-box">Este é o máximo do circuito, para tudo o que está ligado nele junto. Não diz se ainda cabe mais um aparelho. Na dúvida, pergunte à Voltec.</div>
    ${waBtn(`Olá, Voltec. Quero ligar ${ap.n} em ${room(rid).nome}, imóvel ${RG.id}. Cabe no circuito?`)}${DISC}`;
} };

/* ---------- Desarmou? ---------- */
SCREENS.desarmou = { title: "Desarmou?", sub: "Passo a passo", scroll: true, draw(v, arg) {
  const c = CS(arg);
  v.innerHTML = `${helperRow("Calma, é simples. Siga os passos abaixo.")}<div class="r-head"><span class="label">Disjuntor ${c.id}</span><h2 class="r-title">${esc(c.nome)}</h2></div>
    <ol class="olist">
      <li><span><b>Desligue ou tire da tomada</b> tudo o que estiver nesse circuito. ${feedsText(c)}.</span></li>
      <li><span>Suba a alavanca do <b>${c.id}</b>: ${where(c.id)}.</span></li>
      <li><span>Ligue os aparelhos <b>um de cada vez</b>. Se desarmar ao ligar um deles, o problema é nele.</span></li>
      <li><span><b>Desarmou de novo, cheiro de queimado ou disjuntor quente?</b> Não force. Deixe desligado e chame a Voltec.</span></li></ol>
    <div class="r-panel"><span class="label">Onde fica no quadro (em amarelo)</span>${panelHTML([c.id], { onlyBottom: true })}</div>
    <div class="warn-box">Se foi o <b>DR</b> que desarmou (todos os circuitos juntos), desligue tudo o que está ligado, suba o DR e ligue um aparelho por vez.</div>
    ${waBtn(`Olá, Voltec. O disjuntor ${c.id} (${c.nome}) desarmou no imóvel ${RG.id}.`)}`;
  $$("[data-brk]", v).forEach(b => b.disabled = true);
} };

/* ---------- Histórico, entrega, transferência ---------- */
SCREENS.historico = { title: "Histórico", sub: "Intervenções na instalação", scroll: true, draw(v) {
  const all = [...LS.get("rg-int-" + RG.id, []).slice().reverse(), ...RG.historico.slice().reverse()];
  v.innerHTML = `<p class="hint">Tudo o que foi feito na instalação: quem fez, quando e o que mudou.</p>` +
    all.map(h => `<div class="card"><div style="display:flex;justify-content:space-between;gap:10px"><b>${esc(h.txt)}</b><span class="muted num">${esc(h.data)}</span></div><p class="hint" style="margin-top:6px"><b>O que mudou:</b> ${esc(h.mudou || "Registro inicial da obra.")}</p><p class="hint"><b>Quem:</b> ${esc(h.por)}</p></div>`).join("") +
    `<p class="hint">Fez alguma alteração ou chamou outro eletricista? Avise a Voltec para registrar aqui.</p>${DISC}`;
} };
SCREENS.entrega = { title: "Registro de entrega", sub: "Testes e garantia", scroll: true, draw(v) {
  const e = RG.entrega, d0 = parseBR(e.data), d1 = d0 ? addMonths(d0, 6) : null, dias = d1 ? Math.ceil((d1 - new Date()) / 864e5) : null;
  const gar = dias === null ? "" : dias > 0 ? `Faltam <b>${dias} dias</b> de garantia.` : "A garantia de 6 meses terminou.";
  v.innerHTML = `<div class="specs"><div class="spec"><div class="label">Entrega</div><div class="v num">${esc(e.data)}</div></div><div class="spec"><div class="label">Garantia até</div><div class="v num">${d1 ? d1.toLocaleDateString("pt-BR") : "a definir"}</div></div></div>
    <p class="hint">${gar} A garantia cobre só a mão de obra e se perde com mau uso ou se outra pessoa mexer na instalação.</p>
    <div class="card"><h3 style="margin-bottom:4px">Testes feitos na entrega</h3><div class="plist">${RG.verificacao.map(x => `<div><span>${esc(x.item)}<br><small class="muted">${esc(x.por)} · ${esc(x.data)}</small></span><b><span class="status ok"><i></i>Feito</span></b></div>`).join("")}</div></div>${DISC}`;
} };
SCREENS.transferir = { title: "Casa vendida?", sub: "O RG fica com o imóvel", draw(v) {
  v.innerHTML = `<p class="hint">O RG pertence à <b>casa</b>, não à pessoa. Quem compra continua com o histórico e as fotos.</p>
    <ol class="olist"><li><span>Quem vende avisa que a casa mudou de dono.</span></li><li><span>O novo dono fala com a Voltec e informa o código <b>${esc(RG.id)}</b>, que está no adesivo do quadro.</span></li><li><span>A Voltec troca o contato do dono e passa a atender o novo morador.</span></li></ol>
    ${waBtn(`Olá, Voltec. O imóvel ${RG.id} mudou de dono. Quero atualizar o contato do dono.`)}`;
} };

/* ---------- Lembrete do DR e PDF impresso ---------- */
function drReminder(msg) {
  const d = new Date(); d.setMonth(d.getMonth() + 1, 1);
  const p = n => String(n).padStart(2, "0"), day = `${d.getFullYear()}${p(d.getMonth() + 1)}01`, stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Voltec//RG Eletrico//PT", "BEGIN:VEVENT", `UID:dr-${RG.id}@voltec`, `DTSTAMP:${stamp}`, `DTSTART:${day}T090000`, `DTEND:${day}T091500`, "RRULE:FREQ=MONTHLY",
    "SUMMARY:Testar o DR do quadro", "DESCRIPTION:Abra o quadro e aperte o botao T do DR. A alavanca deve descer. Suba de novo. Se nao descer\\, chame a Voltec.", "BEGIN:VALARM", "TRIGGER:PT0S", "ACTION:DISPLAY", "DESCRIPTION:Testar o DR", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  try { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" })); a.download = "lembrete-dr-voltec.ics"; document.body.appendChild(a); a.click(); a.remove();
    msg.textContent = "Lembrete baixado. Abra o arquivo para colocar no calendário. Ele se repete todo mês."; }
  catch (e) { msg.textContent = "Não consegui baixar aqui. Anote no celular: todo dia 1º, testar o DR."; }
}
function printRG() {
  let d = $("#print-sheet"); if (!d) { d = document.createElement("div"); d.id = "print-sheet"; document.body.appendChild(d); }
  d.innerHTML = `<h1>RG Elétrico · ${esc(RG.id)}</h1><p>${esc(RG.cliente)} · Voltec Soluções Elétricas · WhatsApp ${esc(zapNum())}</p>
    <h2>Emergência</h2><p>Quadro de luz: ${esc(RG.qd.local)}.<br>Medidor: ${esc(RG.medidor)}.<br>Desligue o disjuntor GERAL (o maior). Se houver choque ou fogo: SAMU 192, Bombeiros 193. Nunca jogue água em fogo perto de fios ou do quadro.</p>
    <h2>Disjuntores</h2><table><tr><th>Circuito</th><th>O que desliga</th><th>Disjuntor</th><th>Posição</th></tr>${CALC.cs.map(c => `<tr><td>${c.id}</td><td>${esc(c.nome)}</td><td>${c.disj} A</td><td>${where(c.id)}</td></tr>`).join("")}</table>
    <h2>Cuidados</h2><p>Teste o DR todo mês: aperte o botão T, a alavanca deve descer. Garantia de 6 meses só na mão de obra. Perde-se com mau uso ou se outra pessoa mexer na instalação. Antes de furar, trocar fio ou ligar aparelho grande, fale com a Voltec.</p>
    <h2>RG na internet</h2><p>Aponte a câmera do celular para o QR Code do adesivo do quadro, ou abra:<br><b>${esc(location.href.split("#")[0])}</b></p>
    ${QR_SRC ? `<img src="${QR_SRC}" alt="QR Code do RG" width="110" height="110">` : ""}<p style="font-size:9pt">Documentação da instalação feita pela Voltec. Não substitui laudo nem TRT.</p>`;
  try { window.print(); } catch (e) {}
}
document.addEventListener("click", e => { if (e.target.closest("[data-print]")) printRG(); });

/* ---------- Área da equipe (protótipo) ---------- */
let adminOk = false, admTab = "rgs", dxfRep = null;
const ADM_PIN = "voltec26";
const ROLES = [
  { papel: "Paredes", re: /^(PAREDES?|WALLS?)(_|$)/i, min: 1, ex: "PAREDES" }, { papel: "Ambientes", re: /^(AMBIENTES?|COMODOS?|ROOMS?)(_|$)/i, min: 1, ex: "AMBIENTES" },
  { papel: "Quadro", re: /^(QUADRO|QD)(_|$)/i, min: 1, ex: "QUADRO" }, { papel: "Circuitos e eletrodutos", re: /^(E\d+|CIRC\w*)(_|$)/i, min: 1, ex: "E1, E2, E3..." },
  { papel: "Tomadas", re: /^TOMADAS?(_|$)/i }, { papel: "Luz", re: /^(LUZ|ILUM\w*)(_|$)/i }, { papel: "Interruptores", re: /^INTERRUPT\w*(_|$)/i }, { papel: "Caixas", re: /^CAIXAS?(_|$)/i }
];
const papelDe = n => (ROLES.find(r => r.re.test(n)) || {}).papel || "";
function analyseDXF(txt, nome) {
  const L = txt.replace(/\r/g, "").split("\n"), pr = []; for (let i = 0; i + 1 < L.length; i += 2) pr.push([L[i].trim(), L[i + 1].trim()]);
  const lay = {}, R = { nome, units: null, ver: "", inserts: 0, attribs: 0, tabLayers: new Set() };
  let sec = "", ent = null; const fin = () => { if (ent && ent.type !== "ATTRIB" && ent.type !== "SEQEND" && ent.type !== "VERTEX") { const o = lay[ent.layer || "0"] = lay[ent.layer || "0"] || {}; o[ent.type] = (o[ent.type] || 0) + 1; if (ent.type === "INSERT") R.inserts++; } if (ent && ent.type === "ATTRIB") R.attribs++; ent = null; };
  for (let i = 0; i < pr.length; i++) { const [c, v] = pr[i];
    if (c === "0" && v === "SECTION") { fin(); sec = pr[i + 1] ? pr[i + 1][1] : ""; continue; }
    if (c === "0" && v === "ENDSEC") { fin(); sec = ""; continue; }
    if (sec === "HEADER" && c === "9" && pr[i + 1]) { if (v === "$INSUNITS") R.units = +pr[i + 1][1]; if (v === "$ACADVER") R.ver = pr[i + 1][1]; }
    if (sec === "TABLES" && c === "0" && v === "LAYER") { for (let j = i + 1; j < pr.length && pr[j][0] !== "0"; j++) if (pr[j][0] === "2") { R.tabLayers.add(pr[j][1]); break; } }
    if (sec === "ENTITIES") { if (c === "0") { fin(); ent = { type: v, layer: "" }; } else if (c === "8" && ent) ent.layer = v; } }
  R.layers = Object.entries(lay).map(([n, t]) => ({ n, papel: papelDe(n), total: Object.values(t).reduce((a, b) => a + b, 0), tipos: Object.entries(t).map(([k, x]) => `${k} ${x}`).join(", ") })).sort((a, b) => b.total - a.total);
  const errs = [], warns = [], oks = [], tot = p => R.layers.filter(l => l.papel === p).reduce((a, l) => a + l.total, 0);
  if (!R.units) errs.push("A unidade do desenho não está definida no arquivo. Salve o DXF em metros, centímetros ou milímetros.");
  else if (![4, 5, 6].includes(R.units)) errs.push(`Unidade do desenho não aceita (código ${R.units}). Use metros, centímetros ou milímetros.`);
  else oks.push(`Unidade do desenho: ${{ 4: "milímetros", 5: "centímetros", 6: "metros" }[R.units]}.`);
  ROLES.filter(r => r.min).forEach(r => { const n = tot(r.papel); if (!n) errs.push(`Não achei a camada de ${r.papel.toLowerCase()} (exemplo: ${r.ex}). Sem ela o 3D não pode ser montado.`); else oks.push(`${r.papel}: ${n} objetos.`); });
  if (tot("Quadro") > 1) warns.push(`A camada do quadro tem ${tot("Quadro")} objetos. Confira se há mais de um quadro.`);
  if (!R.inserts) warns.push("Nenhum bloco com atributos no arquivo. Os pontos serão lidos por camada e texto próximo (plano B, menos preciso).");
  if (!R.layers.some(l => /^E\d+_(TETO|PAREDE|PISO)/i.test(l.n))) warns.push("A altura do eletroduto não está na camada (exemplo: E3_TETO, E3_PAREDE, E3_PISO). Será considerado no teto.");
  const fora = R.layers.filter(l => !l.papel && !/^(0|DEFPOINTS|TEXTOS?|DIVISAO|PROPOSTAS?)$/i.test(l.n)).map(l => l.n);
  if (fora.length) warns.push(`Camadas fora do padrão, que o sistema vai ignorar: ${fora.join(", ")}.`);
  return Object.assign(R, { errs, warns, oks });
}
function repHTML(R) {
  return `<div class="rep ${R.errs.length ? "rep-bad" : "rep-ok"}">${R.errs.length ? `Bloqueado: ${R.errs.length} erro${R.errs.length > 1 ? "s" : ""}. O RG não será publicado.` : `Pode seguir${R.warns.length ? ` com ${R.warns.length} aviso${R.warns.length > 1 ? "s" : ""}` : ""}.`}<br><small>${esc(R.nome)} · AutoCAD ${esc(R.ver || "?")}</small></div>
    ${R.errs.map(t => `<p class="rl bad">✕ ${esc(t)}</p>`).join("")}${R.warns.map(t => `<p class="rl warn">! ${esc(t)}</p>`).join("")}${R.oks.map(t => `<p class="rl ok">✓ ${esc(t)}</p>`).join("")}
    <div class="tbl"><table><thead><tr><th>Camada</th><th>Papel</th><th class="r">Objetos</th><th>Tipos</th></tr></thead><tbody>${R.layers.map(l => `<tr><td><b>${esc(l.n)}</b></td><td>${esc(l.papel || "ignorada")}</td><td class="r">${l.total}</td><td>${esc(l.tipos)}</td></tr>`).join("")}</tbody></table></div>`;
}
const ADM = {
  rgs(b) {
    b.innerHTML = `<div class="tbl"><table><thead><tr><th>Código</th><th>Imóvel</th><th>Situação</th><th>Atualizado</th></tr></thead><tbody>
      <tr><td><b>${esc(RG.id)}</b></td><td>${esc(RG.cliente)}</td><td>Obra concluída</td><td>${esc(RG.atualizado)}</td></tr>
      <tr><td><b>RG-P4N8TD</b></td><td>Casa de praia (demo)</td><td>Em obra</td><td>a definir</td></tr>
      <tr><td><b>RG-W9C3HB</b></td><td>Sobrado (demo)</td><td>Projeto</td><td>a definir</td></tr></tbody></table></div>
      <p class="hint">O código do RG é sorteado e não segue ordem. Ninguém adivinha o RG de outra casa trocando um número no endereço. O número interno do cliente fica só aqui.</p>
      <button class="btn wide" data-open="inicio">Ver como o dono vê</button>`;
  },
  dxf(b) {
    b.innerHTML = `<p class="hint">Escolha o DXF do projeto. O arquivo é lido só neste navegador. Se houver erro, o RG não é publicado e o dono nunca vê um 3D quebrado.</p>
      <input type="file" id="dxf-in" accept=".dxf" class="fld" style="padding-top:11px"><div id="dxf-out">${dxfRep ? repHTML(dxfRep) : ""}</div>
      <details><summary>Regras de camadas (padrão Voltec, em teste)</summary><p>${ROLES.map(r => `<b>${r.papel}</b>${r.min ? " (obrigatória)" : ""}: ${r.ex || r.re.source}`).join("<br>")}<br><br>Altura do eletroduto na camada: E3_TETO, E3_PAREDE ou E3_PISO.<br>Pontos: bloco com atributos CIRCUITO e ALTURA (se o CADCraft permitir) ou camada mais texto.</p></details>`;
    $("#dxf-in", b).onchange = async e => { const f = e.target.files[0]; if (!f) return; try { dxfRep = analyseDXF(await f.text(), f.name); } catch (er) { dxfRep = { nome: f.name, ver: "", errs: ["Não consegui ler este arquivo. Exporte de novo como DXF."], warns: [], oks: [], layers: [] }; } $("#dxf-out", b).innerHTML = repHTML(dxfRep); };
  },
  paredes(b) {
    const conf = LS.get("rg-conf-" + RG.id, {}), rows = [];
    RG.comodos.forEach(r => Object.keys(SIDES).forEach(s => { const w = wallInfo(r.id, s); if (w.n) rows.push(w); }));
    b.innerHTML = `<p class="hint">Compare a foto da parede com o projeto. <b>Confere</b> mostra a parede como conferida ao dono. <b>Desviou</b> bloqueia o "vou furar" daquela parede até corrigir.</p>` +
      rows.map(w => { const k = w.r.id + ":" + w.side, c = conf[k]; return `<div class="card"><b>${esc(w.r.nome)}</b> · ${SIDES[w.side]}<br><small class="muted">${w.n} trecho${w.n > 1 ? "s" : ""} · ${c ? (c.s === "ok" ? "Conferida em " : "Desviou em ") + esc(c.d) : "Pendente"}</small><div class="row2" style="margin-top:8px"><button class="btn" data-k="${k}" data-v="ok">Confere</button><button class="btn" data-k="${k}" data-v="dev">Desviou</button></div></div>`; }).join("");
    $$("[data-k]", b).forEach(x => x.onclick = () => { const c = LS.get("rg-conf-" + RG.id, {}); c[x.dataset.k] = { s: x.dataset.v, d: hoje() }; LS.set("rg-conf-" + RG.id, c); render("admin"); });
  },
  hist(b) {
    b.innerHTML = `<label class="fldl">Quem fez<input class="fld" id="h-por" value="Equipe Voltec"></label><label class="fldl">Título<input class="fld" id="h-txt" placeholder="Ex.: Troca do disjuntor C6"></label>
      <label class="fldl">O que mudou<textarea class="fld" id="h-mud"></textarea></label><button class="btn pri wide" id="h-ok">Salvar no histórico</button><p class="hint" id="h-msg"></p>`;
    $("#h-ok", b).onclick = () => { const txt = $("#h-txt", b).value.trim(); if (!txt) { $("#h-msg", b).textContent = "Escreva o título."; return; }
      const l = LS.get("rg-int-" + RG.id, []); l.push({ data: hoje(), txt, por: $("#h-por", b).value.trim() || "Equipe Voltec", mudou: $("#h-mud", b).value.trim() }); LS.set("rg-int-" + RG.id, l); $("#h-msg", b).textContent = "Salvo. Já aparece no histórico do dono."; $("#h-txt", b).value = ""; $("#h-mud", b).value = ""; };
  },
  acesso(b) {
    b.innerHTML = `<div class="card"><span class="label">Endereço deste RG</span><p style="word-break:break-all;margin-top:6px"><b>${esc(location.href.split("#")[0])}</b></p><p class="hint">É este endereço que vai no QR Code do adesivo. O código ${esc(RG.id)} é sorteado, então ninguém acerta o RG de outra casa trocando um número.</p></div>
      <button class="btn wide" data-print="1">Gerar PDF para imprimir</button><p class="hint">O PDF traz emergência, lista de disjuntores e o QR Code, para quando não houver internet.</p>`;
  }
};
SCREENS.admin = { title: "Equipe Voltec", sub: "Área interna · protótipo", scroll: true, draw(v) {
  if (!adminOk) {
    v.innerHTML = `<div class="warn-box">Área de teste. Nada é gravado em servidor: o que você registra fica só neste navegador. A versão real terá login próprio.</div>
      <label class="fldl">Senha da equipe<input class="fld" id="ad-pin" type="password" autocomplete="off"></label><button class="btn pri wide" id="ad-go">Entrar</button><p class="chk-res bad" id="ad-msg"></p><p class="hint">Teste: senha <b>${ADM_PIN}</b>.</p>`;
    $("#ad-go", v).onclick = () => { if ($("#ad-pin", v).value === ADM_PIN) { adminOk = true; render("admin"); } else $("#ad-msg", v).textContent = "Senha incorreta."; }; return;
  }
  const tabs = [["rgs", "RGs"], ["dxf", "Importar DXF"], ["paredes", "Conferir paredes"], ["hist", "Registrar serviço"], ["acesso", "PDF e endereço"]];
  v.innerHTML = `<div class="chips">${tabs.map(([k, n]) => `<button class="chip ${admTab === k ? "on" : ""}" data-t="${k}">${n}</button>`).join("")}</div><div id="ad-body" style="display:flex;flex-direction:column;gap:12px"></div>`;
  $$("[data-t]", v).forEach(b => b.onclick = () => { admTab = b.dataset.t; render("admin"); });
  ADM[admTab]($("#ad-body", v));
} };

/* ---------- Área técnica (pode rolar) ---------- */
SCREENS.tecnica = { title: "Área técnica", sub: "Para eletricistas", scroll: true, draw(v) {
  const s = situacao();
  v.innerHTML = `<p class="hint">Documentação da instalação, elaborada com base na ABNT NBR 5410.</p>
  <div class="tlist">
    <button data-open="planta"><span><b>Projeto elétrico em planta</b><small>Pontos, circuitos e eletrodutos</small></span>${ICON.chev}</button>
    <button data-open="calculos"><span><b>Memorial de cálculo</b><small>Quadro de cargas, demanda e unifilar</small></span>${ICON.chev}</button>
    <button data-open="sobre"><span><b>Ficha técnica e documento</b><small>Dados, etapas e QR Code</small></span>${ICON.chev}</button>
    <button data-open="historico"><span><b>Histórico de intervenções</b><small>Quem mexeu, quando e o que mudou</small></span>${ICON.chev}</button>
    <button data-open="entrega"><span><b>Registro de entrega</b><small>Testes feitos e prazo da garantia</small></span>${ICON.chev}</button>
  </div>
  <div class="card"><dl class="kv"><dt>Código</dt><dd class="mono">${esc(RG.id)}</dd><dt>Situação</dt><dd><span class="status ${s.cls}"><i></i>${s.t}</span></dd><dt>Emissão</dt><dd>${esc(RG.emissao)}</dd><dt>Versão</dt><dd>${esc(RG.versao)} · ${esc(RG.atualizado)}</dd></dl></div>${DISC}`;
} };
let planLayers = { pontos: true, tubos: true, nomes: true };
SCREENS.planta = { title: "Projeto em planta", sub: "Área técnica", scroll: true, draw(v, arg) {
  v.innerHTML = `<p class="hint">O número ao lado de cada ponto indica o circuito. Toque em um ponto.</p>
    <div class="chips">${[["pontos", "Pontos"], ["tubos", "Eletrodutos"], ["nomes", "Nomes"]].map(([k, n]) => `<button class="chip ${planLayers[k] ? "on" : ""}" data-layer="${k}">${n}</button>`).join("")}</div>
    <div class="svgbox" id="planta"></div><p class="hint" id="planta-info">Toque em um ponto da planta.</p><div class="legend" id="leg"></div>${DISC}`;
  $$("[data-layer]", v).forEach(b => b.onclick = () => { planLayers[b.dataset.layer] = !planLayers[b.dataset.layer]; b.classList.toggle("on"); renderPlanta(); });
  renderPlanta();
  $("#leg", v).innerHTML = `<span>⊗ Ponto de luz</span><span>△ Tomada baixa</span><span>▲ Tomada média</span><span>● Interruptor</span><span>CH Chuveiro · AC Ar</span><span>- - Eletroduto</span>`;
} };
SCREENS.calculos = { title: "Memorial de cálculo", sub: "Área técnica", scroll: true, draw(v) {
  const C = CALC, mx = Math.max(C.fase.A, C.fase.B), dif = Math.abs(C.fase.A - C.fase.B) / mx * 100;
  v.innerHTML = `
  <div class="specs">${[["Potência instalada", `${fmt(C.total)} <small>VA</small>`], ["Demanda", `${fmt(C.dem)} <small>VA</small>`], ["Corrente por fase", `${fmt(C.Ifase, 1)} <small>A</small>`], ["Disjuntor geral", `${RG.geral.polos}P ${RG.geral.In} <small>A</small>`]].map(([l, x]) => `<div class="spec"><div class="label">${l}</div><div class="v num">${x}</div></div>`).join("")}</div>
  <h3>Quadro de cargas</h3>
  <div class="tbl"><table><thead><tr><th>Circ.</th><th>Descrição</th><th>Fase</th><th class="r">VA</th><th class="r">I (A)</th><th class="r">Cabo</th><th class="r">Iz</th><th class="r">Disj.</th><th class="r">ΔV</th><th>Situação</th></tr></thead><tbody>${C.cs.map(c => `<tr><td class="mono"><b>${c.id}</b></td><td>${esc(c.nome)}</td><td>${c.fase}</td><td class="r">${fmt(c.va)}</td><td class="r">${fmt(c.I, 1)}</td><td class="r">${fmtCabo(c.cabo)}</td><td class="r">${c.Iz}</td><td class="r">${c.disj}</td><td class="r ${c.dv <= 4 ? "ok" : "bad"}">${fmt(c.dv, 2)}%</td><td class="${c.ok && c.dv <= 4 ? "ok" : "bad"}">${c.ok && c.dv <= 4 ? "Conforme" : "Revisar"}</td></tr>`).join("")}</tbody><tfoot><tr><td colspan="3">Total</td><td class="r">${fmt(C.total)}</td><td colspan="6"></td></tr></tfoot></table></div>
  <p class="hint" style="font-size:.88rem">Critério: Ib ≤ In ≤ Iz (método B1, cobre/PVC 70 °C). Queda de tensão ≤ 4%.</p>
  <div class="card"><h3 style="margin-bottom:6px">Demanda</h3><div class="calc">
    <div><span>Iluminação e tomadas: ${fmt(C.ilTug)} VA × ${fmt(C.fIT, 2)}</span><span>${fmt(C.ilTug * C.fIT)} VA</span></div>
    <div><span>Chuveiros (${C.nCh}): ${fmt(C.chVA)} VA × ${fmt(C.fCh, 2)}</span><span>${fmt(C.chVA * C.fCh)} VA</span></div>
    <div><span>Ar-condicionado (${C.nAc}): ${fmt(C.acVA)} VA × ${fmt(C.fAc, 2)}</span><span>${fmt(C.acVA * C.fAc)} VA</span></div>
    <div><span>Demanda total</span><span>${fmt(C.dem)} VA</span></div></div></div>
  <div class="card" style="display:flex;flex-direction:column;gap:8px"><h3>Equilíbrio entre fases</h3>${["A", "B"].map(f => `<div><div style="display:flex;justify-content:space-between"><b>Fase ${f}</b><span class="num">${fmt(C.fase[f])} VA</span></div><div class="bar"><i style="width:${C.fase[f] / mx * 100}%"></i></div></div>`).join("")}<p class="hint">Diferença: <b class="${dif <= 15 ? "ok" : "warn"}">${fmt(dif, 1)}%</b></p></div>
  <h3>Diagrama unifilar</h3><div class="svgbox" id="unifilar"></div>
  <h3>Perguntas frequentes</h3>
  ${[["Por que o chuveiro usa cabo de 6 mm² e disjuntor de 32 A?", `O chuveiro de 5.500 W em 220 V consome 25 A. O disjuntor precisa ser maior (32 A) e o cabo precisa suportar mais que o disjuntor: o de 6 mm² suporta 41 A embutido.`],
     ["Por que cada ar-condicionado tem circuito próprio?", `A NBR 5410 exige circuito exclusivo para aparelhos de uso específico acima de 10 A.`],
     ["Por que a demanda é menor que a potência instalada?", `Nem todos os aparelhos ficam ligados ao mesmo tempo. A demanda define o disjuntor geral e o padrão de entrada.`],
     ["O que é queda de tensão?", `Perda de tensão ao longo do fio. A norma limita a 4%. Aqui o maior valor é ${fmt(Math.max(...C.cs.map(c => c.dv)), 2)}%.`]].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("")}${DISC}`;
  renderUnifilar();
} };
SCREENS.sobre = { title: "Ficha técnica", sub: "Área técnica", scroll: true, draw(v) {
  v.innerHTML = `
  <div class="card"><h3 style="margin-bottom:10px">Dados da instalação</h3><dl class="kv">${[["Imóvel", RG.cliente], ["Endereço", RG.endereco], ["Executado por", `${RG.responsavel} · ${RG.responsavelCargo}`], ["Entrada", `${RG.entrada} · ${RG.concessionaria}`], ["Disjuntor geral", `${RG.geral.polos}P ${RG.geral.In} A · cabo ${RG.geral.cabo} mm²`], ["DR", `${RG.dr.In} A · ${RG.dr.idn} mA`], ["DPS", `${RG.dps.qtd}× classe II · ${RG.dps.uc} V · ${RG.dps.imax} kA`], ["Aterramento", RG.aterramento]].map(([k, x]) => `<dt>${k}</dt><dd>${esc(x)}</dd>`).join("")}</dl></div>
  <div class="card"><h3 style="margin-bottom:4px">Registro de entrega Voltec</h3><div class="plist">${RG.verificacao.map(x => `<div><span>${esc(x.item)}</span><b><span class="status ${x.status === "ok" ? "ok" : "warn"}"><i></i>${x.status === "ok" ? "Feito" : "Na entrega"}</span></b></div>`).join("")}</div></div>
  <div class="card"><h3 style="margin-bottom:4px">Etapas da obra</h3><div class="plist">${RG.etapas.map(e => `<div><span>${esc(e.nome)}</span><b><span class="status ${e.status === "done" ? "ok" : "warn"}"><i></i>${{ done: "Concluída", doing: "Em andamento", todo: "Prevista" }[e.status]}</span></b></div>`).join("")}</div></div>
  <div class="card"><h3 style="margin-bottom:4px">Histórico de serviços</h3><div class="plist">${RG.historico.map((h, i) => `<div><span>${esc(h.txt)}<br><small class="muted">${esc(h.data)} · ${esc(h.por)}</small></span><b class="mono">#${String(i + 1).padStart(3, "0")}</b></div>`).join("")}</div></div>
  <div class="card qr" id="qr-card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><img id="qr-img" alt="QR Code do RG Elétrico" hidden><div><h3>Acesso pelo QR Code</h3><p class="hint">Mesmo código do adesivo do quadro.</p></div></div>
  <p class="hint" style="font-size:.85rem">Documento emitido por <b>Voltec Soluções Elétricas</b> · Touros/RN · ${esc(RG.empresaDoc)}. Representa a instalação como executada (<i>as built</i>). Versão ${esc(RG.versao)}, atualizada em ${esc(RG.atualizado)}.</p>${DISC}`;
  if (QR_SRC) { $("#qr-img", v).src = QR_SRC; $("#qr-img", v).hidden = false; } else $("#qr-card", v).hidden = true;
} };

/* ---------- Planta e unifilar ---------- */
function walls() {
  const H = {}, V = {}, add = (m, k, a, b) => (m[k] = m[k] || []).push([Math.min(a, b), Math.max(a, b)]);
  RG.comodos.forEach(r => { const [x1, y1, x2, y2] = r.r, ab = r.aberto || "";
    if (!ab.includes("N")) add(H, y1, x1, x2); if (!ab.includes("S")) add(H, y2, x1, x2); if (!ab.includes("W")) add(V, x1, y1, y2); if (!ab.includes("E")) add(V, x2, y1, y2); });
  const merge = list => { list.sort((a, b) => a[0] - b[0]); const o = []; list.forEach(s => { const l = o[o.length - 1]; if (l && s[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], s[1]); else o.push([...s]); }); return o; };
  const out = [];
  Object.entries(H).forEach(([y, l]) => merge(l).forEach(([a, b]) => out.push({ x1: a, y1: +y, x2: b, y2: +y })));
  Object.entries(V).forEach(([x, l]) => merge(l).forEach(([a, b]) => out.push({ x1: +x, y1: a, x2: +x, y2: b })));
  return out;
}
const WALLS = walls();
const BOUNDS = (() => { const xs = RG.comodos.flatMap(r => [r.r[0], r.r[2]]), ys = RG.comodos.flatMap(r => [r.r[1], r.r[3]]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; })();
function renderPlanta() {
  const pad = 1.4, { x0, x1, y0, y1 } = BOUNDS;
  let s = `<svg viewBox="${[x0 - pad, y0 - pad, x1 - x0 + pad * 2, y1 - y0 + pad * 2].join(" ")}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif">`;
  s += RG.comodos.map(r => `<rect x="${r.r[0]}" y="${r.r[1]}" width="${r.r[2] - r.r[0]}" height="${r.r[3] - r.r[1]}" fill="var(--bg)"/>`).join("");
  if (planLayers.tubos) { const seen = new Set();
    RG.pontos.forEach(p => { const d = route(p).map((q, i) => (i ? "L" : "M") + q[0].toFixed(2) + " " + q[1].toFixed(2)).join(" "); if (seen.has(p.c + d)) return; seen.add(p.c + d);
      s += `<path d="${d}" fill="none" stroke="${circ(p.c).cor}" stroke-width=".045" stroke-dasharray=".18 .1" opacity=".9"/>`; });
    s += `<path d="${ALIM.map((q, i) => (i ? "L" : "M") + q[0] + " " + q[1]).join(" ")}" fill="none" stroke="#8B98A5" stroke-width=".09"/>`; }
  s += WALLS.map(w => `<line x1="${w.x1}" y1="${w.y1}" x2="${w.x2}" y2="${w.y2}" stroke="var(--fg)" stroke-width=".14" stroke-linecap="square"/>`).join("");
  if (planLayers.nomes) s += RG.comodos.map(r => `<text x="${(r.r[0] + r.r[2]) / 2}" y="${(r.r[1] + r.r[3]) / 2 + .45}" text-anchor="middle" font-size=".32" font-weight="600" fill="var(--muted)">${esc(r.nome)}</text>`).join("");
  s += `<rect x="${RG.qd.x - .02}" y="${RG.qd.y - .3}" width=".26" height=".6" fill="#0B182E" stroke="#FFB220" stroke-width=".05"/><text x="${RG.qd.x + .35}" y="${RG.qd.y + .1}" font-size=".3" font-weight="700" fill="var(--fg)">QD</text>`;
  if (planLayers.pontos) RG.pontos.forEach(p => { const col = circ(p.c).cor; let g = "";
    if (p.t === "luz") g = `<circle r=".2" fill="var(--surface)" stroke="${col}" stroke-width=".06"/><path d="M-.14 -.14L.14 .14M.14 -.14L-.14 .14" stroke="${col}" stroke-width=".05"/>`;
    else if (p.t === "arand") g = `<circle r=".15" fill="${col}"/>`;
    else if (p.t === "int") g = `<circle r=".09" fill="${col}"/><text x=".14" y=".08" font-size=".22" fill="${col}" font-weight="700">S</text>`;
    else if (p.t === "tb") g = `<path d="M0 -.17L.17 .14H-.17Z" fill="var(--surface)" stroke="${col}" stroke-width=".05"/>`;
    else if (p.t === "tm" || p.t === "ta") g = `<path d="M0 -.17L.17 .14H-.17Z" fill="${col}"/>`;
    else if (p.t === "ch") g = `<rect x="-.2" y="-.2" width=".4" height=".4" fill="var(--surface)" stroke="${col}" stroke-width=".06"/><text y=".08" text-anchor="middle" font-size=".2" font-weight="700" fill="${col}">CH</text>`;
    else if (p.t === "ac") g = `<rect x="-.26" y="-.15" width=".52" height=".3" fill="var(--surface)" stroke="${col}" stroke-width=".06"/><text y=".08" text-anchor="middle" font-size=".18" font-weight="700" fill="${col}">AC</text>`;
    s += `<g transform="translate(${p.x} ${p.y})" data-pt="${p.i}" style="cursor:pointer"><circle r=".32" fill="transparent"/>${g}<text x=".22" y="-.18" font-size=".2" fill="${col}" font-weight="700">${p.c.slice(1)}</text></g>`; });
  $("#planta").innerHTML = s + `</svg>`;
  $$("#planta [data-pt]").forEach(el => el.addEventListener("click", () => { const p = RG.pontos[+el.dataset.pt], c = circ(p.c);
    $("#planta-info").innerHTML = `<b>${TIPOS[p.t].n}</b>${p.obs ? " · " + esc(p.obs) : ""} · ${esc(room(p.com).nome)} · ${fmt(p.z, 2)} m · circuito <b>${c.id}</b> (${c.disj} A)`; }));
}
function renderUnifilar() {
  const n = CALC.cs.length + RG.reservas, rowH = 40, top = 150, H = top + n * rowH + 20, W = 780, busX = 60;
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, system-ui, sans-serif" font-size="12">
  <style>.ln{stroke:var(--fg);stroke-width:1.6;fill:none}.tx{fill:var(--fg)}.mu{fill:var(--muted)}.bx{fill:var(--surface);stroke:var(--fg);stroke-width:1.4}</style>
  <text x="${busX + 22}" y="22" class="tx" font-weight="700">Rede ${esc(RG.concessionaria)} · ${esc(RG.entrada)}</text>
  <line x1="${busX}" y1="10" x2="${busX}" y2="34" class="ln"/><rect x="${busX - 14}" y="34" width="28" height="26" class="bx"/><text x="${busX + 22}" y="52" class="tx">Medidor + disjuntor geral ${RG.geral.polos}P ${RG.geral.In} A · cabo ${RG.geral.cabo} mm²</text>
  <line x1="${busX}" y1="60" x2="${busX}" y2="80" class="ln"/><rect x="${busX - 14}" y="80" width="28" height="26" rx="13" class="bx"/><text x="${busX}" y="97" text-anchor="middle" class="tx" font-size="10" font-weight="700">DR</text>
  <text x="${busX + 22}" y="98" class="tx">DR ${RG.dr.In} A · ${RG.dr.idn} mA</text><line x1="${busX}" y1="106" x2="${busX}" y2="${top - 10}" class="ln"/>
  <line x1="${busX}" y1="122" x2="${busX - 34}" y2="122" class="ln"/><rect x="${busX - 50}" y="114" width="16" height="16" class="bx"/><text x="${busX - 42}" y="145" text-anchor="middle" class="mu" font-size="10">DPS</text>
  <line x1="${busX}" y1="${top - 10}" x2="${busX}" y2="${top + (n - 1) * rowH + 14}" stroke="var(--fg)" stroke-width="4"/>`;
  CALC.cs.forEach((c, i) => { const y = top + i * rowH + 14;
    s += `<line x1="${busX}" y1="${y}" x2="${busX + 40}" y2="${y}" class="ln"/><path d="M${busX + 40} ${y} l14 -9" class="ln"/><line x1="${busX + 56}" y1="${y}" x2="${busX + 110}" y2="${y}" stroke="${c.cor}" stroke-width="3"/>
    <text x="${busX + 118}" y="${y - 3}" class="tx" font-weight="700">${c.id} · ${c.disj} A · ${fmtCabo(c.cabo)} mm² · fase ${c.fase}</text><text x="${busX + 118}" y="${y + 12}" class="mu" font-size="11">${esc(c.nome)} · ${fmt(c.va)} VA</text>`; });
  for (let r = 0; r < RG.reservas; r++) { const y = top + (CALC.cs.length + r) * rowH + 14; s += `<line x1="${busX}" y1="${y}" x2="${busX + 40}" y2="${y}" class="ln" stroke-dasharray="3 3"/><text x="${busX + 50}" y="${y + 4}" class="mu">Reserva</text>`; }
  $("#unifilar").innerHTML = s + `</svg>`;
}

/* =========================== MODELO 3D =========================== */
let T = null, pendingIso = null, isoSel = null;
const P3 = (x, y, z) => new THREE.Vector3(x, z, y);
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function parkViewer() { const v = $("#v3"); if (v && v.parentElement.id !== "v3-holder") $("#v3-holder").appendChild(v); }
function nearX(p) { return RG.comodos.some(r => Math.abs(p.x - r.r[0]) < .12 || Math.abs(p.x - r.r[2]) < .12) && !RG.comodos.some(r => Math.abs(p.y - r.r[1]) < .12 || Math.abs(p.y - r.r[3]) < .12); }
function build3D() {
  const el = $("#v3");
  if (!window.THREE || !THREE.OrbitControls) { el.insertAdjacentHTML("beforeend", `<div class="v-err">Não foi possível carregar o modelo 3D. Verifique a internet e abra a página de novo.</div>`); return null; }
  const W = el.clientWidth || 360, H = el.clientHeight || 400, renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); renderer.setSize(W, H); el.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 300);
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cy = (BOUNDS.y0 + BOUNDS.y1) / 2;
  camera.position.set(cx - 10, 16, cy + 18);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(cx, 1, cy); controls.enableDamping = true; controls.dampingFactor = .09; controls.enablePan = false; controls.maxPolarAngle = Math.PI / 2 - .03; controls.minDistance = 2; controls.maxDistance = 45;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6b7a90, .95)); const dl = new THREE.DirectionalLight(0xffffff, .55); dl.position.set(cx + 8, 20, cy - 6); scene.add(dl);
  const S = { renderer, scene, camera, controls, el, tubes: {}, ptMeshes: [], pick: [], tween: null, running: false };
  S.iso = { pos: camera.position.clone(), tgt: controls.target.clone() };
  S.floorMat = new THREE.MeshLambertMaterial({ color: cssVar("--scene-floor") });
  RG.comodos.forEach(r => { const [x1, y1, x2, y2] = r.r, m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1 - .02, y2 - y1 - .02), S.floorMat); m.rotation.x = -Math.PI / 2; m.position.copy(P3((x1 + x2) / 2, (y1 + y2) / 2, 0)); scene.add(m); });
  S.grid = new THREE.GridHelper(40, 40, cssVar("--scene-grid"), cssVar("--scene-grid")); S.grid.position.set(cx, -.01, cy); scene.add(S.grid);
  S.walls = new THREE.Group();
  S.wallMat = new THREE.MeshLambertMaterial({ color: cssVar("--scene-wall"), transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide });
  S.edgeMat = new THREE.LineBasicMaterial({ color: cssVar("--scene-wall"), transparent: true, opacity: .55 });
  WALLS.forEach(w => { const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) + .12, horiz = w.y1 === w.y2, g = new THREE.BoxGeometry(horiz ? len : .12, PE, horiz ? .12 : len), m = new THREE.Mesh(g, S.wallMat);
    m.position.copy(P3((w.x1 + w.x2) / 2, (w.y1 + w.y2) / 2, PE / 2)); m.renderOrder = 2; const e = new THREE.LineSegments(new THREE.EdgesGeometry(g), S.edgeMat); e.position.copy(m.position); S.walls.add(m, e); });
  scene.add(S.walls);
  const qd = new THREE.Mesh(new THREE.BoxGeometry(.1, .6, .45), new THREE.MeshLambertMaterial({ color: 0x022449 })); qd.position.copy(P3(RG.qd.x + .05, RG.qd.y, 1.5)); qd.userData = { kind: "qd" }; scene.add(qd); S.pick.push(qd);
  const qdF = new THREE.Mesh(new THREE.BoxGeometry(.02, .5, .35), new THREE.MeshBasicMaterial({ color: 0xFDB50B })); qdF.position.copy(P3(RG.qd.x + .11, RG.qd.y, 1.5)); scene.add(qdF);
  const post = new THREE.Mesh(new THREE.BoxGeometry(.18, 2.2, .18), new THREE.MeshLambertMaterial({ color: 0x8B98A5 })); post.position.copy(P3(RG.padrao.x, RG.padrao.y, 1.1)); post.userData = { kind: "padrao" }; scene.add(post); S.pick.push(post);
  const tubeOf = (pts, r, mat) => { const path = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(P3(...pts[i - 1]), P3(...pts[i]))); return new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, (pts.length - 1) * 6), r, 6, false), mat); };
  RG.circuitos.forEach(c => { const mat = new THREE.MeshLambertMaterial({ color: c.cor, transparent: true, opacity: 1 }), g = new THREE.Group(), done = new Set(); g.userData.mat = mat;
    RG.pontos.filter(p => p.c === c.id).forEach(p => { const r = route(p), k = JSON.stringify(r); if (done.has(k)) return; done.add(k); const m = tubeOf(r, .035, mat); m.userData = { kind: "tubo", c: c.id }; g.add(m); S.pick.push(m); });
    S.tubes[c.id] = g; scene.add(g); });
  const alim = tubeOf(ALIM, .05, new THREE.MeshLambertMaterial({ color: 0x8B98A5 })); alim.userData = { kind: "alim" }; S.pick.push(alim); scene.add(alim);
  RG.pontos.forEach(p => { const c = circ(p.c); let m;
    if (p.t === "luz") { m = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .05, 18), new THREE.MeshBasicMaterial({ color: 0xFDB50B, transparent: true })); m.position.copy(P3(p.x, p.y, PE - .03));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.19, .03, 6, 24), new THREE.MeshBasicMaterial({ color: c.cor, transparent: true })); ring.rotation.x = Math.PI / 2; m.add(ring); m.userData.ring = ring; }
    else if (p.t === "ac") { m = new THREE.Mesh(new THREE.BoxGeometry(.8, .28, .8), new THREE.MeshLambertMaterial({ color: 0xF4F6F9, transparent: true })); m.scale.set(nearX(p) ? .26 : 1, 1, nearX(p) ? 1 : .26); m.position.copy(P3(p.x, p.y, p.z)); }
    else if (p.t === "ch") { m = new THREE.Mesh(new THREE.CylinderGeometry(.13, .09, .12, 16), new THREE.MeshLambertMaterial({ color: c.cor, transparent: true })); m.position.copy(P3(p.x, p.y - .12, p.z)); }
    else { const s = p.t === "int" ? .11 : .14; m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), new THREE.MeshLambertMaterial({ color: c.cor, transparent: true })); m.position.copy(P3(p.x, p.y, p.z)); }
    m.userData = Object.assign(m.userData, { kind: "ponto", p }); S.ptMeshes.push(m); S.pick.push(m); scene.add(m); });
  S.risk = new THREE.Group(); S.risk.visible = false;
  const rMat = new THREE.MeshBasicMaterial({ color: 0xB42318, transparent: true, opacity: .35, depthWrite: false, side: THREE.DoubleSide });
  RG.pontos.filter(p => p.t !== "luz").forEach(p => { const h = PE - p.z + (p.t === "ch" ? 0 : .1), ax = nearX(p), m = new THREE.Mesh(new THREE.BoxGeometry(ax ? .04 : .3, h, ax ? .3 : .04), rMat); m.position.copy(P3(p.x, p.y, p.z - .05 + h / 2)); S.risk.add(m); });
  scene.add(S.risk);
  S.labels = new THREE.Group();
  RG.comodos.forEach(r => { const cv = document.createElement("canvas"); cv.width = 640; cv.height = 128; const x = cv.getContext("2d");
    x.font = '700 52px Montserrat, Arial, sans-serif'; const tw = Math.min(x.measureText(r.nome).width, 590); x.fillStyle = "rgba(2,36,73,.94)"; const bw = tw + 50, bx = (640 - bw) / 2;
    x.beginPath(); x.roundRect ? x.roundRect(bx, 14, bw, 100, 16) : x.rect(bx, 14, bw, 100); x.fill(); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(r.nome, 320, 66, 590);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true })); sp.scale.set(2.8, .56, 1); sp.position.copy(P3((r.r[0] + r.r[2]) / 2, (r.r[1] + r.r[3]) / 2, .45)); sp.renderOrder = 10; S.labels.add(sp); });
  scene.add(S.labels);
  S.marker = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 16), new THREE.MeshBasicMaterial({ color: 0xFDB50B })); S.marker.visible = false; scene.add(S.marker);
  applyTheme3D(S);
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let down = null;
  renderer.domElement.addEventListener("pointerdown", e => down = { x: e.clientX, y: e.clientY });
  renderer.domElement.addEventListener("pointerup", e => { if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) return;
    const r = renderer.domElement.getBoundingClientRect(); v2.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera);
    const hit = ray.intersectObjects(S.pick.filter(o => o.visible && (o.parent?.visible ?? true)), false).find(h => !isDimmed(h.object)); if (hit) info(hit.object.userData); });
  new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }).observe(el);
  return S;
}
function applyTheme3D(S) { if (!S) return; S.scene.background = new THREE.Color(cssVar("--scene-bg")); S.floorMat.color.set(cssVar("--scene-floor")); S.wallMat.color.set(cssVar("--scene-wall")); S.edgeMat.color.set(cssVar("--scene-wall"));
  const gc = new THREE.Color(cssVar("--scene-grid")); (Array.isArray(S.grid.material) ? S.grid.material : [S.grid.material]).forEach(m => m.color = gc); }
const mq = window.matchMedia("(prefers-color-scheme: dark)");
(mq.addEventListener ? mq.addEventListener("change", () => applyTheme3D(T)) : mq.addListener(() => applyTheme3D(T)));
new MutationObserver(() => applyTheme3D(T)).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
function isDimmed(o) { return isoSel && ((o.userData.kind === "tubo" && o.userData.c !== isoSel) || (o.userData.kind === "ponto" && o.userData.p.c !== isoSel)); }
function isolate(id, fly) {
  if (!T) return;
  isoSel = id || null;
  RG.circuitos.forEach(c => { const g = T.tubes[c.id]; g.userData.mat.opacity = !isoSel || isoSel === c.id ? 1 : .07; g.userData.mat.depthWrite = !isoSel || isoSel === c.id; });
  T.ptMeshes.forEach(m => { const on = !isoSel || m.userData.p.c === isoSel; m.material.opacity = on ? 1 : .1; if (m.userData.ring) m.userData.ring.material.opacity = on ? 1 : .1; });
  const tag = $("#v-tag");
  if (isoSel) { const c = CS(isoSel); tag.innerHTML = `<span class="code" style="background:${c.cor}">${c.id}</span><span class="t">${esc(c.nome)}</span><button id="tag-all">Ver todos</button>`; tag.hidden = false;
    $("#tag-all").onclick = () => isolate(null); $("#v-info").hidden = true; if (fly) flyToPts(c.pts); }
  else { tag.hidden = true; }
}
function flyToPts(pts) { const xs = pts.map(p => p.x), ys = pts.map(p => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 3);
  flyTo(P3(cx - span * .6, cy + span * 1.05, span + 2.5), P3(cx, cy, 1.2)); }
function flyTo(pos, tgt) { if (T) T.tween = { p0: T.camera.position.clone(), t0: T.controls.target.clone(), p1: pos, t1: tgt, k: 0 }; }
function zoom(f) { if (!T) return; const t = T.controls.target.clone(), off = T.camera.position.clone().sub(t); flyTo(t.clone().add(off.setLength(Math.min(Math.max(off.length() * f, T.controls.minDistance + .2), T.controls.maxDistance - .2))), t); }
function rotate(a) { if (!T) return; const t = T.controls.target.clone(); flyTo(t.clone().add(T.camera.position.clone().sub(t).applyAxisAngle(new THREE.Vector3(0, 1, 0), a)), t); }
function info(d) {
  const box = $("#v-info"); let h = "";
  if (d.kind === "ponto") { const p = d.p, c = CS(p.c); h = `<span class="dot" style="background:${c.cor}"></span><div><b>${TIPOS[p.t].n}${p.obs ? " · " + esc(p.obs) : ""}</b><br><span class="muted">${esc(room(p.com).nome)} · disjuntor <b>${c.id}</b></span></div>`; }
  else if (d.kind === "tubo") { const c = CS(d.c); h = `<span class="dot" style="background:${c.cor}"></span><div><b>${c.id} · ${esc(c.nome)}</b></div>`; }
  else if (d.kind === "qd") h = `<div><b>Quadro de luz</b><br><span class="muted">${esc(RG.qd.local)}</span></div>`;
  else if (d.kind === "padrao") h = `<div><b>Padrão de entrada</b><br><span class="muted">Onde chega a energia da rua.</span></div>`;
  else if (d.kind === "alim") h = `<div><b>Cabo principal</b><br><span class="muted">Do padrão até o quadro, sob o piso.</span></div>`;
  else if (d.kind === "foto") h = `<div><b>${esc(d.f.titulo)}</b><br><span class="muted">Ponto amarelo: local da foto.</span></div>`;
  else if (d.kind === "risk") h = `<div><b>Onde não furar</b><br><span class="muted">As faixas vermelhas têm fios dentro da parede. Medida aproximada. Só mostra a parte elétrica.</span></div>`;
  box.innerHTML = h + `<button class="x" aria-label="Fechar">×</button>`; box.hidden = false; box.querySelector(".x").onclick = () => box.hidden = true;
}
function focusPhoto(f) { if (!T) return; isolate(null); const [x, y, z] = f.local; T.marker.position.copy(P3(x, y, z)); T.marker.visible = true; flyTo(P3(x - 3, y + 3.6, z + 3), P3(x, y, z)); info({ kind: "foto", f }); }
function loop() { if (!T || !T.running) return; requestAnimationFrame(loop);
  if (T.tween) { const tw = T.tween; tw.k = Math.min(1, tw.k + .05); const e = 1 - Math.pow(1 - tw.k, 3); T.camera.position.lerpVectors(tw.p0, tw.p1, e); T.controls.target.lerpVectors(tw.t0, tw.t1, e); if (tw.k >= 1) T.tween = null; }
  if (T.marker.visible) { const s = 1 + .25 * Math.sin(performance.now() / 220); T.marker.scale.set(s, s, s); }
  T.controls.update(); T.renderer.render(T.scene, T.camera); }
function start3D() {
  if (!T) T = build3D();
  if (!T) return;
  requestAnimationFrame(() => { const el = $("#v3"), w = el.clientWidth, h = el.clientHeight; if (w && h) { T.renderer.setSize(w, h); T.camera.aspect = w / h; T.camera.updateProjectionMatrix(); } });
  if (pendingIso !== null) { const id = pendingIso; pendingIso = null; isolate(id === "none" ? null : id, id !== "none"); }
  if (!T.running) { T.running = true; loop(); }
}
function stop3D() { if (T) T.running = false; }
document.addEventListener("visibilitychange", () => { if (document.hidden) stop3D(); else if (cur && cur.name === "casa3d") start3D(); });

/* ---------- Início ---------- */
const QR_SRC = "";
const ALIAS = { modelo3d: "casa3d", disjuntor: "disjuntores", manutencao: "cuidados", resumo: "inicio" };
function bootRG() {
  const [first, firstArg] = (location.hash || "#entrada").slice(1).split("/");
  const f = ALIAS[first] || first;
  stack = [];
  if (f === "entrada" || !SCREENS[f]) { render("entrada"); try { history.replaceState({ d: 0 }, "", "#entrada"); } catch (e) {} return; }
  render("inicio");
  if (f !== "inicio" && (firstArg || !["resultado", "escolher", "desarmou"].includes(f))) { if (["disjuntores", "casa3d", "ajuda"].includes(f)) { stack = []; render(f, firstArg); } else { stack = [cur]; render(f, firstArg); } }
  try { history.replaceState({ d: 0 }, "", "#" + (cur ? cur.name + (firstArg && cur.name === f ? "/" + firstArg : "") : "inicio")); } catch (e) {}
}
