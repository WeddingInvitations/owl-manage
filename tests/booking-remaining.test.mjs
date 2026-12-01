import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../public-reservas/', import.meta.url);
const [html, css, booking] = await Promise.all([
  readFile(new URL('index.html', root), 'utf8'),
  readFile(new URL('css/styles.css', root), 'utf8'),
  readFile(new URL('js/booking.js', root), 'utf8'),
]);

test('monthly remaining count is next to the booking title, not repeated in class cards', () => {
  assert.match(html, /class="booking-title-row"[\s\S]*?<h1>Reserva tu <em>clase\.<\/em><\/h1>[\s\S]*?id="bookingRemaining"/);
  assert.match(css, /\.booking-title-row \{ display:flex/);
  const classCard = booking.split('function createClassCard(')[1].split('function renderMiniMonth(')[0];
  assert.doesNotMatch(classCard, /sesiones disponibles|remainingOwnSessions|monthlyLimit/);
  assert.match(booking, /remainingOwnSessions\(monthSessions\)/);
});