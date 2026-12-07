// node motion.js d|m <ordner>  → Screenshots an festen Stellen jeder Sektion
const { chromium, devices } = require('playwright');
const tag = process.argv[2] || 'd', site = process.argv[3] || 'pnj-digital';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); const errs = [];
  const opts = tag === 'm' ? devices['iPhone 13'] : { viewport: { width: 1280, height: 760 } };
  const p = await (await b.newContext(opts)).newPage();
  p.on('pageerror', e => errs.push('PE ' + e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('http://localhost:8765/' + site + '/index.html'); await p.waitForTimeout(2500);
  const pts = await p.evaluate(() => {
    const H = innerHeight, out = [];
    const at = (sel, fr) => { const e = document.querySelector(sel); return e.offsetTop + (e.offsetHeight - H) * fr; };
    [0, .3, .55, .85].forEach(f => out.push(['hero' + f, at('.hero', f)]));
    [.05, .25, .45, .65, .85].forEach(f => out.push(['liste' + f, at('#leistungen', f)]));
    [.2, .6].forEach(f => out.push(['kin' + f, at('.kinetik', f)]));
    const st = [...document.querySelectorAll('#schritte li')]; [0, 2, 4].forEach(i => out.push(['step' + i, document.querySelector('#ablauf').offsetTop + st[i].offsetTop - H * .3]));
    out.push(['erleb', document.querySelector('#erlebnis').offsetTop + 120]);
    out.push(['ki', document.querySelector('#ki-mitarbeiter').offsetTop]);
    out.push(['rech', document.querySelector('.rechnung').offsetTop + document.querySelector('#ki-mitarbeiter').offsetTop - 80]);
    out.push(['handy', document.querySelector('.geraet').offsetTop]);
    out.push(['proj', document.querySelector('#projekte').offsetTop + 40]);
    out.push(['pub', document.querySelector('#veroeffentlichung').offsetTop]);
    out.push(['pak', document.querySelector('#pakete').offsetTop + 60]);
    out.push(['faq', document.querySelector('#fragen').offsetTop]);
    out.push(['karte', document.querySelector('.karte-sek').offsetTop - 100]);
    out.push(['schluss', document.querySelector('#kontakt').offsetTop + 100]);
    out.push(['ende', document.documentElement.scrollHeight - H]);
    return out;
  });
  for (const [i, [n, y]] of pts.entries()) {
    await p.evaluate(y => scrollTo(0, y), Math.round(y)); await p.waitForTimeout(n === 'ki' ? 4500 : 1700);
    await p.screenshot({ path: `${tag}${String(i).padStart(2, '0')}-${n}.png` });
  }
  // Interaktionen
  await p.evaluate(() => document.querySelector('#erlebnis').scrollIntoView()); await p.waitForTimeout(800);
  await p.click('#erl [data-m="3"]'); await p.waitForTimeout(800); await p.screenshot({ path: `${tag}x1-biegen.png` });
  await p.evaluate(() => document.querySelector('#flip').scrollIntoView({ block: 'center' })); await p.click('#flip'); await p.waitForTimeout(1300); await p.screenshot({ path: `${tag}x2-flip.png` });
  await p.click('#cbKnopf'); await p.waitForTimeout(400); await p.click('#cbVor button'); await p.waitForTimeout(1500); await p.screenshot({ path: `${tag}x3-chat.png` });
  console.log('n', pts.length, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'errors', JSON.stringify(errs));
  await b.close();
})();
