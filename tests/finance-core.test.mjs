import test from 'node:test';
import assert from 'node:assert/strict';
import {
  categorize, enrich, monthlySeries, monthBreakdown, dayEndBalances, monthEndBalances,
  counterpartyKey, recurringExpenses, qualityReport, planImport, finalizeParsed,
  parseAmount, parseDate, parseCsv, parseStatementMatrix, isNorma43, parseNorma43,
  withStableIds, lastMonths, shiftMonth,
} from '../public/js/finance-core.mjs';

const mov = (date, amount, description, balance = null, extra = {}) => ({ date, amount, description, balance, ...extra });

test('months helpers', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.deepEqual(lastMonths('2026-02', 3), ['2025-12', '2026-01', '2026-02']);
});

test('built-in categories respect sign and whole words', () => {
  assert.equal(categorize('Compra privada activa', -10), 'Otros gastos');
  assert.equal(categorize('Pago IVA 3T', -10), 'Impuestos');
  assert.equal(categorize('Abono TPV comercio 123', 500), 'Ingresos TPV');
  assert.equal(categorize('Bizum de Ana cuota', 70), 'Bizum recibido');
  assert.equal(categorize('Transferencia a Juan alquiler', -800), 'Alquiler');
  assert.equal(categorize('Traspaso a cuenta ahorro', -2000), 'Traspaso entre cuentas');
  assert.equal(categorize('Devolucion recibo socio 12', -70), 'Recibos devueltos');
  assert.equal(categorize('Devolucion compra Amazon', 30), 'Devoluciones y reembolsos');
  assert.equal(categorize('Reintegro cajero', -100), 'Retirada efectivo');
});

test('user rules win over built-in ones, longest keyword first, and manual category wins over all', () => {
  const rules = [{ keyword: 'juan', category: 'Nóminas y personal', sign: -1 }, { keyword: 'juan garcia', category: 'Alquiler', sign: 0 }];
  assert.equal(categorize('Transferencia a Juan Garcia', -800, rules), 'Alquiler');
  assert.equal(categorize('Transferencia a Juan Perez', -800, rules), 'Nóminas y personal');
  const [m] = enrich([mov('2026-11-01', -800, 'Transferencia a Juan Perez', null, { category: 'Marketing', categoryManual: true })], rules);
  assert.equal(m.category, 'Marketing');
});

test('monthly result: internal transfers excluded, refunds reduce expenses, returned direct debits reduce income', () => {
  const rows = enrich([
    mov('2026-11-02', 3000, 'Abono TPV liquidacion comercio'),
    mov('2026-11-03', -1200, 'Alquiler local'),
    mov('2026-11-04', -2000, 'Traspaso a cuenta ahorro'),
    mov('2026-11-05', 50, 'Devolucion compra Amazon'),
    mov('2026-11-06', -70, 'Devolucion recibo socio'),
    mov('2026-11-07', -150, 'Compra Amazon material'),
  ]);
  const [s] = monthlySeries(rows, ['2026-11']);
  assert.deepEqual([s.income, s.expenses, s.result, s.internal], [2930, 1300, 1630, -2000]);
});

test('breakdown compares with the average of the previous 3 months', () => {
  const rows = enrich([
    mov('2026-08-03', -1000, 'Alquiler'), mov('2026-09-03', -1000, 'Alquiler'), mov('2026-10-03', -1300, 'Alquiler'),
    mov('2026-11-03', -1200, 'Alquiler'), mov('2026-11-10', 500, 'Bizum Ana'),
  ]);
  const b = monthBreakdown(rows, '2026-11');
  assert.deepEqual(b.expensesByCategory.find((x) => x.name === 'Alquiler'), { name: 'Alquiler', value: 1200, avg3: 1100 });
  assert.equal(b.incomeByChannel[0].name, 'Bizum recibido');
});

test('day-end balance does not depend on order inside the day', () => {
  // Saldo inicial 1000; el día 2: +300 (1300), -100 (1200). Llegan desordenados.
  const list = [mov('2026-11-02', -100, 'b', 1200), mov('2026-11-02', 300, 'a', 1300), mov('2026-11-01', 0.5, 'x', 1000)];
  const days = dayEndBalances(list);
  assert.deepEqual(days.map((d) => [d.date, d.balance]), [['2026-11-01', 1000], ['2026-11-02', 1200]]);
  assert.equal(monthEndBalances(list).get('2026-11'), 1200);
});

test('quality report detects a missing movement through the balance chain', () => {
  const list = [
    mov('2026-11-01', 100, 'a', 1100, { sourceFile: 'f1' }),
    // falta un cargo de -50 el día 2
    mov('2026-11-03', -200, 'c', 850, { sourceFile: 'f1' }),
  ];
  const r = qualityReport(list, { today: '2026-11-10' });
  assert.equal(r.balanceBreaks.length, 1);
  assert.deepEqual(r.balanceBreaks[0], { from: '2026-11-01', to: '2026-11-03', expected: 900, actual: 850, diff: -50 });
  assert.equal(r.stale, 7);
});

test('quality report: gaps between files, confirmed by balance, and cross-file duplicates', () => {
  const list = [
    mov('2026-10-01', -10, 'a', 990, { sourceFile: 'oct.xlsx' }),
    mov('2026-10-10', -10, 'b', 980, { sourceFile: 'oct.xlsx' }),
    mov('2026-10-25', -10, 'c', 970, { sourceFile: 'nov.n43' }),
    mov('2026-10-25', -10, 'c bis', 960, { sourceFile: 'nov.xlsx' }),
  ];
  const r = qualityReport(list, { today: '2026-10-30' });
  assert.deepEqual(r.gaps.map((g) => [g.from, g.to, g.days]), [['2026-10-11', '2026-10-24', 14]]);
  assert.equal(r.duplicates.length, 1);
  assert.equal(r.duplicates[0].length, 2);
});

test('recurring expenses: same counterparty, most months, stable amount', () => {
  const months = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11'];
  const rows = enrich([
    ...months.map((m, i) => mov(`${m}-05`, -(59 + (i % 2)), `RECIBO WODBUSTER SL REF ${1000 + i}`)),
    ...months.map((m, i) => mov(`${m}-12`, -(i % 2 ? 40 : 400), 'COMPRA AMAZON')),
    mov('2026-11-20', -300, 'Ferreteria puntual'),
  ]);
  const r = recurringExpenses(rows, '2026-11');
  assert.deepEqual(r.map((x) => x.key), ['wodbuster']);
  assert.equal(r[0].months, 6);
  assert.equal(r[0].category, 'Telecom y software');
  assert.equal(counterpartyKey('Adeudo SEPA ENDESA ENERGIA S.A. 12/11'), 'endesa energia');
});

test('import plan: re-import is idempotent; same period in another format is held back; balance proves new', () => {
  const excel = finalizeParsed([mov('2026-11-02', -50, 'Recibo Endesa', 950), mov('2026-11-01', 100, 'Bizum Ana', 1000)]);
  assert.deepEqual(excel.map((m) => m.seq), [0, 1]);
  assert.equal(excel[0].date, '2026-11-01');
  const stored = excel.map((m) => ({ ...m, sourceFile: 'nov.xlsx' }));

  const again = planImport(stored, finalizeParsed([mov('2026-11-02', -50, 'Recibo Endesa', 950), mov('2026-11-01', 100, 'Bizum Ana', 1000)]));
  assert.deepEqual([again.fresh.length, again.already.length, again.suspected.length], [0, 2, 0]);

  const n43 = finalizeParsed([mov('2026-11-01', 100, 'BIZUM RECIBIDO ANA', 1000), mov('2026-11-02', -50, 'ENDESA ADEUDO', 950), mov('2026-11-03', -20, 'COMISION', 930)]);
  const cross = planImport(stored, n43);
  assert.deepEqual(cross.fresh.map((m) => m.description), ['COMISION']);
  assert.equal(cross.suspected.length, 2);

  const sameDaySameAmount = planImport(stored, finalizeParsed([mov('2026-11-02', -50, 'OTRO CARGO', 900)]));
  assert.equal(sameDaySameAmount.fresh.length, 1, 'distinto saldo: es otro movimiento');
});

test('Spanish amounts and dates', () => {
  assert.equal(parseAmount('1.234,56'), 1234.56);
  assert.equal(parseAmount('-45,00 €'), -45);
  assert.equal(parseAmount('1,234.56'), 1234.56);
  assert.equal(parseAmount('12.500'), 12500);
  assert.equal(parseDate('05/11/2026'), '2026-11-05');
  assert.equal(parseDate(46000), '2025-12-09');
});

test('BBVA-like Excel (newest first, title rows) is normalised oldest first', () => {
  const matrix = [
    ['Últimos movimientos'], [],
    ['', 'F.Valor', 'Fecha', 'Concepto', 'Movimiento', 'Importe', 'Divisa', 'Disponible', 'Divisa', 'Observaciones'],
    ['', '04/11/2026', '04/11/2026', 'Recibo Endesa', 'Adeudo', '-180,50', 'EUR', '4.819,50', 'EUR', ''],
    ['', '03/11/2026', '03/11/2026', 'Abono TPV', 'Liquidación comercio', '1.250,40', 'EUR', '5.000,00', 'EUR', ''],
  ];
  const movs = finalizeParsed(parseStatementMatrix(matrix));
  assert.deepEqual(movs.map((m) => [m.date, m.amount, m.balance, m.seq]), [['2026-11-03', 1250.4, 5000, 0], ['2026-11-04', -180.5, 4819.5, 1]]);
});

test('CSV with cargo/abono columns', () => {
  const csv = 'Fecha;Concepto;Cargo;Abono;Saldo\n01/11/2026;"Alquiler; local";1.200,00;;3.000,00\n02/11/2026;Bizum Ana;;70,00;3.070,00\n';
  const movs = parseStatementMatrix(parseCsv(csv));
  assert.deepEqual(movs.map((m) => [m.description, m.amount, m.balance]), [['Alquiler; local', -1200, 3000], ['Bizum Ana', 70, 3070]]);
});

test('Norma 43 with running balance from the initial balance', () => {
  const header = '11' + '0182' + '1234' + '0123456789' + '261101' + '261130' + '2' + '00000000500000' + '978' + '3' + 'OWL BOX'.padEnd(26) + '   ';
  const line = (sign, c, ref2) => '22' + '    ' + '1234' + '261105' + '261105' + '02' + '000' + sign + String(c).padStart(14, '0') + '0000000000' + '000000000000' + ref2.padEnd(16);
  const text = [header, line('2', 125040, 'TPV'), '2301' + 'LIQUIDACION COMERCIO'.padEnd(38) + ''.padEnd(38), line('1', 18050, 'ENDESA'), '88'].join('\n');
  assert.equal(isNorma43(text), true);
  const movs = parseNorma43(text);
  assert.deepEqual(movs.map((m) => [m.amount, m.balance]), [[1250.4, 6250.4], [-180.5, 6069.9]]);
  assert.match(movs[0].description, /LIQUIDACION COMERCIO/);
});

test('stable ids keep identical same-day movements apart', () => {
  const a = mov('2026-11-01', -10, 'Café');
  const ids = withStableIds([a, a]).map((m) => m.id);
  assert.deepEqual(ids, withStableIds([{ ...a }, { ...a }]).map((m) => m.id));
  assert.notEqual(ids[0], ids[1]);
});

test('CaixaBank CSV: importes con "EUR" pegado y "+", TPV "ON <comercio>" y comisiones', () => {
  const csv = 'Concepto;Fecha;Importe;Saldo\nON 363887993 1012;11/12/2026;+135,00EUR;3560,30EUR\nC.NEGOCIO 2017;02/12/2026;-15,00EUR;957,05EUR\nT.PlanaMyCommerce;02/12/2026;-36,00EUR;972,05EUR\n';
  const movs = finalizeParsed(parseStatementMatrix(parseCsv(csv)));
  assert.deepEqual(movs.map((m) => [m.date, m.amount, m.balance]), [['2026-12-02', -36, 972.05], ['2026-12-02', -15, 957.05], ['2026-12-11', 135, 3560.3]]);
  assert.deepEqual(enrich(movs).map((m) => m.category), ['Comisiones bancarias', 'Comisiones bancarias', 'Ingresos TPV']);
  assert.equal(parseAmount('EUR 1.234,56'), 1234.56);
  assert.equal(categorize('ON LINE COMPRA', 50), 'Otros ingresos');
});

test("CaixaBank: 'Caja' a secas es traspaso entre cuentas propias", () => {
  assert.equal(categorize("Caja", -1200, []), "Traspaso entre cuentas");
  assert.equal(categorize("CAJA", 500, []), "Traspaso entre cuentas");
  assert.notEqual(categorize("Caja rural pago", -30, []), "Traspaso entre cuentas");
});
