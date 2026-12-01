import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
const source = await readFile(new URL('../public/js/main.js', import.meta.url), 'utf8');
const pilatesSource = await readFile(new URL('../public/js/pilates.js', import.meta.url), 'utf8');
const disciplines = ['athlete', 'acro', 'acroKids', 'halte', 'telas', 'singleClasses'];

test('registration and editable lists offer Multidisciplina in every eligible tab, not Pilates/Barre', () => {
  for (const discipline of disciplines) {
    const form = html.match(new RegExp(`<select id="${discipline}DiscountReason">([^]*?)</select>`));
    assert.ok(form, `registration ${discipline}`);
    assert.match(form[1], /<option value="Multidisciplina">Multidisciplina \(10%\)<\/option>/);
    const rowRole = discipline === 'athlete' ? 'discount-reason'
      : `${discipline === 'singleClasses' ? 'singleclasses' : discipline}-discount-reason`;
    const row = source.match(new RegExp(`<select data-role="${rowRole}"[^>]*>([^]*?)</select>`));
    assert.ok(row, `list ${discipline}`);
    assert.match(row[1], /<option value="Multidisciplina"/);
    const handler = source.split(`on(ui.${discipline}DiscountReason, "change", () => {`)[1]?.split('\n});')[0];
    assert.ok(handler, `discount handler ${discipline}`);
    assert.ok(handler.includes('calculateDiscountFromReason(reason)'), `10% calculation ${discipline}`);
  }
  for (const [file, selector] of [[html, 'id="pilatesDiscountReason"'], [pilatesSource, 'data-role="pilates-discount-reason"']]) {
    const pilates = file.match(new RegExp(`<select ${selector}[^>]*>([^]*?)</select>`));
    assert.ok(pilates);
    assert.doesNotMatch(pilates[1], /Multidisciplina/);
  }
});

test('centralized price calculation returns 10% for Multidisciplina, preserving other reasons', () => {
  const helper = source.match(/function calculateDiscountFromReason\(reason\) \{[^]*?\n\}/)?.[0];
  assert.ok(helper);
  const context = vm.createContext({});
  vm.runInContext(helper, context);
  assert.equal(context.calculateDiscountFromReason('Multidisciplina'), 10);
  assert.equal(context.calculateDiscountFromReason('promoApertura'), 15);
  assert.equal(context.calculateDiscountFromReason('Ninguno'), 0);
});

test('Halterofilia, Telas and Clases Sueltas persist the discounted price and preserve the base for list display', () => {
  for (const list of ['halte', 'telas', 'singleClasses']) {
    const form = source.split(`on(ui.${list}Form, "submit", async (event) => {`)[1]?.split('\n});')[0];
    assert.ok(form, `registration ${list}`);
    assert.match(form, /price: discountReason === 'Multidisciplina' \? finalPrice : basePrice,/);
    assert.match(form, /basePrice,/);
    const row = source.split(`async function save${list === 'halte' ? 'Halte' : list === 'telas' ? 'Telas' : 'SingleClasses'}Row(row) {`)[1]?.split('\n}')[0];
    assert.ok(row, `list save ${list}`);
    assert.match(row, /price: newPrice,[^]*?basePrice,[^]*?finalPrice: newPrice,/);
  }
  for (const list of ['Telas', 'SingleClasses']) {
    const render = source.split(`function filterAndRender${list}List() {`)[1]?.split('\n}')[0];
    assert.ok(render);
    assert.match(render, /const finalPrice = e.finalPrice \?\? e.price \* \(1 - e.discount \/ 100\)/);
  }
});