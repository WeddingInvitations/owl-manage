import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../public-reservas/', import.meta.url);
const [html, css, booking] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('css/styles.css', root), 'utf8'),
  readFile(new URL('js/booking.js', root), 'utf8'),
]);

test('monthly remaining count sits in the top-right under the bar, with no capacity note', () => {
  const intro = html.slice(html.indexOf('<div class="booking-intro">'), html.indexOf('<div id="familyTabs"'));
  assert.match(intro, /<h1>Reserva tu <em>clase\.<\/em><\/h1>[\s\S]*?id="bookingRemaining"/);
  assert.doesNotMatch(intro, /Reserva tu plaza en el horario semanal/);
  assert.doesNotMatch(intro, /Aforo indicado en cada clase|capacity-note/);
  assert.match(css, /\.page-shell:has\(> #bookingPanel:not\(\.hidden\)\) \{ padding-top:\.75rem; \}/);
  assert.match(css, /\.booking-intro \{ display:flex; align-items:flex-start/);
  assert.match(css, /\.booking-remaining \{ align-self:flex-end; order:-1; \}/);
  assert.match(css, /\.booking-remaining \{ display:grid/);
  const classCard = booking.split('function createClassCard(')[1].split('function renderMiniMonth(')[0];
  assert.doesNotMatch(classCard, /sesiones disponibles|remainingOwnSessions|monthlyLimit/);
  assert.match(booking, /remainingOwnSessions\(monthSessions\)/);
  assert.match(booking, /clase pendiente/);
});