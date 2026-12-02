/* =====================================================================
   Aplica as alterações feitas na Área da equipe Voltec (guardadas neste navegador)
   por cima de dados.js. Roda antes do programa, para que cálculos e 3D já usem os dados novos.
   Se as alterações estiverem incoerentes, são ignoradas e o RG abre com dados.js.
   ===================================================================== */
(function () {
  try {
    const raw = localStorage.getItem("rg-ovr-" + RG.id);
    if (!raw) return;
    const o = JSON.parse(raw);
    const circ = o.circuitos || RG.circuitos, rooms = o.comodos || RG.comodos, pts = o.pontos || RG.pontos;
    const ids = new Set(circ.map(c => c.id)), rids = new Set(rooms.map(r => r.id));
    const ok = circ.length && rooms.length && pts.length && pts.every(p => ids.has(p.c) && rids.has(p.com)) && circ.every(c => pts.some(p => p.c === c.id));
    if (!ok) { RG._ovrErro = "As alterações guardadas neste navegador estão incompletas e foram ignoradas."; return; }
    if (o.dados) Object.keys(o.dados).forEach(k => {
      const v = o.dados[k];
      if (v && typeof v === "object" && !Array.isArray(v) && RG[k] && typeof RG[k] === "object") Object.assign(RG[k], v); else RG[k] = v;
    });
    ["comodos", "pontos", "circuitos", "qd", "quadro", "reservas", "aparelhos", "padrao"].forEach(k => { if (o[k] !== undefined) RG[k] = o[k]; });
    RG.fotos = o.comodos ? (o.fotos || []) : RG.fotos.concat(o.fotos || []);
    RG._ovr = o;
  } catch (e) { RG._ovrErro = "Não consegui ler as alterações guardadas neste navegador."; }
})();
