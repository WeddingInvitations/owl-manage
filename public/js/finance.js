// Vista "Finanzas": análisis basado SOLO en los extractos del banco
// (colecciones bank_movements, bank_rules y bank_imports, solo OWNER).
import { db, auth } from "./firebase.js";
import {
  collection, getDocs, doc, writeBatch, updateDoc, addDoc, deleteDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import { showToast } from "./toast.js";
import {
  CATEGORIES, enrich, monthlySeries, monthBreakdown, recurringExpenses, qualityReport, planImport,
  counterpartyKey, lastMonths, shiftMonth, parseCsv, parseStatementMatrix, isNorma43,
  parseNorma43, finalizeParsed, normalizeText,
} from "./finance-core.mjs?v=20261211caixa1";

const $ = (id) => document.getElementById(id);
const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const fmt = (n) => eur.format(Number(n) || 0);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const esDate = (d) => (d ? d.split("-").reverse().join("/") : "—");
const today = () => new Date().toISOString().slice(0, 10);
const monthLabel = (key) => {
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { month: "short", year: "2-digit" }).format(new Date(y, m - 1, 1));
};
const monthLong = (key) => {
  const [y, m] = key.split("-").map(Number);
  const s = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const state = { bound: false, month: null, raw: [], rules: [], imports: [], rows: [], filter: "" };

async function readCollection(name) {
  const snap = await getDocs(collection(db, name));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

async function loadAll() {
  const [raw, rules, imports] = await Promise.all([
    readCollection("bank_movements"), readCollection("bank_rules"), readCollection("bank_imports"),
  ]);
  state.raw = raw;
  state.rules = rules;
  state.imports = imports;
  recompute();
  if (!state.month) {
    const last = raw.reduce((a, m) => (m.date > a ? m.date : a), "");
    state.month = last ? last.slice(0, 7) : today().slice(0, 7);
  }
}

function recompute() {
  state.rows = enrich(state.raw, state.rules);
}

// ---------- Render ----------

function renderMonthOptions() {
  const select = $("financeMonthSelect");
  if (!select) return;
  const newest = [today().slice(0, 7), state.month].sort().at(-1);
  const months = lastMonths(newest, 24).reverse();
  select.innerHTML = months.map((m) => `<option value="${m}" ${m === state.month ? "selected" : ""}>${monthLong(m)}</option>`).join("");
}

function delta(now, before) {
  if (!before) return `<span class="finance-delta">sin datos del mes anterior</span>`;
  const pct = ((now - before) / Math.abs(before)) * 100;
  const arrow = pct > 0 ? "▲" : pct < 0 ? "▼" : "•";
  return `<span class="finance-delta">${arrow} ${Math.abs(pct).toFixed(0)} % vs ${monthLabel(shiftMonth(state.month, -1))}</span>`;
}

function renderQualityBanner(q) {
  if (!state.raw.length) { $("financeQualityBanner").innerHTML = ""; return; }
  const chips = [];
  const staleLevel = q.stale > 35 ? "bad" : q.stale > 10 ? "warn" : "ok";
  chips.push([staleLevel, `Último movimiento: ${esDate(q.last)}${q.stale > 0 ? ` (hace ${q.stale} días)` : ""}`]);
  chips.push(q.balanceBreaks.length
    ? ["bad", `${q.balanceBreaks.length} descuadre${q.balanceBreaks.length > 1 ? "s" : ""} de saldo`]
    : q.withoutBalance === state.raw.length ? ["warn", "Sin saldos para verificar"] : ["ok", "Saldos cuadran"]);
  const badGaps = q.gaps.filter((g) => g.balanceOk !== true);
  chips.push(badGaps.length ? ["warn", `${badGaps.length} hueco${badGaps.length > 1 ? "s" : ""} entre extractos`] : ["ok", "Sin huecos"]);
  chips.push(q.duplicates.length ? ["warn", `${q.duplicates.length} posible${q.duplicates.length > 1 ? "s" : ""} duplicado${q.duplicates.length > 1 ? "s" : ""}`] : ["ok", "Sin duplicados"]);
  const icon = { ok: "✓", warn: "!", bad: "✕" };
  $("financeQualityBanner").innerHTML = `<a href="#financeQuality" class="finance-chips" aria-label="Ver control de calidad">${chips.map(([lvl, text]) => `<span class="finance-chip finance-chip-${lvl}"><b aria-hidden="true">${icon[lvl]}</b>${esc(text)}</span>`).join("")}</a>`;
}

function renderKpis(series) {
  const cur = series.at(-1);
  const prev = series.at(-2);
  const b = monthBreakdown(state.rows, state.month);
  const balance = cur.endBalance;
  const balanceNote = balance === null ? "el extracto no trae saldo"
    : prev?.endBalance != null ? `${balance - prev.endBalance >= 0 ? "+" : ""}${fmt(balance - prev.endBalance)} en el mes` : "según el extracto";
  $("financeKpis").innerHTML = `
    <div class="finance-kpi"><p class="label">Entradas</p><p class="value">${fmt(cur.income)}</p>${delta(cur.income, prev?.income)}</div>
    <div class="finance-kpi"><p class="label">Salidas</p><p class="value">${fmt(cur.expenses)}</p>${delta(cur.expenses, prev?.expenses)}</div>
    <div class="finance-kpi"><p class="label">Resultado</p><p class="value ${cur.result < 0 ? "finance-neg" : "finance-pos"}">${fmt(cur.result)}</p>${delta(cur.result, prev?.result)}</div>
    <div class="finance-kpi"><p class="label">Saldo a fin de mes</p><p class="value">${balance === null ? "—" : fmt(balance)}</p><span class="finance-delta">${balanceNote}</span></div>
    <div class="finance-kpi"><p class="label">Sin categorizar</p><p class="value">${fmt(b.uncategorized)}</p><span class="finance-delta">en "Otros ingresos/gastos"</span></div>`;
  $("financeKpiNote").textContent = cur.internal ? `Traspasos entre cuentas propias este mes: ${fmt(cur.internal)}. No cuentan en el resultado.` : "";
}

function niceTop(max) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(1, max))));
  return Math.ceil(max / p) * p;
}
const axisLabel = (t) => (Math.abs(t) >= 1000 ? `${(t / 1000).toLocaleString("es-ES")}k` : t.toLocaleString("es-ES"));

function renderTrend(series) {
  const W = 720, H = 240, padL = 56, padB = 28, padT = 12, padR = 8;
  const top = niceTop(Math.max(1, ...series.flatMap((s) => [s.income, s.expenses])));
  const plotH = H - padB - padT;
  const groupW = (W - padL - padR) / series.length;
  const barW = Math.max(4, Math.min(18, groupW / 2 - 5));
  const y = (v) => padT + plotH - (Math.max(0, v) / top) * plotH;
  const bar = (x, v, cls) => {
    const yy = y(v);
    const h = padT + plotH - yy;
    if (h < 1) return "";
    const r = Math.min(4, h);
    return `<path class="${cls}" d="M${x},${padT + plotH} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + barW - r} Q${x + barW},${yy} ${x + barW},${yy + r} V${padT + plotH} Z"/>`;
  };
  const groups = series.map((s, i) => {
    const gx = padL + i * groupW;
    const cx = gx + groupW / 2;
    const tip = `${monthLong(s.month)} · Entradas ${fmt(s.income)} · Salidas ${fmt(s.expenses)} · Resultado ${fmt(s.result)}`;
    return `<g class="finance-group ${s.month === state.month ? "is-selected" : ""}" data-month="${s.month}" tabindex="0" role="button" aria-label="${esc(tip)}">
      <title>${esc(tip)}</title>
      <rect class="finance-hit" x="${gx}" y="${padT}" width="${groupW}" height="${plotH + padB}"/>
      ${bar(cx - barW - 1, s.income, "finance-bar-income")}${bar(cx + 1, s.expenses, "finance-bar-expense")}
      <text class="finance-axis" x="${cx}" y="${H - 8}" text-anchor="middle">${monthLabel(s.month)}</text></g>`;
  }).join("");
  $("financeTrend").innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="finance-chart" role="img" aria-label="Entradas y salidas del banco, 12 meses">
    ${[0, 0.25, 0.5, 0.75, 1].map((t) => `<line class="finance-grid" x1="${padL}" x2="${W - padR}" y1="${y(t * top)}" y2="${y(t * top)}"/><text class="finance-axis" x="${padL - 6}" y="${y(t * top) + 4}" text-anchor="end">${axisLabel(t * top)}</text>`).join("")}
    ${groups}</svg>`;
  $("financeTrendTable").innerHTML = `<table class="table"><thead><tr><th>Mes</th><th>Entradas</th><th>Salidas</th><th>Resultado</th><th>Saldo fin de mes</th><th>Movs.</th></tr></thead><tbody>
    ${series.slice().reverse().map((s) => `<tr><td>${monthLong(s.month)}</td><td>${fmt(s.income)}</td><td>${fmt(s.expenses)}</td><td class="${s.result < 0 ? "finance-neg" : ""}">${fmt(s.result)}</td><td>${s.endBalance === null ? "—" : fmt(s.endBalance)}</td><td>${s.count}</td></tr>`).join("")}
    </tbody></table>`;
  $("financeTrend").querySelectorAll(".finance-group").forEach((g) => {
    const select = () => { state.month = g.dataset.month; renderMonthOptions(); renderAll(); };
    g.addEventListener("click", select);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } });
  });
}

function renderBalanceChart(series) {
  const points = series.filter((s) => s.endBalance !== null);
  const box = $("financeBalance");
  if (points.length < 2) {
    box.innerHTML = `<p class="muted">Hace falta el saldo de al menos dos meses (los extractos en Excel y Norma 43 lo incluyen).</p>`;
    return;
  }
  const W = 720, H = 180, padL = 56, padB = 28, padT = 22, padR = 16;
  const vals = points.map((p) => p.endBalance);
  const lo = Math.min(0, ...vals);
  const hi = niceTop(Math.max(...vals));
  const x = (i) => padL + (i + 0.5) * ((W - padL - padR) / series.length);
  const y = (v) => padT + (H - padT - padB) * (1 - (v - lo) / (hi - lo || 1));
  const idx = (m) => series.findIndex((s) => s.month === m);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(idx(p.month)).toFixed(1)},${y(p.endBalance).toFixed(1)}`).join(" ");
  const last = points.at(-1);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="finance-chart" role="img" aria-label="Saldo a fin de mes">
    ${[0, 0.5, 1].map((t) => { const v = lo + t * (hi - lo); return `<line class="finance-grid" x1="${padL}" x2="${W - padR}" y1="${y(v)}" y2="${y(v)}"/><text class="finance-axis" x="${padL - 6}" y="${y(v) + 4}" text-anchor="end">${axisLabel(Math.round(v))}</text>`; }).join("")}
    <path class="finance-line" d="${path}"/>
    ${points.map((p) => `<circle class="finance-dot ${p.month === state.month ? "is-selected" : ""}" cx="${x(idx(p.month))}" cy="${y(p.endBalance)}" r="4"><title>${monthLong(p.month)}: ${fmt(p.endBalance)}</title></circle>`).join("")}
    <text class="finance-axis finance-axis-strong" x="${x(idx(last.month))}" y="${y(last.endBalance) - 10}" text-anchor="end">${fmt(last.endBalance)}</text>
    ${series.map((s, i) => `<text class="finance-axis" x="${x(i)}" y="${H - 8}" text-anchor="middle">${monthLabel(s.month)}</text>`).join("")}
  </svg>`;
}

function barList(items, total, emptyText, showAvg, kind) {
  if (!items.length) return `<p class="muted">${emptyText}</p>`;
  const max = Math.max(...items.map((x) => Math.max(x.value, x.avg3 || 0)), 1);
  return `<ul class="finance-bars finance-bars-${kind}">${items.map((x) => {
    let note = "";
    if (showAvg && x.avg3) {
      const diff = x.value - x.avg3;
      const pct = (diff / x.avg3) * 100;
      const strong = Math.abs(pct) >= 25 && Math.abs(diff) >= 50;
      note = `<span class="finance-avg ${strong ? "is-strong" : ""}">media 3 meses ${fmt(x.avg3)}${strong ? ` · ${pct > 0 ? "▲" : "▼"} ${Math.abs(pct).toFixed(0)} %` : ""}</span>`;
    }
    return `<li><div class="finance-bars-row"><span>${esc(x.name)}</span><span>${fmt(x.value)} <span class="muted">${total > 0 && x.value > 0 ? Math.round((x.value / total) * 100) + " %" : ""}</span></span></div>
      <div class="finance-bars-track">${x.value > 0 ? `<div class="finance-bars-fill" style="width:${(x.value / max) * 100}%"></div>` : ""}${showAvg && x.avg3 > 0 ? `<i class="finance-bars-avg" style="left:${Math.min(99.5, (x.avg3 / max) * 100)}%" title="Media de los 3 meses anteriores"></i>` : ""}</div>${note}</li>`;
  }).join("")}</ul>`;
}

function renderBreakdowns() {
  const b = monthBreakdown(state.rows, state.month);
  $("financeByChannel").innerHTML = barList(b.incomeByChannel.filter((x) => x.value), b.income, "Sin entradas este mes.", false, "income");
  $("financeByCategory").innerHTML = barList(b.expensesByCategory, b.expenses, "Sin salidas este mes.", b.hasPrevData, "expense");
}

function renderRecurring() {
  const list = recurringExpenses(state.rows, state.month);
  const box = $("financeRecurring");
  if (!list.length) { box.innerHTML = `<p class="muted">Hacen falta al menos 3 meses de extractos para detectar gastos fijos.</p>`; return; }
  const total = list.reduce((a, x) => a + x.avg, 0);
  box.innerHTML = `<p class="finance-recurring-total">≈ ${fmt(total)} al mes en ${list.length} gastos fijos</p>
    <div class="table-responsive"><table class="table"><thead><tr><th>Concepto</th><th>Categoría</th><th>Media/mes</th><th>Meses (de 6)</th><th>Último cargo</th></tr></thead><tbody>
    ${list.map((x) => `<tr><td>${esc(x.label)}</td><td>${esc(x.category)}</td><td>${fmt(x.avg)}</td><td>${x.months}</td><td>${esDate(x.lastDate)} · ${fmt(x.lastAmount)}${x.inSelectedMonth ? "" : ' <span class="finance-chip finance-chip-warn">no cargado este mes</span>'}</td></tr>`).join("")}
    </tbody></table></div>`;
}

const categoryOptions = (selected) => CATEGORIES.map((c) => `<option value="${esc(c.name)}" ${c.name === selected ? "selected" : ""}>${esc(c.name)}</option>`).join("");

function renderMovements() {
  const filter = normalizeText(state.filter);
  const rows = state.rows
    .filter((m) => m.month === state.month)
    .filter((m) => !filter || normalizeText(`${m.description} ${m.category}`).includes(filter))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.seq ?? 0) - (a.seq ?? 0));
  const box = $("financeMovements");
  if (!rows.length) {
    box.innerHTML = `<p class="muted">${state.filter ? "Ningún movimiento coincide con el filtro." : `No hay movimientos importados de ${monthLong(state.month)}.`}</p>`;
    return;
  }
  box.innerHTML = `<div class="table-responsive"><table class="table finance-mov-table"><thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Importe</th><th>Saldo</th><th></th></tr></thead><tbody>
    ${rows.map((m) => `<tr class="${m.type === "interno" ? "finance-row-muted" : ""}"><td>${esDate(m.date)}</td><td>${esc(m.description)}</td>
      <td><select data-cat="${esc(m.id)}" aria-label="Categoría">${categoryOptions(m.category)}</select>${m.categoryManual ? ' <span class="muted small" title="Categoría puesta a mano">✎</span>' : ""}</td>
      <td class="${m.amount < 0 ? "finance-neg" : "finance-pos"}">${fmt(m.amount)}</td><td>${m.balance == null ? "—" : fmt(m.balance)}</td>
      <td><button class="btn ghost small" type="button" data-rule="${esc(m.id)}" title="Crear una regla a partir de este movimiento">+ regla</button></td></tr>`).join("")}
    </tbody></table></div>`;

  box.querySelectorAll("[data-cat]").forEach((sel) => sel.addEventListener("change", async () => {
    const mov = state.raw.find((m) => m.id === sel.dataset.cat);
    if (!mov) return;
    try {
      await updateDoc(doc(db, "bank_movements", mov.id), { category: sel.value, categoryManual: true, updatedAt: serverTimestamp() });
      mov.category = sel.value;
      mov.categoryManual = true;
      recompute();
      renderAll();
    } catch (error) { alert("No se pudo guardar la categoría: " + permissionHint(error)); }
  }));
  box.querySelectorAll("[data-rule]").forEach((btn) => btn.addEventListener("click", () => {
    const mov = state.rows.find((m) => m.id === btn.dataset.rule);
    if (!mov) return;
    $("financeRuleKeyword").value = counterpartyKey(mov.description);
    $("financeRuleCategory").value = mov.category;
    $("financeRuleSign").value = mov.amount < 0 ? "-1" : "1";
    $("financeRules").scrollIntoView({ behavior: "smooth", block: "center" });
    $("financeRuleKeyword").focus();
  }));
}

function renderRules() {
  const list = $("financeRuleList");
  const select = $("financeRuleCategory");
  select.innerHTML = categoryOptions(select.value || "Otros gastos");
  if (!state.rules.length) { list.innerHTML = `<p class="muted small">Aún no hay reglas propias; se usan las de serie.</p>`; return; }
  const signLabel = { "1": "entradas", "-1": "salidas", "0": "entradas y salidas" };
  const applied = (r) => state.rows.filter((m) => !m.categoryManual && m.category === r.category && normalizeText(m.description).includes(normalizeText(r.keyword))).length;
  list.innerHTML = `<ul class="finance-rule-list">${state.rules.slice().sort((a, b) => a.keyword.localeCompare(b.keyword)).map((r) => `
    <li><span>Si el concepto contiene <b>"${esc(r.keyword)}"</b> (${signLabel[String(r.sign ?? 0)]}) → <b>${esc(r.category)}</b> <span class="muted small">· ${applied(r)} movimientos</span></span>
    <button class="btn ghost small" type="button" data-del-rule="${esc(r.id)}">Quitar</button></li>`).join("")}</ul>`;
  list.querySelectorAll("[data-del-rule]").forEach((btn) => btn.addEventListener("click", async () => {
    if (!confirm("¿Quitar esta regla?")) return;
    try {
      await deleteDoc(doc(db, "bank_rules", btn.dataset.delRule));
      state.rules = state.rules.filter((r) => r.id !== btn.dataset.delRule);
      recompute();
      renderAll();
    } catch (error) { alert("No se pudo quitar la regla: " + permissionHint(error)); }
  }));
}

function renderQuality(q) {
  const box = $("financeQualityDetail");
  if (!state.raw.length) { box.innerHTML = `<p class="muted">Importa un extracto para empezar.</p>`; return; }
  const parts = [`<p>Periodo importado: <b>${esDate(q.first)}</b> → <b>${esDate(q.last)}</b> · ${state.raw.length} movimientos${q.withoutBalance ? ` · ${q.withoutBalance} sin saldo` : ""}.</p>`];
  if (q.stale > 35) parts.push(`<p class="finance-alert finance-alert-bad">El último movimiento es de hace ${q.stale} días: falta importar el extracto más reciente.</p>`);
  if (q.balanceBreaks.length) {
    parts.push(`<h4>Descuadres de saldo</h4><p class="muted small">El saldo de cada día debería ser el del día anterior más lo movido. Si no cuadra, falta o sobra algún movimiento. Diferencia positiva: falta una entrada o sobra una salida; negativa: al revés.</p>
      <div class="table-responsive"><table class="table"><thead><tr><th>Entre</th><th>Saldo esperado</th><th>Saldo del banco</th><th>Diferencia</th></tr></thead><tbody>
      ${q.balanceBreaks.map((b) => `<tr><td>${esDate(b.from)} → ${esDate(b.to)}</td><td>${fmt(b.expected)}</td><td>${fmt(b.actual)}</td><td class="finance-neg">${fmt(b.diff)}</td></tr>`).join("")}</tbody></table></div>`);
  } else if (q.withoutBalance < state.raw.length) {
    parts.push(`<p class="finance-alert finance-alert-ok">✓ La cadena de saldos cuadra: no falta ni sobra ningún movimiento en los días con saldo.</p>`);
  }
  if (q.gaps.length) {
    parts.push(`<h4>Huecos entre extractos</h4><ul class="finance-plain-list">${q.gaps.map((g) => `<li>${esDate(g.from)} → ${esDate(g.to)} (${g.days} días): ${g.balanceOk === true ? "el saldo cuadra a ambos lados, así que no hubo movimientos." : g.balanceOk === false ? "<b>el saldo no cuadra: importa el extracto de esas fechas.</b>" : "no hay saldo para comprobarlo; importa ese periodo por si acaso."}</li>`).join("")}</ul>`);
  }
  if (q.duplicates.length) {
    parts.push(`<h4>Posibles duplicados</h4><p class="muted small">Mismo día e importe en archivos distintos. Si es el mismo movimiento, borra una de las copias.</p>
      <div class="table-responsive"><table class="table"><thead><tr><th>Fecha</th><th>Concepto</th><th>Importe</th><th>Archivo</th><th></th></tr></thead><tbody>
      ${q.duplicates.flat().map((m) => `<tr><td>${esDate(m.date)}</td><td>${esc(m.description)}</td><td>${fmt(m.amount)}</td><td class="small">${esc(m.sourceFile || "—")}</td><td><button class="btn ghost small" type="button" data-del-mov="${esc(m.id)}">Borrar</button></td></tr>`).join("")}</tbody></table></div>`);
  }
  if (!q.gaps.length && !q.duplicates.length && !q.balanceBreaks.length && q.stale <= 35 && q.withoutBalance === state.raw.length) parts.push(`<p class="muted">Sin incidencias, aunque sin saldos no se puede verificar que no falte nada.</p>`);
  box.innerHTML = parts.join("");
  box.querySelectorAll("[data-del-mov]").forEach((btn) => btn.addEventListener("click", async () => {
    const mov = state.raw.find((m) => m.id === btn.dataset.delMov);
    if (!mov || !confirm(`¿Borrar "${mov.description}" (${fmt(mov.amount)}) del ${esDate(mov.date)}, importado de ${mov.sourceFile || "?"}?`)) return;
    try {
      await deleteDoc(doc(db, "bank_movements", mov.id));
      state.raw = state.raw.filter((m) => m.id !== mov.id);
      recompute();
      renderAll();
    } catch (error) { alert("No se pudo borrar: " + permissionHint(error)); }
  }));
}

function renderAll() {
  const series = monthlySeries(state.rows, lastMonths(state.month, 12));
  const q = qualityReport(state.raw, { today: today(), imports: state.imports });
  $("financeMonthTitle").textContent = monthLong(state.month);
  const empty = !state.raw.length;
  $("financeEmpty").classList.toggle("hidden", !empty);
  $("financeContent").classList.toggle("hidden", empty);
  renderQualityBanner(q);
  renderQuality(q);
  renderRules();
  if (empty) return;
  renderKpis(series);
  renderTrend(series);
  renderBalanceChart(series);
  renderBreakdowns();
  renderRecurring();
  renderMovements();
  // En móvil los gráficos se desplazan en horizontal: mostrar los meses más recientes.
  for (const id of ["financeTrend", "financeBalance"]) { const el = $(id); if (el) el.scrollLeft = el.scrollWidth; }
}

// ---------- Importación ----------

async function readStatementFile(file) {
  const name = file.name.toLowerCase();
  if (/\.(xlsx|xls|ods)$/.test(name)) {
    if (!window.XLSX) throw new Error("No se ha cargado la librería de Excel. Recarga la página.");
    const wb = window.XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const matrix = window.XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, raw: true, defval: "" });
      try { return parseStatementMatrix(matrix); } catch (e) { /* siguiente hoja */ }
    }
    throw new Error("No encuentro las columnas de fecha e importe en ninguna hoja del Excel.");
  }
  const buffer = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); } catch { text = new TextDecoder("windows-1252").decode(buffer); }
  if (isNorma43(text)) return parseNorma43(text);
  return parseStatementMatrix(parseCsv(text));
}

async function importStatement(file) {
  const status = $("financeImportStatus");
  status.textContent = `Leyendo ${file.name}…`;
  const parsed = finalizeParsed(await readStatementFile(file));
  if (!parsed.length) throw new Error("El archivo no contiene movimientos.");
  const from = parsed[0].date;
  const to = parsed.at(-1).date;
  const plan = planImport(state.raw, parsed);
  const withBalance = parsed.some((m) => m.balance != null);
  if (!plan.fresh.length && !plan.suspected.length) {
    status.textContent = `Ese extracto ya estaba importado entero (${parsed.length} movimientos).`;
    return;
  }
  const summary = `${file.name}\n${parsed.length} movimientos del ${esDate(from)} al ${esDate(to)}${withBalance ? "" : " (sin columna de saldo: no se podrá verificar)"}.\n\n` +
    `• ${plan.fresh.length} nuevos\n• ${plan.already.length} ya estaban importados\n• ${plan.suspected.length} parecen duplicados de otro archivo (no se importan)`;
  if (!confirm(`${summary}\n\n¿Importar los ${plan.fresh.length} nuevos?`)) { status.textContent = "Importación cancelada."; return; }
  let toWrite = plan.fresh;
  if (plan.suspected.length) {
    const sample = plan.suspected.slice(0, 8).map((m) => `${esDate(m.date)}  ${fmt(m.amount)}  ${m.description}`).join("\n");
    if (confirm(`Estos ${plan.suspected.length} movimientos coinciden en día e importe con otros ya importados de otro archivo:\n\n${sample}${plan.suspected.length > 8 ? "\n…" : ""}\n\nNormalmente es el mismo movimiento en otro formato. ¿Importarlos IGUALMENTE?\n(Cancelar = no importarlos, lo recomendado)`)) {
      toWrite = [...toWrite, ...plan.suspected];
    }
  }
  const batchId = `${new Date().toISOString()}_${file.name}`.slice(0, 120);
  for (let i = 0; i < toWrite.length; i += 400) {
    const batch = writeBatch(db);
    toWrite.slice(i, i + 400).forEach(({ id, ...m }) => {
      batch.set(doc(db, "bank_movements", id), {
        date: m.date, valueDate: m.valueDate || null, description: m.description, amount: m.amount,
        balance: m.balance ?? null, seq: m.seq, importBatch: batchId, sourceFile: file.name,
        importedAt: serverTimestamp(), importedBy: auth.currentUser?.uid || null,
      });
    });
    await batch.commit();
  }
  await addDoc(collection(db, "bank_imports"), {
    file: file.name, from, to, count: parsed.length, added: toWrite.length, alreadyImported: plan.already.length,
    suspectedSkipped: plan.suspected.length - (toWrite.length - plan.fresh.length), importBatch: batchId,
    importedAt: serverTimestamp(), importedBy: auth.currentUser?.uid || null,
  });
  showToast?.(`${toWrite.length} movimientos importados`, "success");
  state.month = to.slice(0, 7);
  await refresh();
  status.textContent = `Importados ${toWrite.length} movimientos de ${file.name} (${esDate(from)} → ${esDate(to)}).`;
}

function permissionHint(error) {
  return /permission|insufficient/i.test(String(error?.code || error?.message))
    ? "Sin permiso en Firestore. Comprueba que tu usuario es OWNER y que las reglas de Firestore están desplegadas (las despliega el pipeline al hacer merge en main)."
    : (error?.message || String(error));
}

// ---------- Entrada ----------

function bindOnce() {
  if (state.bound) return;
  state.bound = true;
  $("financeMonthSelect")?.addEventListener("change", (e) => { state.month = e.target.value; renderAll(); });
  $("financeRefreshBtn")?.addEventListener("click", () => refresh().catch((e) => { $("financeImportStatus").textContent = permissionHint(e); }));
  $("financeImportBtn")?.addEventListener("click", () => $("financeImportFile")?.click());
  $("financeEmptyImportBtn")?.addEventListener("click", () => $("financeImportFile")?.click());
  $("financeImportFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { await importStatement(file); } catch (error) {
      console.error(error);
      $("financeImportStatus").textContent = "Error: " + permissionHint(error);
    }
  });
  $("financeMovFilter")?.addEventListener("input", (e) => { state.filter = e.target.value; renderMovements(); });
  $("financeRuleForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const keyword = normalizeText($("financeRuleKeyword").value);
    if (keyword.length < 3) { alert("Escribe al menos 3 letras del concepto."); return; }
    const rule = { keyword, category: $("financeRuleCategory").value, sign: Number($("financeRuleSign").value) };
    try {
      const ref = await addDoc(collection(db, "bank_rules"), { ...rule, createdAt: serverTimestamp(), createdBy: auth.currentUser?.uid || null });
      state.rules.push({ id: ref.id, ...rule });
      $("financeRuleKeyword").value = "";
      recompute();
      const applied = state.rows.filter((m) => !m.categoryManual && normalizeText(m.description).includes(keyword) && m.category === rule.category).length;
      showToast?.(`Regla guardada · se aplica a ${applied} movimientos`, "success");
      renderAll();
    } catch (error) { alert("No se pudo guardar la regla: " + permissionHint(error)); }
  });
}

export async function refresh() {
  await loadAll();
  renderMonthOptions();
  renderAll();
}

export async function initializeFinance() {
  bindOnce();
  try {
    await refresh();
  } catch (error) {
    console.error("[Finanzas]", error);
    $("financeImportStatus").textContent = "No se pudieron cargar los movimientos: " + permissionHint(error);
  }
}
