// What the player sees and has to do himself: the Back Away call on the button, who rolls for Saruman's lightning, and the view on an upright phone.
const { test, expect, startSmall, emptyTable } = require('./helpers');

test('a Back Away asks the player on the button, also while the NPC holds the Priority', async ({ app }) => {
  const { page } = app;
  await startSmall(page);
  await page.evaluate(() => {
    window.WT_TEST_BACKAWAY = ''; const G = ENGINE.G, a = G.models.find(m => m.side === 'good' && m.uid === 'w_mt'), b = G.models.find(m => m.side === 'evil' && m.uid === 'orc_w');
    a.x = 0; a.z = 10; b.x = 0; b.z = 9; G.phase = 'fight'; G.priority = G.active = 'evil'; G.fights = [{ good: [a.id], evil: [b.id], sup: { good: [], evil: [] } }]; G.ver++;
    ENGINE.pickBackAway(a, [b]); G.ctrl.evil = 'ai'; ENGINE.refresh();
  });
  await expect(page.locator('#next')).toHaveText('Your turn: tap the gold band');
  await expect(page.locator('#next')).toHaveClass(/yours/);
  await page.evaluate(() => { ENGINE.G.backPick = null; ENGINE.G.ctrl.evil = 'human'; ENGINE.refresh(); });
  await expect(page.locator('#next')).not.toHaveClass(/yours/);
  expect(app.errors).toEqual([]);
});

test("Conjure Lightning: Saruman's side rolls To Wound against a Mount too", async ({ app }) => {
  const { page } = app;
  await emptyTable(page, {
    good: { key: 'MOTW', gen: 'Éomer', warbands: [{ hero: 'eomer', opts: ['ffa'], f: [] }] },
    evil: { key: 'WH', gen: 'Saruman', warbands: [{ hero: 'saruman', opts: [], f: [] }] }
  });
  // both rolls fail: a Wound would ask the player whether Éomer uses his Might on a failed Fate roll, and wait for the answer
  const r = await page.evaluate(async D => {
    const G = ENGINE.G, e = G.models.find(m => m.side === 'good'), s = G.models.find(m => m.uid === 'saruman');
    if (!e.mount) return 'no mount';
    e.x = 0; e.z = 0; s.x = 0; s.z = 20; s.w = s.wMax; G.ver++; window.__wounds = []; window.WT_TEST_DICE = D; G.lightning = { caster: s.id };
    await ENGINE.clickAt(null, new THREE.Vector3(0, 0, 0), false);
    return { by: window.__wounds.map(w => w.src === s.id), n: window.__wounds.length };
  }, [1, 1]);
  expect(r).toEqual({ by: [true, true], n: 2 });
  expect(app.errors).toEqual([]);
});

test('an upright phone shows the whole table larger, with labels that fit the models', async ({ app }) => {
  const { page } = app;
  await page.setViewportSize({ width: 412, height: 839 });
  await page.evaluate(() => window.startGame({ limit: 500, scenario: 'to_the_death', map: 'classic', ctrl: { good: 'human', evil: 'human' }, sides: { good: { key: 'MT', gen: null, warbands: WTB.preset('MT') }, evil: { key: 'WH', gen: null, warbands: WTB.preset('WH') } } }, {}));   // at normal speed: the fast mode has no labels
  const look = () => page.evaluate(() => {
    const { camera } = ENGINE.cam, H = ENGINE.HALF; camera.updateMatrixWorld();
    const p = [[-H, -H], [H, -H], [-H, H], [H, H]].map(([x, z]) => new THREE.Vector3(x, 0, z).project(camera));
    return { x: Math.max(...p.map(v => Math.abs(v.x))), tall: (Math.max(...p.map(v => v.y)) - Math.min(...p.map(v => v.y))) / 2 };
  });
  await page.evaluate(() => { const m = ENGINE.G.models.find(m => m.side === 'good'); m.x = 0; m.z = 5; document.querySelectorAll('.screen').forEach(s => { s.hidden = true; }); ENGINE.homeCam('good'); ENGINE.refresh(); });
  const v = await look();
  expect(v.x).toBeLessThanOrEqual(1);           // the whole width is in view
  expect(v.tall).toBeGreaterThan(.38);          // it was .31
  const scale = () => page.evaluate(() => { const id = ENGINE.G.models.find(m => m.side === 'good').id, t = document.querySelector(`#badges [data-id="${id}"]`).style.transform, k = /scale\(([\d.]+)\)/.exec(t); return k ? +k[1] : 1; });
  await expect.poll(scale).toBeLessThan(.6);
  await page.evaluate(() => { const { camera, controls } = ENGINE.cam; controls.target.set(0, 0, 5); camera.position.set(0, 12, 14); });
  await expect.poll(scale).toBe(1);
  expect(app.errors).toEqual([]);
});
