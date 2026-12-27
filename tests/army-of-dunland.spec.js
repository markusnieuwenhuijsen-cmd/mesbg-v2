// Army of Dunland as Tabletop Admiral lists it: Thrydan as General, the ten units, the Dunlending Huscarl and the three army rules.
// The Heroes' own rules are shared with the Army of the White Hand. Dice are fixed in each test.
const { test, expect, startSmall, dice, diceLeft, seedOf, seedNpc } = require('./helpers');

const wb = (hero, opts = [], f = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const DUN = { key: 'DUN', gen: 'Thrydan Wolfsbane', warbands: [
  wb('thrydan', ['horse'], [one('dun_huscarl', '', 3), one('dun_war', 'banner'), one('dun_war', 'sh', 2), one('dun_war', '2h'), one('crebain')]), wb('frida', [], [one('dun_horse')]), wb('gorulf'), wb('oathmaker'), wb('dun_chief')] };
const ROHAN = { key: 'KR', gen: 'Captain of Rohan', warbands: [wb('cap_rohan', [], [one('w_rohan', 'sh', 3)])] };
/* everyone far apart on a bare table; at() puts one model on its spot */
const start = async (page, evil = DUN, good = ROHAN) => {
  await startSmall(page, { sides: { good, evil } });
  await page.evaluate(() => {
    const G = ENGINE.G; for (const k of ['WALLS', 'LOWWALLS', 'TREES', 'ROCKS', 'AREAS']) ENGINE[k].length = 0;
    G.models.forEach((m, i) => { m.x = -66 + i * 6; m.z = m.side === 'good' ? 60 : -60; }); G.ver++;
    window.g = (u, n = 0) => G.models.filter(m => m.uid === u)[n];
    window.at = (u, x, z, n) => { const m = g(u, n); m.x = x; m.z = z; G.ver++; return m; };
  });
};

test('the list: units, points, options and Heroic tiers', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const A = ARMY.DUN, p = u => { const x = UNITS[u]; return [x.pts, x.stats.join(), (x.mwf || []).join(), (x.heroics || []).map(h => h.replace('Heroic ', '')).join(), x.opts.filter(o => !o.onlyIn || o.onlyIn.includes('DUN')).map(o => o.id + o.pts).join()].join(' | '); };
    const all = Object.keys(A.heroes).concat(A.warriors);
    return { units: Object.fromEntries(all.map(u => [u, p(u)])), tiers: A.heroes, dunland: all.every(u => UNITS[u].kw.includes('Dunland')), open: LISTS.filter(l => OPEN_LISTS[l.id] === 'DUN').map(l => `${l.name} ${l.side} ${l.book}`),
      told: all.flatMap(k => (UNITS[k].rules || []).filter(x => !RULE_TEXT[x] || !RULE_TEXT[x][1])), wh: ARMY.WH.warriors.includes('dun_huscarl') };
  });
  expect(r.units).toEqual({
    thrydan: '90 | 6,5,4,5,5,2,2,6,6 | 3,2,2 | Strength,Strike | horse20',
    oathmaker: '55 | 6,4,4,4,4,2,2,6,6 | 3,1,1 | Strength | ',
    dun_chief: '55 | 6,4,4,5,5,2,2,6,6 | 2,1,1 | March | ',
    frida: '70 | 6,5,4,4,6,2,2,6,5 | 2,2,2 | Defence,Strength | ',
    gorulf: '70 | 6,5,4,5,5,3,2,6,6 | 2,1,2 | Defence,Strength,Strike | ',
    dun_huscarl: '11 | 6,3,4,4,5,1,1,7,7 |  |  | ',
    dun_war: '7 | 6,3,4,4,4,1,1,7,7 |  |  | banner25,bow1,sh1,2h1',
    dun_horse: '12 | 6,3,4,4,5,1,1,7,7 |  |  | ',
    wildman: '5 | 6,3,4,3,3,1,1,7,8 |  |  | lsfb2,bow1,fb1,ls1,sp1,2h1,banner25,bannerls26,horn25,hornls26',
    crebain: '20 | 12,2,6,2,2,2,3,8,7 |  |  | '
  });
  expect(r.tiers).toEqual({ thrydan: 'valour', oathmaker: 'fortitude', dun_chief: 'fortitude', frida: 'fortitude', gorulf: 'fortitude' });
  expect([r.dunland, r.open, r.told, r.wh]).toEqual([true, ['Army of Dunland evil legacy'], [], true]);
});

test('composition: Thrydan is the General, and only three Heroes lead Huscarls, in both armies', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, f = []) => ({ hero, opts: [], f }), c = (key, ...evil) => WTB.check('evil', { evil }, { evil: key }, 900), hus = [{ uid: 'dun_huscarl', opt: '', n: 1 }];
    const lead = key => Object.keys(ARMY[key].heroes).filter(h => !c(key, w(h, hus)).err.some(e => /Huscarls/.test(e))), p = WTB.check('evil', { evil: WTB.preset('DUN') }, { evil: 'DUN' }, 500);
    return { gen: c('DUN', w('frida'), w('thrydan')).gen, none: c('DUN', w('frida')).err, dun: lead('DUN'), wh: lead('WH').sort(), preset: p.err, pts: p.pts };
  });
  expect(r).toEqual({ gen: 'Thrydan Wolfsbane', none: ['The Army of Dunland must include Thrydan Wolfsbane, who is always the General.'], dun: ['thrydan', 'frida', 'gorulf'], wh: ['frida', 'gorulf', 'thrydan'], preset: [], pts: r.pts });
  expect(r.pts).toBeGreaterThanOrEqual(480); expect(r.pts).toBeLessThanOrEqual(500);
});

test('on the table: every model has its sculpt, Thrydan on his horse too', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => { const E = ENGINE, h = g('dun_huscarl');
    return { bare: E.G.models.filter(m => m.side === 'evil' && !FigModel.covers(m)).map(m => m.uid), kinds: [g('thrydan'), g('dun_war', 3), h].map(FigModel.kindOf), general: E.G.models.filter(m => m.general && m.side === 'evil').map(m => m.uid), spear: E.canSpear(h), missile: h.gear.missile || null }; });
  expect(r).toEqual({ bare: [], kinds: ['mounted', 'twohand', 'spear'], general: ['thrydan'], spear: true, missile: null }); expect(app.errors).toEqual([]);
});

test('Death to the Forgoil! and Hatred (Rohan): +1 To Wound against Rohan, once', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const H = (a, b) => ENGINE.hatredOf(g(a), g(b)), out = ['dun_war', 'dun_huscarl', 'crebain', 'thrydan', 'oathmaker'].map(u => H(u, 'w_rohan')); out.push(H('w_rohan', 'dun_war'), H('dun_war', 'thrydan'));
    ENGINE.G.sides.evil.key = 'WH'; return out.concat(H('dun_war', 'w_rohan'), H('oathmaker', 'w_rohan'));
  });
  expect(r).toEqual([1, 1, 1, 1, 1, 0, 0, 0, 1]);
});

test('Dunlending Pride: a banner reaches 6 inches, in this army only', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const G = ENGINE.G, b = g('dun_war', 0), w = g('dun_war', 1), out = []; G.phase = 'fight';
    const f = { good: [g('w_rohan').id], evil: [w.id], sup: { good: [], evil: [] } }, has = d => { at('dun_war', 0, 0, 1); at('dun_war', d + b.r + w.r, 0, 0); return !!ENGINE.bannerFor(f, 'evil'); };
    out.push(!!b.gear.banner, has(2.9), has(5.9), has(6.2)); G.sides.evil.key = 'WH'; G.ver++; out.push(has(2.9), has(5.9)); return out;
  });
  expect(r).toEqual([true, true, true, false, true, false]);
});

test('Dunlending War Cry: once per game, 12 inches round Thrydan, until the end of the turn', async ({ app }) => {
  const { page, errors } = app; await start(page);
  await page.evaluate(() => ENGINE.dunlendingWarCry());   // nobody fights: no question, or it would hang here
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; at('thrydan', 0, 0); at('dun_war', 0, 10, 1); at('dun_war', 0, 16, 2); at('w_rohan', 1, 10);
    G.fights = [{ good: [g('w_rohan').id], evil: [g('dun_war', 1).id], sup: { good: [], evil: [] } }]; });
  const cry = () => page.evaluate(() => [g('dun_war', 1), g('dun_war', 2), g('thrydan'), g('w_rohan')].map(ENGINE.warCry));
  let p = page.evaluate(() => ENGINE.dunlendingWarCry()); await page.locator('#box [data-v="n"]').click(); await p; expect(await cry()).toEqual([0, 0, 0, 0]);
  p = page.evaluate(() => ENGINE.dunlendingWarCry()); await page.locator('#box [data-v="y"]').click(); await p; expect(await cry()).toEqual([1, 0, 1, 0]);
  await page.evaluate(() => ENGINE.dunlendingWarCry());   // never asked again
  await page.evaluate(() => { g('thrydan').alive = 0; ENGINE.G.ver++; }); expect(await cry()).toEqual([0, 0, 0, 0]);
  await page.evaluate(() => { g('thrydan').alive = 1; ENGINE.G.turn++; ENGINE.G.ver++; }); expect(await cry()).toEqual([0, 0, 0, 0]);
  expect(await page.evaluate(() => [3, 4].map(n => AI.warCry(g('thrydan'), Array(n))))).toEqual([false, true]); expect(errors).toEqual([]);
});

/* a Warrior of Dunland in the Combat, a Huscarl who Supports him; Strength 4 against Defence 5 needs a 5+, with Hatred a 4+, with the War Cry too a 3+ */
test('a whole Combat: Hatred and the War Cry both count, for the fighter and for the Huscarl who Supports him', async ({ app }) => {
  const { page, errors } = app; await start(page);
  const fight = (cry, rolls) => page.evaluate(async ([cry, rolls]) => {
    const G = ENGINE.G, e = at('w_rohan', 0, 0), a = at('dun_war', 0, -(e.r * 2 + .01), 1), h = at('dun_huscarl', 0, -(e.r * 4 + .02)), keep = AI.combatOptions; e.w = e.wMax = 9; e.prone = a.prone = 0; at('thrydan', 6, -5);
    G.phase = 'fight'; G.sides.evil.warCry = cry ? G.turn : 0; G.ver++; ENGINE.pairCombats(); const f = G.fights[0]; f.sup.evil = [h.id]; f.supOf = { [h.id]: a.id };
    window.WT_TEST_DICE = rolls; AI.combatOptions = () => ({}); G.ctrl.good = G.ctrl.evil = 'ai'; await ENGINE.openCombat(f); G.ctrl.good = G.ctrl.evil = 'human'; AI.combatOptions = keep; return [f.evil.length, 9 - e.w];
  }, [cry, rolls]);
  // the Duel: Rohan rolls 1, then the two of Dunland 6 and 5; then the Strikes
  expect(await fight(0, [1, 6, 5, 3, 3])).toEqual([1, 0]); expect(await fight(0, [1, 6, 5, 4, 4])).toEqual([1, 2]);
  expect(await fight(1, [1, 6, 5, 3, 3])).toEqual([1, 2]); expect(await fight(1, [1, 6, 5, 2, 2])).toEqual([1, 0]);
  expect(errors).toEqual([]);
});

test('Favour of the War Chief: +1 Fight for a Supporting Huscarl near a Dunland Hero', async ({ app }) => {
  await start(app.page);
  const r = await app.page.evaluate(() => {
    const h = at('dun_huscarl', 0, 0), w = g('dun_war', 1), e = g('w_rohan'), t = g('dun_chief'), out = [];
    const F = sup => ENGINE.topF({ f: { good: [e.id], evil: sup ? [w.id] : [h.id], sup: { good: [], evil: sup ? [h.id] : [] } } }, 'evil');
    at('dun_chief', 2.9 + h.r + t.r, 0); out.push(F(true), F(false)); at('dun_chief', 3.2 + h.r + t.r, 0); out.push(F(true)); at('dun_chief', 2, 0); t.alive = 0; ENGINE.G.ver++; out.push(F(true)); return out;
  });
  expect(r).toEqual([4, 3, 3, 3]);
});

test('Bodyguard: Huscarls guard Thrydan, and under Saruman the Dunland Hero of the highest tier', async ({ app }) => {
  const { page } = app; await start(page);
  const look = () => page.evaluate(() => { const h = g('dun_huscarl'), b = ENGINE.guardedHero(h), out = [b.uid, ENGINE.courageAuto(h, 'broken')]; b.alive = 0; ENGINE.G.ver++; return out.concat(ENGINE.courageAuto(h, 'broken')); });
  expect(await look()).toEqual(['thrydan', 'Bodyguard', '']);
  await start(page, { key: 'WH', gen: 'Saruman', warbands: [wb('saruman'), wb('frida', [], [one('dun_huscarl')]), wb('thrydan')] });
  expect(await look()).toEqual(['thrydan', 'Bodyguard', '']);
  await start(page, { key: 'WH', gen: 'Saruman', warbands: [wb('saruman'), wb('frida', [], [one('dun_huscarl')])] });
  expect(await look()).toEqual(['frida', 'Bodyguard', '']);
});

test('the sample army finds a place on all five maps', async ({ app }) => {
  for (const map of ['classic', 'forest', 'ruins', 'pass', 'marsh']) expect(await app.page.evaluate(([map, good]) => {
    window.startGame({ limit: 500, scenario: 'to_the_death', map, sides: { good, evil: { key: 'DUN', gen: 'Thrydan Wolfsbane', warbands: WTB.preset('DUN').map(w => ({ hero: w.hero, opts: w.opts, f: w.f })) } }, ctrl: { good: 'human', evil: 'human' } }, { fast: true });
    return ENGINE.G.models.filter(m => m.side === 'evil' && !ENGINE.inZone('evil', m.x, m.z, 0)).length;
  }, [map, ROHAN]), map).toBe(0);
});

[['the sample army', 'to_the_death', null], ['every other unit', 'domination', [wb('thrydan', ['horse'], [one('dun_huscarl', '', 4), one('dun_horse', '', 4), one('crebain')]), wb('gorulf', [], [one('dun_huscarl', '', 4), one('dun_war', '2h', 3)]), wb('dun_chief', [], [one('wildman', 'bannerls'), one('wildman', 'sp', 4)]), wb('oathmaker', [], [one('wildman', 'lsfb', 5)])]]].forEach(([name, scenario, warbands]) =>
  test(`NPC game: ${name}`, async ({ app }, info) => {
    test.setTimeout(240000);
    const { page, errors } = app; await seedNpc(page, seedOf(info.title));
    const r = await page.evaluate(({ scenario, warbands }) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('stuck in phase ' + (ENGINE.G && ENGINE.G.phase))), 200000);
      const sides = { good: { key: 'KR', gen: null, warbands: WTB.preset('KR') }, evil: { key: 'DUN', gen: 'Thrydan Wolfsbane', warbands: warbands || WTB.preset('DUN') } };
      window.startGame({ limit: 700, scenario, sides, ctrl: { good: 'ai', evil: 'ai' }, maxTurns: 8 }, { fast: true, training: true, onOver: o => { clearTimeout(t); res({ win: o.win }); } });
    }), { scenario, warbands });
    expect(['good', 'evil', null]).toContain(r.win); expect(errors).toEqual([]);
  }));
