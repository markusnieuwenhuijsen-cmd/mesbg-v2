// Rivendell and Lindon: profiles against Tabletop Admiral, army composition, the army bonuses
// (Protection of Imladris, Defensive Stance, Invoke the Bruinen, "Tangado haid!", The Power of the Noldor)
// and the new heroes' rules (Glorfindel, Arwen, Lindir, Círdan, Bilbo, mounted twins, Rivendell Knights).
const { test, expect, startSmall, dice, diceLeft } = require('./helpers');

/* Tabletop Admiral, MESBG game data 2026.12.18 (contentVersion 2026.12.18.00): points, Mv F Sh S D A W C I (final values),
   Might/Will/Fate, Legacy, Heroic Tier per army and magical powers [name, range, casting]. */
const TTA = {"elrond": {"pts": 170, "stats": [6, 7, 3, 4, 7, 3, 3, 3, 3], "legacy": false, "mwf": [3, 3, 3], "tier": {"RIV": "legend", "LIN": "valour"}, "powers": [["Wrath of Bruinen", 3, 4], ["Renew", 12, 3]]}, "glorfindel": {"pts": 160, "stats": [6, 8, 3, 4, 7, 3, 3, 3, 3], "legacy": false, "mwf": [3, 3, 3], "tier": {"RIV": "valour", "LIN": "valour"}}, "elladan": {"pts": 160, "stats": [6, 6, 3, 4, 6, 2, 2, 4, 4], "legacy": false, "mwf": [2, 2, 2], "tier": {"RIV": "fortitude"}}, "elrohir": {"pts": 0, "stats": [6, 6, 3, 4, 6, 2, 2, 4, 4], "legacy": false, "mwf": [2, 2, 2], "tier": {"RIV": "fortitude"}}, "arwen": {"pts": 70, "stats": [6, 6, 3, 4, 4, 2, 2, 4, 4], "legacy": false, "mwf": [2, 4, 2], "tier": {"RIV": "fortitude"}, "powers": [["Renew", 12, 3], ["Wrath of Bruinen", 3, 4]]}, "lindir": {"pts": 70, "stats": [6, 5, 3, 4, 4, 2, 2, 4, 5], "legacy": false, "mwf": [1, 3, 1], "tier": {"RIV": "fortitude"}, "powers": [["Foil Magic", 6, 4], ["Renew", 6, 4]]}, "riv_cap": {"pts": 70, "stats": [6, 6, 3, 4, 6, 2, 2, 4, 4], "legacy": false, "mwf": [2, 1, 1], "tier": {"RIV": "fortitude", "LIN": "fortitude"}}, "erestor": {"pts": 85, "stats": [6, 6, 3, 4, 7, 2, 2, 4, 5], "legacy": true, "mwf": [2, 2, 2], "tier": {"LIN": "fortitude", "RIV": "fortitude"}}, "riv_storm": {"pts": 65, "stats": [6, 5, 3, 3, 4, 1, 2, 5, 5], "legacy": true, "mwf": [1, 3, 1], "tier": {"LIN": "minor", "RIV": "minor"}, "powers": [["Call Winds", 12, 3], ["Foil Magic", 12, 4], ["Strengthen Will", 12, 3]]}, "bilbo_old": {"pts": 45, "stats": [4, 3, 3, 2, 2, 1, 2, 4, 5], "legacy": false, "mwf": [1, 3, 3], "tier": {"RIV": "independent"}}, "gilgalad": {"pts": 175, "stats": [6, 9, 3, 4, 7, 3, 3, 3, 4], "legacy": false, "mwf": [3, 3, 1], "tier": {"LIN": "legend"}}, "cirdan": {"pts": 75, "stats": [6, 5, 3, 4, 4, 1, 2, 4, 3], "legacy": false, "mwf": [1, 4, 1], "tier": {"LIN": "fortitude"}, "powers": [["Fog of Disarray", null, 3], ["Blessing of the Valar", 6, 4], ["Call Winds", 12, 4], ["Enchant Blades", 6, 4], ["Aura of Dismay", null, 5]]}, "riv_w": {"pts": 9, "stats": [6, 5, 3, 3, 5, 1, 1, 5, 5], "legacy": false}, "riv_knight": {"pts": 20, "stats": [6, 5, 3, 3, 5, 1, 1, 5, 5], "legacy": false}};
// Tabletop Admiral's army lists (heroes and warriors, Legacy included)
const LISTS = {
  RIV: { heroes: ['riv_storm', 'erestor', 'elladan', 'glorfindel', 'elrond', 'arwen', 'lindir', 'riv_cap', 'bilbo_old'], warriors: ['bilbo_old', 'riv_w', 'riv_knight'] },
  LIN: { heroes: ['riv_storm', 'erestor', 'glorfindel', 'gilgalad', 'elrond', 'cirdan', 'riv_cap'], warriors: ['riv_w', 'riv_knight'] }
};

const RIV_ARMY = {
  good: { key: 'RIV', gen: 'Elrond, Master of Rivendell', warbands: [
    { hero: 'elrond', opts: [], f: [{ uid: 'riv_w', n: 2, opt: 'shsp' }] },
    { hero: 'glorfindel', opts: [], f: [] },
    { hero: 'arwen', opts: [], f: [] },
    { hero: 'lindir', opts: [], f: [] },
    { hero: 'bilbo_old', opts: ['ring', 'sting', 'mithril'], f: [] },
    { hero: 'elladan', opts: ['horses'], f: [] },
    { hero: 'riv_cap', opts: [], f: [{ uid: 'riv_knight', n: 1 }, { uid: 'riv_knight', n: 1, opt: 'banner' }] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4, opt: 'sh' }] }] }
};
// model ids: 0 Elrond, 1-2 Rivendell Warriors, 3 Glorfindel, 4 Arwen, 5 Lindir, 6 Bilbo, 7 Elladan, 8 Elrohir,
// 9 Rivendell Captain, 10 Rivendell Knight, 11 Knight with banner | 12 Orc Captain, 13-16 Orc Warriors with shields (D5)
const ELROND = 0, RW = 1, RW2 = 2, GLOR = 3, ARWEN = 4, LINDIR = 5, BILBO = 6, ELLADAN = 7, ELROHIR = 8, RCAP = 9, KNIGHT = 10, BKNIGHT = 11, ORC = 13, ORC2 = 14;

const LIN_ARMY = {
  good: { key: 'LIN', gen: 'Gil-galad, High King of the Elves', warbands: [
    { hero: 'gilgalad', opts: [], f: [{ uid: 'riv_w', n: 2, opt: 'bow' }] },
    { hero: 'cirdan', opts: [], f: [] },
    { hero: 'riv_cap', opts: [], f: [] }] },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 4 }] }] }
};
// model ids: 0 Gil-galad, 1-2 Rivendell Warriors with bows, 3 Círdan, 4 Rivendell Captain | 5 Orc Captain, 6-9 Orc Warriors (D4)
const GIL = 0, LBOW = 1, LBOW2 = 2, CIRDAN = 3, LCAP = 4, LORC = 6;

async function place(page, list) { for (const [id, x, z] of list) await page.evaluate(({ id, x, z }) => { const m = ENGINE.G.models[id]; m.x = x; m.z = z; ENGINE.G.ver++; }, { id, x, z }); }
async function fight(page) {
  await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]); });
  const go = page.locator('#duelGo'), roll = page.locator('#box button[data-v="go"]');
  await expect(go.or(roll)).toBeVisible();
  if (await roll.isVisible()) await roll.click();
  await go.click();
  await page.evaluate(() => window.__fight);
  return page.evaluate(() => ENGINE.G.log.map(e => e.t || e.text || e).join(' | '));
}
const alive = (page, id) => page.evaluate(id => !!ENGINE.G.models[id].alive, id);
const check = (page, key, wbs, limit = 500) => page.evaluate(({ key, wbs, limit }) => WTB.check('good', { good: wbs }, { good: key }, limit), { key, wbs, limit });

test.describe('profiles and lists against Tabletop Admiral', () => {
  test('every profile, point cost, tier and power matches', async ({ app }) => {
    const r = await app.page.evaluate(({ TTA, LISTS }) => {
      const out = [], tier = { legend: 'legend', valour: 'valour', fortitude: 'fortitude', minor: 'minor', independent: 'independent' };
      const range = (k, r) => k === 'bruinen' ? 3 : r;     // Wrath of Bruinen is cast on the caster and reaches 3" around him
      for (const [k, t] of Object.entries(TTA)) {
        const u = UNITS[k];
        if (u.pts !== t.pts) out.push(`${k} points ${u.pts} vs ${t.pts}`);
        if (JSON.stringify(u.stats) !== JSON.stringify(t.stats)) out.push(`${k} stats ${u.stats} vs ${t.stats}`);
        if (t.mwf && JSON.stringify(u.mwf) !== JSON.stringify(t.mwf)) out.push(`${k} M/W/F ${u.mwf} vs ${t.mwf}`);
        if (!!u.legacy !== t.legacy) out.push(`${k} legacy ${!!u.legacy} vs ${t.legacy}`);
        if (!u.companionOnly) for (const [a, ti] of Object.entries(t.tier || {})) if (ARMY[a].heroes[k] !== tier[ti]) out.push(`${k} tier in ${a}: ${ARMY[a].heroes[k]} vs ${ti}`);
        const mine = (u.powers || []).map(([p, r, c]) => [POWERS[p].naam, range(p, r) || null, c]).sort().join(';');
        const theirs = (t.powers || []).map(([p, r, c]) => [p, r, c]).sort().join(';');
        if (mine !== theirs) out.push(`${k} powers ${mine} vs ${theirs}`);
      }
      for (const [a, l] of Object.entries(LISTS)) {
        if (JSON.stringify(Object.keys(ARMY[a].heroes).sort()) !== JSON.stringify(l.heroes.slice().sort())) out.push(`${a} heroes ${Object.keys(ARMY[a].heroes)}`);
        if (JSON.stringify(ARMY[a].warriors.slice().sort()) !== JSON.stringify(l.warriors.slice().sort())) out.push(`${a} warriors ${ARMY[a].warriors}`);
      }
      return out;
    }, { TTA, LISTS });
    expect(r).toEqual([]);
  });

  test('Asfaloth, the Horse and the Rivendell Knight’s gear', async ({ app }) => {
    const r = await app.page.evaluate(() => ({ asf: MOUNTS.asfaloth, horse: MOUNTS.horse, knight: UNITS.riv_knight.missile + ' ' + UNITS.riv_knight.cavalry + ' ' + UNITS.riv_knight.lance }));
    expect([r.asf.mv, r.asf.f, r.asf.s, r.asf.d, r.asf.a, r.asf.w, r.asf.c, r.asf.mwf.join(), !!r.asf.woodland]).toEqual([12, 3, 3, 4, 0, 1, 6, '0,1,1', true]);
    expect([r.horse.mv, r.horse.f, r.horse.s, r.horse.d, r.horse.a, r.horse.w, r.horse.c]).toEqual([10, 2, 3, 4, 0, 1, 7]);
    expect(r.knight).toBe('elfbow horse 1');
  });
});

test.describe('army lists', () => {
  test('the sample armies follow the rules', async ({ app }) => {
    const r = await app.page.evaluate(() => ['RIV', 'LIN'].map(k => { const c = WTB.check('good', { good: WTB.preset(k) }, { good: k }, 500); return { err: c.err, pts: c.pts, gen: c.gen }; }));
    expect(r[0]).toEqual({ err: [], pts: 500, gen: 'Elrond, Master of Rivendell' });
    expect(r[1].err).toEqual([]);
    expect(r[1].pts).toBeLessThanOrEqual(500);
    expect(r[1].gen).toBe('Gil-galad, High King of the Elves');
  });

  test('Lindon must include Gil-galad, who is always the General', async ({ app }) => {
    const { page } = app;
    const no = await check(page, 'LIN', [{ hero: 'elrond', opts: [], f: [] }]);
    expect(no.err).toContain('Lindon must include Gil-galad, who is always the General.');
    const yes = await check(page, 'LIN', [{ hero: 'glorfindel', opts: [], f: [] }, { hero: 'gilgalad', opts: [], f: [] }]);
    expect(yes.err).toEqual([]);
    expect(yes.gen).toBe('Gil-galad, High King of the Elves');
  });

  test('Rivendell Knights count towards the Bow Limit, unless Elrond is in a Rivendell army', async ({ app }) => {
    const { page } = app;
    const knights = [{ uid: 'riv_knight', opt: '', n: 3 }, { uid: 'riv_w', opt: 'sh', n: 3 }];
    const withElrond = await check(page, 'RIV', [{ hero: 'elrond', opts: [], f: knights }]);
    const without = await check(page, 'RIV', [{ hero: 'glorfindel', opts: [], f: knights }]);
    const lindon = await check(page, 'LIN', [{ hero: 'gilgalad', opts: [], f: [] }, { hero: 'elrond', opts: [], f: knights }], 800);
    expect([withElrond.bows, without.bows, lindon.bows]).toEqual([0, 3, 3]);
    expect(without.err.some(e => e.startsWith('Too many bows'))).toBe(true);        // 3 bows, at most 2 among 6 warriors
    expect(withElrond.err).toEqual([]);
  });

  test('Glorfindel cannot ride Asfaloth if Arwen is in the army', async ({ app }) => {
    const { page } = app;
    const c = await check(page, 'RIV', [{ hero: 'glorfindel', opts: ['asfaloth'], f: [] }, { hero: 'arwen', opts: [], f: [] }]);
    expect(c.err.some(e => e.includes('Asfaloth') && e.includes('Arwen'))).toBe(true);
    const ok = await check(page, 'RIV', [{ hero: 'glorfindel', opts: ['horse'], f: [] }, { hero: 'arwen', opts: ['asfaloth'], f: [] }]);
    expect(ok.err).toEqual([]);
  });

  test('Elladan and Elrohir may ride horses only in Rivendell', async ({ app }) => {
    const { page } = app;
    const riv = await check(page, 'RIV', [{ hero: 'elladan', opts: ['horses'], f: [] }]);
    const motw = await page.evaluate(() => WTB.check('good', { good: [{ hero: 'aragorn', opts: [], f: [] }, { hero: 'elladan', opts: ['horses'], f: [] }] }, { good: 'MOTW' }, 800));
    expect(riv.err).toEqual([]);
    expect(riv.pts).toBe(200);
    expect(motw.err.some(e => e.includes('Horses'))).toBe(true);
  });

  test('Rivendell Warriors have only King’s Guard (1) with Gil-galad, as in Tabletop Admiral', async ({ app }) => {
    const { page } = app;
    const ids = await page.evaluate(() => UNITS.riv_w.opts.map(o => o.id));
    expect(ids).toEqual(['banner', 'bow', 'shsp', 'sh', 'kg']);
    const kg = await page.evaluate(() => UNITS.riv_w.opts.find(o => o.id === 'kg'));
    expect(kg.pts).toBe(1);
    expect(kg.onlyWith).toEqual(['gilgalad']);
    const lin = await check(page, 'LIN', [{ hero: 'gilgalad', opts: [], f: [{ uid: 'riv_w', n: 6, opt: 'kg' }] }]);
    expect(lin.err).toEqual([]);
  });
});

test.describe('Rivendell rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: RIV_ARMY }); });

  test('Protection of Imladris: +1 to Courage Tests', async ({ app }) => {
    const { page } = app;
    await dice(page, 2, 2);                                // 2 + 2 + 1 = 5: a Rivendell Warrior (Courage 5+) passes
    const r = await page.evaluate(async id => { const g = []; const ok = await ENGINE.courage(ENGINE.G.models[id], 'test', g); return { ok, label: g[0].label }; }, RW);
    expect(r.ok).toBe(true);
    expect(r.label).toContain('+1');
  });

  test('Defensive Stance: an Elf Warrior that did not move re-rolls a 1 To Wound', async ({ app }) => {
    const { page } = app;
    await place(page, [[RW, 0, 10], [ORC, 0, 9]]);
    await dice(page, 5, 3, 1, 5);                          // Duel 5 against 3; To Wound 1 re-rolled into 5: S3 against D5 wounds
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(false);
  });

  test('Defensive Stance: not after moving, and not for Heroes', async ({ app }) => {
    const { page } = app;
    await place(page, [[RW, 0, 10], [ORC, 0, 9]]);
    await page.evaluate(id => { ENGINE.G.models[id].st.moved = 2; }, RW);
    await dice(page, 5, 3, 1);
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(true);
    expect(await page.evaluate(ids => ids.map(i => ENGINE.stanceRe(ENGINE.G.models[i])), [RCAP, GLOR, RW2, KNIGHT])).toEqual([false, false, true, true]);
  });

  test('Invoke the Bruinen: once, while Broken; a roll of the Strength or more brings a Strength 4 hit and knocks Prone', async ({ app }) => {
    const { page } = app;
    await place(page, [[ELROND, 21, 14], [ORC, 20.4, 7], [ORC2, 21.6, 7]]);
    // not Broken: nothing happens
    await dice(page, 6, 6, 6, 6);
    await page.evaluate(() => ENGINE.invokeBruinen());
    expect(await diceLeft(page)).toBe(4);
    // Broken: the player picks the spot that catches both Orcs. The first rolls 3 (his Strength) and survives
    // the S4 hit (a 1), the second rolls a 6 and is slain (a 6)
    await dice(page, 3, 1, 6, 6);
    await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; window.__inv = ENGINE.invokeBruinen(); });
    const first = page.locator('#box button[data-v="0"]');
    await expect(first).toContainText('2 enemies');
    await first.click();
    await page.evaluate(() => window.__inv);
    const r = await page.evaluate(({ a, b }) => { const G = ENGINE.G; return { prone: G.models[a].prone, a: G.models[a].alive, b: G.models[b].alive, used: G.sides.good.bruinen }; }, { a: ORC, b: ORC2 });
    expect(await diceLeft(page)).toBe(0);
    expect(r).toEqual({ prone: 1, a: 1, b: 0, used: 1 });
    // only once per game
    await dice(page, 6, 6);
    await page.evaluate(async a => { ENGINE.G.models[a].prone = 0; await ENGINE.invokeBruinen(); }, ORC);
    expect(await diceLeft(page)).toBe(2);
  });

  test('Invoke the Bruinen: a roll under the Strength (not a 6) does nothing', async ({ app }) => {
    const { page } = app;
    await place(page, [[ELROND, 21, 14], [ORC, 20.4, 7], [ORC2, 21.6, 7]]);
    await dice(page, 2, 1);
    await page.evaluate(() => { ENGINE.G.sides.good.broken = 1; window.__inv = ENGINE.invokeBruinen(); });
    await page.locator('#box button[data-v="0"]').click();
    await page.evaluate(() => window.__inv);
    const r = await page.evaluate(({ a, b }) => { const G = ENGINE.G; return [G.models[a].prone, G.models[b].prone, G.models[a].alive, G.models[b].alive]; }, { a: ORC, b: ORC2 });
    expect(await diceLeft(page)).toBe(0);
    expect(r).toEqual([0, 0, 1, 1]);
  });

  test('Invoke the Bruinen needs Elrond or Arwen on the battlefield', async ({ app }) => {
    const { page } = app;
    await place(page, [[ORC, 20.4, 7], [ORC2, 21.6, 7], [LINDIR, 21, 14]]);
    const r = await page.evaluate(async ({ e, a }) => { const G = ENGINE.G; G.sides.good.broken = 1; G.models[e].alive = 0; G.models[a].alive = 0; await ENGINE.invokeBruinen(); return G.sides.good.bruinen; }, { e: ELROND, a: ARWEN });
    expect(r).toBeFalsy();
  });

  test('the NPC calls the river once it catches about one model’s worth', async ({ app }) => {
    const r = await app.page.evaluate(() => [AI.bruinen('good', [{ score: 1.33 }]), AI.bruinen('good', [{ score: .5 }]), AI.bruinen('good', [])]);
    expect(r).toEqual([{ score: 1.33 }, null, null]);
  });

  test('Songs of Elbereth: Rivendell models within 3" of Lindir resist magic', async ({ app }) => {
    const { page } = app;
    await place(page, [[LINDIR, 0, 10], [RW, 2, 10], [RW2, 6, 10], [ARWEN, -2, 10]]);
    const r = await page.evaluate(ids => ids.map(i => !!ENGINE.flag(ENGINE.G.models[i], 'resistMagic')), [RW, RW2, ARWEN, LINDIR]);
    expect(r).toEqual([true, false, true, false]);
  });

  test('Wise Counsel: Elrond within 6" of Lindir gains a free Will point', async ({ app }) => {
    const { page } = app;
    const at = async (dx) => {
      await place(page, [[LINDIR, 0, 10], [ELROND, dx, 10]]);
      return page.evaluate(id => { const G = ENGINE.G; for (const m of G.models) m.freeW = 0; ENGINE.freePoints(); return G.models[id].freeW; }, ELROND);
    };
    expect(await at(5)).toBe(1);
    expect(await at(8)).toBe(0);
  });

  test('Hero of the Elves: Glorfindel gains +1 To Wound against Monsters', async ({ app }) => {
    const r = await app.page.evaluate(({ g, o }) => { const G = ENGINE.G; return [ENGINE.allianceMod(G.models[g], { uid: 'cave_troll', gear: {}, st: {} }), ENGINE.allianceMod(G.models[g], G.models[o])]; }, { g: GLOR, o: ORC });
    expect(r).toEqual([1, 0]);
  });

  test('Sting: +1 Strength in Strikes', async ({ app }) => {
    const { page } = app;
    await place(page, [[BILBO, 0, 10], [ORC, 0, 9]]);
    await dice(page, 6, 1, 5);                             // Duel 6 against 1; To Wound 5: S3 (2 + Sting) against D5 needs a 5
    await fight(page);
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, ORC)).toBe(false);
  });

  test('Mithril Coat: Defence 5, and a Fate roll of 1 is re-rolled', async ({ app }) => {
    const { page } = app;
    await place(page, [[BILBO, 0, 10]]);
    expect(await page.evaluate(id => ENGINE.S(ENGINE.G.models[id]).d, BILBO)).toBe(5);
    await dice(page, 6, 1, 5);                             // S8 against D5 wounds on a 3+ (a 6); Fate 1 re-rolled into 5: saved
    const r = await page.evaluate(async id => { const G = ENGINE.G, m = G.models[id], g = []; m.M = 0; await ENGINE.woundRoll({ str: 8, tgt: m, groups: g, label: 'test', noMight: 1 }); return { w: m.w, F: m.F, labels: g.map(x => x.label).join('|') }; }, BILBO);
    expect(await diceLeft(page)).toBe(0);
    expect(r.w).toBe(2);
    expect(r.F).toBe(2);
    expect(r.labels).toContain('Mithril Coat');
  });

  test('Slip Away: Invisible Bilbo halves the Fight of his foes even with friends in the fight', async ({ app }) => {
    const { page } = app;
    await place(page, [[BILBO, 0, 10], [RW, 1, 10], [ORC, 0.5, 10 - Math.sqrt(.75)]]);   // the Orc touches both Bilbo and the Warrior
    const r = await page.evaluate(({ b, rw, o }) => {
      const G = ENGINE.G, D = { f: { good: [b, rw], evil: [o], sup: { good: [], evil: [] } } };
      const visible = ENGINE.topF(D, 'evil'); G.models[b].ringOn = 1;
      return [visible, ENGINE.topF(D, 'evil')];
    }, { b: BILBO, rw: RW, o: ORC });
    expect(r).toEqual([3, 2]);                             // Orc Fight 3, halved (rounded up) once Bilbo wears the Ring
  });

  test('Elladan and Elrohir ride together and fight with plain Elven blades when mounted', async ({ app }) => {
    const r = await app.page.evaluate(({ a, b }) => { const G = ENGINE.G; return [ENGINE.isCav(G.models[a]), ENGINE.isCav(G.models[b]), ENGINE.mType(G.models[a]), ENGINE.mType(G.models[b])]; }, { a: ELLADAN, b: ELROHIR });
    expect(r).toEqual([true, true, 'hand', 'hand']);
  });

  test('a Rivendell Knight carries an Elven lance and an Elf bow; the banner replaces the lance', async ({ app }) => {
    const r = await app.page.evaluate(({ k, b }) => { const G = ENGINE.G; return [G.models[k].gear.lance, G.models[k].gear.missile, ENGINE.isCav(G.models[k]), G.models[b].gear.lance, G.models[b].gear.banner]; }, { k: KNIGHT, b: BKNIGHT });
    expect(r).toEqual([1, 'elfbow', true, undefined, 1]);
  });

  test('Arwen casts Wrath of Bruinen; Lindir’s Renew reaches 6"', async ({ app }) => {
    const { page } = app;
    await place(page, [[ARWEN, 0, 10], [ORC, 0, 8]]);
    await dice(page, 5, 1);                                // cast on a 5; the S2 hit against D5 needs a 6
    const prone = await page.evaluate(async ({ a, o }) => { const G = ENGINE.G; await ENGINE.castResolve(G.models[a], 'bruinen', 4, 1, G.models[a]); return G.models[o].prone; }, { a: ARWEN, o: ORC });
    expect(prone).toBe(1);
    // Lindir's Renew reaches 6"
    await place(page, [[LINDIR, 5, 10], [GLOR, 10, 10], [ELROND, 15, 10]]);
    const r = await page.evaluate(({ l, g, e }) => { const G = ENGINE.G; G.models[g].w = 2; G.models[e].w = 2; return [ENGINE.canTarget(G.models[l], 'renew', G.models[g]), ENGINE.canTarget(G.models[l], 'renew', G.models[e])]; }, { l: LINDIR, g: GLOR, e: ELROND });
    expect(r[0]).toBe('');
    expect(r[1]).toContain('out of range');
  });
});

test.describe('Lindon rules', () => {
  test.beforeEach(async ({ app }) => { await startSmall(app.page, { sides: LIN_ARMY }); });

  test('The Power of the Noldor: friends within 6" of Gil-galad resist magic', async ({ app }) => {
    const { page } = app;
    await place(page, [[GIL, 0, 10], [LBOW, 5, 10], [LBOW2, 12, 10], [LCAP, -3, 10]]);
    const r = await page.evaluate(ids => ids.map(i => !!ENGINE.flag(ENGINE.G.models[i], 'resistMagic')), [LBOW, LBOW2, LCAP, GIL, CIRDAN]);
    expect(r).toEqual([true, false, true, false, true]);   // Círdan has the rule himself
  });

  test('a resist dice comes free near Gil-galad', async ({ app }) => {
    const { page } = app;
    await place(page, [[GIL, 0, 10], [LCAP, 2, 10]]);
    await dice(page, 5);                                   // the free dice resists a casting of 4
    const ok = await page.evaluate(async id => { const G = ENGINE.G, m = G.models[id]; m.W = 0; return ENGINE.resist(G.models[5], m, 4, [], 'transfix'); }, LCAP);
    expect(ok).toBe(true);
    expect(await diceLeft(page)).toBe(0);
  });

  test('“Tangado haid!”: a Warrior near a Hero that stood still re-rolls a missed shot', async ({ app }) => {
    const { page } = app;
    await place(page, [[LBOW, 21, 14], [GIL, 19.5, 14], [LORC, 21, 4]]);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; });
    await dice(page, 1, 4, 6);                             // a 1 misses, re-rolled into a 4 (Shoot 3+): hit; S3 against D4 wounds on a 6
    await page.evaluate(async ({ a, b }) => { await ENGINE.doShoot(ENGINE.G.models[a], ENGINE.G.models[b]); }, { a: LBOW, b: LORC });
    expect(await diceLeft(page)).toBe(0);
    expect(await alive(page, LORC)).toBe(false);
  });

  test('“Tangado haid!”: no re-roll after moving, or away from a Hero', async ({ app }) => {
    const { page } = app;
    await place(page, [[LBOW, 21, 14], [LBOW2, 18, 14], [GIL, 21, 18], [LORC, 21, 4], [LORC + 1, 18, 4]]);
    await page.evaluate(id => { const G = ENGINE.G; G.phase = 'shoot'; G.active = 'good'; G.models[id].st.moved = 1; }, LBOW);
    await dice(page, 1, 1);
    await page.evaluate(async ({ a, b, c, d }) => { const G = ENGINE.G; await ENGINE.doShoot(G.models[a], G.models[b]); await ENGINE.doShoot(G.models[c], G.models[d]); }, { a: LBOW, b: LORC, c: LBOW2, d: LORC + 1 });
    expect(await diceLeft(page)).toBe(0);                  // one dice each, nothing re-rolled
    expect(await alive(page, LORC)).toBe(true);
  });

  test('The Shipwright’s Power: Círdan gains a free Will point each turn', async ({ app }) => {
    const r = await app.page.evaluate(id => { const G = ENGINE.G; for (const m of G.models) m.freeW = 0; ENGINE.freePoints(); return G.models[id].freeW; }, CIRDAN);
    expect(r).toBe(1);
  });
});

test.describe('Glorfindel and Monsters', () => {
  const DM_FIGHT = side => ({
    good: { key: 'RIV', gen: 'Glorfindel, Lord of the West', warbands: [{ hero: 'glorfindel', opts: [], f: [] }, { hero: 'riv_cap', opts: [], f: [] }] },
    evil: { key: 'DM', gen: 'Moria Goblin Captain', warbands: [{ hero: 'gob_cap', opts: [], f: [{ uid: 'cave_troll', n: 1 }] }] }
  });
  // model ids: 0 Glorfindel, 1 Rivendell Captain | 2 Goblin Captain, 3 Cave Troll
  async function trollWins(page, hero, roll) {
    await startSmall(page, { sides: DM_FIGHT() });
    await place(page, [[hero, 0, 10], [3, 0, 8.5]]);
    await page.evaluate(h => { const m = ENGINE.G.models[h]; m.M = 0; m.W = 0; m.F = 0; }, hero);
    await dice(page, ...roll);
    await page.evaluate(() => { const G = ENGINE.G; G.phase = 'fight'; G.active = G.priority; ENGINE.pairCombats(); window.__fight = ENGINE.openCombat(G.fights[0]).then(() => 'done'); });
    const go = page.locator('#duelGo'), btn = page.locator('#box button[data-v="go"]');
    await expect(go.or(btn)).toBeVisible();
    if (await btn.isVisible()) await btn.click();
    await go.click();
    const bpaAsked = page.waitForFunction(() => !document.getElementById('modal').hidden && /Brutal Power Attack/.test(document.getElementById('box').innerHTML)).then(() => 'bpa');
    const how = await Promise.race([bpaAsked, page.evaluate(() => window.__fight)]);
    const duel = await page.evaluate(() => (ENGINE.G.log.map(e => e.t || e.text || e).find(t => /wins the Duel/.test(t)) || ''));
    return { how, evilWon: /Evil wins the Duel/.test(duel) || how === 'bpa' };
  }

  test('Armour of Gondolin: a Monster fighting Glorfindel cannot use a Brutal Power Attack', async ({ app }) => {
    expect(await trollWins(app.page, 0, [1, 1, 1, 6, 6, 6, 1])).toEqual({ how: 'done', evilWon: true });
  });

  test('against another Hero the Troll is offered its Brutal Power Attacks', async ({ app }) => {
    expect(await trollWins(app.page, 1, [1, 1, 6, 6, 6])).toEqual({ how: 'bpa', evilWon: true });
  });
});
