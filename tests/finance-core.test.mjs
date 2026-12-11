import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIncomeRows, buildExpenseRows, monthlySeries, monthBreakdown, pendingFees,
  parseAmount, parseDate, parseCsv, parseStatementMatrix, isNorma43, parseNorma43,
  withStableIds, categorize, categorizeMovements, reconcileMonth, lastMonths, shiftMonth,
} from '../public/js/finance-core.mjs';

test('months helpers', () => {
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.deepEqual(lastMonths('2026-02', 3), ['2025-12', '2026-01', '2026-02']);
});

test('income follows Resumen rules and splits by program and method', () => {
  const rows = buildIncomeRows({
    programMonths: {
      athlete_months: [
        { month: '2026-11', paid: true, price: 70, paymentMethod: 'Tarjeta' },
        { month: '2026-11', paid: false, price: 70 },
        { month: '2026-11', paid: true, price: 180, durationMonths: 3, isPaymentMonth: true, paymentMethod: 'Efectivo' },
        { month: '2026-12', paid: true, price: 180, durationMonths: 3, isPaymentMonth: false },
      ],
      athlete_pilates_months: [{ month: '2026-11', paid: true, price: 65, tariff: 'Reformer 4' }],
    },
    payments: [
      { concept: 'Ventas Caja', amount: 100, date: '2026-11-01' },
      { concept: 'Patrocinio', amount: 50, date: '2026-11-15' },
    ],
    sales: [
      { importe: 30, date: '2026-11-03', paymentMethod: 'Efectivo' },
      { importe: 70, date: '2026-11-04', paymentMethod: 'Tarjeta' },
    ],
  });
  const b = monthBreakdown(rows, [], '2026-11');
  assert.equal(b.income, 70 + 180 + 65 + 100 + 50);
  assert.deepEqual(Object.fromEntries(b.byProgram), {
    CrossFit: 250, 'The Nest Pilates': 65, 'Caja / tienda': 100, 'Otros ingresos': 50,
  });
  assert.equal(Object.fromEntries(b.byMethod).Tarjeta, 140);
  assert.equal(monthBreakdown(rows, [], '2026-12').income, 0);
});

test('expenses categorised; employee payments optional', () => {
  const expenses = [{ concept: 'Alquiler local noviembre', amount: 1200, date: '2026-11-01' },
    { concept: 'Factura Iberdrola luz', amount: 180.5, date: '2026-11-10' }];
  const emp = [{ name: 'Laura', amount: 900, date: '2026-11-30' }];
  assert.equal(buildExpenseRows({ expenses, employeePayments: emp }).length, 2);
  const rows = buildExpenseRows({ expenses, employeePayments: emp, includeEmployeePayments: true });
  const b = monthBreakdown([], rows, '2026-11');
  assert.deepEqual(Object.fromEntries(b.byCategory), { Alquiler: 1200, 'Nóminas y personal': 900, Suministros: 180.5 });
  const series = monthlySeries([{ month: '2026-11', amount: 3000 }], rows, ['2026-11']);
  assert.equal(series[0].result, 3000 - 2280.5);
});

test('category keywords do not misfire on substrings', () => {
  assert.equal(categorize('Compra privada activa', -10), 'Otros gastos');
  assert.equal(categorize('Pago IVA 3T', -10), 'Impuestos');
  assert.equal(categorize('Abono TPV comercio 123', 500), 'Ingresos TPV');
  assert.equal(categorize('Bizum de Ana cuota', 70), 'Bizum recibido');
  assert.equal(categorize('Transferencia a Juan alquiler', -800), 'Alquiler');
});

test('pending fees: unpaid, missing after paid month, multi-month covered', () => {
  const programMonths = {
    athlete_months: [
      { athleteId: 'a', month: '2026-11', paid: true, price: 70 },
      { athleteId: 'a', month: '2026-12', paid: false, price: 70 },
      { athleteId: 'b', month: '2026-11', paid: true, price: 85 },
      { athleteId: 'c', month: '2026-11', paid: true, price: 180, durationMonths: 3, isPaymentMonth: true },
      { athleteId: 'd', month: '2026-12', paid: true, price: 70 },
    ],
  };
  const athletesByCollection = { athletes: [{ id: 'a', name: 'Ana' }, { id: 'b', name: 'Bea' }] };
  const p = pendingFees({ programMonths, athletesByCollection, month: '2026-12' });
  assert.deepEqual(p.map((x) => [x.name, x.status, x.amount]), [['Bea', 'missing', 85], ['Ana', 'unpaid', 70]]);
});

test('Spanish amounts and dates', () => {
  assert.equal(parseAmount('1.234,56'), 1234.56);
  assert.equal(parseAmount('-45,00 €'), -45);
  assert.equal(parseAmount('1,234.56'), 1234.56);
  assert.equal(parseAmount('12.500'), 12500);
  assert.equal(parseAmount(-3.5), -3.5);
  assert.equal(parseDate('05/11/2026'), '2026-11-05');
  assert.equal(parseDate('2026-11-05'), '2026-11-05');
  assert.equal(parseDate(46000), '2025-12-09');
});

test('BBVA-like Excel matrix with title rows above the header', () => {
  const matrix = [
    ['Últimos movimientos'], ['Cuenta ES00 ****'], [],
    ['', 'F.Valor', 'Fecha', 'Concepto', 'Movimiento', 'Importe', 'Divisa', 'Disponible', 'Divisa', 'Observaciones'],
    ['', '03/11/2026', '03/11/2026', 'Abono TPV', 'Liquidación comercio', '1.250,40', 'EUR', '5.000,00', 'EUR', ''],
    ['', '04/11/2026', '04/11/2026', 'Recibo Endesa', 'Adeudo', '-180,50', 'EUR', '4.819,50', 'EUR', ''],
  ];
  const movs = parseStatementMatrix(matrix);
  assert.equal(movs.length, 2);
  assert.deepEqual(movs[0], { date: '2026-11-03', valueDate: '2026-11-03', description: 'Abono TPV', amount: 1250.4, balance: 5000 });
  assert.equal(movs[1].amount, -180.5);
});

test('CSV with cargo/abono columns', () => {
  const csv = 'Fecha;Concepto;Cargo;Abono;Saldo\n01/11/2026;"Alquiler; local";1.200,00;;3.000,00\n02/11/2026;Bizum Ana;;70,00;3.070,00\n';
  const movs = parseStatementMatrix(parseCsv(csv));
  assert.deepEqual(movs.map((m) => [m.description, m.amount]), [['Alquiler; local', -1200], ['Bizum Ana', 70]]);
});

test('Norma 43', () => {
  const header = '11' + '0182' + '1234' + '0123456789' + '261101' + '261130' + '2' + '00000000500000' + '978' + '3' + 'OWL BOX'.padEnd(26) + '   ';
  const mov = (sign, cents, ref2) => '22' + '    ' + '1234' + '261105' + '261105' + '02' + '000' + sign + String(cents).padStart(14, '0') + '0000000000' + '000000000000' + ref2.padEnd(16);
  const text = [header, mov('2', 125040, 'TPV'), '2301' + 'LIQUIDACION COMERCIO'.padEnd(38) + ''.padEnd(38), mov('1', 18050, 'ENDESA'), '88'].join('\n');
  assert.equal(isNorma43(text), true);
  const movs = parseNorma43(text);
  assert.equal(movs.length, 2);
  assert.equal(movs[0].amount, 1250.4);
  assert.match(movs[0].description, /LIQUIDACION COMERCIO/);
  assert.equal(movs[1].amount, -180.5);
  assert.equal(movs[1].date, '2026-11-05');
});

test('stable ids make re-imports idempotent but keep identical same-day movements', () => {
  const a = { date: '2026-11-01', amount: -10, description: 'Café' };
  const ids1 = withStableIds([a, a]).map((m) => m.id);
  const ids2 = withStableIds([{ ...a }, { ...a }]).map((m) => m.id);
  assert.deepEqual(ids1, ids2);
  assert.notEqual(ids1[0], ids1[1]);
});

test('reconciliation matches expenses and compares income by method', () => {
  const bankMovements = categorizeMovements([
    { date: '2026-11-02', amount: -1200, description: 'Transferencia alquiler' },
    { date: '2026-11-12', amount: -180.5, description: 'Recibo Endesa' },
    { date: '2026-11-20', amount: -49.99, description: 'Amazon' },
    { date: '2026-11-05', amount: 1000, description: 'Abono TPV' },
  ]);
  const expenseRows = buildExpenseRows({ expenses: [
    { concept: 'Alquiler', amount: 1200, date: '2026-11-01' },
    { concept: 'Luz', amount: 180.5, date: '2026-11-10' },
    { concept: 'Limpieza', amount: 60, date: '2026-11-15' },
  ] });
  const incomeRows = [{ month: '2026-11', method: 'Tarjeta', amount: 1050, program: 'CrossFit' }];
  const r = reconcileMonth({ month: '2026-11', bankMovements, expenseRows, incomeRows });
  assert.equal(r.matched.length, 2);
  assert.deepEqual(r.unmatchedBank.map((m) => m.amount), [-49.99]);
  assert.deepEqual(r.unmatchedExpenses.map((e) => e.concept), ['Limpieza']);
  assert.deepEqual(r.incomeChecks[0], { label: 'Tarjeta (OwlManage) vs abonos TPV (banco)', owl: 1050, bank: 1000, diff: -50 });
});
