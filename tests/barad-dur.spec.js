// Barad-dûr as Tabletop Admiral lists it: the unit list, Sauron as General with 24 followers, "The power of the Ring could not be undone", Victory is at hand,
// and the rules of the Dark Lord Sauron: the One Ring, Unstoppable, The Flames of Evil and Chill Soul. Dice are fixed in each test.
const { test, expect, emptyTable, listOf, fight, npcBattle, deployBad, seedOf, seedNpc } = require('./helpers');

const wb = (hero, f = [], opts = []) => ({ hero, opts, f });
const one = (uid, opt = '', n = 1) => ({ uid, opt, n });
const GEN = 'The Dark Lord Sauron';
const MEN = { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: [wb('cap_mt', [one('w_mt', '', 5), one('w_mt', 'bow', 2), one('knight_da', 'ahorse')]), wb('gandalf_white')] };
const EVIL = { key: 'BD', gen: GEN, warbands: [wb('dark_lord_sauron', [one('mordor_orc', 'sh', 6), one('mordor_orc', 'sp', 2)]), wb('bn_marshal', [one('bn_warrior')])] };

test('the list: units, tiers, options, profiles and rule texts', async ({ app }) => {
  expect(await listOf(app.page, 'BD', ['dark_lord_sauron', 'witchking_b', 'wraith_b'])).toEqual({
    heroes: {
      dark_lord_sauron: '400|legend|', witchking_b: '120|valour|horse20,mblade10', wraith_b: '90|fortitude|horse20,mblade10', bn_marshal: '70|fortitude|ahorse25,lance5', troll_chief: '150|fortitude|',
      mordor_cap: '45|fortitude|', mordor_shaman: '50|minor|warg20', catapult: '150|minor|flame10,heads20,drum25', siege_bow: '50|minor|flame10', mordor_drummer: '30|independent|'
    },
    warriors: { mordor_orc: '5|banner25,bow1,sh1,sp1,2h1', mordor_warg: '11|shts2,bow1,sh1,ts1', orc_tracker: '6|', bn_warrior: '10|', bn_knight: '20|banner25,horn25', mordor_troll: '90|drum25', mordor_drummer: '30|' },
    rules: ['The power of the Ring could not be undone', 'Teeming with Orcs', 'Victory is at hand', 'Composition'],
    fresh: {
      dark_lord_sauron: '400|40|6,9,4,8,10,4,5,3,3|3,6,0|Spirit,Mordor,Infantry,Monster|Dominant (10),Harbinger of Evil (18"),Resistant to Magic,Terror,The Lord of the Rings,Unstoppable,The Flames of Evil,The One Ring (Sauron)|Heroic Challenge,Heroic Channelling,Heroic Strength,Heroic Strike',
      witchking_b: '120|25|6,6,4,4,8,2,1,4,4|2,14,2|Spirit,Ringwraith,Mordor,Angmar,Infantry|Harbinger of Evil (12"),Terror,Will of Evil|Heroic Challenge,Heroic Channelling,Heroic Resolve,Heroic Strength,Heroic Strike',
      wraith_b: '90|25|6,5,4,4,8,2,1,4,4|1,10,1|Spirit,Ringwraith,Mordor,Infantry|Harbinger of Evil (12"),Terror,Will of Evil|Heroic Channelling'
    },
    open: ['Barad-dûr,evil,lotr'], untold: []
  });
});

test('composition: Sauron is the General and leads up to 24', async ({ app }) => {
  const r = await app.page.evaluate(() => {
    const w = (hero, n = 0) => ({ hero, opts: [], f: n ? [{ uid: 'mordor_orc', opt: 'sh', n }] : [] }), c = (...evil) => WTB.check('evil', { evil }, { evil: 'BD' }, 900), p = WTB.check('evil', { evil: WTB.preset('BD') }, { evil: 'BD' }, 500);
    return { gen: c(w('mordor_cap'), w('dark_lord_sauron')).gen, full: c(w('dark_lord_sauron', 24)).err, over: c(w('dark_lord_sauron', 25)).err, none: c(w('mordor_cap')).err, king: c(w('dark_lord_sauron'), w('witchking_b', 16)).err, preset: [p.err, p.gen, p.pts] };
  });
  expect(r).toEqual({ gen: GEN, full: [], over: [`${GEN} (Hero of Legend) may lead at most 24 followers, now 25.`], none: [`Barad-dûr must include ${GEN}, who is always the General.`],
    king: ['The Witch-king of Angmar (Hero of Valour) may lead at most 15 followers, now 16.'], preset: [[], GEN, 496] });
});

test('never Broken while Sauron has 3 Wounds, as normal below that, at once when he falls; Orcs gain +1 Courage while he lives', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(() => {
    const G = ENGINE.G, x = ENGINE, s = g('dark_lord_sauron'), out = {}, orcs = G.models.filter(m => m.uid === 'mordor_orc'), b = () => x.brokenNow('evil');
    out.courage = [x.courageBonus(orcs[7], 'terror'), x.courageBonus(g('bn_warrior'), 'terror')];
    orcs.slice(0, 7).forEach(o => { o.alive = 0; });
    out.w5 = b(); out.why = !!x.unbrokenWhy('evil'); s.w = 3; out.w3 = b(); s.w = 2; out.w2 = b(); orcs.forEach(o => { o.alive = 1; }); out.few = b(); s.alive = 0; out.dead = b(); out.after = x.courageBonus(orcs[7], 'terror');
    s.alive = 1; s.w = 5; x.freePoints(); out.will = [s.freeW, x.will(s)]; out.dom = x.dominance(s);
    const m = at('w_mt', 0, 0); gap(s, m, 17.9); out.harb = [x.courageBonus(m, 'terror')]; gap(s, m, 18.2); out.harb.push(x.courageBonus(m, 'terror')); return out;
  });
  expect(r).toEqual({ courage: [1, 0], w5: false, why: true, w3: false, w2: true, few: false, dead: true, after: 0, will: [1, 7], dom: 10, harb: [-1, 0] });
  expect(errors).toEqual([]);
});

test('the One Ring: each lost last Wound is rolled for, a 2+ keeps him at 1', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const hurt = (w, dice, opt = {}) => page.evaluate(async ([w, dice, opt]) => { const s = g('dark_lord_sauron'); s.alive = 1; s.w = w; s.M = 0; window.WT_TEST_DICE = dice; await ENGINE.wound(s, 'rider', g('cap_mt'), [], opt); const r = [s.alive, s.w, WT_TEST_DICE.length]; window.WT_TEST_DICE = []; return r; }, [w, dice, opt]);
  expect(await hurt(2, [6])).toEqual([1, 1, 1]);
  expect(await hurt(1, [2])).toEqual([1, 1, 0]);
  expect(await hurt(1, [1])).toEqual([0, 0, 0]);
  expect(await hurt(4, [3], { slay: 1 })).toEqual([1, 1, 0]);
  expect(errors).toEqual([]);
});

test('Unstoppable hits friend and foe at Strength 8, The Flames of Evil burn one enemy, or he makes his Strikes', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const use = (k, o) => page.evaluate(k => { AI.bpa = () => null; AI.darkLord = (w, one) => k === 'unstop' ? { k } : k ? { k, t: one[0] } : null; }, k).then(() => fight(page, Object.assign({ win: 'evil' }, o)));
  expect(await use('unstop', { evil: [['dark_lord_sauron', 0]], good: [['w_mt', 0, 0], ['cap_mt', 0, 2], ['knight_da', 0, 4]] })).toEqual([['dark_lord_sauron', 'cap_mt', 8, 0], ['dark_lord_sauron', 'knight_da', 8, 0], ['dark_lord_sauron', 'knight_da', 8, 0], ['dark_lord_sauron', 'w_mt', 8, 0]]);   // rider and Mount each take one
  expect((await use('unstop', { evil: [['dark_lord_sauron', 0, 0], ['mordor_orc', 0, 3]], good: [['cap_mt', 0]] })).filter(w => w[0] === 'dark_lord_sauron').map(w => w[1])).toEqual(['cap_mt', 'mordor_orc']);
  expect(await use('flames', { evil: [['dark_lord_sauron', 0]], good: [['cap_mt', 0, 0]] })).toEqual([['dark_lord_sauron', 'cap_mt', 10, 0]]);
  expect(await page.evaluate(() => [g('cap_mt').ablaze, g('cap_mt').prone])).toEqual([1, 1]);
  expect((await use(null, { evil: [['dark_lord_sauron', 0]], good: [['cap_mt', 0, 0]] })).length).toBe(4);
  // the NPC sweeps a crowd and burns or strikes a single Hero; it never sweeps through its own men for one enemy
  await page.reload(); await page.waitForFunction(() => window.ENGINE && window.AI); await emptyTable(page, { good: MEN, evil: EVIL });
  expect(await page.evaluate(() => { const s = g('dark_lord_sauron'), w = n => g('w_mt', n), T = new Set(), crowd = [0, 1, 2, 3, 4, 5, 6].map(w); const k = v => v && v.k; return [k(AI.darkLord(s, crowd, crowd, [], T)), k(AI.darkLord(s, [w(0)], [w(0)], [g('mordor_orc'), g('mordor_orc', 1)], T)) === 'unstop']; })).toEqual(['unstop', false]);
  expect(errors).toEqual([]);
});

test('a human player chooses between Strikes, Unstoppable and the Flames', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  await page.evaluate(() => {
    const G = ENGINE.G, s = at('dark_lord_sauron', 0, 0), c = g('cap_mt'); gap(c, s, .01); c.F = c.M = 0; s.M = 0; G.phase = 'fight'; G.active = G.priority = 'evil'; G.fights = []; G.ver++; ENGINE.pairCombats();
    window.WT_TEST_DICE = Array(40).fill(1); const D0 = window.resolveDuel; window.resolveDuel = async (...a) => { for (const k of ['good', 'evil']) for (const d of G.duel.dice[k]) d.v = d.nat = k === 'evil' ? 6 : 1; return D0(...a); };
    ENGINE.openCombat(G.fights[0]);
  });
  const box = page.locator('#box');
  for (let i = 0; i < 12 && !(await box.innerText()).includes('The Flames of Evil'); i++) { await page.waitForTimeout(80); const b = box.locator('button.seal:visible').first(); if (await b.count() && !(await box.innerText()).includes('The Flames of Evil')) await b.click().catch(() => { }); }
  await expect(box).toContainText('Unstoppable'); await box.locator('button', { hasText: 'The Flames of Evil' }).click();
  await expect.poll(() => page.evaluate(() => g('cap_mt').ablaze)).toBe(1);
  expect(errors).toEqual([]);
});

test('Chill Soul: a Wound without a roll, on the rider or on his Mount', async ({ app }) => {
  const { page, errors } = app;
  await emptyTable(page, { good: MEN, evil: EVIL });
  const r = await page.evaluate(async () => {
    const x = ENGINE, s = at('dark_lord_sauron', 0, 0), c = g('cap_mt'), k = g('knight_da'), out = []; gap(c, s, 12.5); out.push(x.canTarget(s, 'chill', c)); gap(c, s, 11.5); out.push(x.canTarget(s, 'chill', c)); c.F = 0; k.F = 0;
    const w0 = c.w; await x.applyPower(s, 'chill', c, []); out.push(w0 - c.w); gap(k, s, 5); x.G.ctrl.evil = 'ai'; await x.applyPower(s, 'chill', k, []); x.G.ctrl.evil = 'human'; out.push(k.alive); return out;
  });
  expect(r).toEqual(['out of range (12″)', '', 1, 0]);
  expect(errors).toEqual([]);
});

for (const [name, evil] of [['the sample army', 'BD'], ['every other unit', { key: 'BD', gen: GEN, warbands: [wb('dark_lord_sauron', [one('mordor_warg', 'bow', 2), one('orc_tracker', '', 4), one('mordor_orc', '2h', 3)]), wb('bn_marshal', [one('bn_warrior', '', 3), one('bn_knight', '', 1)], ['ahorse'])] }]])
  test(`NPC battle with ${name}`, async ({ app }) => {
    test.setTimeout(180000);
    await seedNpc(app.page, seedOf('BD ' + name));
    expect(await npcBattle(app.page, 'MOTW', evil)).toEqual(['over', true]); expect(app.errors).toEqual([]);
  });

test('the sample army and a full army stand legally on every map', async ({ app }) => {
  test.setTimeout(120000);
  const lists = { sample: await app.page.evaluate(() => WTB.preset('BD')), full: [wb('dark_lord_sauron', [one('mordor_troll', '', 1), one('mordor_orc', 'sh', 23)]), wb('catapult'), wb('troll_chief', [one('bn_knight', '', 6)])] };
  expect(await deployBad(app.page, MEN, 'BD', GEN, lists)).toEqual([]); expect(app.errors).toEqual([]);
});
