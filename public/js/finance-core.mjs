// Lógica pura del panel de Finanzas, basada SOLO en los extractos del banco.
// El banco es la única fuente de verdad: no se mezcla con datos de OwlManage,
// así nada se cuenta dos veces ni se pierde por registrarse en dos sitios.
// Importes en euros: positivo = entrada, negativo = salida. Meses "YYYY-MM".

// ---------- Utilidades ----------

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const cents = (n) => Math.round((Number(n) || 0) * 100);

export function monthOf(dateStr) {
  const s = String(dateStr || "");
  return /^\d{4}-\d{2}/.test(s) ? s.slice(0, 7) : "sin-fecha";
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function lastMonths(endMonth, count) {
  const out = [];
  for (let i = count - 1; i >= 0; i -= 1) out.push(shiftMonth(endMonth, -i));
  return out;
}

export function addDays(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Categorías ----------
// type: "ingreso" | "gasto" | "interno". Lo interno (traspasos entre cuentas
// propias) no cuenta ni como ingreso ni como gasto.
// Una devolución que entra en una categoría de gasto reduce el gasto, y un
// recibo devuelto que sale en una categoría de ingreso reduce el ingreso.

export const CATEGORIES = [
  { name: "Ingresos TPV", type: "ingreso" },
  { name: "Bizum recibido", type: "ingreso" },
  { name: "Transferencia recibida", type: "ingreso" },
  { name: "Cobro recibos socios", type: "ingreso" },
  { name: "Ingreso efectivo", type: "ingreso" },
  { name: "Recibos devueltos", type: "ingreso" },
  { name: "Subvenciones y otros", type: "ingreso" },
  { name: "Otros ingresos", type: "ingreso" },
  { name: "Alquiler", type: "gasto" },
  { name: "Nóminas y personal", type: "gasto" },
  { name: "Seguridad Social / autónomos", type: "gasto" },
  { name: "Impuestos", type: "gasto" },
  { name: "Suministros", type: "gasto" },
  { name: "Telecom y software", type: "gasto" },
  { name: "Seguros", type: "gasto" },
  { name: "Material y equipamiento", type: "gasto" },
  { name: "Compras tienda / caja", type: "gasto" },
  { name: "Comisiones bancarias", type: "gasto" },
  { name: "Préstamos y leasing", type: "gasto" },
  { name: "Limpieza y mantenimiento", type: "gasto" },
  { name: "Marketing", type: "gasto" },
  { name: "Gestoría", type: "gasto" },
  { name: "Retirada efectivo", type: "gasto" },
  { name: "Devoluciones y reembolsos", type: "gasto" },
  { name: "Otros gastos", type: "gasto" },
  { name: "Traspaso entre cuentas", type: "interno" },
];
const CATEGORY_TYPE = new Map(CATEGORIES.map((c) => [c.name, c.type]));

export function categoryType(name, amount) {
  return CATEGORY_TYPE.get(name) || (Number(amount) > 0 ? "ingreso" : "gasto");
}

// sign: 1 = solo entradas, -1 = solo salidas, 0 = ambas. El orden es la prioridad.
export const BUILTIN_RULES = [
  { category: "Traspaso entre cuentas", sign: 0, keywords: ["traspaso", "entre cuentas", "cuenta propia", "mismo titular"] },
  // CaixaBank: "Caja" a secas = traspaso a otra cuenta propia (confirmado por el owner)
  { category: "Traspaso entre cuentas", sign: 0, pattern: /^ ?caja ?$/, keywords: [] },
  { category: "Recibos devueltos", sign: -1, keywords: ["devolucion recibo", "recibo devuelto", "devolucion adeudo", "impagado"] },
  { category: "Devoluciones y reembolsos", sign: 1, keywords: ["devolucion", "reembolso", "abono compra", "anulacion"] },
  // CaixaBank liquida el TPV como "ON <nº comercio> <ddmm>"
  { category: "Ingresos TPV", sign: 1, pattern: /^ on \d{6,} /, keywords: [] },
  { category: "Ingresos TPV", sign: 1, keywords: ["tpv", "liquidacion comercio", "abono comercio", "remesa tarjeta", "sumup", "stripe", "redsys", "liq. tarj", "liquidacion tarjeta"] },
  { category: "Bizum recibido", sign: 1, keywords: ["bizum"] },
  { category: "Ingreso efectivo", sign: 1, keywords: ["ingreso efectivo", "ingreso en efectivo", "deposito efectivo", "ingreso cajero", "ingreso en cajero"] },
  { category: "Cobro recibos socios", sign: 1, keywords: ["remesa recibos", "abono remesa", "cobro recibos", "sepa cobro", "remesa sepa", "remesa de recibos"] },
  { category: "Subvenciones y otros", sign: 1, keywords: ["subvencion", "ayuntamiento", "comunidad de madrid", "sepe"] },
  { category: "Transferencia recibida", sign: 1, keywords: ["transferencia", "trf", "transf"] },
  { category: "Retirada efectivo", sign: -1, keywords: ["reintegro", "retirada", "cajero"] },
  { category: "Alquiler", sign: -1, keywords: ["alquiler", "arrendamiento", "renta local"] },
  { category: "Nóminas y personal", sign: -1, keywords: ["nomina", "salario", "sueldo", "pago empleado", "monitor", "coach"] },
  { category: "Seguridad Social / autónomos", sign: -1, keywords: ["seguridad social", "tgss", "autonomo", " reta ", "cuota autonomos"] },
  { category: "Impuestos", sign: -1, keywords: ["aeat", "hacienda", "agencia tributaria", " iva ", "irpf", "modelo 303", "modelo 111", "modelo 115", "modelo 130", " ibi ", "impuesto", "tasa municipal"] },
  { category: "Suministros", sign: -1, keywords: [" luz", "endesa", "iberdrola", "naturgy", "holaluz", "repsol", "agua", "canal de isabel", " gas ", "electricidad", "energia"] },
  { category: "Telecom y software", sign: -1, keywords: ["movistar", "vodafone", "orange", "digi ", "fibra", "internet", "telefon", "wodbuster", "google", "firebase", "apple", "microsoft", "adobe", "software", "suscripcion", "dominio", "hosting", "spotify"] },
  { category: "Seguros", sign: -1, keywords: ["seguro", "mapfre", "allianz", "axa", "mutua", "zurich", "generali", "sanitas", "ocaso"] },
  { category: "Préstamos y leasing", sign: -1, keywords: ["prestamo", "leasing", "renting", "amortizacion", "cuota credito"] },
  { category: "Comisiones bancarias", sign: -1, keywords: ["comision", "mantenimiento cuenta", "gastos bancarios", "intereses deudores", "cuota tarjeta", "cuota t.", "c.negocio", "planamycommerce", "tarifa plana", "mycommerce"] },
  { category: "Material y equipamiento", sign: -1, keywords: ["rogue", "eleiko", "material", "equipamiento", "decathlon", "amazon", "discos", "kettlebell", "colchoneta"] },
  { category: "Compras tienda / caja", sign: -1, keywords: ["proveedor", "bebidas", "suplementos", "mercancia", "makro"] },
  { category: "Limpieza y mantenimiento", sign: -1, keywords: ["limpieza", "mantenimiento", "reparacion", "fontaner", "electricista", "ferreteria", "leroy"] },
  { category: "Marketing", sign: -1, keywords: ["publicidad", "facebk", "facebook", "meta ads", "instagram", "marketing", "imprenta", "flyer"] },
  { category: "Gestoría", sign: -1, keywords: ["gestoria", "asesoria", "notaria", "abogado"] },
];

function ruleMatches(rule, text, amount) {
  const sign = Number(rule.sign) || 0;
  if (sign === 1 && !(amount > 0)) return false;
  if (sign === -1 && !(amount < 0)) return false;
  if (rule.pattern && rule.pattern.test(text)) return true;
  const keywords = rule.keywords || [rule.keyword];
  return keywords.some((k) => {
    const key = normalizeText(k);
    // Las claves con espacios a los lados se respetan (palabra completa).
    const raw = String(k);
    const padded = `${raw.startsWith(" ") ? " " : ""}${key}${raw.endsWith(" ") ? " " : ""}`;
    return key && text.includes(padded);
  });
}

/** Categoría automática: primero las reglas del usuario, luego las de serie. */
export function categorize(description, amount, userRules = []) {
  const text = ` ${normalizeText(description)} `;
  const sortedUser = [...userRules].sort((a, b) => normalizeText(b.keyword).length - normalizeText(a.keyword).length);
  for (const rule of sortedUser) if (ruleMatches(rule, text, amount)) return rule.category;
  for (const rule of BUILTIN_RULES) if (ruleMatches(rule, text, amount)) return rule.category;
  return amount > 0 ? "Otros ingresos" : "Otros gastos";
}

/** Añade month, category (manual > reglas) y type a cada movimiento. */
export function enrich(movements, userRules = []) {
  return movements.map((m) => {
    const category = m.categoryManual && m.category ? m.category : categorize(m.description, m.amount, userRules);
    return { ...m, month: monthOf(m.date), category, type: categoryType(category, m.amount) };
  });
}

// ---------- Resultado mensual ----------

export function monthTotals(rows) {
  let income = 0;
  let expenses = 0;
  let internal = 0;
  for (const m of rows) {
    if (m.type === "ingreso") income += m.amount;
    else if (m.type === "gasto") expenses -= m.amount;
    else internal += m.amount;
  }
  return { income: round2(income), expenses: round2(expenses), result: round2(income - expenses), internal: round2(internal) };
}

export function monthlySeries(enriched, months) {
  const byMonth = new Map();
  for (const m of enriched) {
    const list = byMonth.get(m.month) || [];
    list.push(m);
    byMonth.set(m.month, list);
  }
  const balances = monthEndBalances(enriched);
  return months.map((month) => ({ month, ...monthTotals(byMonth.get(month) || []), endBalance: balances.get(month) ?? null, count: (byMonth.get(month) || []).length }));
}

function sumBy(rows, keyFn, valueFn) {
  const map = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    map.set(k, round2((map.get(k) || 0) + valueFn(r)));
  }
  return map;
}

/** Desglose de un mes con la media de los 3 meses anteriores para comparar. */
export function monthBreakdown(enriched, month) {
  const prevMonths = [1, 2, 3].map((i) => shiftMonth(month, -i));
  const rows = enriched.filter((m) => m.month === month);
  const prev = enriched.filter((m) => prevMonths.includes(m.month));
  const monthsWithData = new Set(prev.map((m) => m.month)).size || 1;
  const build = (type, sign) => {
    const cur = sumBy(rows.filter((m) => m.type === type), (m) => m.category, (m) => sign * m.amount);
    const old = sumBy(prev.filter((m) => m.type === type), (m) => m.category, (m) => sign * m.amount);
    const names = new Set([...cur.keys(), ...old.keys()]);
    return [...names]
      .map((name) => ({ name, value: cur.get(name) || 0, avg3: round2((old.get(name) || 0) / monthsWithData) }))
      .filter((x) => x.value || x.avg3)
      .sort((a, b) => b.value - a.value || b.avg3 - a.avg3);
  };
  return {
    ...monthTotals(rows),
    incomeByChannel: build("ingreso", 1),
    expensesByCategory: build("gasto", -1),
    hasPrevData: prev.length > 0,
    uncategorized: round2(rows.filter((m) => m.category === "Otros gastos" || m.category === "Otros ingresos").reduce((a, m) => a + Math.abs(m.amount), 0)),
  };
}

// ---------- Saldo ----------

function groupByDay(movements) {
  const days = new Map();
  for (const m of movements) {
    const list = days.get(m.date) || [];
    list.push(m);
    days.set(m.date, list);
  }
  return [...days.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

/**
 * Saldo al cierre de cada día, sin depender del orden de los movimientos dentro
 * del día: el saldo final es el que, restando lo movido ese día, da un saldo de
 * apertura coherente con algún movimiento del propio día.
 */
export function dayEndBalances(movements) {
  const out = [];
  for (const [date, list] of groupByDay(movements)) {
    const withBalance = list.filter((m) => Number.isFinite(m.balance) && m.balance !== null);
    if (!withBalance.length) continue;
    const daySum = cents(list.reduce((a, m) => a + m.amount, 0));
    const candidates = withBalance.filter((b) => {
      const open = cents(b.balance) - daySum;
      return withBalance.some((m) => open + cents(m.amount) === cents(m.balance));
    });
    const pickLast = (arr) => arr.slice().sort((a, b) => (a.seq ?? 0) - (b.seq ?? 0)).at(-1);
    const end = pickLast(candidates.length ? candidates : withBalance);
    out.push({ date, balance: end.balance, daySum: round2(daySum / 100), complete: withBalance.length === list.length, consistent: candidates.length > 0 });
  }
  return out;
}

export function monthEndBalances(movements) {
  const map = new Map();
  for (const d of dayEndBalances(movements)) map.set(monthOf(d.date), d.balance);
  return map;
}

// ---------- Gastos fijos ----------

const STOPWORDS = new Set(("recibo adeudo cargo pago compra tarjeta transferencia trf transf sepa ref referencia de del a en la el los las sl s.l sa s.a slu " +
  "bizum recibido enviado mandato cuota n no num fecha con por emitida realizada favor ordenante beneficiario cta cuenta es eur concepto " +
  "domiciliacion domiciliado recib adeud com mes factura fra cliente contrato").split(" "));

/** Clave de contraparte: el concepto sin números ni palabras genéricas. */
export function counterpartyKey(description) {
  const tokens = normalizeText(description)
    .replace(/[^a-z\s]/g, " ")
    .split(" ")
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
  return tokens.slice(0, 3).join(" ") || normalizeText(description).slice(0, 24);
}

/**
 * Gastos que se repiten: misma contraparte en al menos 3 de los últimos 6 meses,
 * en 2 de los 3 últimos, con importe mensual parecido (variación < 30 %).
 */
export function recurringExpenses(enriched, endMonth) {
  const window = lastMonths(endMonth, 6);
  const recent = new Set(window.slice(-3));
  const groups = new Map();
  for (const m of enriched) {
    if (m.type !== "gasto" || m.amount >= 0 || !window.includes(m.month)) continue;
    const key = counterpartyKey(m.description);
    const g = groups.get(key) || { key, byMonth: new Map(), items: [] };
    g.byMonth.set(m.month, round2((g.byMonth.get(m.month) || 0) - m.amount));
    g.items.push(m);
    groups.set(key, g);
  }
  const out = [];
  for (const g of groups.values()) {
    const months = [...g.byMonth.keys()];
    const inRecent = months.filter((mm) => recent.has(mm)).length;
    if (months.length < 3 || inRecent < 2) continue;
    const values = [...g.byMonth.values()];
    const avg = values.reduce((a, b) => a + b, 0) / values.length;
    const sd = Math.sqrt(values.reduce((a, b) => a + (b - avg) ** 2, 0) / values.length);
    if (avg <= 0 || sd / avg > 0.3) continue;
    const last = g.items.slice().sort((a, b) => a.date.localeCompare(b.date)).at(-1);
    const categories = sumBy(g.items, (m) => m.category, () => 1);
    out.push({
      key: g.key,
      label: last.description,
      category: [...categories.entries()].sort((a, b) => b[1] - a[1])[0][0],
      avg: round2(avg),
      months: months.length,
      lastDate: last.date,
      lastAmount: round2(-last.amount),
      inSelectedMonth: g.byMonth.has(endMonth),
    });
  }
  return out.sort((a, b) => b.avg - a.avg);
}

// ---------- Control de calidad ----------

/**
 * Revisa la integridad de los extractos importados:
 * - balanceBreaks: el saldo de un día no es el del anterior más lo movido → falta o sobra algún movimiento.
 * - gaps: huecos entre periodos importados (>3 días) y si el saldo confirma que no hubo movimientos.
 * - duplicates: mismo día e importe procedente de archivos distintos.
 * - stale: días desde el último movimiento.
 */
export function qualityReport(movements, { today = new Date().toISOString().slice(0, 10), imports = [] } = {}) {
  const sorted = movements.slice().sort((a, b) => a.date.localeCompare(b.date));
  const report = { balanceBreaks: [], gaps: [], duplicates: [], stale: null, withoutBalance: 0, first: sorted[0]?.date || null, last: sorted.at(-1)?.date || null };
  if (!sorted.length) return report;
  report.withoutBalance = sorted.filter((m) => !Number.isFinite(m.balance) || m.balance === null).length;

  // 1) Cadena de saldos día a día
  const days = dayEndBalances(sorted);
  const byDate = new Map(groupByDay(sorted));
  for (let i = 1; i < days.length; i += 1) {
    const prev = days[i - 1];
    const cur = days[i];
    // suma de los días intermedios sin saldo (si los hay) + el día actual
    let moved = 0;
    for (const [date, list] of byDate) {
      if (date > prev.date && date <= cur.date) moved += cents(list.reduce((a, m) => a + m.amount, 0));
    }
    const expected = cents(prev.balance) + moved;
    const diff = cents(cur.balance) - expected;
    if (diff !== 0) {
      report.balanceBreaks.push({ from: prev.date, to: cur.date, expected: round2(expected / 100), actual: cur.balance, diff: round2(diff / 100) });
    }
  }
  const breakCovers = (a, b) => report.balanceBreaks.some((x) => x.from <= a && x.to >= b);

  // 2) Huecos de cobertura entre periodos importados
  const ranges = imports.length
    ? imports.map((r) => ({ from: r.from, to: r.to }))
    : [...sumBy(sorted, (m) => m.sourceFile || m.importBatch || "?", () => 0).keys()].map((file) => {
      const list = sorted.filter((m) => (m.sourceFile || m.importBatch || "?") === file);
      return { from: list[0].date, to: list.at(-1).date };
    });
  const merged = [];
  for (const r of ranges.filter((x) => x.from && x.to).sort((a, b) => a.from.localeCompare(b.from))) {
    const last = merged.at(-1);
    if (last && r.from <= addDays(last.to, 1)) { if (r.to > last.to) last.to = r.to; } else merged.push({ ...r });
  }
  for (let i = 1; i < merged.length; i += 1) {
    const from = addDays(merged[i - 1].to, 1);
    const to = addDays(merged[i].from, -1);
    const length = daysBetween(from, to) + 1;
    if (length <= 3) continue;
    const before = days.filter((d) => d.date <= merged[i - 1].to).at(-1);
    const after = days.find((d) => d.date >= merged[i].from);
    const balanceOk = before && after ? !breakCovers(before.date, after.date) : null;
    report.gaps.push({ from, to, days: length, balanceOk });
  }
  report.coverage = merged;

  // 3) Posibles duplicados entre archivos distintos
  const byKey = new Map();
  for (const m of sorted) {
    const key = `${m.date}|${cents(m.amount)}`;
    const list = byKey.get(key) || [];
    list.push(m);
    byKey.set(key, list);
  }
  for (const list of byKey.values()) {
    const files = new Set(list.map((m) => m.sourceFile || m.importBatch || "?"));
    if (list.length > 1 && files.size > 1) report.duplicates.push(list);
  }

  // 4) Antigüedad del último extracto
  report.stale = daysBetween(report.last, today);
  return report;
}

// ---------- Plan de importación ----------

/**
 * Decide qué movimientos de un archivo son nuevos sin duplicar ni perder:
 * - already: mismo id (reimportar el mismo extracto o uno solapado del mismo formato).
 * - suspected: mismo día e importe que uno ya guardado de otro archivo (p. ej. el
 *   mismo periodo en Excel y en Norma 43): no se importan salvo que el saldo
 *   demuestre que es otro movimiento.
 * - fresh: el resto.
 */
export function planImport(existing, incoming) {
  const existingIds = new Set(existing.map((m) => m.id));
  const exByKey = new Map();
  for (const m of existing) {
    const key = `${m.date}|${cents(m.amount)}`;
    const list = exByKey.get(key) || [];
    list.push(m);
    exByKey.set(key, list);
  }
  const incCount = new Map();
  for (const m of incoming) {
    const key = `${m.date}|${cents(m.amount)}`;
    incCount.set(key, (incCount.get(key) || 0) + 1);
  }
  const already = [];
  const fresh = [];
  const suspected = [];
  const usedSlots = new Map();
  for (const m of incoming) if (existingIds.has(m.id)) {
    already.push(m);
    const key = `${m.date}|${cents(m.amount)}`;
    usedSlots.set(key, (usedSlots.get(key) || 0) + 1);
  }
  for (const m of incoming) {
    if (existingIds.has(m.id)) continue;
    const key = `${m.date}|${cents(m.amount)}`;
    const ex = exByKey.get(key) || [];
    const allowed = Math.max(0, (incCount.get(key) || 0) - ex.length);
    const taken = (usedSlots.get(`new|${key}`) || 0);
    const hasBalance = Number.isFinite(m.balance) && m.balance !== null;
    const exBalances = ex.filter((e) => Number.isFinite(e.balance) && e.balance !== null);
    const provenDifferent = hasBalance && exBalances.length === ex.length && ex.length > 0 && !exBalances.some((e) => cents(e.balance) === cents(m.balance));
    const provenSame = hasBalance && exBalances.some((e) => cents(e.balance) === cents(m.balance));
    if (ex.length && provenSame) { suspected.push(m); continue; }
    if (taken < allowed || provenDifferent || !ex.length) {
      fresh.push(m);
      usedSlots.set(`new|${key}`, taken + 1);
    } else {
      suspected.push(m);
    }
  }
  return { fresh, already, suspected };
}

// ---------- Importación de extractos bancarios ----------

export function parseAmount(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  // Quita la moneda en cualquier forma (€, EUR, "135,00EUR" de CaixaBank…), espacios y el "+".
  let s = String(value ?? "").replace(/[€$£\s\u00a0]/g, "").replace(/^(EUR|USD|GBP)|(EUR|USD|GBP)$/gi, "").replace(/^\+/, "").trim();
  if (!s) return NaN;
  let negative = false;
  if (/^\(.*\)$/.test(s)) { negative = true; s = s.slice(1, -1); }
  if (s.endsWith("-")) { negative = true; s = s.slice(0, -1); }
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");
  else if (lastDot > lastComma && lastComma !== -1) s = s.replace(/,/g, "");
  else if (lastComma === -1 && ((s.match(/\./g) || []).length > 1 || /^-?\d{1,3}\.\d{3}$/.test(s))) {
    // "12.500" o "1.234.567": punto como separador de miles (formato español)
    s = s.replace(/\./g, "");
  }
  const n = Number(s);
  return negative ? -n : n;
}

export function parseDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
  }
  if (typeof value === "number" && value > 20000 && value < 80000) {
    // Fecha serial de Excel
    const d = new Date(Date.UTC(1899, 11, 30) + value * 86400000);
    return d.toISOString().slice(0, 10);
  }
  const s = String(value ?? "").trim();
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return null;
}

const HEADER_PATTERNS = {
  date: [/^f(echa)?\.? ?(de )?(operacion|oper|contable|movimiento)?$/, /^fecha$/, /^date$/, /^f\. ?operacion$/],
  valueDate: [/valor/],
  description: [/concepto/, /descripcion/, /^movimiento$/, /detalle/, /observaciones/, /^description$/],
  amount: [/^importe/, /^amount$/, /^cantidad$/],
  debit: [/^cargo/, /^debe$/, /^debito/, /^salida/],
  credit: [/^abono/, /^haber$/, /^credito/, /^entrada/],
  balance: [/^saldo/, /^disponible$/, /^balance$/],
};

function matchHeader(cell) {
  const t = normalizeText(cell).replace(/[():]/g, "").replace(/\s*\(?eur\)?$/, "").trim();
  if (!t) return null;
  for (const [key, patterns] of Object.entries(HEADER_PATTERNS)) {
    if (patterns.some((p) => p.test(t))) {
      // "Fecha valor" debe ir a valueDate aunque empiece por "fecha"
      if (key === "date" && t.includes("valor")) return "valueDate";
      return key;
    }
  }
  return null;
}

/** Detecta la fila de cabecera y el mapeo de columnas en una matriz de celdas. */
export function detectColumns(matrix) {
  for (let i = 0; i < Math.min(matrix.length, 40); i += 1) {
    const row = matrix[i] || [];
    const map = {};
    row.forEach((cell, idx) => {
      const key = matchHeader(cell);
      if (key && map[key] === undefined) map[key] = idx;
    });
    const hasAmount = map.amount !== undefined || (map.debit !== undefined && map.credit !== undefined);
    if ((map.date !== undefined || map.valueDate !== undefined) && hasAmount) {
      return { headerRow: i, columns: map };
    }
  }
  return null;
}

/** Convierte una matriz (de CSV o XLSX) en movimientos normalizados. */
export function parseStatementMatrix(matrix) {
  const detected = detectColumns(matrix);
  if (!detected) {
    throw new Error("No encuentro las columnas de fecha e importe. Revisa que el extracto tenga cabeceras (Fecha, Concepto, Importe…).");
  }
  const { headerRow, columns: c } = detected;
  const movements = [];
  for (const row of matrix.slice(headerRow + 1)) {
    if (!row || row.every((cell) => String(cell ?? "").trim() === "")) continue;
    const date = parseDate(row[c.date ?? c.valueDate]);
    if (!date) continue;
    let amount;
    if (c.amount !== undefined) {
      amount = parseAmount(row[c.amount]);
    } else {
      const debit = Math.abs(parseAmount(row[c.debit]) || 0);
      const credit = Math.abs(parseAmount(row[c.credit]) || 0);
      amount = credit - debit;
    }
    if (!Number.isFinite(amount) || amount === 0) continue;
    const balance = c.balance !== undefined ? parseAmount(row[c.balance]) : NaN;
    movements.push({
      date,
      valueDate: c.valueDate !== undefined ? parseDate(row[c.valueDate]) : null,
      description: String(row[c.description] ?? "").replace(/\s+/g, " ").trim(),
      amount: round2(amount),
      balance: Number.isFinite(balance) ? round2(balance) : null,
    });
  }
  return movements;
}

/** Parser CSV sencillo con autodetección de separador (; , o tab). */
export function parseCsv(text) {
  const clean = String(text).replace(/^﻿/, "");
  const firstLines = clean.split(/\r?\n/).slice(0, 10).join("\n");
  const counts = { ";": 0, ",": 0, "\t": 0 };
  for (const ch of firstLines) if (ch in counts) counts[ch] += 1;
  const sep = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === sep) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && clean[i + 1] === "\n") i += 1;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Cuaderno 43 (Norma 43 AEB/CSB), el formato estándar de extractos de la banca española. */
export function isNorma43(text) {
  const lines = String(text).split(/\r?\n/).filter(Boolean);
  return lines.length > 1 && /^11\d{18}/.test(lines[0]) && lines.some((l) => l.startsWith("22"));
}

export function parseNorma43(text) {
  const movements = [];
  let current = null;
  let running = null;
  const yymmdd = (s) => `20${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}`;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.padEnd(80, " ");
    if (line.startsWith("11")) {
      // Cabecera de cuenta: saldo inicial (posición 33 signo, 34-47 importe)
      const sign = line.slice(32, 33) === "1" ? -1 : 1;
      const initial = Number(line.slice(33, 47));
      running = Number.isFinite(initial) ? sign * initial : null; // en céntimos
      current = null;
    } else if (line.startsWith("22")) {
      const sign = line.slice(27, 28) === "1" ? -1 : 1; // 1 = debe (cargo), 2 = haber (abono)
      const amount = Number(line.slice(28, 42)) / 100;
      current = {
        date: yymmdd(line.slice(10, 16)),
        valueDate: yymmdd(line.slice(16, 22)),
        description: [line.slice(52, 64).trim(), line.slice(64, 80).trim()].filter(Boolean).join(" "),
        amount: round2(sign * amount),
        balance: null,
      };
      if (running !== null) {
        running += Math.round(sign * amount * 100);
        current.balance = round2(running / 100);
      }
      movements.push(current);
    } else if (line.startsWith("23") && current) {
      const extra = `${line.slice(4, 42)} ${line.slice(42, 80)}`.replace(/\s+/g, " ").trim();
      if (extra) current.description = `${extra} ${current.description}`.trim();
    } else if (!line.startsWith("23")) {
      current = null;
    }
  }
  return movements.filter((m) => m.amount);
}

function hash32(str, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

/**
 * Asigna un id estable a cada movimiento. Si se vuelve a importar el mismo
 * extracto (o uno que se solapa), los ids coinciden y no se duplican.
 * Movimientos idénticos el mismo día se distinguen por su orden de aparición.
 */
export function withStableIds(movements) {
  const seen = new Map();
  return movements.map((m) => {
    const base = `${m.date}|${Math.round(m.amount * 100)}|${normalizeText(m.description)}`;
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    const key = `${base}|${n}`;
    return { ...m, id: `bm_${hash32(key, 2166136261)}${hash32(key, 0x9e3779b9)}` };
  });
}

/**
 * Ordena del más antiguo al más reciente (muchos bancos exportan al revés,
 * BBVA incluido) y numera cada movimiento con seq para conservar el orden.
 */
export function finalizeParsed(movements) {
  const list = movements.slice();
  if (list.length > 1 && list[0].date > list.at(-1).date) list.reverse();
  return withStableIds(list.map((m, i) => ({ ...m, seq: i })));
}
