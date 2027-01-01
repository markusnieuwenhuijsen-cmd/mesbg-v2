// Accounts (js/account.js): signing in, and the same battle, Book and army setup on two devices. The real Supabase library talks to a small
// stand-in for the service, so no network is needed. The access rules themselves are in docs/supabase.sql.
const fs = require('fs'), path = require('path');
const { test: base, expect, openApp, startSmall, put, SMALL } = require('./helpers');

const CLOUD = { url: 'https://cloud.test', key: 'sb_publishable_test' };
const LIB = path.join(__dirname, '..', 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js');
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' };

/* the service: rows per player, sign-in without a password, and a switch to be away */
function cloud() {
  const S = { rows: [], away: false, who: 'ann', calls: 0, users: { ann: 'a1', bob: 'b2' } };
  const session = who => { const user = { id: S.users[who], aud: 'authenticated', role: 'authenticated', email: who + '@x.test', app_metadata: { provider: 'google' }, user_metadata: { full_name: who === 'ann' ? 'Ann <b>' : 'Bob' } };
    const exp = Math.floor(Date.now() / 1000) + 3600, b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
    return { access_token: [b({ alg: 'HS256', typ: 'JWT' }), b({ sub: user.id, exp }), 'sig'].join('.'), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r-' + who, user }; };
  const uidOf = req => { try { return JSON.parse(Buffer.from(req.headers().authorization.split('.')[1], 'base64url')).sub; } catch (e) { return null; } };
  const test1 = (row, k, v) => { const [op, ...r] = v.split('.'), x = r.join('.'), a = row[k]; return op === 'eq' ? String(a) === x : op === 'lte' ? a <= +x : op === 'gt' ? a > +x : op === 'in' ? x.slice(1, -1).split(',').map(s => s.replace(/^"|"$/g, '')).includes(String(a)) : (() => { throw new Error('unknown filter ' + v); })(); };
  S.handle = async route => {
    const req = route.request(), u = new URL(req.url()), m = req.method(), send = (status, body) => route.fulfill({ status, headers: CORS, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
    if (S.away) return route.abort();
    if (m === 'OPTIONS') return send(200);
    S.calls++;
    if (u.pathname === '/auth/v1/settings') return send(200, { external: { google: !S.noGoogle, discord: true, email: false } });
    if (u.pathname === '/auth/v1/authorize') { S.asked = Object.fromEntries(u.searchParams); return route.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(S.asked.redirect_to + '?' + (S.refuse ? 'error=access_denied&error_description=no' : 'code=c-' + S.who))})</script>` }); }
    if (u.pathname === '/auth/v1/token') { const b = req.postDataJSON(); expect(b.auth_code ? !!b.code_verifier : !!b.refresh_token).toBe(true); return send(200, session((b.auth_code || b.refresh_token).slice(2))); }
    if (u.pathname === '/auth/v1/logout') return send(204);
    const me = uidOf(req);
    if (u.pathname === '/rest/v1/rpc/delete_my_account') { S.rows = S.rows.filter(r => r.user_id !== me); return send(204); }
    expect(u.pathname).toBe('/rest/v1/saves');
    const q = [...u.searchParams].filter(([k]) => !['select', 'order', 'limit', 'on_conflict', 'columns'].includes(k)), hit = r => r.user_id === me && q.every(([k, v]) => test1(r, k, v));
    const cols = (u.searchParams.get('select') || '*').split(','), cut = r => Object.fromEntries(cols.map(c => [c, r[c]]));
    if (m === 'GET') return send(200, S.rows.filter(hit).map(cut));
    if (m === 'DELETE') { S.rows = S.rows.filter(r => !hit(r)); return send(204); }
    const body = req.postDataJSON();
    if (m === 'PATCH') { const rs = S.rows.filter(hit); rs.forEach(r => Object.assign(r, body)); return send(200, rs.map(cut)); }
    for (const row of [].concat(body)) {
      expect(row.user_id).toBe(me);
      if (S.rows.some(r => ['user_id', 'kind', 'id'].every(k => r[k] === row[k]))) { if (/ignore-duplicates/.test(req.headers().prefer || '')) continue; return send(409, { code: '23505', message: 'duplicate key' }); }
      S.rows.push(row);
    }
    return send(201);
  };
  S.doc = id => S.rows.find(r => r.kind === 'doc' && r.id === id && r.user_id === S.users[S.who]);
  return S;
}

const test = base.extend({
  cloud: async ({ }, use) => use(cloud()),
  /* a device: a browser of its own that opens the site */
  device: async ({ browser, cloud }, use) => {
    const all = [];
    await use(async (opts = {}) => {
      const ctx = await browser.newContext({ viewport: opts.viewport || { width: 1280, height: 800 } }); all.push(ctx);
      const page = await ctx.newPage();
      await page.addInitScript(c => { window.WT_TEST_CLOUD = c; sessionStorage.setItem('WT_KEEP', '1'); }, opts.off ? { url: '', key: '' } : CLOUD);
      if (opts.init) await page.addInitScript(opts.init);
      const errors = await openApp(page, { http: true });
      await page.route('https://cloud.test/**', cloud.handle);
      await page.route('https://cdn.jsdelivr.net/npm/@supabase/**', r => r.fulfill({ status: 200, headers: CORS, contentType: 'application/javascript', body: fs.readFileSync(LIB) }));
      return Object.assign(page, { wtErrors: errors });
    });
    for (const c of all) await c.close();
  }
});
const synced = page => page.waitForFunction(() => window.WTACC && WTACC.user && WTACC.state === 'synced');
const sync = async page => { await page.evaluate(() => WTACC.sync(true)); };
const ready = async page => { await page.waitForFunction(() => window.ENGINE && window.startGame && window.WTACC); };
async function signIn(page, which = 'Google') {
  await page.locator('#mAccount').click();
  await page.getByRole('button', { name: 'Sign in with ' + which }).click();
  await page.waitForURL(/wartable\.test\/$/); await ready(page);
}
// the site answers "/" with index.html, as GitHub Pages does
const site = async page => page.route('http://wartable.test/', r => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, '..', 'index.html')) }));
const open = async (device, o) => { const p = await device(o); await site(p); await p.route('http://wartable.test/?*', r => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, '..', 'index.html')) })); return p; };
const begin = async page => { await startSmall(page); await page.evaluate(() => { document.querySelector('#modal [data-v="keep"]').click(); showScreen(null); }); };
const saveNow = page => page.waitForFunction(() => WTSAVE.quiet && WTSAVE.now());
const menu = page => page.evaluate(() => { document.getElementById('hud').hidden = true; showScreen('scrMenu'); });
const local = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
const won = (id, at) => ({ id, at, mode: 'npc', you: 'good', res: 'won', win: 'good', scen: 'to_the_death', pts: 500, turns: 5, mins: 30, level: 'orc', vp: { good: 7, evil: 2 }, good: { key: 'MOTW', start: 5, lost: 1 }, evil: { key: 'WH', start: 5, lost: 5 } });

test('without a service there is no account button and nothing is asked of it', async ({ device, cloud }) => {
  const p = await open(device, { off: true });
  await expect(p.locator('#mNpc')).toBeVisible(); await expect(p.locator('#mAccount')).toBeHidden();
  expect(cloud.calls).toBe(0); expect(p.wtErrors).toEqual([]);
});

test('a player who does not sign in loads nothing extra', async ({ device, cloud }) => {
  const p = await open(device);
  await expect(p.locator('#mAccount')).toBeVisible();
  expect(await p.evaluate(() => !!window.supabase)).toBe(false); expect(cloud.calls).toBe(0);
});

test('a battle goes on at another device, move for move, and back again', async ({ device, cloud }) => {
  const a = await open(device); await signIn(a); await synced(a);
  expect(cloud.asked.provider).toBe('google'); expect(cloud.asked.code_challenge).toBeTruthy();
  await expect(a.locator('#accBody')).toContainText('Signed in as Ann <b> with Google');
  expect(a.url()).toBe('http://wartable.test/');   // the code is gone from the address
  await begin(a); const id = await put(a, { side: 'good', uid: 'w_mt' }, 0, 0); await put(a, { side: 'evil', uid: 'orc_w' }, 5, 5);
  await saveNow(a); await sync(a);
  const g = (await local(a, 'wartable-battle')).g;
  expect(cloud.doc('battle').data.g).toEqual(g);

  const b = await open(device); await signIn(b, 'Discord'); await synced(b);
  expect(cloud.asked.provider).toBe('discord');
  expect(JSON.stringify((await local(b, 'wartable-battle')).g)).toBe(JSON.stringify(g));
  await b.locator('#scrAccount [data-go]').click();
  await expect(b.locator('#mResumeNote')).toHaveText('Turn 1 · Men of the West against Army of the White Hand');
  await b.locator('#mResume').click();
  await b.evaluate(id => ENGINE.doMove(ENGINE.G.models[id], 3, -2), id); await saveNow(b); await sync(b);

  // the first device still has the old battle on its table: back in the menu it takes the newer one
  await menu(a);
  await expect.poll(async () => (await local(a, 'wartable-battle').catch(() => null) || { g: { models: {} } }).g.models[id]?.x).toBeCloseTo(3, 1);
  await ready(a); await synced(a);
  await expect(a.locator('#accAsk')).toBeHidden();
  await a.locator('#mResume').click();
  expect(await a.evaluate(id => ENGINE.G.models[id].x, id)).toBeCloseTo(3, 1);
  expect([...a.wtErrors, ...b.wtErrors]).toEqual([]);
});

test('two different battles: the player chooses, and nothing is thrown away before that', async ({ device, cloud }) => {
  const a = await open(device); await signIn(a); await synced(a); await begin(a); await saveNow(a); await sync(a);
  const first = cloud.doc('battle').data.g.gid;
  for (const [pick, kept] of [['there', 'account'], ['here', 'device']]) {
    const b = await open(device); await begin(b); await saveNow(b); const mine = (await local(b, 'wartable-battle')).g.gid; await menu(b);
    await signIn(b);
    await expect(b.locator('#accAsk')).toBeVisible();
    expect(cloud.doc('battle').data.g.gid).toBe(first); expect((await local(b, 'wartable-battle')).g.gid).toBe(mine);
    await b.locator(`[data-acc="${pick}"]`).click(); await synced(b);
    await expect(b.locator('#accAsk')).toBeHidden();
    const want = kept === 'account' ? first : mine;
    expect(cloud.doc('battle').data.g.gid).toBe(want); expect((await local(b, 'wartable-battle')).g.gid).toBe(want);
  }
});

test('a battle that is over on one device is over on the other, and the Book has it on both', async ({ device, cloud }) => {
  const a = await open(device); await signIn(a); await synced(a); await begin(a); await saveNow(a); await sync(a); await menu(a);
  await a.evaluate(b => WTREC.add(b), won('old', 1000)); await sync(a);
  const b = await open(device); await b.evaluate(x => WTREC.add(x), won('elsewhere', 2000)); await signIn(b); await synced(b);
  expect((await local(b, 'wartable-battles-v1')).map(x => x.id)).toEqual(['old', 'elsewhere']);
  await b.evaluate(() => showScreen('scrRecord')); await expect(b.locator('#recBody')).toContainText('Kept with your account');
  await b.evaluate(() => { resumeGame(); showScreen(null); ENGINE.finishGame ? ENGINE.finishGame() : finishGame(); }); await sync(b);
  expect(cloud.doc('battle').data).toBe(null);
  await a.reload(); await ready(a); await synced(a);
  await expect(a.locator('#mResume')).toBeDisabled();
  expect((await local(a, 'wartable-battles-v1')).length).toBe(3);
  // clearing the Book clears it everywhere, and it does not come back from the other device
  await a.evaluate(() => WTREC.clear()); await a.evaluate(() => WTACC.sync(true));
  expect(cloud.rows.filter(r => r.kind === 'battle')).toEqual([]);
  await b.reload(); await ready(b); await synced(b);
  expect(await local(b, 'wartable-battles-v1')).toEqual([]); expect(cloud.rows.filter(r => r.kind === 'battle')).toEqual([]);
});

test('the army setup, the lessons and the NPC come along', async ({ device, cloud }) => {
  const a = await open(device); await signIn(a); await synced(a);
  await a.evaluate(() => { WTB.R.limit = 700; WTB.save(); localStorage.setItem('wartable-lessons', '["one"]'); AI.setLevel('morgoth'); }); await sync(a);
  const b = await open(device); await b.evaluate(() => { WTB.save(); localStorage.setItem('wartable-lessons', '["two"]'); }); await signIn(b); await synced(b);
  expect(await b.evaluate(() => [WTB.R.limit, AI.brain.level])).toEqual([700, 'morgoth']);
  expect((await local(b, 'wartable-lessons')).sort()).toEqual(['one', 'two']); expect(cloud.doc('lessons').data.length).toBe(2);
  await b.evaluate(() => { WTB.R.limit = 400; WTB.save(); }); await sync(b); expect(cloud.doc('roster').data.limit).toBe(400);
  await menu(a); await sync(a); expect(await a.evaluate(() => WTB.R.limit)).toBe(400);
});

test('saved armies are on both devices, the last change counts, and a deleted one stays away', async ({ device, cloud }) => {
  const add = (page, name) => page.evaluate(name => WTARMIES.save({ name, key: 'MT', side: 'good', wbs: [{ hero: 'cap_mt', opts: [], f: [] }] }).id, name);
  const names = page => page.evaluate(() => WTARMIES.all().map(a => a.name).sort());
  const a = await open(device); await signIn(a); await synced(a); const one = await add(a, 'One'); await sync(a);
  const b = await open(device); await add(b, 'Two'); await signIn(b); await synced(b); expect(await names(b)).toEqual(['One', 'Two']);
  await sync(a); expect(await names(a)).toEqual(['One', 'Two']);
  // nothing changed: nothing is written again
  const at = cloud.doc('armies').at; await sync(b); await sync(a); await sync(b); expect(cloud.doc('armies').at).toBe(at);
  // both change something before they meet
  await a.evaluate(id => WTARMIES.save({ ...WTARMIES.get(id), name: 'Uno' }), one); await add(b, 'Three'); await sync(a); await sync(b); await sync(a);
  expect(await names(a)).toEqual(['Three', 'Two', 'Uno']); expect(await names(b)).toEqual(['Three', 'Two', 'Uno']);
  await b.evaluate(id => WTARMIES.drop(id), one); await sync(b); await sync(a); expect(await names(a)).toEqual(['Three', 'Two']);
  // another player on the same device gets only what was never in the account of the first
  await menu(a); await a.locator('#mAccount').click(); await a.locator('#accOut').click(); await expect(a.locator('.accnote')).toContainText('stays here'); expect(await names(a)).toEqual(['Three', 'Two']);
  await add(a, 'Loose'); cloud.who = 'bob'; await a.locator('#accGoogle').click(); await synced(a); expect(await names(a)).toEqual(['Loose']);
  cloud.who = 'ann'; expect(cloud.doc('armies').data.filter(x => !x.gone).length).toBe(2);
  expect([...a.wtErrors, ...b.wtErrors]).toEqual([]);
});

test('with the service away the game goes on, and what happened goes along later', async ({ device, cloud }) => {
  const a = await open(device); await signIn(a); await synced(a);
  cloud.away = true; await a.reload(); await ready(a);
  await a.waitForFunction(() => WTACC.state === 'away'); await a.locator('#mAccount').click();
  await expect(a.locator('#accState')).toContainText('cannot be reached right now');
  await begin(a); await saveNow(a); await a.evaluate(b => WTREC.add(b), won('away', 3000));
  const gid = (await local(a, 'wartable-battle')).g.gid;
  cloud.away = false; await sync(a);
  expect(cloud.doc('battle').data.g.gid).toBe(gid); expect(cloud.rows.some(r => r.id === 'away')).toBe(true);
  // signing in while it is away: a clear word, and no trip to a page that does not answer
  const b = await open(device); cloud.away = true; await b.locator('#mAccount').click();
  await expect(b.locator('.accnote')).toContainText('does not work right now'); expect(b.url()).toContain('index.html');
  await expect(b.locator('.accin button')).toHaveCount(0);
  // it goes away between opening the screen and the click
  cloud.away = false; await b.evaluate(() => showScreen('scrMenu')); await b.locator('#mAccount').click(); await expect(b.locator('#accGoogle')).toBeVisible();
  cloud.away = true; await b.locator('#accGoogle').click(); await expect(b.locator('.accnote').first()).toContainText('does not work right now'); expect(b.url()).toContain('index.html');
});

test('only the ways to sign in that are switched on are shown', async ({ device, cloud }) => {
  cloud.noGoogle = true; const a = await open(device); await a.locator('#mAccount').click();
  await expect(a.locator('#accDiscord')).toBeVisible(); await expect(a.locator('#accGoogle')).toHaveCount(0);
});

test('cancelling, signing out, another player on the same device, and deleting the account', async ({ device, cloud }) => {
  const a = await open(device); cloud.refuse = true; await signIn(a);
  await expect(a.locator('.accnote')).toHaveText('Signing in was cancelled.');
  cloud.refuse = false; await a.locator('#accGoogle').click(); await synced(a);
  await a.evaluate(b => WTREC.add(b), won('anns', 1000)); await begin(a); await saveNow(a); await sync(a); await menu(a);
  await a.reload(); await ready(a); await synced(a);
  await a.locator('#mAccount').click(); await a.locator('#accOut').click();
  await expect(a.locator('.accnote')).toContainText('What is on this device stays here'); expect((await local(a, 'wartable-battles-v1')).length).toBe(1);
  expect(await a.evaluate(() => localStorage.getItem('wartable-auth'))).toBe(null);
  // Bob does not get Ann's battles, and Ann's account keeps them
  cloud.who = 'bob'; await a.locator('#accGoogle').click(); await synced(a);
  expect(await local(a, 'wartable-battles-v1')).toEqual([]); expect(await local(a, 'wartable-battle')).toBe(null);
  expect(cloud.rows.filter(r => r.user_id === 'b2' && (r.kind === 'battle' || r.id === 'battle' && r.data))).toEqual([]);
  cloud.who = 'ann'; expect(cloud.doc('battle').data).toBeTruthy(); cloud.who = 'bob';
  await a.evaluate(b => WTREC.add(b), won('bobs', 2000)); await sync(a);
  await a.locator('#accDelete').click(); expect(cloud.rows.some(r => r.user_id === 'b2')).toBe(true);
  await a.locator('#accDelete').click(); await expect(a.locator('.accnote')).toContainText('are deleted');
  expect(cloud.rows.some(r => r.user_id === 'b2')).toBe(false); expect(cloud.rows.some(r => r.user_id === 'a1')).toBe(true);
});

test('an installed app signs in through the browser of the device', async ({ device, cloud }) => {
  const a = await open(device, { init: () => { window.WT_SHELL = { redirect: 'wartable://auth', open: u => { window.opened = u; } }; } });
  await a.locator('#mAccount').click(); await a.locator('#accGoogle').click();
  await a.waitForFunction(() => window.opened);
  expect(new URL(await a.evaluate(() => opened)).searchParams.get('redirect_to')).toBe('wartable://auth');
  await a.evaluate(() => WTACC.finish('wartable://auth?code=c-ann')); await synced(a);
  await expect(a.locator('#accBody')).toContainText('Signed in as');
});
