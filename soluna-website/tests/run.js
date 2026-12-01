// Testsuite für die Soluna-Webseite: node tests/run.js
// Startet einen lokalen Server, prüft Layout, Fehler, Bilder, Barrierefreiheit (axe),
// Reservierung, Tastatur, No-JS, Reduced Motion und alle lokalen Dateien.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const ROOT = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/png', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.txt': 'text/plain' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); return res.end(fs.readFileSync(path.join(ROOT, '404.html'))); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
let pass = 0, fail = 0;
const ok = (c, name, info = '') => { c ? pass++ : fail++; console.log(`${c ? '  ✓' : '  ✗'} ${name}${!c && info ? '  →  ' + info : ''}`); };

(async () => {
  await new Promise(r => server.listen(0, r));
  const URL = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

  console.log('\n1 · Layout und Fehler auf allen Bildschirmgrößen');
  for (const w of [320, 375, 414, 768, 1024, 1280, 1440, 1920]) {
    const page = await browser.newPage({ viewport: { width: w, height: w < 800 ? 800 : 900 } });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    const bad = []; page.on('response', r => r.status() >= 400 && bad.push(r.status() + ' ' + r.url()));
    await page.goto(URL); await page.waitForTimeout(2600);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 700) { await page.evaluate(y => scrollTo(0, y), y); await page.waitForTimeout(60); }
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({
      over: document.documentElement.scrollWidth - innerWidth,
      broken: [...document.images].filter(i => i.getAttribute('src') && i.complete && !i.naturalWidth).map(i => i.src),
      deadAnchors: [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.querySelector(h)),
    }));
    ok(r.over <= 0, `${w}px: kein seitliches Scrollen`, r.over + 'px zu breit');
    ok(!errs.length && !bad.length, `${w}px: keine JS-/Netzwerkfehler`, [...errs, ...bad].join(' | '));
    ok(!r.broken.length, `${w}px: alle Bilder geladen`, r.broken.join(', '));
    if (w === 1440) ok(!r.deadAnchors.length, 'alle Sprungmarken (#…) existieren', r.deadAnchors.join(', '));
    await page.close();
  }

  console.log('\n2 · Barrierefreiheit (axe, WCAG 2.1 AA)');
  for (const theme of ['day', 'night']) for (const w of [390, 1440]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    await ctx.addInitScript(t => { try { localStorage.setItem('soluna-theme', t); } catch (e) {} }, theme);
    const page = await ctx.newPage(); await page.goto(URL); await page.waitForTimeout(600);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); document.querySelectorAll('.scrub .w').forEach(w => w.classList.add('on')); });
    await page.waitForTimeout(500);
    await page.addScriptTag({ content: axeSrc });
    const res = await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }));
    const v = res.violations.filter(x => ['serious', 'critical'].includes(x.impact));
    ok(!v.length, `${theme === 'day' ? 'Tag' : 'Nacht'}modus ${w}px: keine schweren Verstöße`, v.map(x => `${x.id} (${x.nodes.length}): ${x.nodes[0].target}`).join(' | '));
    await ctx.close();
  }
  for (const f of ['impressum.html', 'datenschutz.html', '404.html']) {
    const page = await browser.newPage(); await page.goto(URL + f); await page.addScriptTag({ content: axeSrc });
    const v = (await page.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] }))).violations.filter(x => ['serious', 'critical'].includes(x.impact));
    ok(!v.length, `${f}: keine schweren Verstöße`, v.map(x => x.id).join(', ')); await page.close();
  }

  console.log('\n3 · Tischreservierung');
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.clock.install({ time: new Date('2026-12-02T08:00:00') });
    await page.goto(URL); await page.clock.runFor(3000);
    await page.locator('#reservieren').scrollIntoViewIfNeeded();
    const slots = await page.locator('#slots .chip').count();
    ok(slots === 25, 'Uhrzeiten 09:00–21:00 im 30-Minuten-Takt', slots + ' Slots');
    await page.click('#resSubmit');
    ok((await page.textContent('#resMsg')).includes('Uhrzeit'), 'leeres Formular wird abgelehnt');
    ok(await page.locator('.field.err').count() === 3, 'Pflichtfelder werden markiert');
    await page.click('#slots .chip >> text=12:30');
    ok(await page.getAttribute('#slots .chip.on', 'aria-checked') === 'true', 'gewählte Uhrzeit ist für Screenreader markiert');
    for (let i = 0; i < 15; i++) await page.click('#pPlus');
    ok(await page.textContent('#pCount') === '12+' && await page.isVisible('#bigGroup'), 'große Gruppe zeigt Hinweis zum Anrufen');
    await page.fill('#rName', 'Anna Beispiel'); await page.fill('#rTel', '0171 1234567'); await page.fill('#rMail', 'anna@example.com'); await page.check('#rConsent');
    await page.click('#resSubmit');
    ok((await page.textContent('#resMsg')).includes('Gruppen'), 'große Gruppe kann nicht online buchen');
    for (let i = 0; i < 10; i++) await page.click('#pMinus');
    await page.fill('#rMail', 'kein-mail');
    await page.click('#resSubmit');
    ok((await page.textContent('#resMsg')).includes('E-Mail'), 'ungültige E-Mail wird erkannt');
    await page.fill('#rMail', 'anna@example.com');
    ok((await page.textContent('#resSum')).includes('12:30 Uhr · 3 Personen'), 'Zusammenfassung stimmt', await page.textContent('#resSum'));
    await page.click('#resSubmit'); await page.clock.runFor(500);
    ok(await page.isVisible('.res-done') && (await page.textContent('#doneName')) === 'Anna', 'Danke-Seite erscheint');
    ok(await page.isVisible('#doneDemo'), 'Vorschau-Hinweis, solange kein Empfänger eingerichtet ist');
    await page.click('#resAgain');
    ok(await page.isVisible('#resForm') && !(await page.inputValue('#rName')), 'neue Anfrage setzt das Formular zurück');
    await page.close();

    const late = await browser.newPage();
    await late.clock.install({ time: new Date('2026-12-02T20:45:00') });
    await late.goto(URL); await late.clock.runFor(3000);
    const d = await late.inputValue('#rDate');
    ok(d === '2026-12-03', 'abends wird automatisch der nächste Tag vorgeschlagen', d);
    await late.fill('#rDate', '2026-12-02'); await late.dispatchEvent('#rDate', 'change');
    ok((await late.textContent('#slots')).includes('keine Zeiten'), 'heute ohne freie Zeit zeigt Hinweis');
    await late.close();

    const sent = await browser.newPage();
    let body = null;
    await sent.route('https://example.test/form', r => { body = JSON.parse(r.request().postData()); r.fulfill({ status: 200, body: '{}' }); });
    await sent.addInitScript(() => { window.__RES_TEST__ = true; });
    await sent.goto(URL);
    await sent.evaluate(() => { window.__setResEndpoint && window.__setResEndpoint('https://example.test/form'); });
    await sent.waitForTimeout(2600);
    await sent.click('#slots .chip >> nth=0'); await sent.fill('#rName', 'Ben Test'); await sent.fill('#rTel', '06021 123456'); await sent.fill('#rMail', 'ben@example.com'); await sent.check('#rConsent');
    await sent.click('#resSubmit'); await sent.waitForTimeout(600);
    ok(body && body.Name === 'Ben Test' && body.email === 'ben@example.com', 'Anfrage wird an den Formular-Dienst gesendet', JSON.stringify(body));
    ok(!(await sent.isVisible('#doneDemo')), 'kein Vorschau-Hinweis bei echtem Versand');
    await sent.route('https://example.test/form', r => r.fulfill({ status: 500 }));
    await sent.click('#resAgain'); await sent.click('#slots .chip >> nth=0'); await sent.fill('#rName', 'Ben Test'); await sent.fill('#rTel', '06021 123456'); await sent.fill('#rMail', 'ben@example.com'); await sent.check('#rConsent');
    await sent.click('#resSubmit'); await sent.waitForTimeout(600);
    ok((await sent.textContent('#resMsg')).includes('nicht geklappt'), 'Serverfehler wird freundlich gemeldet');
    await sent.close();
  }

  console.log('\n4 · Tastatur und Bedienung');
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(URL); await page.waitForTimeout(2600);
    await page.keyboard.press('Tab');
    ok(await page.evaluate(() => document.activeElement.className) === 'skip', 'erster Tab landet auf „Zum Inhalt springen“');
    const card = page.locator('.stack figure').first(); await card.focus(); await page.keyboard.press('Enter');
    ok(await page.isVisible('#lb.on'), 'Bild öffnet mit Enter');
    await page.keyboard.press('Escape');
    ok(!(await page.isVisible('#lb.on')) && await page.evaluate(() => !!document.activeElement.closest('.stack')), 'Escape schließt und Fokus kehrt zurück');
    await page.locator('#karte').scrollIntoViewIfNeeded(); await page.click('.cake-list button[data-i="2"]'); await page.waitForTimeout(1200);
    ok((await page.textContent('#cakeName')) === 'Mango-Mousse' && await page.getAttribute('.cake-list button[data-i="2"]', 'aria-selected') === 'true', 'Kuchen-Auswahl wechselt Name und Markierung');
    await page.click('#cakeNext'); await page.waitForTimeout(1200);
    ok((await page.textContent('#cakeName')) === 'Schokoladentorte', 'Pfeil zeigt den nächsten Kuchen');
    const before = await page.getAttribute('#toggle', 'aria-pressed'); await page.click('#toggle');
    ok(before !== await page.getAttribute('#toggle', 'aria-pressed'), 'Tag/Nacht-Schalter meldet seinen Zustand');
    await page.close();
    const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await mob.goto(URL); await mob.waitForTimeout(2600);
    ok(!(await mob.isVisible('#nav a')), 'Handy-Menü ist zu und nicht per Tab erreichbar');
    await mob.click('#burger'); await mob.waitForTimeout(900);
    ok(await mob.isVisible('#nav a') && await mob.getAttribute('#burger', 'aria-expanded') === 'true', 'Handy-Menü öffnet');
    await mob.click('#nav a[href="#reservieren"]'); await mob.waitForTimeout(1200);
    ok(await mob.getAttribute('#burger', 'aria-expanded') === 'false', 'Klick auf Link schließt das Menü');
    await mob.close();
  }

  console.log('\n5 · Ohne JavaScript und mit reduzierter Bewegung');
  {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage(); await page.goto(URL);
    const r = await page.evaluate(() => ({ loader: getComputedStyle(document.getElementById('loader')).display, op: getComputedStyle(document.querySelector('.reveal')).opacity, h1: getComputedStyle(document.querySelector('.hero h1 span')).opacity }));
    ok(r.loader === 'none' && r.op === '1' && r.h1 === '1', 'Inhalte sind ohne JavaScript sichtbar', JSON.stringify(r));
    ok(await page.isVisible('.nojs-res'), 'ohne JavaScript Hinweis statt Formular');
    await ctx.close();
    const rm = await browser.newContext({ reducedMotion: 'reduce' }); const p2 = await rm.newPage();
    await p2.goto(URL); await p2.waitForTimeout(300);
    ok(await p2.evaluate(() => document.body.classList.contains('loaded')), 'reduzierte Bewegung überspringt den Ladebildschirm');
    await rm.close();
  }

  console.log('\n6 · Dateien, Unterseiten, SEO');
  {
    const page = await browser.newPage();
    for (const f of ['impressum.html', 'datenschutz.html']) { const r = await page.goto(URL + f); ok(r.status() === 200 && (await page.title()).includes('Soluna'), `${f} erreichbar`); }
    const r404 = await page.goto(URL + 'gibt-es-nicht/'); ok(r404.status() === 404 && (await page.textContent('h1')).includes('Mondschein'), '404-Seite wird angezeigt');
    ok(await page.evaluate(() => [...document.styleSheets].length > 0 && getComputedStyle(document.body).fontFamily.includes('Jost')), '404-Seite hat Schriften auch in Unterordnern');
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/(?:src|href|srcset)="([^"#][^"]*)"/g)].flatMap(m => m[1].split(',').map(x => x.trim().split(' ')[0]))
      .concat([...html.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/["']/g, '')))
      .filter(u => u && !/^(https?:|mailto:|tel:|data:|\/\/)/.test(u) && !u.startsWith('{'));
    const missing = [...new Set(refs)].filter(u => !fs.existsSync(path.join(ROOT, u.split('?')[0])));
    ok(!missing.length, 'alle lokal verlinkten Dateien existieren', missing.join(', '));
    ok(!/fonts\.googleapis|fonts\.gstatic/.test(html), 'keine Google-Fonts-Anfragen (DSGVO)');
    await page.goto(URL);
    const seo = await page.evaluate(() => ({ t: document.title, d: document.querySelector('meta[name=description]')?.content, h1: document.querySelectorAll('h1').length, ld: JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent), alt: [...document.images].filter(i => !i.hasAttribute('alt')).length, wh: [...document.images].filter(i => i.closest('main') && !i.getAttribute('width')).length }));
    ok(seo.t.length <= 60 && seo.d.length >= 70 && seo.d.length <= 160, 'Titel und Beschreibung haben gute Länge', `${seo.t.length}/${seo.d.length}`);
    ok(seo.h1 === 1, 'genau eine H1-Überschrift');
    ok(seo.ld.address.streetAddress === 'Daimlerstraße 4', 'strukturierte Daten für Google vorhanden');
    ok(!seo.alt && !seo.wh, 'alle Bilder haben Alt-Text und feste Größe', `ohne alt: ${seo.alt}, ohne Größe: ${seo.wh}`);
    for (const f of ['robots.txt', 'sitemap.xml', 'site.webmanifest', 'favicon.svg', 'favicon.ico', 'apple-touch-icon.png', '.htaccess']) ok(fs.existsSync(path.join(ROOT, f)), `${f} vorhanden`);
    await page.close();
  }

  console.log('\n6b · Stulle der Woche, Soluna Card, Events, Fragen');
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 860 } });
    const errs = []; page.on('pageerror', e => errs.push(e.message));
    await page.clock.install({ time: new Date('2026-12-02T10:00:00') }); // Mittwoch
    await page.goto(URL); await page.clock.runFor(3000);
    ok((await page.textContent('.fcard[data-day="3"] .today')) === 'Heute', 'Stulle der Woche markiert den heutigen Tag (Mittwoch)');
    await page.locator('#flow').scrollIntoViewIfNeeded(); await page.click('.flow-btn.next'); await page.clock.runFor(900);
    ok(await page.getAttribute('.fcard[data-day="4"]', 'aria-hidden') === 'false', 'Pfeil dreht zur nächsten Stulle');
    const box = await page.locator('#flowTrack').boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 260, box.y + 200, { steps: 8 }); await page.mouse.up(); await page.clock.runFor(900);
    ok(await page.getAttribute('.fcard[data-day="3"]', 'aria-hidden') === 'false', 'Wischen nach rechts geht einen Tag zurück');
    await page.locator('#c3d').scrollIntoViewIfNeeded(); await page.clock.runFor(1200);
    await page.fill('#clName', 'Mia Test'); ok((await page.textContent('#cName')) === 'Mia Test', 'Name erscheint live auf der Club-Karte');
    await page.click('#clubForm button[type=submit]'); ok((await page.textContent('#clubForm .msg')).includes('E-Mail'), 'Club-Formular prüft Pflichtfelder');
    await page.fill('#clMail', 'mia@example.com'); await page.check('#clConsent'); await page.click('#clubForm button[type=submit]'); await page.clock.runFor(500);
    ok(await page.isVisible('.cdone') && (await page.textContent('#cdTitle')).includes('Mia'), 'Club-Anmeldung zeigt Willkommen mit Mitgliedsnummer');
    await page.click('#cdAgain'); await page.click('.ctabs button[data-k="gift"]'); await page.clock.runFor(1200);
    ok(await page.isVisible('#giftForm') && !(await page.isVisible('#clubForm')), 'Wechsel zur Geschenkkarte zeigt das passende Formular');
    await page.click('.amounts .chip[data-v="100"]'); await page.fill('#gTo', 'Lena');
    ok((await page.textContent('#cBig')) === '100 €' && (await page.textContent('#cName')) === 'Lena', 'Betrag und Empfänger erscheinen auf der Karte');
    await page.fill('#gFrom', 'Ben'); await page.fill('#gMail', 'ben@example.com'); await page.check('#gConsent'); await page.click('#giftForm button[type=submit]'); await page.clock.runFor(500);
    ok((await page.textContent('#cdText')).includes('100 €'), 'Geschenkkarten-Anfrage wird bestätigt');
    await page.locator('#deck').scrollIntoViewIfNeeded(); const first = await page.getAttribute('.ecard[aria-hidden="false"]', 'data-p');
    await page.click('#deckNext'); await page.clock.runFor(700);
    const second = await page.getAttribute('.ecard[aria-hidden="false"]', 'data-p');
    ok(first !== second, 'Event-Stapel blättert zum nächsten Paket', `${first} → ${second}`);
    await page.click('#deckAsk'); await page.clock.runFor(800);
    ok(await page.isVisible('#evForm') && (await page.textContent('#evPkg')) === second, 'Anfrage übernimmt das gewählte Paket');
    await page.fill('#evDate', '2027-06-12'); await page.fill('#evGuests', '80'); await page.fill('#evName', 'Ayla K'); await page.fill('#evTel', '0171 222333'); await page.fill('#evMail', 'ayla@example.com'); await page.check('#evConsent');
    await page.click('#evForm button[type=submit]'); await page.clock.runFor(500);
    ok((await page.textContent('.evdone')).includes('Ayla'), 'Event-Anfrage wird bestätigt');
    ok((await page.locator('.acc details').count()) === 5, 'Fragen und Antworten aus Instagram sind da');
    ok(!errs.length, 'keine Fehler in den neuen Bereichen', errs.join(' | '));
    await page.close();
  }

  console.log('\n7 · 3D-Kuchenvitrine');
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(URL); await page.waitForTimeout(2600);
    ok(!(await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('cakes.js')))), '3D-Kuchen laden erst beim Hinscrollen');
    await page.evaluate(() => document.getElementById('karte').scrollIntoView()); await page.waitForFunction(() => window.__cakes, null, { timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(4000);
    const shot = await page.locator('#cakeStage').screenshot();
    ok(shot.length > 40000, '3D-Kuchen werden gezeichnet', shot.length + ' Bytes');
    for (const i of [1, 5]) { await page.click(`.cake-list button[data-i="${i}"]`); await page.waitForTimeout(1500); }
    ok(await page.evaluate(() => window.__cakes.current) === 5, 'Kuchenmodell wechselt mit der Auswahl');
    await page.click('.cake-list button[data-i="6"]'); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__cakes.current) === 6, 'Triple Choc Cookie in 3D');
    ok(!errs.length, 'keine Fehler in der Kuchenvitrine', errs.join(' | '));
    await page.close();
  }

  console.log('\n8 · 3D-Rundgang');
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    await page.goto(URL); await page.waitForTimeout(2600);
    const before = await page.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.includes('three.module')));
    ok(!before, `${w}px: 3D-Bibliothek wird erst beim Klick geladen`);
    await page.click('#tourBtn');
    await page.waitForFunction(() => document.querySelector('#tour .t-load.done'), null, { timeout: 30000 }).catch(() => {});
    ok(await page.isVisible('#tour.on canvas'), `${w}px: Rundgang öffnet als Vollbild`);
    const px = await page.evaluate(() => { const c = document.querySelector('#tour canvas'); const g = c.getContext('webgl2', { preserveDrawingBuffer: true }) || c.getContext('webgl'); return !!g; });
    ok(px, `${w}px: WebGL läuft`);
    await page.waitForTimeout(6000);
    await page.screenshot({ path: path.join(require('os').tmpdir(), `tour-${w}.png`) });
    const shot = await page.screenshot({ clip: { x: 0, y: h * .3, width: w, height: h * .3 } });
    ok(shot.length > 15000, `${w}px: 3D-Szene ist gezeichnet (nicht leer)`, shot.length + ' Bytes');
    await page.evaluate(() => window.__tour._debug.goSpot(3)); await page.waitForFunction(() => !window.__tour._debug.st.tween, null, { timeout: 40000 }).catch(() => {}); await page.waitForTimeout(1500);
    ok(await page.isVisible('#tour .t-card.on') && (await page.textContent('#tour .t-card .t-tag')).includes('Patisserie'), `${w}px: Station „Vitrine“ zeigt Infokarte`);
    const pos = await page.evaluate(() => window.__tour._debug.st.pos.toArray());
    ok(Math.abs(pos[0] + 1) < .2 && Math.abs(pos[2] + 2.5) < .2, `${w}px: Kamera fährt zur Vitrine`, pos.map(v => v.toFixed(2)).join(','));
    await page.click('#tour .t-nav button[data-go="1"]'); await page.waitForTimeout(500);
    ok((await page.textContent('#tour .t-nav span')).includes('Bar'), `${w}px: Pfeil springt zur nächsten Station`);
    if (w > 800) {
      await page.evaluate(() => window.__tour._debug.goSpot(3)); await page.waitForFunction(() => !window.__tour._debug.st.tween, null, { timeout: 40000 }).catch(() => {}); await page.waitForTimeout(500);
      const p0 = await page.evaluate(() => window.__tour._debug.st.pos.toArray());
      await page.keyboard.down('w'); await page.waitForTimeout(1500); await page.keyboard.up('w');
      const p1 = await page.evaluate(() => window.__tour._debug.st.pos.toArray());
      ok(p1[2] < p0[2] - .3, 'Taste W läuft vorwärts', `${p0[2].toFixed(2)} → ${p1[2].toFixed(2)}`);
      await page.keyboard.down('w'); await page.waitForTimeout(6000); await page.keyboard.up('w');
      const p2 = await page.evaluate(() => window.__tour._debug.st.pos.toArray());
      ok(p2[2] > -5.6, 'man läuft nicht durch Vitrine und Wand', p2[2].toFixed(2));
      await page.click('#tour .t-card .t-x').catch(() => {}); await page.waitForTimeout(600);
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      if (await page.isVisible('#tour.on')) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
      ok(!(await page.isVisible('#tour.on')), 'Escape schließt den Rundgang');
    }
    const ppl = await page.evaluate(() => { let n = 0; window.__tour._debug.scene.traverse(o => { if (o.geometry && o.geometry.type === 'CapsuleGeometry') n++; }); return n; });
    ok(ppl > 100, `${w}px: Gäste und Bedienung sind im Café`, ppl + ' Körperteile');
    ok(!errs.length, `${w}px: keine Fehler im Rundgang`, errs.join(' | '));
    await page.close();
  }

  await browser.close(); server.close();
  console.log(`\n${pass} bestanden, ${fail} fehlgeschlagen\n`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
