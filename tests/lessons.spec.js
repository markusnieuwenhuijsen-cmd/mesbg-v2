// "Learn to play": the five lessons on the table (js/tutorial.js). Each is played here from its first step to its last.
const { test, expect, startSmall } = require('./helpers');

/* a lesson runs on the clock of the page, so a failure is hard to repeat: every test keeps the last clicks and the opening and
   closing of the dialog, and prints them when it fails */
test.beforeEach(async ({ app }) => app.page.evaluate(() => {
  const trail = window.TRAIL = [], modal = document.getElementById('modal'), hidden = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'hidden');
  const add = (...a) => { trail.push([Math.round(performance.now()), ...a].join(' ')); if (trail.length > 30) trail.shift(); };
  Object.defineProperty(modal, 'hidden', { get() { return hidden.get.call(this); }, set(v) { if (v !== this.hidden) add('dialog', v ? 'shut' : 'open', new Error().stack.split('\n').slice(2, 5).map(l => l.trim().replace(/\(?\S*\/js\//, '')).join(' < ')); hidden.set.call(this, v); } });
  for (const t of ['pointerdown', 'pointerup', 'click']) document.addEventListener(t, e => add(t, e.target.tagName, e.target.id || e.target.className, e.isTrusted ? 'player' : 'script'), true);
}));
test.afterEach(async ({ app }, info) => {
  if (info.status === info.expectedStatus) return;
  const now = await app.page.evaluate(() => ({ at: WTLEARN.at, phase: ENGINE.G && ENGINE.G.phase, busy: ENGINE.dbg.busy, aiBusy: ENGINE.dbg.aiBusy, box: document.getElementById('box').innerText.slice(0, 300), trail: TRAIL }));
  console.log(JSON.stringify({ ...now, errors: app.errors }, null, 1));
});

const at = page => page.evaluate(() => WTLEARN.at);
const step = async (page, n) => expect.poll(async () => { const a = await at(page); return a.over ? 'over' : a.step; }).toBe(n);
const next = page => page.click('#coach [data-coach="next"]');
const box = (page, q) => page.click('#box ' + q);
/* pick a model and then click another one, or a place on the table, as the player does */
const order = (page, who, to) => page.evaluate(async ([who, to]) => {
  const find = ([uid, n, gear]) => ENGINE.G.models.filter(m => m.uid === uid && m.alive && (!gear || m.gear[gear]))[n], m = find(who);
  await ENGINE.clickAt(m, null, false); if (!to) return;
  if (typeof to[0] === 'number') return ENGINE.clickAt(null, new THREE.Vector3(to[0], 0, to[1]), false);
  const t = find(to); return ENGINE.clickAt(t, new THREE.Vector3(t.x, 0, t.z), false);
}, [who, to]);
const SPEAR = n => ['w_mt', n, 'spear'], BOW = n => ['w_mt', n, 'missile'], ORC = n => ['orc_w', n], CAP = ['cap_mt', 0], OCAP = ['orc_cap', 0];
const begin = async (page, id) => { await page.evaluate(id => { window.WT_TEST_ROLL = ''; WTLEARN.start(id); }, id); await step(page, 0); };

test('the menu leads to the lessons, and a finished lesson gets its mark', async ({ app }) => {
  const { page, errors } = app;
  await page.click('#mLearn');
  await expect(page.locator('#learnList .lesson-card')).toHaveCount(5);
  await expect(page.locator('#learnList .lesson-card.now')).toHaveAttribute('data-lesson', 'table');
  await page.click('[data-lesson="win"]');
  await next(page); await page.click('#objBar'); await step(page, 2); await box(page, '.seal');
  await step(page, 3); await next(page); await next(page); await next(page); await step(page, 'over');
  await page.click('#coach [data-coach="list"]');
  await expect(page.locator('[data-lesson="win"] .ln')).toHaveText('✓');
  await expect(page.locator('#hud')).toBeHidden(); await expect(page.locator('#coach')).toBeHidden();
  expect(errors).toEqual([]);
});

test('lesson 1: the table', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'table'); await next(page); await step(page, 1);
  await page.mouse.move(700, 600); await page.mouse.down(); await page.mouse.move(500, 600, { steps: 6 }); await page.mouse.up(); await step(page, 2);
  for (let i = 0; i < 4 && (await at(page)).step === 2; i++) { await page.mouse.wheel(0, -600); await page.waitForTimeout(250); }
  await step(page, 3); await page.click('#tCam'); await step(page, 4);
  await order(page, CAP); await step(page, 6); await next(page); await next(page); await step(page, 9);   // on a wide screen the profile is open already
  await page.click('#tMeasure'); await page.mouse.click(600, 500); await page.mouse.click(700, 500); await step(page, 10);
  await next(page); await step(page, 'over'); expect(errors).toEqual([]);
});

test('lesson 2: move and shoot, with a move that was too long taken back', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'move');
  await box(page, '.rolldice'); await step(page, 1); await box(page, '[data-v="good"]'); await step(page, 2);
  await order(page, SPEAR(1)); await step(page, 3); await order(page, SPEAR(1), [0, 2]); await step(page, 4);
  await order(page, BOW(0), [-5, 2]); await expect(page.locator('#coach')).toContainText('more than 3″'); await expect(page.locator('#tUndo')).toHaveClass(/coachlit/);
  await page.click('#tUndo'); await order(page, BOW(0), [-5, 5]); await step(page, 5);
  await order(page, SPEAR(0), [-1.5, 4]); await step(page, 6);
  await page.click('#next'); await step(page, 7);
  await expect.poll(() => page.evaluate(() => ENGINE.G.active + ENGINE.dbg.busy)).toBe('goodfalse');
  expect(await page.evaluate(() => ENGINE.G.models.filter(m => m.uid === 'orc_w').every(m => m.z > -8))).toBe(true);   // the Orcs came closer
  order(page, BOW(0), ORC(0)).catch(() => { }); await box(page, '.rolldice'); await step(page, 8);
  expect(await page.evaluate(() => ENGINE.G.models.filter(m => m.uid === 'orc_w' && !m.alive).length)).toBe(1);
  await next(page); await next(page); await step(page, 'over'); expect(errors).toEqual([]);
});

/* the last fights of a lesson are played with real dice: answer whatever comes until they are done */
async function fightOn(page, last) {
  for (let i = 0; i < 60 && (await at(page)).step < last; i++) {
    await page.evaluate(() => { const b = [...document.querySelectorAll('#duelClose, #duelGo, #box .seal')].find(b => !document.getElementById('modal').hidden && !b.disabled) || document.querySelector('#markers .mk'); if (b) b.click(); });
    await page.waitForTimeout(150);
  }
}

test('lesson 3: charge, support, and a first Duel that is won', async ({ app }) => {
  test.slow(); const { page, errors } = app;
  await begin(page, 'fight');
  await order(page, SPEAR(0), ORC(0)); await step(page, 1); await order(page, SPEAR(1), SPEAR(0)); await step(page, 3); await order(page, SPEAR(2), ORC(1)); await step(page, 4);
  expect(await page.evaluate(() => ENGINE.supportingNow(ENGINE.G.models.filter(m => m.uid === 'w_mt')[1]))).toBe(true);
  await page.click('#next'); await step(page, 5); await expect(page.locator('#next')).toBeEnabled(); await page.click('#next'); await step(page, 6);
  await page.click('#markers .mk'); await step(page, 7); await box(page, '.seal'); await step(page, 8);
  await page.click('#duelGo'); await expect(page.locator('#coach')).toContainText('To Wound'); await expect(page.locator('#box .rolldice')).toHaveClass(/coachlit/); await box(page, '.rolldice'); await step(page, 9); await expect(page.locator('#box')).toContainText('slain'); await page.click('#duelClose'); await step(page, 10);
  await fightOn(page, 11); await next(page); await step(page, 'over'); expect(errors).toEqual([]);
});

test('lesson 4: a point of Might turns the Duel round', async ({ app }) => {
  test.slow(); const { page, errors } = app;
  await begin(page, 'heroes');
  await order(page, CAP); await step(page, 1); await next(page); await step(page, 2); await box(page, '.seal'); await step(page, 3);
  await order(page, CAP, OCAP); await step(page, 4);
  await page.click('#next'); await expect.poll(() => page.evaluate(() => ENGINE.G.phase + ENGINE.dbg.aiBusy)).toBe('shootfalse'); await page.click('#next'); await step(page, 5);
  await box(page, '.btnrow .seal'); await step(page, 6); await page.click('#markers .mk'); await box(page, '.seal'); await step(page, 7);
  await expect(page.locator('#box .state')).toContainText('Evil leads'); await box(page, '[data-might]'); await expect(page.locator('#box .state')).toContainText('Good leads'); await step(page, 8);
  await fightOn(page, 9); await next(page); await step(page, 'over'); expect(errors).toEqual([]);
});

test('Shielding in the first Duel does not upset the lesson', async ({ app }) => {
  const { page, errors } = app;
  await begin(page, 'fight'); await order(page, SPEAR(0), ORC(0)); await step(page, 1); await order(page, SPEAR(1), SPEAR(0)); await step(page, 3);
  await page.click('#next'); await step(page, 5); await expect(page.locator('#next')).toBeEnabled(); await page.click('#next'); await step(page, 6);
  await page.click('#markers .mk');
  // beside the long text of a supported fight the box to tick was squeezed to nothing; how far depended on the font of the computer
  await expect.poll(() => page.evaluate(() => { const r = document.querySelector('#box [name="shield_good"]'); return r && r.getBoundingClientRect().width; })).toBe(18);
  await page.check('#box [name="shield_good"]', { timeout: 15000 }); await box(page, '.seal');
  await expect(page.locator('#box .state')).toContainText('Good leads'); expect(errors).toEqual([]);
});

test('a step that can no longer be done offers a fresh start', async ({ app }) => {
  const { page } = app;
  await begin(page, 'fight'); await page.click('#next');   // nobody charged
  await step(page, 5); await expect(page.locator('#next')).toBeEnabled(); await page.click('#next');
  await expect(page.locator('#coach')).toContainText('start the lesson again');
  await page.click('#coach [data-coach="again"]'); await step(page, 0);
  expect(await page.evaluate(() => ENGINE.G.phase)).toBe('move');
});

test('every model of every lesson stands clear, and the practice field is no battlefield to choose', async ({ app }) => {
  const { page } = app;
  const bad = await page.evaluate(() => { const out = []; for (const id of WTLEARN.lessons) { WTLEARN.start(id); for (const m of ENGINE.G.models) if (m.alive && ENGINE.blockedAt(m.x, m.z, m)) out.push([id, m.uid, m.x, m.z]); } return out; });
  expect(bad).toEqual([]);
  expect(await page.evaluate(() => MAP_ORDER.includes('lesson'))).toBe(false);
});

test.describe('beside a battle', () => {
  test.use({ http: true });
  test('a lesson leaves the battle in progress, the Book of Battles and the NPC alone', async ({ app }) => {
    const { page, errors } = app;
    await startSmall(page); await page.evaluate(() => { document.querySelector('#modal [data-v="keep"]').click(); ENGINE.G.turn = 4; ENGINE.refresh(); });
    await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem('wartable-battle')) || { g: {} }).g.turn)).toBe(4);
    const gen = await page.evaluate(() => AI.brain.gen);
    await begin(page, 'fight'); await order(page, SPEAR(0), ORC(0)); await step(page, 1);
    await page.evaluate(() => { ENGINE.finishGame(); });
    await page.click('#hMenu').catch(() => { }); await page.evaluate(() => { document.getElementById('hud').hidden = true; showScreen('scrMenu'); });
    await expect.poll(() => at(page)).toBe(null);
    expect(await page.evaluate(() => [WTREC.all().length, AI.brain.gen])).toEqual([0, gen]);
    await page.evaluate(() => refreshResume()); await expect(page.locator('#mResumeNote')).toContainText('Turn 4');
    await page.click('#mResume'); expect(await page.evaluate(() => [ENGINE.G.turn, !!ENGINE.G.lesson, document.body.classList.contains('lesson')])).toEqual([4, false, false]);
    expect(errors.filter(e => !/ERR_FAILED/.test(e))).toEqual([]);
  });
});

test('a fight marker takes a click anywhere on it, also at its edge', async ({ app }) => {
  const { page } = app;
  await begin(page, 'fight'); await order(page, SPEAR(0), ORC(0)); await step(page, 1); await page.click('#next'); await step(page, 5);
  await expect(page.locator('#next')).toBeEnabled(); await page.click('#next'); await step(page, 6);
  const b = await page.locator('#markers .mk').boundingBox();
  await page.mouse.move(b.x + b.width - 8, b.y + b.height - 6); await page.mouse.down(); await page.waitForTimeout(100); await page.mouse.up();   // pressed, it used to jump away from the mouse
  await expect(page.locator('#box h3')).toHaveText('Fight');
});

test('on a phone the score stands under the turn, whole and within reach', async ({ app }) => {
  const { page } = app;
  await page.setViewportSize({ width: 360, height: 740 }); await begin(page, 'win');
  const { bar, next, end, wide } = await page.evaluate(() => { const r = q => document.querySelector(q).getBoundingClientRect(), t = document.getElementById('turn'); return { bar: r('#objBar'), next: r('#next'), end: r('#turn').right, wide: r('#turn').bottom - t.getBoundingClientRect().top - t.scrollHeight }; });
  expect(bar.width).toBeGreaterThan(80); expect(bar.right).toBeLessThanOrEqual(end); expect(bar.right).toBeLessThanOrEqual(next.left); expect(wide).toBeGreaterThanOrEqual(-1);
});
