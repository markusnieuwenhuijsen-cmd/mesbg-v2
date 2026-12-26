// Every Men of the West unit with every builder option must load its sculpted GLB (no code-built fallback).
// Reusable for other armies: change ARMY_KEY and the unit lists come from js/data.js.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers.js');

const ARMY_KEY = process.env.WT_ARMY || 'MOTW';   // WT_ARMY=KR or FP to check Rohan or The Fellowship

test.describe('sculpted models for every unit and option (army from WT_ARMY)', () => {
  test.setTimeout(60 * 60 * 1000);
  test('each unit and option loads its GLB in game (WT_ARMY)', async ({ page }) => {
    await openApp(page, { http: true, render: true });
    const combos = await page.evaluate(key => {
      const A = ARMY[key]; const out = [];
      for (const h of Object.keys(A.heroes || {})) {
        const u = UNITS[h]; if (!u) continue;
        out.push({ uid: h, hero: true, opt: null });
        for (const o of (u.opts || [])) out.push({ uid: h, hero: true, opt: o.id });
      }
      for (const w of (A.warriors || [])) {
        const u = UNITS[w]; if (!u) continue;
        out.push({ uid: w, hero: false, opt: null });
        for (const o of (u.opts || [])) out.push({ uid: w, hero: false, opt: o.id });
      }
      return out;
    }, ARMY_KEY);
    const missing = [];
    for (const c of combos) {
      const ok = await page.evaluate(({ c, key }) => {
        const wb = c.hero
          ? { hero: c.uid, opts: c.opt ? [c.opt] : [], f: [] }
          : { hero: 'aragorn', opts: [], f: [{ uid: c.uid, opt: c.opt || undefined, n: 1 }] };
        const sides = { good: { key, gen: 'check', warbands: [wb] }, evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: [{ hero: 'orc_cap', opts: [], f: [{ uid: 'orc_w', n: 2 }] }] } };
        try { window.startGame({ limit: 800, scenario: 'to_the_death', map: 'classic', sides, ctrl: { good: 'human', evil: 'human' } }, { fast: true }); } catch (e) { return 'error: ' + e.message; }
        document.getElementById('modal').hidden = true;
        return 'started';
      }, { c, key: ARMY_KEY });
      if (ok !== 'started') { missing.push(`${c.uid}${c.opt ? ':' + c.opt : ''} (${ok})`); continue; }
      let lod = false;   // a test machine without a GPU draws while it loads, so a big model such as Gwaihir gets plenty of time (as in motw-models)
      for (let t = 0; t < 40 && !lod; t++) {
        await page.waitForTimeout(1000);
        lod = await page.evaluate(uid => {
          const m = ENGINE.G.models.find(o => o.side === 'good' && o.uid === uid);
          if (!m) return false;
          const o = ENGINE.figure(m.id); return !!(o && o.userData && o.userData.lod);
        }, c.uid);
      }
      if (!lod) missing.push(`${c.uid}${c.opt ? ':' + c.opt : ''}`);
    }
    console.log('code-built or missing:', JSON.stringify(missing));
    expect(missing, 'units or options without a sculpted GLB').toEqual([]);
  });
});
