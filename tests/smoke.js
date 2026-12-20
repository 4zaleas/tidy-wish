// A quick check of the whole app, run by GitHub before each update goes live (and by run.js with the other tests).
// It uses a made-up house (Ana, Ben and Cy), never the real game:
//   1. every script in index.html can be read
//   2. a new game starts, housemates can be added, every tab opens, nothing goes wrong
//   3. an old save from the first version still opens
//   4. two weeks of random play in test mode (sim-page.js) without anything impossible happening
// node tests/smoke.js [path/to/index.html]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const HTML = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), FILE = pathToFileURL(HTML).href;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
(async () => {
  // 1
  const src = fs.readFileSync(HTML, 'utf8'), scripts = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  let parsed = true; for (const s of scripts) { try { new Function(s); } catch (e) { parsed = false; console.log('   ' + e.message); } }
  ok(scripts.length > 0 && parsed, `every script can be read (${scripts.length})`);
  const browser = await chromium.launch();
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 400, height: 860 } });
    await ctx.route(/^https?:\/\/(?!localhost)/, r => r.fulfill({ status: 404, body: '' })); // offline: no fonts, no GitHub
    await ctx.addInitScript({ path: path.join(__dirname, 'sim-page.js') });
    const page = await ctx.newPage(); page.errors = [];
    page.on('pageerror', e => page.errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) page.errors.push(m.text()); });
    await page.goto(FILE); return page;
  };
  // 2
  const p = await open();
  await p.waitForSelector('#np-name'); await p.fill('#np-name', 'Ana, Ben, Cy'); await p.click('[data-act=addPerson]');
  ok(await p.evaluate(() => activePeople().map(x => x.name).join()) === 'Ana,Ben,Cy', 'a new game: three housemates added');
  for (const tab of ['today', 'shop', 'board', 'setup']) {
    await p.click(`[data-act=tab][data-tab=${tab}]`);
    ok((await p.textContent('#view')).trim().length > 50 && !(await p.textContent('#view')).includes('didn\'t load'), `the ${tab} tab opens`);
  }
  await p.click('[data-act=tab][data-tab=today]'); await p.click('[data-act=openDraw]'); await p.waitForSelector('#modal.open');
  ok(await p.isVisible('#modal [data-act=drawSpin]'), 'the 🎱 draw opens');
  // 3
  const v = await p.evaluate(() => { const m = migrate({ v: 1, people: [{ id: 'a', name: 'Old', points: 12 }], days: {} }); return [m.v === defaultState().v, m.people[0].points, m.rewards.length > 50, m.tasks.length > 50].join(); });
  ok(v === 'true,12,true,true', 'a save from the first version opens with today\'s version (points kept): ' + v);
  ok(!p.errors.length, 'no page errors ' + p.errors.slice(0, 3).join(' | '));
  // 4
  await p.evaluate(() => { const g = JSON.stringify(S); localStorage.setItem('tidywish.testgame.v1', g); localStorage.setItem('tidywish.test.v1', JSON.stringify({ as: 'gm', offset: 0 })); });
  await p.reload(); const issues = [];
  for (let d = 0; d < 14; d++) { const r = await p.evaluate(() => SIM.day({ acts: 30 })); issues.push(...r.issues); await p.evaluate(() => SIM.next()); }
  [...new Set(issues)].slice(0, 8).forEach(i => console.log('     ✗ ' + i.slice(0, 300)));
  ok(!issues.length, `two weeks of random play: nothing impossible happened (${issues.length} problems)`);
  ok(!p.errors.length, 'no page errors while playing ' + p.errors.slice(0, 3).join(' | '));
  console.log(`\n${pass} pass, ${fail} fail`); await browser.close();
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL the check itself crashed: ' + e.message); process.exit(1); });
