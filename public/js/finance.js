// Vista "Finanzas": cuadro de mando del box con datos en vivo de Firestore
// + extractos bancarios importados a mano (colección bank_movements).
import { db, auth } from "./firebase.js";
import {
  collection, getDocs, doc, writeBatch, updateDoc, serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.4/firebase-firestore.js";
import { addExpense } from "./data.js";
import { showToast } from "./toast.js";
import {
  PROGRAM_SOURCES, CATEGORY_RULES, buildIncomeRows, buildExpenseRows, monthlySeries, monthBreakdown,
  pendingFees, lastMonths, shiftMonth, round2, parseCsv, parseStatementMatrix, isNorma43, parseNorma43,
  withStableIds, categorizeMovements, reconcileMonth,
} from "./finance-core.mjs?v=20261211finanzas1";

const $ = (id) => document.getElementById(id);
const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const fmt = (n) => eur.format(Number(n) || 0);
const monthLabel = (key) => {
  if (!/^\d{4}-\d{2}$/.test(key)) return key;
  const [y, m] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { month: "short", year: "2-digit" }).format(new Date(y, m - 1, 1));
};
const monthLong = (key) => {
  const [y, m] = key.split("-").map(Number);
  const s = new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const currentMonth = () => new Date().toISOString().slice(0, 7);

const state = {
  loaded: false,
  bound: false,
  month: currentMonth(),
  includeEmployees: false,
  raw: null,
  incomeRows: [],
  expenseRows: [],
  bank: [],
};

async function readCollection(name) {
  try {
    const snap = await getDocs(collection(db, name));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.warn(`[Finanzas] No se pudo leer ${name}:`, error);
    return [];
  }
}

async function loadAll() {
  const names = [
    "payments", "expenses", "sales", "employee_payments", "bank_movements",
    ...PROGRAM_SOURCES.map((s) => s.collection),
    ...PROGRAM_SOURCES.map((s) => s.athletes),
  ];
  const results = await Promise.all(names.map(readCollection));
  const raw = Object.fromEntries(names.map((n, i) => [n, results[i]]));
  state.raw = raw;
  state.bank = raw.bank_movements;
  recompute();
  state.loaded = true;
}

function recompute() {
  const raw = state.raw;
  const programMonths = Object.fromEntries(PROGRAM_SOURCES.map((s) => [s.collection, raw[s.collection]]));
  state.programMonths = programMonths;
  state.athletesByCollection = Object.fromEntries(PROGRAM_SOURCES.map((s) => [s.athletes, raw[s.athletes]]));
  state.incomeRows = buildIncomeRows({ programMonths, payments: raw.payments, sales: raw.sales });
  state.expenseRows = buildExpenseRows({
    expenses: raw.expenses, employeePayments: raw.employee_payments, includeEmployeePayments: state.includeEmployees,
  });
}

// ---------- Render ----------

function renderMonthOptions() {
  const select = $("financeMonthSelect");
  if (!select) return;
  const months = lastMonths(currentMonth(), 24).reverse();
  select.innerHTML = months.map((m) => `<option value="${m}" ${m === state.month ? "selected" : ""}>${monthLong(m)}</option>`).join("");
}

function delta(now, before) {
  if (!before) return "";
  const pct = ((now - before) / Math.abs(before)) * 100;
  const sign = pct > 0 ? "▲" : pct < 0 ? "▼" : "•";
  return `<span class="finance-delta">${sign} ${Math.abs(pct).toFixed(0)} % vs mes anterior</span>`;
}

function renderKpis() {
  const b = monthBreakdown(state.incomeRows, state.expenseRows, state.month);
  const p = monthBreakdown(state.incomeRows, state.expenseRows, shiftMonth(state.month, -1));
  const result = round2(b.income - b.expenses);
  const prevResult = round2(p.income - p.expenses);
  const margin = b.income ? (result / b.income) * 100 : 0;
  const pending = pendingFees({ programMonths: state.programMonths, athletesByCollection: state.athletesByCollection, month: state.month });
  const pendingTotal = pending.reduce((a, x) => a + x.amount, 0);
  $("financeKpis").innerHTML = `
    <div class="finance-kpi"><p class="label">Ingresos</p><p class="value">${fmt(b.income)}</p>${delta(b.income, p.income)}</div>
    <div class="finance-kpi"><p class="label">Gastos</p><p class="value">${fmt(b.expenses)}</p>${delta(b.expenses, p.expenses)}</div>
    <div class="finance-kpi"><p class="label">Resultado</p><p class="value ${result < 0 ? "finance-neg" : "finance-pos"}">${fmt(result)}</p>${delta(result, prevResult)}</div>
    <div class="finance-kpi"><p class="label">Margen</p><p class="value">${b.income ? margin.toFixed(0) + " %" : "—"}</p><span class="finance-delta">resultado / ingresos</span></div>
    <div class="finance-kpi"><p class="label">Cuotas pendientes</p><p class="value">${fmt(pendingTotal)}</p><span class="finance-delta">${pending.length} atleta${pending.length === 1 ? "" : "s"}</span></div>`;
}

function renderTrend() {
  const months = lastMonths(state.month, 12);
  const series = monthlySeries(state.incomeRows, state.expenseRows, months);
  const W = 720, H = 240, padL = 56, padB = 28, padT = 12, padR = 8;
  const max = Math.max(1, ...series.flatMap((s) => [s.income, s.expenses]));
  const nice = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / nice) * nice;
  const plotH = H - padB - padT;
  const groupW = (W - padL - padR) / months.length;
  const barW = Math.max(4, Math.min(18, groupW / 2 - 5));
  const y = (v) => padT + plotH - (v / top) * plotH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const bar = (x, v, cls) => {
    const h = Math.max(0, padT + plotH - y(v));
    if (h < 1) return "";
    const r = Math.min(4, h);
    const yy = y(v);
    // Esquinas redondeadas solo arriba, anclado a la base
    return `<path class="${cls}" d="M${x},${padT + plotH} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + barW - r} Q${x + barW},${yy} ${x + barW},${yy + r} V${padT + plotH} Z"/>`;
  };
  const groups = series.map((s, i) => {
    const gx = padL + i * groupW;
    const cx = gx + groupW / 2;
    const tip = `${monthLong(s.month)} · Ingresos ${fmt(s.income)} · Gastos ${fmt(s.expenses)} · Resultado ${fmt(s.result)}`;
    return `<g class="finance-group ${s.month === state.month ? "is-selected" : ""}" data-month="${s.month}" tabindex="0" role="button" aria-label="${esc(tip)}">
      <title>${esc(tip)}</title>
      <rect class="finance-hit" x="${gx}" y="${padT}" width="${groupW}" height="${plotH + padB}"/>
      ${bar(cx - barW - 1, s.income, "finance-bar-income")}
      ${bar(cx + 1, s.expenses, "finance-bar-expense")}
      <text class="finance-axis" x="${cx}" y="${H - 8}" text-anchor="middle">${monthLabel(s.month)}</text>
    </g>`;
  }).join("");
  $("financeTrend").innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="finance-chart" role="img" aria-label="Ingresos y gastos de los últimos 12 meses">
      ${ticks.map((t) => `<line class="finance-grid" x1="${padL}" x2="${W - padR}" y1="${y(t)}" y2="${y(t)}"/>
        <text class="finance-axis" x="${padL - 6}" y="${y(t) + 4}" text-anchor="end">${t >= 1000 ? (t / 1000).toLocaleString("es-ES") + "k" : t}</text>`).join("")}
      ${groups}
    </svg>`;
  $("financeTrendTable").innerHTML = `<table class="table"><thead><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th><th>Resultado</th></tr></thead><tbody>
    ${series.slice().reverse().map((s) => `<tr><td>${monthLong(s.month)}</td><td>${fmt(s.income)}</td><td>${fmt(s.expenses)}</td><td class="${s.result < 0 ? "finance-neg" : ""}">${fmt(s.result)}</td></tr>`).join("")}
    </tbody></table>`;
  $("financeTrend").querySelectorAll(".finance-group").forEach((g) => {
    const select = () => { state.month = g.dataset.month; renderMonthOptions(); renderAll(); };
    g.addEventListener("click", select);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } });
  });
}

function barList(entries, total, emptyText) {
  if (!entries.length) return `<p class="muted">${emptyText}</p>`;
  const max = Math.max(...entries.map(([, v]) => v));
  return `<ul class="finance-bars">${entries.map(([label, value]) => `
    <li><div class="finance-bars-row"><span>${esc(label)}</span><span>${fmt(value)} <span class="muted">${total ? Math.round((value / total) * 100) : 0} %</span></span></div>
    <div class="finance-bars-track"><div class="finance-bars-fill" style="width:${(value / max) * 100}%"></div></div></li>`).join("")}</ul>`;
}

function renderBreakdowns() {
  const b = monthBreakdown(state.incomeRows, state.expenseRows, state.month);
  $("financeByProgram").innerHTML = barList(b.byProgram, b.income, "Sin ingresos este mes.");
  $("financeByMethod").innerHTML = barList(b.byMethod, b.income, "Sin ingresos este mes.");
  $("financeByCategory").innerHTML = barList(b.byCategory, b.expenses, "Sin gastos registrados este mes.");
}

function renderPending() {
  const list = pendingFees({ programMonths: state.programMonths, athletesByCollection: state.athletesByCollection, month: state.month });
  const box = $("financePending");
  if (!list.length) { box.innerHTML = `<p class="muted">No hay cuotas pendientes detectadas en ${monthLong(state.month)}.</p>`; return; }
  const label = { unpaid: "No pagado", missing: "Sin registrar" };
  box.innerHTML = `<div class="table-responsive"><table class="table"><thead><tr><th>Atleta</th><th>Programa</th><th>Estado</th><th>Importe</th></tr></thead><tbody>
    ${list.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.program)}</td><td><span class="badge ${p.status === "unpaid" ? "finance-badge-warn" : "finance-badge-muted"}">${label[p.status]}</span></td><td>${fmt(p.amount)}</td></tr>`).join("")}
    </tbody><tfoot><tr class="table-total"><td colspan="3">Total</td><td>${fmt(list.reduce((a, p) => a + p.amount, 0))}</td></tr></tfoot></table></div>
    <p class="muted small">"Sin registrar" incluye posibles bajas: atletas que pagaron el mes anterior y aún no tienen cuota este mes.</p>`;
}

const ALL_CATEGORIES = Array.from(new Set([...CATEGORY_RULES.map((r) => r.category), "Otros ingresos", "Otros gastos", "Traspaso entre cuentas", "Retirada efectivo"]));

function renderReconciliation() {
  const box = $("financeReconcile");
  const bankMonth = state.bank.filter((m) => String(m.date).slice(0, 7) === state.month);
  if (!state.bank.length || !bankMonth.length) {
    box.innerHTML = `<p class="muted">No hay movimientos bancarios importados de ${monthLong(state.month)}. Descarga el extracto del banco (Excel, CSV o Norma 43) y pulsa <strong>Importar extracto</strong>.</p>`;
    $("financeBankList").innerHTML = "";
    return;
  }
  const r = reconcileMonth({ month: state.month, bankMovements: state.bank, expenseRows: state.expenseRows, incomeRows: state.incomeRows });
  const diffCell = (d) => `<td class="${Math.abs(d) < 1 ? "finance-pos" : "finance-neg"}">${Math.abs(d) < 1 ? "✓ cuadra" : fmt(d)}</td>`;
  box.innerHTML = `
    <div class="finance-kpis finance-kpis-small">
      <div class="finance-kpi"><p class="label">Entradas banco</p><p class="value">${fmt(r.bankIn)}</p></div>
      <div class="finance-kpi"><p class="label">Salidas banco</p><p class="value">${fmt(r.bankOut)}</p></div>
      <div class="finance-kpi"><p class="label">Gastos conciliados</p><p class="value">${r.matched.length} / ${r.matched.length + r.unmatchedBank.length}</p></div>
    </div>
    <h4>Cobros: OwlManage vs banco</h4>
    <div class="table-responsive"><table class="table"><thead><tr><th>Comprobación</th><th>OwlManage</th><th>Banco</th><th>Diferencia</th></tr></thead><tbody>
      ${r.incomeChecks.map((c) => `<tr><td>${esc(c.label)}</td><td>${fmt(c.owl)}</td><td>${fmt(c.bank)}</td>${diffCell(c.diff)}</tr>`).join("")}
    </tbody></table></div>
    <p class="muted small">El TPV liquida por días y descuenta comisiones, así que pequeñas diferencias y desfases de fin de mes son normales.</p>
    <h4>Cargos del banco sin gasto en OwlManage (${r.unmatchedBank.length})</h4>
    ${r.unmatchedBank.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Importe</th><th></th></tr></thead><tbody>
      ${r.unmatchedBank.map((m) => `<tr><td>${esc(m.date)}</td><td>${esc(m.description)}</td><td>${esc(m.category)}</td><td>${fmt(-m.amount)}</td>
        <td><button class="btn ghost small" type="button" data-finance-add-expense="${esc(m.id)}">Registrar gasto</button></td></tr>`).join("")}
    </tbody></table></div>` : `<p class="muted">Todos los cargos tienen su gasto registrado. ✓</p>`}
    <h4>Gastos de OwlManage que no aparecen en el banco (${r.unmatchedExpenses.length})</h4>
    ${r.unmatchedExpenses.length ? `<div class="table-responsive"><table class="table"><thead><tr><th>Fecha</th><th>Concepto</th><th>Importe</th></tr></thead><tbody>
      ${r.unmatchedExpenses.map((e) => `<tr><td>${esc(e.date)}</td><td>${esc(e.concept)}</td><td>${fmt(e.amount)}</td></tr>`).join("")}
    </tbody></table></div><p class="muted small">Pueden ser pagos en efectivo, de otra cuenta o con importe distinto al del banco.</p>` : `<p class="muted">Todos los gastos aparecen en el banco. ✓</p>`}`;

  box.querySelectorAll("[data-finance-add-expense]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const mov = state.bank.find((m) => m.id === btn.dataset.financeAddExpense);
      if (!mov) return;
      const concept = prompt("Concepto del gasto", mov.description || mov.category);
      if (concept === null) return;
      btn.disabled = true;
      try {
        await addExpense(concept, Math.abs(mov.amount), mov.date, auth.currentUser?.uid);
        showToast?.("Gasto registrado", "success");
        await refresh();
      } catch (error) {
        console.error(error);
        alert("No se pudo registrar el gasto: " + (error.message || error));
        btn.disabled = false;
      }
    });
  });

  const sorted = bankMonth.slice().sort((a, b) => b.date.localeCompare(a.date));
  $("financeBankList").innerHTML = `<details><summary>Ver los ${sorted.length} movimientos del banco de ${monthLong(state.month)}</summary>
    <div class="table-responsive"><table class="table"><thead><tr><th>Fecha</th><th>Concepto</th><th>Categoría</th><th>Importe</th></tr></thead><tbody>
    ${sorted.map((m) => `<tr><td>${esc(m.date)}</td><td>${esc(m.description)}</td>
      <td><select data-finance-category="${esc(m.id)}">${ALL_CATEGORIES.map((c) => `<option ${c === m.category ? "selected" : ""}>${esc(c)}</option>`).join("")}</select></td>
      <td class="${m.amount < 0 ? "finance-neg" : "finance-pos"}">${fmt(m.amount)}</td></tr>`).join("")}
    </tbody></table></div></details>`;
  $("financeBankList").querySelectorAll("[data-finance-category]").forEach((sel) => {
    sel.addEventListener("change", async () => {
      const id = sel.dataset.financeCategory;
      try {
        await updateDoc(doc(db, "bank_movements", id), { category: sel.value, categoryManual: true, updatedAt: serverTimestamp() });
        const mov = state.bank.find((m) => m.id === id);
        if (mov) mov.category = sel.value;
        renderReconciliation();
      } catch (error) {
        alert("No se pudo guardar la categoría: " + (error.message || error));
      }
    });
  });
}

function renderImportStatus() {
  const months = Array.from(new Set(state.bank.map((m) => String(m.date).slice(0, 7)))).sort();
  const el = $("financeImportStatus");
  if (!el) return;
  if (!months.length) { el.textContent = "Aún no has importado ningún extracto."; return; }
  const last = state.bank.reduce((a, m) => (m.date > a ? m.date : a), "");
  el.textContent = `Banco importado hasta el ${last.split("-").reverse().join("/")} · ${state.bank.length} movimientos en ${months.length} mes${months.length === 1 ? "" : "es"}.`;
}

function renderAll() {
  renderKpis();
  renderTrend();
  renderBreakdowns();
  renderPending();
  renderReconciliation();
  renderImportStatus();
  const t = $("financeMonthTitle");
  if (t) t.textContent = monthLong(state.month);
}

// ---------- Importación ----------

async function readStatementFile(file) {
  const name = file.name.toLowerCase();
  if (/\.(xlsx|xls|ods)$/.test(name)) {
    if (!window.XLSX) throw new Error("No se ha cargado la librería de Excel. Recarga la página.");
    const wb = window.XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: true });
    for (const sheetName of wb.SheetNames) {
      const matrix = window.XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, raw: true, defval: "" });
      try { return parseStatementMatrix(matrix); } catch (e) { /* probar la siguiente hoja */ }
    }
    throw new Error("No encuentro las columnas de fecha e importe en ninguna hoja del Excel.");
  }
  const buffer = await file.arrayBuffer();
  let text;
  try { text = new TextDecoder("utf-8", { fatal: true }).decode(buffer); }
  catch { text = new TextDecoder("windows-1252").decode(buffer); }
  if (isNorma43(text)) return parseNorma43(text);
  return parseStatementMatrix(parseCsv(text));
}

async function importStatement(file) {
  const status = $("financeImportStatus");
  status.textContent = `Leyendo ${file.name}…`;
  const parsed = categorizeMovements(withStableIds(await readStatementFile(file)));
  if (!parsed.length) throw new Error("El archivo no contiene movimientos.");
  const existing = new Set(state.bank.map((m) => m.id));
  const fresh = parsed.filter((m) => !existing.has(m.id));
  const range = `${parsed[0].date} → ${parsed[parsed.length - 1].date}`;
  if (!fresh.length) {
    status.textContent = `Ese extracto ya estaba importado (${parsed.length} movimientos, ${range}).`;
    return;
  }
  const ok = confirm(`${file.name}\n${parsed.length} movimientos (${range}).\n${fresh.length} nuevos, ${parsed.length - fresh.length} ya importados.\n\n¿Importar los ${fresh.length} nuevos?`);
  if (!ok) { status.textContent = "Importación cancelada."; return; }
  const batchId = `${new Date().toISOString()}_${file.name}`.slice(0, 120);
  for (let i = 0; i < fresh.length; i += 400) {
    const batch = writeBatch(db);
    fresh.slice(i, i + 400).forEach(({ id, ...m }) => {
      batch.set(doc(db, "bank_movements", id), {
        ...m, importBatch: batchId, sourceFile: file.name,
        importedAt: serverTimestamp(), importedBy: auth.currentUser?.uid || null,
      });
    });
    await batch.commit();
  }
  showToast?.(`${fresh.length} movimientos importados`, "success");
  await refresh();
  status.textContent = `Importados ${fresh.length} movimientos nuevos (${range}).`;
}

// ---------- Entrada ----------

function bindOnce() {
  if (state.bound) return;
  state.bound = true;
  $("financeMonthSelect")?.addEventListener("change", (e) => { state.month = e.target.value; renderAll(); });
  $("financeIncludeEmployees")?.addEventListener("change", (e) => { state.includeEmployees = e.target.checked; recompute(); renderAll(); });
  $("financeRefreshBtn")?.addEventListener("click", () => refresh());
  $("financeImportBtn")?.addEventListener("click", () => $("financeImportFile")?.click());
  $("financeImportFile")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { await importStatement(file); }
    catch (error) {
      console.error(error);
      $("financeImportStatus").textContent = "Error: " + (error.message || error);
    }
  });
}

export async function refresh() {
  await loadAll();
  renderAll();
}

export async function initializeFinance() {
  bindOnce();
  renderMonthOptions();
  await refresh();
}
