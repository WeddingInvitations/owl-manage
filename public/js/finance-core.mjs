// Lógica pura del panel de Finanzas: sin Firestore ni DOM, para poder testearla.
// Importes en euros (Number). Meses en formato "YYYY-MM".

// ---------- Utilidades ----------

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;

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

export function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Ingresos ----------

// Colecciones mensuales de cuotas y el programa al que pertenecen.
export const PROGRAM_SOURCES = [
  { collection: "athlete_months", athletes: "athletes", program: "CrossFit" },
  { collection: "athlete_acrobacias_months", athletes: "athletes_acrobacias", program: "Acrobacias" },
  { collection: "athlete_acrokids_months", athletes: "athletes_acrokids", program: "AcroKids" },
  { collection: "athlete_halterofilia_months", athletes: "athletes_halterofilia", program: "Halterofilia" },
  { collection: "athlete_telas_months", athletes: "athletes_telas", program: "Telas" },
  { collection: "athlete_pilates_months", athletes: "athletes_pilates", program: "The Nest" },
  { collection: "athlete_singleclasses_months", athletes: "athletes_singleclasses", program: "Clases sueltas" },
];

// Igual que el Resumen: un plan multi-mes solo cuenta en su mes de pago.
export function countsAsIncome(record) {
  if (!record || !record.paid) return false;
  const multi = Number(record.durationMonths) > 1;
  return multi ? record.isPaymentMonth === true : true;
}

export function nestProgram(record) {
  const tariff = normalizeText(record.tariff || record.tarifa || record.plan || "");
  if (record.family === "barre" || tariff.includes("barre")) return "The Nest Barre";
  if (record.family === "pilates" || tariff.includes("reformer")) return "The Nest Pilates";
  return "The Nest";
}

export function normalizeMethod(method) {
  const m = normalizeText(method);
  if (!m) return "Sin indicar";
  if (m.includes("efectivo") || m.includes("cash")) return "Efectivo";
  if (m.includes("tarjeta") || m.includes("tpv") || m.includes("card import")) return "Tarjeta";
  if (m.includes("bizum")) return "Bizum";
  if (m.includes("transfer")) return "Transferencia";
  if (m.includes("domicili") || m.includes("recibo")) return "Domiciliación";
  return String(method).trim();
}

/**
 * Construye la lista plana de ingresos.
 * @param {Object} src
 *   programMonths: { [collectionName]: record[] }
 *   payments: payment[] (colección payments: concept, amount, date)
 *   sales: sale[] (colección sales: importe, date, paymentMethod) – solo para repartir "Ventas Caja" por método
 */
export function buildIncomeRows({ programMonths = {}, payments = [], sales = [] }) {
  const rows = [];
  for (const source of PROGRAM_SOURCES) {
    for (const record of programMonths[source.collection] || []) {
      if (!countsAsIncome(record)) continue;
      const amount = Number(record.price);
      if (!Number.isFinite(amount) || !amount) continue;
      rows.push({
        month: record.month || "sin-fecha",
        program: source.program === "The Nest" ? nestProgram(record) : source.program,
        method: normalizeMethod(record.paymentMethod),
        amount: round2(amount),
        source: source.collection,
      });
    }
  }

  // Ventas de caja: el ingreso mensual vive en payments ("Ventas Caja"), pero el
  // método de pago está en sales. Repartimos el total del mes según sales.
  const salesByMonth = new Map();
  for (const sale of sales) {
    const month = monthOf(sale.date);
    const amount = Number(sale.importe ?? 0);
    if (!Number.isFinite(amount) || !amount) continue;
    const byMethod = salesByMonth.get(month) || new Map();
    const method = normalizeMethod(sale.paymentMethod || "Efectivo");
    byMethod.set(method, (byMethod.get(method) || 0) + amount);
    salesByMonth.set(month, byMethod);
  }

  for (const payment of payments) {
    const amount = Number(payment.amount || 0);
    if (!Number.isFinite(amount) || !amount) continue;
    const month = monthOf(payment.date);
    const isCaja = normalizeText(payment.concept) === "ventas caja";
    if (isCaja && salesByMonth.has(month)) {
      const byMethod = salesByMonth.get(month);
      const salesTotal = [...byMethod.values()].reduce((a, b) => a + b, 0);
      let assigned = 0;
      const entries = [...byMethod.entries()];
      entries.forEach(([method, value], i) => {
        const part = i === entries.length - 1 ? round2(amount - assigned) : round2((amount * value) / salesTotal);
        assigned = round2(assigned + part);
        rows.push({ month, program: "Caja / tienda", method, amount: part, source: "payments" });
      });
      continue;
    }
    rows.push({
      month,
      program: isCaja ? "Caja / tienda" : "Otros ingresos",
      method: "Sin indicar",
      amount: round2(amount),
      concept: payment.concept || "",
      source: "payments",
    });
  }
  return rows;
}

// ---------- Gastos ----------

// Reglas de categoría compartidas por gastos de OwlManage y movimientos del banco.
// Orden = prioridad. Se busca cualquier palabra clave dentro del texto normalizado.
export const CATEGORY_RULES = [
  { category: "Ingresos TPV", sign: 1, keywords: ["tpv", "liquidacion comercio", "abono comercio", "remesa tarjeta", "sumup", "stripe", "redsys"] },
  { category: "Bizum recibido", sign: 1, keywords: ["bizum"] },
  { category: "Ingreso efectivo", sign: 1, keywords: ["ingreso efectivo", "ingreso en efectivo", "deposito efectivo", "ingreso cajero"] },
  { category: "Transferencia recibida", sign: 1, keywords: ["transferencia", "trf", "transf"] },
  { category: "Cobro recibos socios", sign: 1, keywords: ["remesa recibos", "adeudo remesa", "cobro recibos", "sepa cobro"] },
  { category: "Alquiler", keywords: ["alquiler", "arrendamiento", "renta local"] },
  { category: "Nóminas y personal", keywords: ["nomina", "salario", "sueldo", "pago empleado", "monitor", "coach"] },
  { category: "Seguridad Social / autónomos", keywords: ["seguridad social", "tgss", "autonomo", " reta ", "cuota autonomos"] },
  { category: "Impuestos", keywords: ["aeat", "hacienda", "agencia tributaria", " iva ", "irpf", "modelo 303", "modelo 111", "modelo 130", "ibi", "impuesto"] },
  { category: "Suministros", keywords: [" luz", "endesa", "iberdrola", "naturgy", "repsol luz", "holaluz", "agua", "canal de isabel", " gas ", "electricidad", "energia"] },
  { category: "Telecom y software", keywords: ["movistar", "vodafone", "orange", "digi", "fibra", "internet", "telefon", "wodbuster", "google", "firebase", "apple", "microsoft", "adobe", "software", "suscripcion", "dominio", "hosting"] },
  { category: "Seguros", keywords: ["seguro", "mapfre", "allianz", "axa", "mutua", "zurich", "generali"] },
  { category: "Material y equipamiento", keywords: ["rogue", "eleiko", "material", "equipamiento", "decathlon", "amazon", "discos", "barra", "kettlebell", "colchoneta"] },
  { category: "Compras tienda / caja", keywords: ["proveedor", "bebidas", "suplementos", "pedido", "mercancia"] },
  { category: "Comisiones bancarias", keywords: ["comision", "mantenimiento cuenta", "gastos bancarios", "intereses deudores"] },
  { category: "Limpieza y mantenimiento", keywords: ["limpieza", "mantenimiento", "reparacion", "fontaner", "electricista"] },
  { category: "Marketing", keywords: ["publicidad", "facebook", "meta ads", "instagram", "marketing", "imprenta", "flyer"] },
  { category: "Gestoría", keywords: ["gestoria", "asesoria", "notaria", "abogado"] },
];

export function categorize(text, amount = -1) {
  const t = ` ${normalizeText(text)} `;
  const isCredit = Number(amount) > 0;
  for (const rule of CATEGORY_RULES) {
    const ruleIsCredit = rule.sign === 1;
    if (ruleIsCredit !== isCredit) continue;
    if (rule.keywords.some((k) => t.includes(k))) return rule.category;
  }
  return isCredit ? "Otros ingresos" : "Otros gastos";
}

export function buildExpenseRows({ expenses = [], employeePayments = [], includeEmployeePayments = false }) {
  const rows = expenses
    .map((e) => ({
      month: monthOf(e.date),
      date: e.date || "",
      concept: e.concept || "",
      amount: round2(e.amount),
      category: e.category || categorize(e.concept, -1),
      source: "expenses",
      id: e.id,
    }))
    .filter((r) => r.amount);
  if (includeEmployeePayments) {
    for (const p of employeePayments) {
      const amount = round2(p.amount);
      if (!amount) continue;
      rows.push({
        month: monthOf(p.date), date: p.date || "", concept: `Pago a ${p.name || "empleado"}`,
        amount, category: "Nóminas y personal", source: "employee_payments", id: p.id,
      });
    }
  }
  return rows;
}

// ---------- Agregados ----------

function sumBy(rows, keyFn) {
  const map = new Map();
  for (const r of rows) {
    const key = keyFn(r);
    map.set(key, round2((map.get(key) || 0) + r.amount));
  }
  return map;
}

export function sortedEntries(map) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

export function monthlySeries(incomeRows, expenseRows, months) {
  const inc = sumBy(incomeRows, (r) => r.month);
  const exp = sumBy(expenseRows, (r) => r.month);
  return months.map((month) => {
    const income = inc.get(month) || 0;
    const expenses = exp.get(month) || 0;
    return { month, income, expenses, result: round2(income - expenses) };
  });
}

export function monthBreakdown(incomeRows, expenseRows, month) {
  const inc = incomeRows.filter((r) => r.month === month);
  const exp = expenseRows.filter((r) => r.month === month);
  return {
    byProgram: sortedEntries(sumBy(inc, (r) => r.program)),
    byMethod: sortedEntries(sumBy(inc, (r) => r.method)),
    byCategory: sortedEntries(sumBy(exp, (r) => r.category)),
    income: round2(inc.reduce((a, r) => a + r.amount, 0)),
    expenses: round2(exp.reduce((a, r) => a + r.amount, 0)),
  };
}

// ---------- Cuotas pendientes ----------

function coveredByMultiMonth(history, month) {
  // ¿Algún pago multi-mes anterior cubre este mes?
  return history.some((r) => {
    const d = Number(r.durationMonths) || 1;
    if (!r.paid || d <= 1 || r.isPaymentMonth !== true || !r.month) return false;
    const end = shiftMonth(r.month, d - 1);
    return r.month <= month && month <= end;
  });
}

/**
 * Atletas con cuota pendiente en `month`.
 * - "unpaid": tienen registro del mes marcado como no pagado.
 * - "missing": pagaron el mes anterior y aún no tienen registro este mes
 *   (pendiente de registrar o posible baja).
 */
export function pendingFees({ programMonths = {}, athletesByCollection = {}, month }) {
  const prev = shiftMonth(month, -1);
  const out = [];
  for (const source of PROGRAM_SOURCES) {
    if (source.program === "Clases sueltas") continue; // no son cuotas recurrentes
    const records = programMonths[source.collection] || [];
    const names = new Map((athletesByCollection[source.athletes] || []).map((a) => [a.id, a.name || a.nombre || ""]));
    const byAthlete = new Map();
    for (const r of records) {
      if (!r.athleteId) continue;
      const list = byAthlete.get(r.athleteId) || [];
      list.push(r);
      byAthlete.set(r.athleteId, list);
    }
    for (const [athleteId, history] of byAthlete) {
      if (coveredByMultiMonth(history, month)) continue;
      const current = history.find((r) => r.month === month);
      const previous = history.find((r) => r.month === prev);
      const program = source.program === "The Nest" ? nestProgram(current || previous || {}) : source.program;
      const base = { athleteId, name: names.get(athleteId) || "(sin nombre)", program };
      if (current && !current.paid) {
        out.push({ ...base, status: "unpaid", amount: round2(current.price ?? previous?.price ?? 0), tariff: current.tariff || "" });
      } else if (!current && previous && previous.paid && (Number(previous.durationMonths) || 1) <= 1) {
        out.push({ ...base, status: "missing", amount: round2(previous.price || 0), tariff: previous.tariff || "" });
      }
    }
  }
  return out.sort((a, b) => a.status.localeCompare(b.status) || a.program.localeCompare(b.program) || a.name.localeCompare(b.name));
}

// ---------- Importación de extractos bancarios ----------

export function parseAmount(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  let s = String(value ?? "").replace(/[€\s ]/g, "").trim();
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
  const yymmdd = (s) => `20${s.slice(0, 2)}-${s.slice(2, 4)}-${s.slice(4, 6)}`;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.padEnd(80, " ");
    if (line.startsWith("22")) {
      const sign = line.slice(27, 28) === "1" ? -1 : 1; // 1 = debe (cargo), 2 = haber (abono)
      const amount = Number(line.slice(28, 42)) / 100;
      current = {
        date: yymmdd(line.slice(10, 16)),
        valueDate: yymmdd(line.slice(16, 22)),
        description: [line.slice(52, 64).trim(), line.slice(64, 80).trim()].filter(Boolean).join(" "),
        amount: round2(sign * amount),
        balance: null,
      };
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

export function categorizeMovements(movements) {
  return movements.map((m) => ({ ...m, category: m.category || categorize(m.description, m.amount) }));
}

// ---------- Conciliación ----------

function daysBetween(a, b) {
  return Math.abs((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);
}

/**
 * Concilia un mes:
 * - Gastos: empareja cada cargo del banco con un gasto de OwlManage del mismo
 *   importe (±0,01 €) y fecha cercana (±toleranceDays). Lo que sobra a cada lado
 *   es lo que hay que revisar.
 * - Ingresos: el TPV liquida por días, así que se compara por totales:
 *   cobros con tarjeta en OwlManage vs abonos TPV en el banco, etc.
 */
export function reconcileMonth({ month, bankMovements = [], expenseRows = [], incomeRows = [], toleranceDays = 7 }) {
  const bank = bankMovements.filter((m) => monthOf(m.date) === month);
  const bankDebits = bank.filter((m) => m.amount < 0);
  const bankCredits = bank.filter((m) => m.amount > 0);
  const owlExpenses = expenseRows.filter((r) => r.month === month);

  const used = new Set();
  const matched = [];
  const unmatchedBank = [];
  const sortedDebits = [...bankDebits].sort((a, b) => a.date.localeCompare(b.date));
  for (const mov of sortedDebits) {
    const target = Math.abs(mov.amount);
    let best = null;
    let bestDist = Infinity;
    owlExpenses.forEach((e, idx) => {
      if (used.has(idx)) return;
      if (Math.abs(e.amount - target) > 0.01) return;
      const dist = e.date ? daysBetween(e.date, mov.date) : toleranceDays;
      if (dist <= toleranceDays && dist < bestDist) { best = idx; bestDist = dist; }
    });
    if (best !== null) {
      used.add(best);
      matched.push({ bank: mov, expense: owlExpenses[best] });
    } else {
      unmatchedBank.push(mov);
    }
  }
  const unmatchedExpenses = owlExpenses.filter((_, idx) => !used.has(idx));

  const incomeMonth = incomeRows.filter((r) => r.month === month);
  const owlByMethod = sumBy(incomeMonth, (r) => r.method);
  const bankByCategory = sumBy(bankCredits, (m) => m.category || categorize(m.description, m.amount));
  const pair = (label, owl, bankValue) => ({ label, owl: round2(owl), bank: round2(bankValue), diff: round2(bankValue - owl) });
  const incomeChecks = [
    pair("Tarjeta (OwlManage) vs abonos TPV (banco)", owlByMethod.get("Tarjeta") || 0, bankByCategory.get("Ingresos TPV") || 0),
    pair("Bizum + transferencias", (owlByMethod.get("Bizum") || 0) + (owlByMethod.get("Transferencia") || 0),
      (bankByCategory.get("Bizum recibido") || 0) + (bankByCategory.get("Transferencia recibida") || 0)),
    pair("Domiciliaciones", owlByMethod.get("Domiciliación") || 0, bankByCategory.get("Cobro recibos socios") || 0),
    pair("Efectivo cobrado vs efectivo ingresado en banco", owlByMethod.get("Efectivo") || 0, bankByCategory.get("Ingreso efectivo") || 0),
  ];

  return {
    month,
    bankIn: round2(bankCredits.reduce((a, m) => a + m.amount, 0)),
    bankOut: round2(bankDebits.reduce((a, m) => a - m.amount, 0)),
    matched,
    unmatchedBank,
    unmatchedExpenses,
    incomeChecks,
    otherBankCredits: bankCredits.filter((m) => {
      const c = m.category || categorize(m.description, m.amount);
      return c === "Otros ingresos";
    }),
  };
}
