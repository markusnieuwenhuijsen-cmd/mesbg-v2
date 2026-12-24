/* War Table – online play: lobby, connection and messages between the two screens.
   The screen that creates the game runs the rules and the dice; the other screen
   shows the same table and sends its clicks. PeerJS only introduces the two browsers,
   after that they talk to each other directly. */
{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const B = () => window.WTB;
const SIDE_NAME = { good: 'Good', evil: 'Evil' };
const other = s => s === 'good' ? 'evil' : 'good';
const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PREFIX = 'wartable-v1-';
const newCode = () => Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');

const S = {
  state: 'choose',     // choose · hosting · joining · lobby · playing · error
  role: null, code: '', side: null, lobby: null,
  peer: null, conn: null, bc: null,
  ready: false, oppReady: false, oppList: null, myArmy: null, oppArmy: null,
  error: '', lost: false, miss: 0
};
// the screen that runs the game checks now and then that the other screen shows the same table
setInterval(() => { if (S.role === 'host' && S.state === 'playing' && window.WTGAME && WTGAME.running && linked()) send({ t: 'ping', sig: WTGAME.sig() }); }, 2500);

/* ---------- transport ---------- */
let peerLoad = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!peerLoad) peerLoad = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';
    s.onload = res; s.onerror = () => { peerLoad = null; rej(new Error('The connection library could not be loaded. Check the internet connection.')); };
    document.head.appendChild(s);
  });
  return peerLoad;
}
const testMode = () => window.WT_TEST_TRANSPORT === 'bc';
const linked = () => !!((S.conn && S.conn.open) || S.bc || (S.mq && S.mq.client.connected));

/* ---------- a relay for lines that cannot be made directly ----------
   When the direct line fails (for example on a public wifi that keeps devices apart), the messages
   go through a public MQTT broker over a secure websocket instead. The broker only sees a hash of the
   code and encrypted messages. The key comes from the code, so only the two players can read them. */
const RELAY_URL = 'wss://broker.hivemq.com:8884/mqtt';
const RELAY_LIB = 'https://cdn.jsdelivr.net/npm/mqtt@5.10.3/dist/mqtt.min.js';
const RELAY_WAIT = 20000;
const RELAY_AFTER = 10000;   // the relay starts this long after the direct line is tried; the direct line may still win
let relayLib = null;
function loadRelay() {
  if (window.mqtt) return Promise.resolve();
  if (!relayLib) relayLib = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = RELAY_LIB; s.onload = res;
    s.onerror = () => { relayLib = null; rej(new Error('The relay library could not be loaded.')); };
    document.head.appendChild(s);
  });
  return relayLib;
}
const enc = s => new TextEncoder().encode(s);
const b64 = u8 => btoa(String.fromCharCode(...u8));
const unb64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
async function relayKeys(code) {
  const base = await crypto.subtle.importKey('raw', enc('wartable-key-v1:' + code), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc('wartable-relay-v1'), iterations: 100000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc('wartable-topic-v1:' + code)));
  return { key, topic: 'wartable/v1/' + Array.from(h.slice(0, 16), x => x.toString(16).padStart(2, '0')).join('') };
}
/* one connection to the broker for this game; the host listens on /h and the guest on /g */
async function openRelay(code, role) {
  await loadRelay();
  const { key, topic } = await relayKeys(code);
  const client = mqtt.connect(RELAY_URL, { clientId: 'wt' + role + Math.random().toString(36).slice(2, 10), clean: true, reconnectPeriod: 3000, connectTimeout: 15000 });
  const out = topic + (role === 'host' ? '/g' : '/h'), inn = topic + (role === 'host' ? '/h' : '/g');
  const R = { client, key, out, role, q: Promise.resolve(), inq: Promise.resolve(), subscribed: null };
  R.subscribed = new Promise((res, rej) => client.on('connect', () => client.subscribe(inn, { qos: 1 }, e => e ? rej(e) : res())));
  R.subscribed.catch(() => { });
  client.on('error', e => console.warn('relay', e));
  client.on('message', (t, payload) => {
    if (t !== inn) return;
    R.inq = R.inq.then(async () => {
      let m; try { m = JSON.parse(await unseal(R, payload)); } catch (e) { return; }
      if (S.mq === R) onData(m);
    });
  });
  return R;
}
async function seal(R, m) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, R.key, enc(JSON.stringify(m))));
  const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
  return b64(all);
}
async function unseal(R, payload) {
  const all = unb64(new TextDecoder().decode(payload));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(0, 12) }, R.key, all.slice(12)));
}
function mqSend(m) {
  const R = S.mq; if (!R) return;
  R.q = R.q.then(async () => { R.client.publish(R.out, await seal(R, m), { qos: 1 }); }).catch(e => console.warn('relay send', e));
}
/* the host opens its listening line as soon as the game has a code */
async function openRelayHost() {
  const code = S.code;
  if (S.mq) { try { S.mq.client.end(true); } catch (e) { } S.mq = null; }
  try {
    const R = await openRelay(code, 'host');
    if (S.code !== code || S.role !== 'host') return R.client.end(true);
    S.mq = R;
  } catch (e) { console.warn('relay', e); }
}
/* the guest's direct line failed: try the same game through the relay, once */
async function relayJoin(code) {
  if (S.relay || S.state !== 'joining' || S.code !== code) return;
  S.relay = true;
  let R;
  try {
    R = await openRelay(code, 'guest');
    S.mq = R;
    await Promise.race([R.subscribed, new Promise((_, rej) => setTimeout(() => rej(new Error('relay timeout')), RELAY_WAIT))]);
  } catch (e) { console.warn('relay', e); if (S.state === 'joining') fail(JOIN_FAILED); return; }
  if (S.mq !== R || S.state !== 'joining') return;
  // the host may not be listening yet, so say hello again every few seconds until the lobby answers
  const again = setInterval(() => { if (S.mq !== R || S.state !== 'joining') return clearInterval(again); send({ t: 'hello', v: 1 }); }, 3000);
  send({ t: 'hello', v: 1 });
  setTimeout(() => { if (S.mq === R && S.state === 'joining') fail(JOIN_FAILED); }, RELAY_WAIT);
}
/* A relay (TURN) for lines that cannot be made directly, e.g. on a public wifi that keeps devices apart.
   Left null until an account exists: fill in { urls, username, credential } from the relay's dashboard. */
const RELAY = null;
const peerOpts = extra => RELAY
  ? Object.assign({ debug: 0, config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, RELAY] } }, extra)
  : Object.assign({ debug: 0 }, extra);
/* WebRTC only promises messages up to about 16 KB, so bigger ones go in pieces */
const PIECE = 6000; let pieceId = 0; const pieces = {};
function send(m) {
  let s; try { s = JSON.stringify(m); } catch (e) { return; }
  if (s.length <= PIECE) return rawSend(m);
  const id = S.role + (++pieceId), n = Math.ceil(s.length / PIECE);
  for (let i = 0; i < n; i++) rawSend({ t: 'piece', id, i, n, d: s.slice(i * PIECE, (i + 1) * PIECE) });
}
function takePiece(m) {
  const p = pieces[m.id] || (pieces[m.id] = { n: m.n, got: 0, d: [], t: Date.now() });
  if (p.d[m.i] == null) { p.d[m.i] = m.d; p.got++; }
  for (const k in pieces) if (Date.now() - pieces[k].t > 30000) delete pieces[k];
  if (p.got < p.n) return null;
  delete pieces[m.id];
  try { return JSON.parse(p.d.join('')); } catch (e) { return null; }
}
function rawSend(m) {
  try {
    if (S.bc) { const j = JSON.stringify(m); if (window.WT_TEST_MAXMSG && j.length > window.WT_TEST_MAXMSG) return; S.bc.postMessage({ from: S.role, m: JSON.parse(j) }); }
    else if (S.conn && S.conn.open) S.conn.send(m);
    else if (S.mq) mqSend(m);
  } catch (e) { console.warn('send failed', e); }
}
function closeAll() {
  const { conn, peer, bc, mq } = S;
  S.conn = S.peer = S.bc = S.mq = null;   // first, so that closing the old line is not taken for a lost connection
  try { conn && conn.close(); } catch (e) { }
  try { peer && peer.destroy(); } catch (e) { }
  try { bc && bc.close(); } catch (e) { }
  try { mq && mq.client.end(true); } catch (e) { }
}
function attachConn(c) {
  S.conn = c;
  c.on('data', onData);
  c.on('close', () => { if (S.conn === c) onClose(); });
  // PeerJS reports a set-up that fails before the line opens (e.g. the network blocks a direct
  // connection) only as an error, without a close. Without this the guest waits forever.
  c.on('error', e => {
    console.warn('connection', e);
    if (S.conn === c && !c.open && S.role === 'guest' && S.state === 'joining') relayJoin(S.code);
  });
}
const JOIN_FAILED = 'Could not set up a connection to the game. Check the code, make sure your opponent is online, and try again.';

/* ---------- host ---------- */
async function host() {
  const lobby = { limit: +$('onPts').value, scenario: $('onScen').value, map: $('onMap').value, hostSide: $('onSide').value };
  if (B()) { B().R.map = lobby.map; B().save(); }
  S.role = 'host'; S.side = lobby.hostSide; S.lobby = lobby; S.ready = S.oppReady = false; S.myArmy = S.oppArmy = null; S.lost = false;
  S.code = newCode(); S.state = 'hosting'; draw();
  openHost();
}
/* open the game under its code; `again` keeps the code of a battle that goes on after a refresh */
async function openHost(again) {
  if (testMode()) { openBC(); return; }
  const giveUp = msg => again ? retryHost() : fail(msg);
  const retryHost = () => { closeAll(); setTimeout(() => { if (S.role === 'host' && S.state === 'playing' && !S.peer) openHost(true); }, 5000); };
  try { await loadPeer(); } catch (e) { return giveUp(e.message); }
  const start = () => {
    S.peer = new Peer(PREFIX + S.code, peerOpts());
    S.peer.on('open', () => draw());
    S.peer.on('connection', c => {
      const key = c.metadata && c.metadata.key, back = key && key === S.guestKey;
      if (S.conn && S.conn.open && S.conn !== c && !back) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); }); return; }
      const old = S.conn; S.guestKey = key || null; attachConn(c); if (old && old !== c) try { old.close(); } catch (e) { }
    });
    S.peer.on('disconnected', () => { try { S.peer.reconnect(); } catch (e) { } });
    S.peer.on('error', e => {
      if (e.type === 'unavailable-id' && again) return retryHost();   // the service still holds the code for the page before the refresh
      if (e.type === 'unavailable-id') { S.peer.destroy(); S.code = newCode(); draw(); return start(); }
      if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') return giveUp('The connection service cannot be reached right now. Try again in a moment.');
      console.warn('peer', e);
    });
  };
  start();
  if (!testMode()) openRelayHost();
}
/* ---------- guest ---------- */
async function join(code) {
  code = (code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { S.error = 'A game code has 5 letters or digits.'; return draw(); }
  closeAll();
  S.role = 'guest'; S.code = code; S.left = false; S.state = 'joining'; S.relay = false;
  const kept = seat(); S.key = kept && kept.code === code ? kept.key : newCode() + newCode();   // shows the host that it is the same player who comes back
  S.error = ''; S.lost = !!S.again; draw();
  if (testMode()) { openBC(); send({ t: 'hello', v: 1 }); return; }
  try { await loadPeer(); } catch (e) { return fail(e.message); }
  S.peer = new Peer(peerOpts());
  S.peer.on('open', () => {
    const c = S.peer.connect(PREFIX + code, { reliable: true, serialization: 'json', metadata: { key: S.key } });
    attachConn(c);
    c.on('open', () => send({ t: 'hello', v: 1 }));
    setTimeout(() => { if (S.conn === c && !c.open && S.role === 'guest' && S.state === 'joining') relayJoin(code); }, RELAY_AFTER);
  });
  S.peer.on('error', e => {
    if (e.type === 'peer-unavailable') return fail(`No open game with the code ${code}. Check the code, or ask your opponent to create the game again.`);
    if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error') return fail('The connection service cannot be reached right now. Try again in a moment.');
    console.warn('peer', e);
  });
}
function openBC() {
  S.bc = new BroadcastChannel(PREFIX + S.code);
  S.bc.onmessage = e => { if (e.data && e.data.from !== S.role) onData(e.data.m); };
}
function fail(msg) {
  closeAll();
  if (S.again) { S.state = 'playing'; S.lost = true; netBar(); return againSoon(); }   // the table stays; try once more in a moment
  S.state = 'error'; S.error = msg; draw();
}
/* the guest's line dropped: ask for the game again by itself, for two minutes */
let againT = 0;
function againSoon() {
  clearTimeout(againT);
  if (Date.now() > S.again) { S.again = 0; return netBar(); }
  againT = setTimeout(() => { if (S.role !== 'guest' || !S.lost) return; join(S.code); againT = setTimeout(againSoon, 12000); }, 3000);
}
/* the guest's place in a game, kept in this browser so that a refresh does not lose it */
const SEAT = 'wartable-seat';
function keepSeat() { try { localStorage.setItem(SEAT, JSON.stringify({ code: S.code, key: S.key, at: Date.now() })); sessionStorage.setItem('wartable-tab', 'seat'); } catch (e) { } }
function dropSeat() { try { localStorage.removeItem(SEAT); } catch (e) { } }
function seat() { try { const s = JSON.parse(localStorage.getItem(SEAT)); return s && /^[A-Z0-9]{5}$/.test(s.code) && Date.now() - s.at < 864e5 ? s : null; } catch (e) { return null; } }

/* ---------- messages ---------- */
function lobbyMsg() { return { t: 'lobby', limit: S.lobby.limit, scenario: S.lobby.scenario, map: S.lobby.map, hostSide: S.lobby.hostSide, hostReady: S.ready }; }
function onData(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'piece') { const whole = takePiece(m); if (whole) onData(whole); return; }
  if (m.t === 'ping') { if (S.role === 'guest' && window.WTGAME && S.state === 'playing') { if (m.sig !== WTGAME.sig()) { if (++S.miss >= 2) { S.miss = 0; send({ t: 'resync' }); } } else S.miss = 0; } return; }
  if (S.role === 'host') {
    if (m.t === 'hello') {
      S.lost = false; netBar();
      if (window.WTGAME && WTGAME.running && S.state === 'playing') { send({ t: 'start', side: other(S.side), snap: WTGAME.snap(), lobby: S.lobby }); setTimeout(() => WTGAME.resync(), 60); return; }
      S.oppReady = false; S.oppArmy = null; S.state = 'lobby'; send(lobbyMsg()); draw(); refreshBuild(); return;
    }
    if (m.t === 'army') { S.oppArmy = m.army; S.oppReady = true; refreshBuild(); return maybeStart(); }
    if (m.t === 'unready') { S.oppArmy = null; S.oppReady = false; return refreshBuild(); }
    if (m.t === 'bye') return onClose();
    if (window.WTGAME) WTGAME.hostMsg(m);
    return;
  }
  // guest
  if (m.t === 'full') return fail('This game already has two players.');
  if (m.t === 'lobby') {
    S.lobby = { limit: m.limit, scenario: m.scenario, map: m.map, hostSide: m.hostSide }; S.side = other(m.hostSide); S.oppReady = !!m.hostReady;
    if (S.state === 'joining' || S.state === 'error') { S.state = 'lobby'; S.ready = false; }
    draw(); refreshBuild(); return;
  }
  if (m.t === 'ready') { S.oppReady = !!m.ready; return refreshBuild(); }
  if (m.t === 'start') {
    S.lobby = m.lobby || S.lobby; S.side = m.side; S.state = 'playing'; S.lost = false; S.again = 0; clearTimeout(againT); netBar(); keepSeat();
    B().show(null);
    WTGAME.guestStart({ role: 'guest', side: S.side, send }, m.snap);
    return;
  }
  if (m.t === 'bye') { if (m.left) { S.left = true; dropSeat(); } return onClose(); }
  if (window.WTGAME) WTGAME.guestMsg(m);
}
function onClose() {
  S.conn = null;
  if (S.state === 'playing') { S.lost = true; if (S.role === 'guest' && !S.left) { S.again = Date.now() + 120000; againSoon(); } netBar(); return; }
  if (S.role === 'host' && (S.state === 'lobby')) { S.state = 'hosting'; S.oppReady = false; S.oppArmy = null; draw(); refreshBuild(); if (!$('scrBuild').hidden) B().show('scrOnline'); return; }
  if (S.role === 'guest' && S.state !== 'error') fail('The connection to the other screen was lost.');
}
function maybeStart() {
  if (S.role !== 'host' || !S.ready || !S.oppReady || !S.myArmy || !S.oppArmy) return;
  const sides = {}, lists = {};
  sides[S.side] = S.myArmy.warbands; lists[S.side] = S.myArmy.key;
  sides[other(S.side)] = S.oppArmy.warbands; lists[other(S.side)] = S.oppArmy.key;
  const roster = { limit: S.lobby.limit, scenario: S.lobby.scenario, map: S.lobby.map, ctrl: { good: 'human', evil: 'human' }, sides: {} };
  for (const s of ['good', 'evil']) roster.sides[s] = { key: lists[s], warbands: sides[s], gen: s === S.side ? S.myArmy.gen : S.oppArmy.gen };
  S.state = 'playing'; S.ready = S.oppReady = false;
  B().show(null);
  const snap = WTGAME.hostStart(roster, { role: 'host', side: S.side, send });
  send({ t: 'start', side: other(S.side), snap, lobby: S.lobby });
}

/* ---------- the army page in online mode ---------- */
function toggleReady() {
  const b = B(), R = b.R;
  if (S.ready) { S.ready = false; S.myArmy = null; S.role === 'host' ? send({ t: 'ready', ready: false }) : send({ t: 'unready' }); return refreshBuild(); }
  const c = b.check(S.side); if (c.err.length) return;
  S.myArmy = { key: R.lists[S.side], warbands: JSON.parse(JSON.stringify(R.sides[S.side])).map(w => ({ hero: w.hero, opts: w.opts, f: w.f.map(f => ({ uid: f.uid, opt: f.opt, n: f.n })) })), gen: c.gen };
  S.ready = true;
  if (S.role === 'host') { send({ t: 'ready', ready: true }); maybeStart(); }
  else send({ t: 'army', army: S.myArmy });
  refreshBuild();
}
function refreshBuild() { if (!$('scrBuild').hidden && B().R.mode === 'online') B().drawBuild(); if (!$('scrOnline').hidden) draw(); }
function otherHTML() {
  const os = other(S.side), key = S.oppArmy ? S.oppArmy.key : null;
  return `<h3 class="${os}">${esc(SIDE_NAME[os])} <small>· your opponent</small></h3>
    <div class="oppwait"><p>${!linked() ? 'Not connected.' : S.oppReady ? `Ready for battle${key && typeof ARMY !== 'undefined' && ARMY[key] ? ' with ' + esc(ARMY[key].naam) : ''}.` : 'Still mustering their army…'}</p>
    <p class="muted">You will see their army on the table, during deployment.</p></div>`;
}
function status() {
  if (!linked()) return 'The connection to your opponent is lost.';
  if (S.ready && S.oppReady) return 'Both armies are ready…';
  if (S.ready) return 'Your army is ready. Waiting for your opponent…';
  return S.oppReady ? 'Your opponent is ready. Press Ready for battle when your army is complete.' : 'Muster your army, then press Ready for battle.';
}

/* ---------- the online page ---------- */
const mapName = k => k === 'random' ? 'a random battlefield' : (window.MAPS && MAPS[k] || MAPS.classic).name;
function scenOptions() { return SCENARIOS.filter(s => s.open).map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join(''); }
function draw() {
  const box = $('onBody'); if (!box) return;
  const R = B() && B().R;
  if (S.state === 'choose' || S.state === 'error') {
    box.innerHTML = `${S.state === 'error' ? `<p class="onerr">${esc(S.error)}</p>` : ''}
    <div class="online">
      <section class="oncard onarmy"><h3>Your army</h3><p class="muted">Pick the army for each side. You can change it again on the build page until you press Ready.</p>
        <div class="settings">${['good', 'evil'].map(side => `<label>${side === 'good' ? 'The Free Peoples' : 'The Shadow'} <select id="onArmy_${side}">${LISTS.filter(l => l.side === side && OPEN_LISTS[l.id]).map(l => { const k = OPEN_LISTS[l.id]; return `<option value="${k}" ${R && R.lists && R.lists[side] === k ? 'selected' : ''}>${esc(ARMY[k].naam)}</option>`; }).join('')}</select></label>`).join('')}</div></section>
      <section class="oncard"><h3>Host a game</h3><p class="muted">You choose the battle and get a code of five letters to give your opponent.</p>
        <div class="settings">
          <label>Points per army <select id="onPts">${[300, 400, 500, 600, 700, 800, 1000].map(n => `<option ${n === (R ? R.limit : 500) ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label>Scenario <select id="onScen">${scenOptions()}</select></label>
          <label>Battlefield <select id="onMap">${B() ? B().mapOptions() : ''}</select></label>
          <label>You lead <select id="onSide"><option value="good">Good</option><option value="evil">Evil</option></select></label>
        </div>
        <button class="seal" id="onHost">Create a game</button></section>
      <section class="oncard"><h3>Join a game</h3><p class="muted">Type the code your opponent gave you.</p>
        <div class="settings"><label>Game code <input id="onCode" class="code" maxlength="5" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCDE" value="${esc(S.joinCode || '')}"></label></div>
        <button class="seal" id="onJoin">Join</button>${S.error && S.state === 'choose' ? `<p class="onerr">${esc(S.error)}</p>` : ''}</section>
    </div>
    <p class="fine">Both screens must be online at the same time. The screen that creates the game rolls all the dice, so both players always see the same table. A free public service (PeerJS) only introduces the two browsers to each other.</p>`;
    if (R && R.map) $('onMap').value = R.map;
    if (R && R.lists) for (const side of ['good', 'evil']) $('onArmy_' + side).onchange = e => { R.lists[side] = e.target.value; R.sides[side] = B().preset(e.target.value); B().save(); };
    $('onHost').onclick = host;
    $('onJoin').onclick = () => join($('onCode').value);
    $('onCode').onkeydown = e => { if (e.key === 'Enter') join(e.target.value); };
    $('onCode').oninput = e => { e.target.value = e.target.value.toUpperCase(); S.joinCode = e.target.value; };
    return;
  }
  if (S.state === 'hosting') {
    const link = location.protocol.startsWith('http') && !/claude/.test(location.hostname) ? `${location.origin}${location.pathname}?join=${S.code}` : '';
    box.innerHTML = `<div class="oncode"><p class="muted">Give your opponent this code</p><p class="bigcode">${S.code.split('').map(c => `<span>${c}</span>`).join('')}</p>
      ${link ? `<p><button id="onCopy">Copy invitation link</button></p>` : ''}
      <p class="waiting">${S.peer && !S.peer.open && !testMode() ? 'Opening the game…' : 'Waiting for your opponent to join…'}</p>
      <p class="muted">${esc(SIDE_NAME[S.lobby.hostSide])} is yours · ${S.lobby.limit} points · ${esc((SCENARIOS.find(s => s.id === S.lobby.scenario) || {}).name || '')} · ${esc(mapName(S.lobby.map))}</p>
      <button id="onCancel">Cancel</button></div>`;
    if (link) $('onCopy').onclick = async e => { try { await navigator.clipboard.writeText(`Join my War Table battle: ${link}`); e.target.textContent = 'Copied'; } catch (err) { prompt('Copy this link', link); } };
    $('onCancel').onclick = () => { closeAll(); S.state = 'choose'; draw(); };
    return;
  }
  if (S.state === 'joining') { box.innerHTML = `<div class="oncode"><p class="waiting">Looking for game ${esc(S.code)}…</p><button id="onCancel">Cancel</button></div>`; $('onCancel').onclick = () => { closeAll(); S.state = 'choose'; draw(); }; return; }
  if (S.state === 'lobby') {
    const sc = (SCENARIOS.find(s => s.id === S.lobby.scenario) || {}).name || '';
    box.innerHTML = `<div class="oncode"><p class="ok">Connected · game ${esc(S.code)}</p>
      <p class="lobbyline">You lead <b class="${S.side}">${SIDE_NAME[S.side]}</b>, your opponent leads <b class="${other(S.side)}">${SIDE_NAME[other(S.side)]}</b> · ${S.lobby.limit} points · ${esc(sc)} · ${esc(mapName(S.lobby.map))}</p>
      <p class="muted">${S.ready ? 'Your army is ready.' : 'Your army is not ready yet.'} ${S.oppReady ? 'Your opponent is ready.' : 'Your opponent is still mustering.'}</p>
      <button class="seal" id="onMuster">Muster your army</button> <button id="onLeave">Leave</button></div>`;
    $('onMuster').onclick = muster;
    $('onLeave').onclick = leave;
    return;
  }
  if (S.state === 'playing') {
    box.innerHTML = `<div class="oncode"><p class="ok">The battle is on · game ${esc(S.code)}</p><button class="seal" id="onBack2">Return to the battle</button> <button id="onLeave">Leave the game</button></div>`;
    $('onBack2').onclick = () => { B().show(null); window.resumeGame(); };
    $('onLeave').onclick = leave;
  }
}
function muster() {
  const b = B(), R = b.R;
  R.mode = 'online'; R.limit = S.lobby.limit; R.scenario = S.lobby.scenario; R.netSide = S.side;
  if (!R.lists[S.side]) R.lists[S.side] = S.side === 'good' ? 'MOTW' : 'WH';
  b.save(); b.show('scrBuild');
}
function leave() {
  send({ t: 'bye', left: 1 }); clearTimeout(againT); S.again = 0; if (S.role === 'guest') dropSeat();
  setTimeout(closeAll, 150);
  if (window.WTGAME && S.state === 'playing') WTGAME.stop();
  S.state = 'choose'; S.ready = S.oppReady = false; S.lost = false; netBar();
  if (B().R.mode === 'online') { B().R.mode = 'hotseat'; B().save(); }
  draw();
}

/* ---------- a strip on the table when the connection drops ---------- */
function netBar() {
  let bar = $('netBar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'netBar'; bar.setAttribute('role', 'status'); $('hud').appendChild(bar); }
  if (!S.lost) { bar.hidden = true; return; }
  bar.hidden = false;
  if (S.role === 'host') bar.innerHTML = `The connection to your opponent dropped. They can rejoin with the code <b>${esc(S.code)}</b>; the table waits.`;
  else if (S.left) bar.innerHTML = 'Your opponent has left the game.';
  else if (S.again) bar.innerHTML = 'The connection to the other screen dropped. Trying to get it back…';
  else { bar.innerHTML = `The connection to the other screen dropped. <button id="netRejoin">Rejoin</button>`; $('netRejoin').onclick = () => { S.again = Date.now() + 120000; netBar(); join(S.code); }; }
}

/* ---------- interface for the menu and the army page ---------- */
window.WTNET = {
  get side() { return S.side; }, get ready() { return S.ready; }, get oppReady() { return S.oppReady; },
  get active() { return S.state === 'lobby' || S.state === 'playing'; },
  status, otherHTML, toggleReady, draw,
  /* a refresh: the host opens the same code again and the battle goes on, the guest asks for it with the code */
  keep: () => ({ code: S.code, side: S.side, lobby: S.lobby }),
  rehost(n) { closeAll(); Object.assign(S, { role: 'host', code: n.code, side: n.side, lobby: n.lobby, state: 'playing', ready: false, oppReady: false, error: '', lost: true }); netBar(); openHost(true); return { role: 'host', side: S.side, send }; },
  seat, rejoin() { const s = seat(); if (s) join(s.code); }, over: dropSeat,
  open() { if (S.state === 'error') S.state = 'choose'; draw(); }
};
addEventListener('beforeunload', () => { if (linked()) send({ t: 'bye' }); });
const q = new URLSearchParams(location.search).get('join');
if (q) { S.joinCode = q.toUpperCase().slice(0, 5); setTimeout(() => { if (B()) { B().show('scrOnline'); } }, 0); }
if (window.refreshResume) refreshResume();
}
