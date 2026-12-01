import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const guidePath = 'public-reservas/docs/guia_the_nest_estilo_web.pdf';

test('published guide is an unchanged copy of the original PDF', async () => {
  const original = await readFile(new URL('guia_the_nest_estilo_web.pdf', root));
  const published = await readFile(new URL(guidePath, root));
  assert.equal(published.subarray(0, 5).toString(), '%PDF-');
  assert.deepEqual(published, original);
});

test('guide is available in the header before and after login, with an accessible info button', async () => {
  const html = await readFile(new URL('public-reservas/index.html', root), 'utf8');
  const header = html.slice(html.indexOf('<header class="topbar">'), html.indexOf('</header>'));
  const welcome = html.slice(html.indexOf('<section id="welcomePanel"'), html.indexOf('<section id="pendingPanel"'));
  const booking = html.slice(html.indexOf('<section id="bookingPanel"'), html.indexOf('<div id="profileSettingsModal"'));
  const button = header.match(/<button\b[^>]*data-guide-open[^>]*>[\s\S]*?<\/button>/)?.[0];
  assert.ok(button);
  assert.match(button, /type="button"/);
  assert.match(button, /aria-label="Abrir guía de uso"/);
  assert.match(button, /aria-haspopup="dialog"/);
  assert.match(button, /aria-controls="bookingGuideDialog"/);
  assert.match(button, />i<\/button>/);
  assert.doesNotMatch(welcome + booking, /data-guide-open/);
  assert.match(html, /<dialog id="bookingGuideDialog"[^>]*aria-labelledby="bookingGuideTitle"/);
  assert.match(html, /id="bookingGuideClose"[^>]*>Cerrar guía ×<\/button>/);
  assert.match(html, /data-guide-src="docs\/guia_the_nest_estilo_web.pdf"/);
  assert.match(html, /src="js\/guide.js\?v=/);
  assert.match(html, /<h1>Reserva tu <em>clase\.<\/em><\/h1>/);
});

test('Firebase hosts the guide as a static file from the reservations directory', async () => {
  const config = JSON.parse(await readFile(new URL('firebase.json', root), 'utf8'));
  const hosting = config.hosting.find((site) => site.target === 'nest-reservas');
  assert.equal(hosting.public, 'public-reservas');
  assert.ok(!hosting.ignore.some((pattern) => /pdf|docs/.test(pattern)));
});