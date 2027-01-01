/* War Table – accounts. Signing in (Google or Discord, through Supabase) is a choice: without it, and whenever the service cannot be reached,
   the game keeps everything in this browser as before. Signed in, the saved battle, the Book of Battles, the saved armies, the army setup, the finished lessons
   and what the NPC learned are also kept with the account. The database and its access rules are in docs/supabase.sql.
   The key below is the public one: it only opens what the access rules allow, which is a player's own rows. Never put a secret key here. */
{
const CLOUD = window.WT_TEST_CLOUD || { url: 'https://nzxeivoiguapvnrxjyoq.supabase.co', key: 'sb_publishable_4U92JDjLrj-Kno55lpSZ0Q_DGkOLSYh' };   // empty: no accounts, and no button in the menu
const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js', LIB_SUM = 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
const AUTH = 'wartable-auth', GOING = 'wartable-signin', MARK = 'wartable-sync';
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
/* an installed app has no web address to come back to: it sets window.WT_SHELL = { redirect, open(url) } before this file, opens the sign-in page in the
   real browser and hands the address it gets back to WTACC.finish(url) */
const shell = () => window.WT_SHELL;
const available = !!(CLOUD.url && CLOUD.key && (shell() || location.protocol.startsWith('http')));

let sb = null, lib = null, user = null, note = '', state = 'out';   // state: out, busy, synced, away (the service cannot be reached)
const tell = (s, n = '') => { state = s; note = n; if (window.WTREC) WTREC.state = user && s !== 'out' ? (s === 'synced' ? 'synced' : s === 'busy' ? 'connecting' : 'local') : 'local'; draw(); };

function client() {
  return lib || (lib = new Promise((ok, no) => {
    if (window.supabase) return ok();
    const s = document.createElement('script'); s.src = LIB; s.integrity = LIB_SUM; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('away')); }; document.head.append(s);
  }).then(() => {
    sb = window.supabase.createClient(CLOUD.url, CLOUD.key, {
      auth: { flowType: 'pkce', detectSessionInUrl: false, storageKey: AUTH },
      global: { fetch: (u, o = {}) => fetch(u, { ...o, signal: o.signal || AbortSignal.timeout(20000) }) }
    });
    sb.auth.onAuthStateChange((ev, s) => { if (ev === 'SIGNED_OUT' && user) { user = null; askWays().then(draw, draw); tell('out', 'You are signed out.'); } else if (s && user) user = s.user; });
    return sb;
  }).catch(e => { lib = null; throw e; }));
}

/* ---------- signing in and out ---------- */
/* which ways to sign in are switched on in the Supabase project, so that the screen never shows a button that leads to an error. Also tells whether the service answers */
let ways = null, asking = null;
const askWays = () => asking || (asking = fetch(CLOUD.url + '/auth/v1/settings', { headers: { apikey: CLOUD.key }, signal: AbortSignal.timeout(10000) })
  .then(r => { if (!r.ok) throw new Error('away'); return r.json(); }).then(j => { ways = ['google', 'discord'].filter(w => j.external && j.external[w]); })
  .catch(e => { ways = []; throw e; }).finally(() => { asking = null; }));
async function signIn(provider) {
  tell('busy');
  try {
    if (window.WTSAVE) WTSAVE.now();   // the page is left for a moment
    await client();
    await askWays(); if (!ways.includes(provider)) throw new Error('off');   // never send a player to a page that does not answer
    const { data, error } = await sb.auth.signInWithOAuth({ provider, options: { skipBrowserRedirect: true, redirectTo: shell() ? shell().redirect : location.origin + location.pathname.replace(/index\.html$/, ''),
      queryParams: provider === 'google' ? { prompt: 'select_account' } : {} } });
    if (error) throw error;
    set(GOING, '1');
    if (shell()) { tell('out', 'Sign in in the browser that has just opened.'); shell().open(data.url); } else location.assign(data.url);
  } catch (e) { tell('out', 'Signing in does not work right now. The game itself works as always; try again later.'); }
}
async function finish(url) {
  const q = new URL(url).searchParams, h = new URLSearchParams(new URL(url).hash.slice(1)), code = q.get('code'), err = q.get('error_description') || h.get('error_description') || q.get('error') || h.get('error');
  if (!get(GOING) || !code && !err) return false;
  set(GOING, null);
  if (window.showScreen) showScreen('scrAccount');
  askWays().then(draw, draw);
  if (!code) { tell('out', /denied/i.test(q.get('error') || h.get('error') || '') ? 'Signing in was cancelled.' : 'Signing in did not work: ' + err); return true; }
  tell('busy');
  try {
    await client();
    const { data, error } = await sb.auth.exchangeCodeForSession(code); if (error) throw error;
    user = data.user; await sync(true);
  } catch (e) { user = null; tell('out', 'Signing in did not work. Please try again.'); }
  return true;
}
async function signOut() {
  await sync();   // the last moves go along first
  user = null; askWays().then(draw, draw); tell('busy');
  try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { }
  set(AUTH, null); tell('out', 'You are signed out. What is on this device stays here.');
}
async function removeAccount() {
  tell('busy');
  const { error } = await sb.rpc('delete_my_account').then(r => r, e => ({ error: e }));
  if (error) return tell('away', 'Your account could not be deleted right now. Please try again later.');
  user = null; askWays().then(draw, draw); set(MARK, null); try { await sb.auth.signOut({ scope: 'local' }); } catch (e) { }
  set(AUTH, null); tell('out', 'Your account and everything kept with it are deleted. What is on this device stays here.');
}

/* ---------- keeping two places the same ----------
   MARK remembers, for the account signed in here, what both sides looked like when they were last the same: l is this device, r the account.
   A side that differs from that has changed. Nothing is compared by the clock: the clocks of two devices differ. */
const DOCS = {
  armies: { key: 'wartable-armies', join: WTARMIES.join, marks: WTARMIES.marks, without: WTARMIES.without, apply: () => window.WTB && WTB.savedChanged() },
  roster: { key: 'wartable-roster', apply: () => window.WTB && WTB.reload() },
  npc: { key: 'wartable-npc-v1', apply: d => window.AI && AI.take(d) },
  lessons: { key: 'wartable-lessons', join: (a, b) => [...new Set([].concat(a || [], b || []))] }
};
const sum = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a, 33) ^ c; b = Math.imul(b, 31) + c | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
const mark = () => { const m = parse(get(MARK)); return m && m.uid === user.id ? m : { uid: user.id, docs: {}, book: [] }; };
const keep = f => { const m = mark(); f(m); set(MARK, JSON.stringify(m)); };
const must = r => { if (r.error) throw r.error; return r.data; };
const table = () => sb.from('saves');
/* writes a row only if the account still holds what this device last saw (version r); false: another device was first */
async function put(id, r, at, data) {
  if (r) return !!must(await table().update({ at, data }).eq('kind', 'doc').eq('id', id).eq('at', r).select('at')).length;
  const a = await table().insert({ user_id: user.id, kind: 'doc', id, at, data });
  if (a.error && a.error.code === '23505') return false;
  must(a); return true;
}
const read = async id => (must(await table().select('at,data').eq('kind', 'doc').eq('id', id).limit(1)))[0];
const inMenu = () => !$('scrMenu').hidden || !$('scrAccount').hidden;

let hint = '', running = null, again = false, fullNext = false, timer = 0;
/* all: also look which battles of other devices are in the Book */
function sync(all = false) {
  if (!user) return Promise.resolve();
  fullNext = fullNext || all;
  if (running) { again = true; return running; }
  clearTimeout(timer); timer = 0;
  return running = (async () => {
    tell('busy');
    try {
      await client();
      let n = 0; hint = '';
      do { again = false; const f = fullNext; fullNext = false; await once(f); } while (again && ++n < 4 && user);
      if (user) tell('synced', hint);
    } catch (e) { if (user) { fullNext = true; tell('away', /full/.test(e && e.message) ? 'Your account is full.' : ''); } }
  })().finally(() => { running = null; });
}
const soon = (ms = 15000) => { if (user && !timer) timer = setTimeout(() => { timer = 0; sync(); }, ms); };

async function once(all) {
  const old = parse(get(MARK));
  if (old && old.uid !== user.id) leaveOther(old);
  const r = Object.fromEntries(must(await table().select('id,at').eq('kind', 'doc')).map(x => [x.id, x.at]));
  await syncBook(r.cleared || 0, all);
  for (const id in DOCS) await syncDoc(id, r[id] || 0);
  await syncBattle(r.battle || 0);
}
/* another player signs in on this device: what is safe in the account of the first player does not go along */
function leaveOther(m) {
  const b = WTSAVE.stored(), ids = new Set(m.book);
  if (b && m.docs.battle && m.docs.battle.l === b.at && inMenu()) WTSAVE.take(null);
  WTREC.keepOnly(x => !ids.has(x.id));
  for (const id in DOCS) { const D = DOCS[id], safe = (m.docs[id] || {}).has; if (D.without && safe) { const rest = D.without(parse(get(D.key)), safe); set(D.key, rest.length ? JSON.stringify(rest) : null); } }
  set(MARK, JSON.stringify({ uid: user.id, docs: {}, book: [] }));
}
async function syncDoc(id, r) {
  const D = DOCS[id], raw = get(D.key), l = raw ? sum(raw) : '', b = mark().docs[id] || { l: '', r: 0 }, here = l !== b.l, there = r !== b.r;
  /* has: which parts of it are safe in the account, for leaveOther */
  const is = (now, at) => keep(m => { m.docs[id] = { l: now ? sum(now) : '', r: at }; if (D.marks) m.docs[id].has = D.marks(parse(now)); }), same = at => is(get(D.key), at);
  if (there && r) {
    if (D.join) {
      const o = await read(id); if (!o) return;
      const all = D.join(o.data, parse(raw)), txt = JSON.stringify(all); if (!set(D.key, txt)) return;
      if (D.apply && txt !== raw) D.apply(all);
      if (txt === JSON.stringify(o.data)) return same(o.at);
      r = o.at;
    } else if (!here || !b.r) {   // on a device that is new to this account, the account goes first
      if (!inMenu()) return;      // not while the player is working on it
      const o = await read(id); if (!o || !o.data) return;
      if (!set(D.key, JSON.stringify(o.data))) return;
      if (D.apply) D.apply(o.data);
      return same(o.at);
    }
  } else if (!here && !there) return;
  const now = get(D.key); if (!now) return;
  const at = Math.max(Date.now(), r + 1);
  if (await put(id, r, at, parse(now))) is(now, at); else again = true;
}
async function syncBattle(r) {
  const S = WTSAVE.stored(); if (S && !WTSAVE.fits(S)) return;   // from a version of the game that no longer fits: leave it alone
  const l = S ? S.at : 0, b = mark().docs.battle || { l: 0, r: 0 }, here = l !== b.l, there = r !== b.r;
  const same = (l, r) => keep(m => { m.docs.battle = { l, r }; });
  const send = async () => { const at = Math.max(l, Date.now(), r + 1); if (await put('battle', r, at, S)) same(l, at); else again = true; };
  if (!there) { if (here) await send(); return; }
  const o = r ? await read('battle') : null, R = o && o.data;
  if (o) r = o.at; else if (r || !S) return same(l, 0); else return send();
  if (!R) {   // finished or given up on the other device
    if (here && S) return send();
    if (S && !inMenu()) return;
    if (S) WTSAVE.take(null);
    return same(0, r);
  }
  if (!WTSAVE.fits(R)) { hint = 'The battle in your account was fought with a newer version of War Table.'; return; }
  if (S && S.at === R.at && S.g.gid === R.g.gid) return same(l, r);
  const playing = WTSAVE.playing;
  if (WTSAVE.online || !playing && !inMenu()) return;   // not now: the next visit to the menu comes back to it
  if (S && here || playing) { const c = await choose(S, R); if (!user) return; if (c === 'here') { again = true; return same(0, r); } }   // same(0, r): this device has changed, the account has not, so the next round sends it
  if (WTSAVE.take(R)) same(R.at, r); else hint = 'The saved battle does not fit in this browser.';
}
async function syncBook(cleared, all) {
  const m = mark(), mine = m.cleared || 0;
  if (mine > cleared) { if (!await put('cleared', cleared, mine, null)) { again = true; return; } must(await table().delete().eq('kind', 'battle').lte('at', mine)); }
  const gone = Math.max(mine, cleared);
  if (gone > mine) { WTREC.keepOnly(b => b.at > gone); keep(m => { m.cleared = gone; }); all = true; }
  let known = new Set(m.book);
  if (all) {
    known = new Set(must(await table().select('id').eq('kind', 'battle').gt('at', gone).order('at', { ascending: false }).limit(1000)).map(x => x.id));
    const have = new Set(WTREC.all().map(b => b.id)), miss = [...known].filter(id => !have.has(id));
    for (let i = 0; i < miss.length; i += 50) WTREC.merge(must(await table().select('data').eq('kind', 'battle').in('id', miss.slice(i, i + 50))).map(x => x.data));
  }
  const up = WTREC.all().filter(b => !known.has(b.id));
  for (let i = 0; i < up.length; i += 100) {
    must(await table().upsert(up.slice(i, i + 100).map(b => ({ user_id: user.id, kind: 'battle', id: String(b.id), at: b.at || 1, data: b })), { onConflict: 'user_id,kind,id', ignoreDuplicates: true }));
    up.slice(i, i + 100).forEach(b => known.add(b.id));
  }
  if (all || up.length) keep(m => { m.book = [...known]; });
}
/* two different battles: the player says which one goes on */
function choose(S, R) {
  const when = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const txt = b => b ? `<b>${esc(b.g.sides.good.naam)}</b> against <b>${esc(b.g.sides.evil.naam)}</b><br>${b.g.turn ? 'Turn ' + (+b.g.turn || 0) : 'Deployment'} · ${esc(when(b.at))}` : 'The battle on this screen';
  const d = $('accAsk'); d.hidden = false;
  d.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="Two saved battles"><h3>Which battle goes on?</h3><p>This device and your account hold different battles. One can be kept; the other is then gone.</p>
    <div class="accbattles"><div><h4>On this device</h4><p>${txt(S)}</p><button class="seal" data-acc="here">Keep this one</button></div>
    <div><h4>In your account</h4><p>${txt(R)}</p><button class="seal" data-acc="there">Keep this one</button></div></div></div>`;
  return new Promise(ok => d.querySelectorAll('[data-acc]').forEach(b => b.onclick = () => { d.hidden = true; d.innerHTML = ''; ok(b.dataset.acc); }));
}

/* ---------- the screen ---------- */
const G_LOGO = '<svg class="brandlogo" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" stroke="none" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.5 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" stroke="none" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" stroke="none" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6z"/><path fill="#34A853" stroke="none" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
const D_LOGO = '<svg class="brandlogo" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" stroke="none" d="M20.3 4.4A19.8 19.8 0 0 0 15.4 2.9l-.6 1.3a18.3 18.3 0 0 0-5.5 0L8.6 2.9A19.7 19.7 0 0 0 3.7 4.4C.5 9-.3 13.6.1 18.1a19.9 19.9 0 0 0 6 3l1.3-2a13 13 0 0 1-1.9-.9l.4-.3a14.2 14.2 0 0 0 12.2 0l.4.3a12.3 12.3 0 0 1-1.9.9l1.2 2a19.8 19.8 0 0 0 6-3c.5-5.2-.8-9.7-3.5-13.7zM8 15.3c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4z"/></svg>';
const nameOf = u => { const m = u.user_metadata || {}; return m.full_name || m.name || m.user_name || 'Player'; };
function draw() {
  const btn = $('mAccount'); btn.hidden = !available; btn.classList.toggle('in', !!user); $('mAccountTxt').textContent = user ? 'Account: signed in' : 'Account';
  if ($('scrAccount').hidden || !available) return;
  const line = note ? `<p class="accnote" role="status">${esc(note)}</p>` : '', wait = state === 'busy' ? 'disabled' : '';
  const box = $('accBody'), has = w => !!ways && ways.includes(w);
  if (!user) {
    box.innerHTML = `<p class="lead">Sign in, and your battles follow you to every device.</p>${line}
      <div class="accin">${ways ? '' : '<p class="muted">One moment…</p>'}${has('google') ? `<button id="accGoogle" class="google" ${wait}>${G_LOGO}Sign in with Google</button>` : ''}${has('discord') ? `<button id="accDiscord" class="discord" ${wait}>${D_LOGO}Sign in with Discord</button>` : ''}${ways && !ways.length ? '<p class="accnote" role="status">Signing in does not work right now. The game itself works as always; try again later.</p>' : ''}</div>
      <h3>What is kept with your account</h3><ul><li>The battle you are in, so that you can go on with it elsewhere</li><li>Your Book of Battles</li><li>The armies you have saved</li><li>Your army setup, your finished lessons and what the NPC has learned</li></ul>
      <p>An account is not needed. Without one everything works the same, and is kept in this browser only.</p>${privacy()}`;
    if (has('google')) $('accGoogle').onclick = () => signIn('google'); if (has('discord')) $('accDiscord').onclick = () => signIn('discord');
    return;
  }
  const say = state === 'synced' ? 'Everything is kept with your account.' : state === 'busy' ? 'Keeping your account up to date…' : 'Your account cannot be reached right now. You can play on: everything is kept on this device and goes along later.';
  const by = (user.app_metadata || {}).provider;
  box.innerHTML = `<p class="lead">Signed in as <b>${esc(nameOf(user))}</b>${by ? ` <small class="muted">with ${esc(by[0].toUpperCase() + by.slice(1))}</small>` : ''}</p><p id="accState" class="accstate ${state}" role="status">${say}</p>${line}
    <div class="btnrow"><button id="accSync" class="seal" ${wait}>Bring up to date</button><button id="accOut" ${wait}>Sign out</button></div>${privacy()}
    <div class="btnrow"><button id="accDelete" class="ghost" ${wait}>Delete my account</button></div>`;
  $('accSync').onclick = () => sync(true); $('accOut').onclick = signOut;
  let armed = 0; $('accDelete').onclick = e => { if (!armed) { armed = 1; e.target.textContent = 'Sure? Click again: this cannot be undone'; return; } removeAccount(); };
}
const privacy = () => '<h3>Your privacy</h3><p>War Table keeps the name, picture address and e-mail address that Google or Discord gives when you sign in, and what is listed above. They are used for nothing else, and other players do not see them. <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>';

window.WTACC = { available, get user() { return user; }, get state() { return state; }, sync, soon, finish, draw,
  cleared() { if (user) { keep(m => { m.cleared = Date.now(); m.book = []; }); sync(); } } };

(async () => {
  draw(); if (!available) return;
  $('mAccount').onclick = () => { if (!user) { ways = null; askWays().then(draw, draw); } showScreen('scrAccount'); draw(); };
  const here = location.href, q = new URL(here).searchParams;
  if (get(GOING) && (q.has('code') || q.has('error') || /[#&]error=/.test(location.hash))) { history.replaceState(null, '', location.pathname); await finish(here); }
  else if (get(AUTH)) {
    try {
      await client();
      const { data, error } = await sb.auth.getSession();
      user = data.session && data.session.user || (error && get(AUTH) ? (parse(get(AUTH)) || {}).user : null) || null;   // the service is away: still the same player
    } catch (e) { user = (parse(get(AUTH)) || {}).user || null; }
    if (user) await sync(true); else draw();
  }
  window.addEventListener('wt-record', () => { if (!running) soon(1000); });
  document.addEventListener('visibilitychange', () => { if (!user) return; document.hidden ? timer && sync() : sync(true); });
  window.addEventListener('online', () => sync(true));
})();
}
