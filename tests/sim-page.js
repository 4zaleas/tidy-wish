// Loaded into the page before the app (page.addInitScript). It plays the game at random, in test mode:
// the game master draws, approves, reopens and ticks; housemates tick, grab, swap, pick, buy and use rewards
// through the same events their phones send. After every step it checks that nothing impossible happened.
// window.SIM_SEED makes Math.random repeatable, so a problem found with a seed can be found again.
(() => {
  let a = (window.SIM_SEED || 1) >>> 0;
  Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = () => Math.random(), pickOne = l => l[Math.floor(R() * l.length)];
  const clone = x => JSON.parse(JSON.stringify(x));
  // the same data with keys in a fixed order, so two copies can be compared
  const canon = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(key => [key, v[key]])) : v);
  const pts = () => Object.fromEntries(S.people.map(p => [p.id, p.points]));
  const nameOf = id => person(id)?.name || id;
  // what a phone shows and the game master's game must agree on
  const view = st => canon({
    pts: st.people.map(p => [p.id, p.points]),
    tasks: Object.fromEntries(Object.entries(st.days).map(([k, d]) => [k, (d.tasks || []).map(t => [t.id, t.name, t.status, t.who || '', t.review || '', t.kind, t.pts]).sort()])),
    ch: Object.fromEntries(Object.entries(st.days).map(([k, d]) => [k, d.ch || {}])),
    free: Object.fromEntries(Object.entries(st.days).map(([k, d]) => [k, d.free || {}])),
    items: st.items.map(i => [i.id, i.status, i.pid]).sort(),
    req: st.requests.map(r => [r.id, r.status]).sort(),
    sp: st.specials.map(s => [s.id, s.status, s.who || '', s.review || '']).sort(),
  });
  const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `phone …${a.slice(Math.max(0, i - 80), i + 60)}… vs game master …${b.slice(Math.max(0, i - 80), i + 60)}…`; };

  // Things that must always be true.
  function invariants(where) {
    const bad = [], ids = new Set(S.people.map(p => p.id)), allIds = new Set();
    const TASK = ['todo', 'done', 'excused'], KIND = ['auto', 'open', 'extra'];
    for (const p of S.people) if (!Number.isInteger(p.points)) bad.push(`${p.name} has ${p.points} points`);
    for (const [k, d] of Object.entries(S.days)) {
      const each = {};
      for (const t of d.tasks || []) {
        if (allIds.has(t.id)) bad.push(`${k}: two tasks with the id ${t.id} (${t.name})`); allIds.add(t.id);
        if (t.who && !ids.has(t.who)) bad.push(`${k}: “${t.name}” belongs to someone who doesn't exist (${t.who})`);
        if (!TASK.includes(t.status)) bad.push(`${k}: “${t.name}” has the status ${t.status}`);
        if (!KIND.includes(t.kind)) bad.push(`${k}: “${t.name}” has the kind ${t.kind}`);
        if (!t.who && t.status === 'done') bad.push(`${k}: “${t.name}” is done by nobody`);
        if (t.review && t.status !== 'done') bad.push(`${k}: “${t.name}” waits for a check but isn't done`);
        if (!Number.isInteger(t.pts) || t.pts < 0) bad.push(`${k}: “${t.name}” is worth ${t.pts}`);
        if (t.who && isEach(t)) { const key = t.name + '|' + t.who; if (each[key]) bad.push(`${k}: ${nameOf(t.who)} has “${t.name}” twice (one each)`); each[key] = 1; }
      }
      // a lottery task (not one-each) is on the board at most once a day
      const names = (d.tasks || []).filter(t => t.src !== 'daily' && !isEach(t)).map(t => t.name);
      const dup = names.filter((n, i) => names.indexOf(n) !== i);
      if (dup.length) bad.push(`${k}: on the board twice: ${[...new Set(dup)].join(', ')}`);
    }
    for (const i of S.items) {
      if (!ids.has(i.pid)) bad.push(`a reward belongs to someone who doesn't exist (${i.name})`);
      if (!['active', 'used', 'refunded'].includes(i.status)) bad.push(`reward “${i.name}” has the status ${i.status}`);
    }
    for (const r of S.rewards) { const left = stockLeft(r); if (Number.isFinite(left) && left < 0) bad.push(`“${r.name}” has ${left} left`); for (const p of activePeople()) { const l = stockLeft(r, p.id); if (Number.isFinite(l) && l < 0) bad.push(`“${r.name}” has ${l} left for ${p.name}`); } }
    for (const s of S.specials) {
      if (s.who && !ids.has(s.who)) bad.push(`special “${s.name}” belongs to someone who doesn't exist`);
      if (s.review && s.status !== 'done') bad.push(`special “${s.name}” waits for a check but isn't done`);
      if (s.status === 'done' && !s.who) bad.push(`special “${s.name}” is done by nobody`);
    }
    const open = S.requests.filter(r => r.status === 'open');
    for (const r of open) if (!findTask(r.k, r.give) || !findTask(r.k, r.take)) bad.push(`an open swap points at a task that's gone`);
    if (new Set(S.processed).size !== S.processed.length) bad.push('an event was processed twice');
    return bad.map(b => `${where}: ${b}`);
  }

  // One day of play. Returns what went wrong (an empty list when all is well) and what was done.
  window.SIM = {
    invariants, canon, clone,
    day({ acts = 40, draw = true, checkPhones = true, checkViews = true } = {}) {
      const issues = [], did = {}, k = todayKey();
      ui.date = k; recur();
      let segBase = clone(S), segEv = [];
      const phonesAgree = why => {
        if (checkPhones && segEv.length) {
          const keep = S; let phone;
          try { derive(clone(segBase), segEv); phone = S; } catch (e) { issues.push(`${k}: a phone couldn't show ${segEv.length} events: ${e.message}`); } finally { S = keep; }
          if (phone) { const a = view(phone), b = view(S); if (a !== b) issues.push(`${k}: after ${segEv.map(e => e.type).join(', ')} (${why}) ${firstDiff(a, b)}`); }
        }
        segBase = clone(S); segEv = [];
      };
      const expect = (before, delta, what) => {
        const after = pts();
        for (const p of S.people) { const want = before[p.id] + (delta[p.id] || 0); if (after[p.id] !== want) issues.push(`${k}: ${what}: ${p.name} ${before[p.id]} → ${after[p.id]} pts (expected ${want})`); }
      };
      // 🎱 the game master's draw
      if (draw && R() < 0.85) {
        testCfg.as = 'gm'; phonesAgree('before the draw');
        openDraw(); const lot = lotteryTasks(); ui.draw.sel = {}; lot.forEach(t => { if (R() < 0.6) ui.draw.sel[t.id] = true; });
        if (drawChosen().length && drawPresent().length) { ui.draw.preview = drawTasks(ui.date, drawPresent(), drawChosen()); const b = pts(); A.drawConfirm(); expect(b, {}, 'the draw'); did.draw = 1; }
        else { ui.draw = null; closeModal(); }
        segBase = clone(S);
      }
      for (let n = 0; n < acts; n++) {
        if (R() < 0.22) { // 👑 the game master
          testCfg.as = 'gm'; phonesAgree('before the game master');
          const b = pts(), rv = pendingReviews(), T = getDay(k).tasks, c = R();
          if (rv.length && c < 0.55) {
            const x = pickOne(rv), d = x.sp ? { sp: 1, id: x.t.id } : x.ch ? { ch: 1, k: x.k, id: x.t.id, p: x.t.who } : { k: x.k, id: x.t.id };
            const who = x.ch ? x.t.who : x.t.who, got = approveReview(d); save(); expect(b, { [who]: got }, `approving “${x.t.name}”`); did.approve = (did.approve || 0) + 1;
          } else if (rv.length && c < 0.7) {
            const x = pickOne(rv), d = x.sp ? { sp: 1, id: x.t.id } : x.ch ? { ch: 1, k: x.k, id: x.t.id, p: x.t.who } : { k: x.k, id: x.t.id };
            A.rvReopen(d); expect(b, {}, `reopening “${x.t.name}”`); did.reopen = (did.reopen || 0) + 1;
          } else if (T.length) {
            const t = pickOne(T), paid = t.status === 'done' && t.review !== 'pending';
            const delta = t.status === 'todo' && t.who ? { [t.who]: t.pts } : paid ? { [t.who]: -t.pts } : {};
            A.toggleTask({ k, id: t.id }); expect(b, delta, `the game master ticking “${t.name}” (${t.status})`); did.gmTick = (did.gmTick || 0) + 1;
          }
          segBase = clone(S);
          issues.push(...invariants(`${k} after the game master`));
          continue;
        }
        // 🙋 a housemate, through the same events their phone sends
        const p = pickOne(activePeople()); testCfg.as = p.id;
        const T = getDay(k).tasks, mine = T.filter(t => t.who === p.id && t.status === 'todo');
        const pending = T.filter(t => t.who === p.id && t.status === 'done' && t.review === 'pending');
        const open = T.filter(t => !t.who && t.status === 'todo'), others = T.filter(t => t.who && t.who !== p.id && t.status === 'todo');
        const opts = [];
        mine.forEach(t => opts.push(['done', { k, task: t.id }], ['done', { k, task: t.id }], ['letgo', { k, task: t.id }]));
        pending.forEach(t => opts.push(['undo', { k, task: t.id }]));
        open.forEach(t => opts.push(['claim', { k, task: t.id }]));
        if (mine.length && open.length) opts.push(['trade', { k, task: pickOne(mine).id, with: pickOne(open).id }]);
        if (mine.length && others.length) opts.push(['swapAsk', { k, task: pickOne(mine).id, with: pickOne(others).id }]);
        S.requests.filter(r => r.status === 'open' && r.to === p.id).forEach(r => opts.push(['swapAnswer', { rid: r.id, yes: R() < 0.6 }]));
        S.requests.filter(r => r.status === 'open' && r.from === p.id).forEach(r => opts.push(['swapCancel', { rid: r.id }]));
        const list = S.tasks.filter(t => t.mode === 'draw'); if (list.length) opts.push(['pick', { k, tid: pickOne(list).id }]);
        S.specials.filter(s => !s.who).forEach(s => opts.push(['spClaim', { sid: s.id }]));
        S.specials.filter(s => s.who === p.id && s.status !== 'done').forEach(s => opts.push(['spDone', { sid: s.id, k }], ['spLetgo', { sid: s.id }]));
        S.specials.filter(s => s.who === p.id && s.status === 'done' && s.review === 'pending').forEach(s => opts.push(['spUndo', { sid: s.id }]));
        challengeTasks().forEach(t => { if (R() < 0.3) opts.push(['challenge', { k, tid: t.id, on: !S.days[k]?.ch?.[p.id]?.[t.id] }]); });
        S.rewards.filter(r => r.on !== false && r.cost <= p.points + 20).forEach(r => opts.push(['buy', { rid: r.id, k }]));
        S.items.filter(i => i.pid === p.id && i.status === 'active').forEach(i => opts.push(['use', i.kind === 'freeday' ? { iid: i.id, day: addDays(k, Math.floor(R() * 3)) } : { iid: i.id }]));
        if (R() < 0.1 && T.length) opts.push([pickOne(['done', 'undo', 'claim', 'letgo', 'trade']), { k, task: pickOne(T).id, with: pickOne(T).id }]); // sometimes something that shouldn't work
        if (R() < 0.03) opts.push(['done', { k, task: 'gone' }], ['buy', { rid: 'gone', k }], ['use', { iid: 'gone' }]);
        if (!opts.length) continue;
        const [type, data] = pickOne(opts), r = type === 'buy' ? S.rewards.find(x => x.id === data.rid) : null;
        const b = pts(), snap = canon(S);
        let ev; try { ev = dispatch(type, data); } catch (e) { issues.push(`${k}: ${p.name} “${type}” crashed: ${e.message}`); continue; }
        if (!ev) { if (canon(S) !== snap) issues.push(`${k}: ${p.name}'s refused “${type}” still changed the game`); did.refused = (did.refused || 0) + 1; continue; }
        did[type] = (did[type] || 0) + 1; segEv.push(ev);
        expect(b, type === 'buy' ? { [p.id]: -r.cost } : {}, `${p.name} “${type}”`);
        issues.push(...invariants(`${k} after ${p.name} “${type}”`));
      }
      testCfg.as = 'gm'; phonesAgree('at the end of the day');
      // every page draws for everyone
      if (checkViews) for (const as of ['gm', ...activePeople().map(p => p.id)]) {
        testCfg.as = as;
        for (const tab of ['today', 'shop', 'board', 'setup']) { ui.tab = tab; try { render(); if (/didn't load/.test($('#view').textContent)) issues.push(`${k}: the ${tab} tab didn't load for ${nameOf(as)}`); } catch (e) { issues.push(`${k}: the ${tab} tab crashed for ${nameOf(as)}: ${e.message}`); } }
      }
      testCfg.as = 'gm'; ui.tab = 'today';
      // upgrading the saved game again changes nothing
      const again = canon(migrate(clone(S))); if (again !== canon(S)) issues.push(`${k}: opening the saved game again changes it: ${firstDiff(again, canon(S))}`);
      return { issues: [...new Set(issues)], did };
    },
    // Move to the next day (test mode's ⏭).
    next() { testCfg.offset = (testCfg.offset || 0) + 1; store.setItem(LS_TESTCFG, JSON.stringify(testCfg)); ui.date = todayKey(); recur(); save(); },
  };
})();
