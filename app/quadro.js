/* =====================================================================
   QUADRO DE LUZ REALISTA (SVG), no estilo de foto de quadro montado.
   Desenha o quadro a partir de RG.circuitos, RG.geral, RG.dr, RG.dps e RG.reservas.
   Para copiar a ordem exata de um quadro real, defina em dados.js:
     quadro: { fileiras: [ ["C1","C2","C3","C4","C5","C6"], ["C7","C8","R","R"] ] }
   "R" = vaga reservada, null = espaço vazio. Até 8 posições por fileira.
   Fileira 1 = disjuntor geral. Fileira 2 = DR e DPS. A partir da 3ª = circuitos.
   Cores dos fios (NBR 5410): fase A preto, fase B vermelho, neutro azul, terra verde e amarelo.
   opts.off = lista de ids desligados (alavanca para baixo e fios sem energia).
   ===================================================================== */
const QW = 390, QMW = 38, QX0 = 47, QRH = 224, QGAP = 6, QSTEP = QRH + QGAP, QTOP = 34, QSLOTS = 8;
const QBT = 38, QBH = 108;            /* topo do corpo e altura do corpo, dentro da fileira */
const QCOL = { A: "#26282D", B: "#C9302C", N: "#3F8FE0", T: "#2E9E4F" };

function QRAILS() {
  if (RG.quadro && RG.quadro.fileiras) return RG.quadro.fileiras;
  const ids = RG.circuitos.map(c => c.id), out = [];
  for (let i = 0; i < ids.length; i += 6) out.push(ids.slice(i, i + 6));
  for (let r = 0; r < RG.reservas; r++) { const l = out[out.length - 1]; if (l && l.length < QSLOTS) l.push("R"); else out.push(["R"]); }
  return out;
}
function railPos(id) {
  const rs = QRAILS();
  for (let r = 0; r < rs.length; r++) { const i = rs[r].indexOf(id); if (i >= 0) return { fila: r + 3, pos: i + 1 }; }
  return { fila: 3, pos: 1 };
}

/* caminho com cantos arredondados */
function qrp(pts, r = 9) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const l1 = Math.hypot(x1 - x0, y1 - y0) || 1, l2 = Math.hypot(x2 - x1, y2 - y1) || 1, rr = Math.min(r, l1 / 2, l2 / 2);
    d += `L${(x1 - (x1 - x0) / l1 * rr).toFixed(2)} ${(y1 - (y1 - y0) / l1 * rr).toFixed(2)}Q${x1} ${y1} ${(x1 + (x2 - x1) / l2 * rr).toFixed(2)} ${(y1 + (y2 - y1) / l2 * rr).toFixed(2)}`;
  }
  const e = pts[pts.length - 1];
  return d + `L${e[0]} ${e[1]}`;
}
function qwire(pts, k, w = 6.4) {
  const d = qrp(pts), cap = `stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  return `<path d="${d}" ${cap} stroke="#000" stroke-opacity=".38" stroke-width="${w + 2.4}"/><path d="${d}" ${cap} stroke="${QCOL[k]}" stroke-width="${w}"/>` +
    (k === "T" ? `<path d="${d}" fill="none" stroke="#F2D230" stroke-width="${(w * .42).toFixed(1)}" stroke-dasharray="6 6"/>`
               : `<path d="${d}" ${cap} stroke="#fff" stroke-opacity="${k === "A" ? .22 : .28}" stroke-width="1.5" transform="translate(-1.2 -1.2)"/>`);
}
const qdot = (x, y, k) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${QCOL[k]}" stroke="#000" stroke-opacity=".4"/>`;
/* terminal (ponteira) azul, como na foto */
const qferr = (x, y, w = 11, col = "#3E8EDB") => `<rect x="${x - w / 2}" y="${y}" width="${w}" height="22" rx="4" fill="${col}" stroke="#1B5FA8" stroke-width="1"/><rect x="${x - w / 2 + 1.8}" y="${y + 2}" width="${(w * .28).toFixed(1)}" height="15" rx="1.5" fill="#fff" fill-opacity=".38"/><rect x="${x - w / 2}" y="${y + 17}" width="${w}" height="5" rx="1.5" fill="#C9D3E0" stroke="#7D8794" stroke-width=".8"/>`;
const qferrS = (x, y, k) => `<rect x="${x - 4}" y="${y}" width="8" height="12" rx="2.5" fill="${k === "A" ? "#4A4E56" : QCOL[k]}" stroke="#000" stroke-opacity=".45" stroke-width=".8"/><rect x="${x - 2.2}" y="${y + 12}" width="4.4" height="3.5" fill="#D6DBE2"/>`;
const qscrew = (x, y, r = 5.6) => `<circle cx="${x}" cy="${y}" r="${r + 1.2}" fill="#6A5316" fill-opacity=".5"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#gBrass)" stroke="#7A5E14" stroke-width=".9"/><path d="M${x - r * .6} ${y - r * .25}L${x + r * .6} ${y + r * .25}" stroke="#5C460E" stroke-width="1.7" stroke-linecap="round"/>`;
const qtext = (x, y, t, size, wt, fill, extra = "") => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="${wt}" fill="${fill}" ${extra}>${t}</text>`;

/* alavanca vermelha com janela branca (ligada em cima, desligada embaixo) */
function qlever(cx, y, w, off) {
  const h = 30;
  return `<rect x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" rx="4" fill="${off ? "#7E2323" : "#D62B2B"}" stroke="#7A1414" stroke-width="1"/>
    <rect x="${cx - w / 2 + 3}" y="${off ? y + h - 14 : y + 3}" width="${w - 6}" height="11" rx="3" fill="#FBFBFC" stroke="#B9BEC6" stroke-width=".8"/>
    <rect x="${cx - w / 2 + 2}" y="${y + 1}" width="${w - 4}" height="2.5" rx="1.2" fill="#fff" fill-opacity=".25"/>`;
}
/* corpo branco de disjuntor, como o da foto */
function qbody(x, y, w, topColor) {
  return `<rect x="${x + 1.5}" y="${y}" width="${w - 3}" height="${QBH}" rx="5" fill="url(#gBody)" stroke="#838A95" stroke-width="1"/>
    <rect x="${x + 1.5}" y="${y}" width="${w - 3}" height="22" rx="5" fill="#E7EAEE" stroke="#838A95" stroke-width="1"/>
    <rect x="${x + 1.5}" y="${y + 18}" width="${w - 3}" height="4" fill="#D4D8DE"/>
    ${topColor ? `<rect x="${x + 1.5}" y="${y}" width="${w - 3}" height="4" rx="2" fill="${topColor}"/>` : ""}
    <rect x="${x + 1.5}" y="${y + QBH - 7}" width="${w - 3}" height="7" rx="3" fill="#D4D8DE"/>
    <rect x="${x + 1.5}" y="${y + 5}" width="3" height="${QBH - 12}" fill="#000" fill-opacity=".07"/><rect x="${x + w - 4.5}" y="${y + 5}" width="3" height="${QBH - 12}" fill="#000" fill-opacity=".09"/>`;
}

function panelHTML(hl = [], opts = {}) {
  const rails = QRAILS(), nR = rails.length, H = QTOP + QSTEP * (2 + nR) - QGAP, off = opts.off || [];
  const yT = k => QTOP + QSTEP * k, cX = m => QX0 + QMW * m + QMW / 2, on = id => hl.includes(id);
  const ring = (x, y, w, h) => `<rect class="ring" x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="8" fill="none" stroke="#FDB50B" stroke-width="4.5"/>`;
  const fT = k => yT(k) + QBT - 18;                  /* topo da ponteira de cima */
  const bB = k => yT(k) + QBT + QBH - 4;             /* início da ponteira de baixo */
  let s = `<svg viewBox="0 0 ${QW} ${H}" xmlns="http://www.w3.org/2000/svg" font-family="Montserrat, sans-serif" role="group" aria-label="Quadro de luz desenhado como o quadro real">
  <defs>
    <linearGradient id="gPlate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9599A2"/><stop offset="1" stop-color="#7A7F88"/></linearGradient>
    <linearGradient id="gBody" x1="0" x2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#F1F3F5"/><stop offset="1" stop-color="#DDE0E5"/></linearGradient>
    <linearGradient id="gDps" x1="0" x2="1"><stop offset="0" stop-color="#E4E7EB"/><stop offset="1" stop-color="#B7BDC6"/></linearGradient>
    <linearGradient id="gDin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D5D9DF"/><stop offset=".35" stop-color="#A8AEB8"/><stop offset=".7" stop-color="#8E959F"/><stop offset="1" stop-color="#C4C9D0"/></linearGradient>
    <radialGradient id="gBrass" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#F7E08A"/><stop offset=".55" stop-color="#D9A93A"/><stop offset="1" stop-color="#9C7418"/></radialGradient>
    <linearGradient id="gShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset=".06" stop-color="#000" stop-opacity="0"/><stop offset=".94" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
  </defs>
  <rect width="${QW}" height="${H}" fill="url(#gPlate)"/><rect width="${QW}" height="${H}" fill="url(#gShade)"/>`;
  /* trilhos DIN com nervuras */
  for (let k = 0; k < 2 + nR; k++) {
    const yy = yT(k) + QBT + 44;
    s += `<rect x="36" y="${yy}" width="322" height="30" rx="2" fill="url(#gDin)" stroke="#5F656F"/>`;
    for (let i = 0; i < 10; i++) s += `<rect x="${46 + i * 31}" y="${yy + 10}" width="19" height="9" rx="4.5" fill="#6F7681"/>`;
    s += `<path d="M38 ${yy + 3}H356M38 ${yy + 27}H356" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>`;
  }
  /* barras de neutro e terra */
  rails.forEach((r, i) => {
    const yy = yT(2 + i), nb = yy + 168, pb = yy + 180;
    s += `<rect x="44" y="${nb - 4.5}" width="320" height="9" rx="3.5" fill="${QCOL.N}" stroke="#000" stroke-opacity=".4"/><rect x="44" y="${pb - 4.5}" width="332" height="9" rx="3.5" fill="${QCOL.T}" stroke="#000" stroke-opacity=".4"/><path d="M46 ${pb}H374" stroke="#F2D230" stroke-width="3.4" stroke-dasharray="7 7"/>`;
    for (let m = 0; m < r.length; m++) if (r[m] && r[m] !== "R") s += `<circle cx="${cX(m) - 10}" cy="${nb}" r="2.6" fill="#EAF4FD" stroke="#1D6FA8"/><circle cx="${cX(m) + 10}" cy="${pb}" r="2.6" fill="#EAF6EE" stroke="#1F7A3A"/>`;
  });
  /* ---------- fileira 1: disjuntor geral ---------- */
  const yg = yT(0) + QBT, gx = QX0 + QMW * 3, gw = QMW * 2;
  s += `<g class="dev${on("geral") ? " hl" : ""}" data-brk="geral" role="button" tabindex="0" aria-label="Disjuntor geral, ${RG.geral.In} A">
    ${qbody(gx, yg, gw, "#B42318")}${qtext(gx + gw / 2, yg + 14, "GERAL", 9.5, 800, "#022449")}${qtext(gx + gw / 2, yg + 43, RG.geral.In + "A", 15, 800, "#1b1f27")}${qtext(gx + gw / 2, yg + 55, "2 polos", 7.5, 600, "#59606B")}
    ${qscrew(gx + 19, yg + 66)}${qscrew(gx + 57, yg + 66)}${qlever(gx + gw / 2, yg + 74, 56, off.includes("geral"))}${on("geral") ? ring(gx + 1.5, yg, gw - 3, QBH) : ""}</g>`;
  /* ---------- fileira 2: DR e DPS ---------- */
  const yd = yT(1) + QBT, dx = QX0, dw = QMW * 3;
  s += `<g class="dev${on("dr") ? " hl" : ""}" data-brk="dr" role="button" tabindex="0" aria-label="DR, ${RG.dr.idn} mA">
    ${qbody(dx, yd, dw, "#1F6FD1")}${qtext(dx + dw / 2, yd + 14, "DR", 11, 800, "#022449")}${qtext(dx + dw / 2, yd + 40, RG.dr.In + "A", 14, 800, "#1b1f27")}${qtext(dx + dw / 2, yd + 53, RG.dr.idn + " mA", 9, 700, "#1F6FD1")}
    ${[0, 1, 2].map(m => qscrew(cX(m), yd + 66)).join("")}${qlever(dx + 36, yd + 74, 52, off.includes("dr"))}
    <rect x="${dx + 70}" y="${yd + 74}" width="36" height="30" rx="4" fill="#1F6FD1" stroke="#134B94"/><circle cx="${dx + 88}" cy="${yd + 89}" r="9.5" fill="#fff" stroke="#134B94"/>${qtext(dx + 88, yd + 93.4, "T", 12, 800, "#134B94")}
    ${on("dr") ? ring(dx + 1.5, yd, dw - 3, QBH) : ""}</g>`;
  for (let m = 5; m < 8; m++) {
    const xx = QX0 + QMW * m;
    s += `<g class="dev${on("dps") ? " hl" : ""}" data-brk="dps" role="button" tabindex="0" aria-label="DPS, proteção contra raios">
      <rect x="${xx + 1.5}" y="${yd}" width="${QMW - 3}" height="${QBH}" rx="5" fill="url(#gDps)" stroke="#7B828C"/><rect x="${xx + 1.5}" y="${yd}" width="${QMW - 3}" height="22" rx="5" fill="#CDD2D9" stroke="#7B828C"/>
      <rect x="${cX(m) - 9}" y="${yd + 34}" width="18" height="13" rx="2" fill="#2E9E4F" stroke="#14572A"/>${qtext(cX(m), yd + 62, "DPS", 10, 800, "#2B2F37")}${qtext(cX(m), yd + 74, RG.dps.uc + "V", 8, 600, "#3A4049")}${qtext(cX(m), yd + 84, RG.dps.imax + "kA", 8, 600, "#3A4049")}
      ${on("dps") ? ring(xx + 1.5, yd, QMW - 3, QBH) : ""}</g>`;
  }
  /* ---------- fileiras de circuitos ---------- */
  rails.forEach((r, i) => {
    const yy = yT(2 + i), y0 = yy + QBT;
    r.forEach((id, m) => {
      const x = QX0 + QMW * m;
      if (!id) return;
      if (id === "R") { s += `<rect x="${x + 1.5}" y="${y0}" width="${QMW - 3}" height="${QBH}" rx="5" fill="#C9CDD3" stroke="#7B828C" stroke-dasharray="4 3"/>${qtext(cX(m), y0 + 56, "vaga", 9, 600, "#555C67")}`; return; }
      const c = CS(id); if (!c) return;
      const isOff = off.includes(id);
      s += `<g class="dev${on(id) ? " hl" : ""}" data-brk="${id}" role="button" tabindex="0" aria-label="${id}: ${esc(c.nome)}, ${c.disj} A${isOff ? ", desligado" : ""}">
        ${qbody(x, y0, QMW, c.cor)}
        ${qtext(0, 0, `${id}  ${c.disj}A`, 10.5, 800, "#1b1f27", `transform="translate(${cX(m) + 3} ${y0 + 41}) rotate(-90)"`)}
        <text transform="translate(${cX(m) - 8} ${y0 + 41}) rotate(-90)" text-anchor="middle" font-size="6" font-weight="600" fill="#6B7280">C  ${RG.tensao}V  3kA</text>
        ${qscrew(cX(m), y0 + 66)}${qlever(cX(m), y0 + 74, 24, isOff)}${on(id) ? ring(x + 1.5, y0, QMW - 3, QBH) : ""}</g>`;
    });
  });
  /* ---------- fios ---------- */
  const g0 = yT(0), g1 = yT(1), top1 = fT(1), bot0 = bB(0), bot1 = bB(1);
  const barA = k => yT(k) + 6, barB = k => yT(k) + 16, nBar = k => yT(k) + 168, pBar = k => yT(k) + 180, endY = k => yT(k) + 204;
  const lastK = 1 + nR;
  s += `<text x="${QX0}" y="16" font-size="10" font-weight="800" fill="#F1F3F6">DO MEDIDOR</text>`;
  /* entrada */
  s += qwire([[364, 0], [364, g1 - 4], [cX(2), g1 - 4], [cX(2), top1 + 1]], "N");
  s += qwire([[376, 0], [376, pBar(lastK)]], "T");
  s += qwire([[180, 0], [180, fT(0) + 1]], "A") + qwire([[218, 0], [218, fT(0) + 1]], "B");
  s += qferr(180, fT(0)) + qferr(218, fT(0));
  /* geral -> DR e DPS */
  s += qwire([[180, bot0 + 20], [180, g1 - 20], [cX(0), g1 - 20], [cX(0), top1 + 1]], "A");
  s += qwire([[218, bot0 + 20], [218, g1 - 12], [cX(1), g1 - 12], [cX(1), top1 + 1]], "B");
  s += qwire([[180, g1 - 20], [cX(5), g1 - 20], [cX(5), top1 + 1]], "A");
  s += qwire([[218, g1 - 12], [cX(6), g1 - 12], [cX(6), top1 + 1]], "B");
  s += qwire([[cX(7), g1 - 4], [cX(7), top1 + 1]], "N");
  s += qdot(180, g1 - 20, "A") + qdot(218, g1 - 12, "B") + qdot(cX(7), g1 - 4, "N");
  [0, 1, 2, 5, 6, 7].forEach(m => s += qferr(cX(m), top1));
  s += qferr(180, bot0) + qferr(218, bot0);
  /* DPS ao terra */
  [5, 6, 7].forEach(m => s += qwire([[cX(m), bot1 + 4], [cX(m), g1 + 166]], "T"));
  s += qwire([[cX(5), g1 + 166], [376, g1 + 166]], "T");
  /* saídas do DR: troncos para as fileiras de circuitos */
  s += qwire([[cX(0), bot1 + 20], [cX(0), g1 + 176], [14, g1 + 176], [14, barA(lastK)]], "A");
  s += qwire([[cX(1), bot1 + 20], [cX(1), g1 + 186], [26, g1 + 186], [26, barB(lastK)]], "B");
  s += qwire([[cX(2), bot1 + 20], [cX(2), g1 + 196], [364, g1 + 196], [364, nBar(lastK)]], "N");
  [0, 1, 2].forEach(m => s += qferr(cX(m), bot1));
  /* barras de fase e ramais */
  rails.forEach((r, i) => {
    const k = 2 + i, yy = yT(k), last = cX(Math.max(0, r.length - 1)) + 10;
    s += qwire([[14, barA(k)], [last, barA(k)]], "A") + qwire([[26, barB(k)], [last, barB(k)]], "B");
    s += qdot(14, barA(k), "A") + qdot(26, barB(k), "B") + qdot(364, nBar(k), "N") + qdot(376, pBar(k), "T");
    r.forEach((id, m) => {
      if (!id || id === "R") return;
      const c = CS(id); if (!c) return;
      const x = cX(m), kf = c.fase === "A" ? "A" : "B", bar = kf === "A" ? barA(k) : barB(k), isOff = off.includes(id);
      s += qwire([[x, bar], [x, fT(k) + 1]], kf) + qdot(x, bar, kf) + qferr(x, fT(k));
      s += `<g opacity="${isOff ? .22 : 1}">` + qferr(x, bB(k)) +
        qwire([[x - 10, nBar(k)], [x - 10, endY(k) - 12]], "N", 5) + qwire([[x + 10, pBar(k)], [x + 10, endY(k) - 12]], "T", 5) + qwire([[x, bB(k) + 20], [x, endY(k) - 12]], kf, 5.2) +
        qferrS(x - 10, endY(k) - 14, "N") + qferrS(x + 10, endY(k) - 14, "T") + qferrS(x, endY(k) - 14, kf) + `</g>`;
      s += `<rect x="${x - 16}" y="${endY(k) + 4}" width="32" height="14" rx="7" fill="${isOff ? "#6B7280" : c.cor}" stroke="#000" stroke-opacity=".35"/>${qtext(x, endY(k) + 14, isOff ? "sem luz" : id, isOff ? 6.6 : 8.6, 800, "#fff")}`;
    });
  });
  s += `</svg>`;
  const vb = opts.onlyTop ? `0 0 ${QW} ${g1 - 2}` : opts.onlyBottom ? `0 ${yT(2) - 12} ${QW} ${H - yT(2) + 12}` : null;
  if (vb) s = s.replace(`viewBox="0 0 ${QW} ${H}"`, `viewBox="${vb}"`);
  const leg = opts.onlyTop ? "" : `<div class="board-leg"><span><i style="background:${QCOL.A}"></i>Fase A</span><span><i style="background:${QCOL.B}"></i>Fase B</span><span><i style="background:${QCOL.N}"></i>Neutro</span><span><i style="background:${QCOL.T}"></i>Terra</span></div>`;
  return `<div class="board${hl.length ? " dim" : ""}">${s}${leg}</div>`;
}
