/* War Table – rules engine, part 15 of 16: starting, saving and resuming a battle, and the full log. The parts share their names and load in this order (index.html). */
/* ================= Start and resume ================= */
/* loads the sculpted models for the units of this battle; figures already on the table are rebuilt when they arrive */
function loadFigures() {
  if (!window.FigModel) return;
  const gid0 = G.gid;
  FigModel.load(G.models.map(m => m.uid).concat(['good', 'evil'].some(s => G.sides[s].key === 'TT') ? 'campfire' : [])).then(() => { if (!G || G.gid !== gid0) return; objSig = null; G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); });
}
/* A battle that is left for good while it waits for the player (a question, a Duel, a click on the table) never gets its answer: the step that waits
   is dropped, or the next battle would think that it is still going on. */
function dropWaiting() {
  if (pending || G && (G.duel || G.backPick || G.placeW || G.vinePick || G.compel && G.compel.done)) { busy = false; aiBusy = false; pending = null; }
  dropPeek();
}
window.startGame = (roster, opts = {}) => {
  if (opts.lesson && live()) saveBattle();   // a lesson never costs the player his battle: Continue brings it back
  dropWaiting();
  FAST = !!opts.fast; NET = opts.net || null; logHist = []; rollHist = []; actor = null; rsel = null; rgroup.clear(); netOverShown = false;
  if (!opts.training && !opts.lesson) dropSave();
  spotCache.clear(); gridCache = gridBase = null;   // model numbers and G.ver start again: nothing remembered from the last battle may be used
  buildArmies(roster); sel = null; undo = []; pending = null; G.training = !!opts.training; if (opts.lesson) G.lesson = opts.lesson; G.onOver = opts.onOver || null;
  G.gid = Date.now().toString(36) + Math.random().toString(36).slice(2, 7); G.started = Date.now(); G.rng = Math.floor(Math.random() * 2 ** 32) | 0;
  if (window.WTUSE && !G.training && !G.lesson && !(isAI('good') && isAI('evil'))) {
    const mode = NET ? 'online' : (isAI('good') || isAI('evil')) ? 'npc' : 'hotseat';
    WTUSE.start(mode, G.scen, ['good', 'evil'].filter(s => !isAI(s)).map(s => G.sides[s].key));
  }
  buildFigures(); $('hud').hidden = false;
  loadFigures();   // after the battle has started: nobody waits for a download
  log(`${G.sides.good.naam} against ${G.sides.evil.naam} – ${SCENARIOS.find(s => s.id === roster.scenario).name} on ${MAP.name}, ${roster.limit} points.`);
  if (night()) log('The battle is fought at night: models see 12″ far, and shots gain +1 To Wound against models in the dark.');
  if (G.training) tray('Deployment', [{ label: 'The NPC trains against itself', side: 'n', dice: [] }]);
  homeCam(humanSide() || 'good');
  if (window.AI) AI.beginGame(G.ctrl, !!opts.training);
  refresh();
  if (G.lesson) return;   // js/tutorial.js sets the table for the lesson itself
  const sar = alive('evil').find(m => flag(m, 'deceit')), foes = alive('good').filter(isHero);
  if (sar && foes.length) {
    const setD = id => { G.sides.evil.deceit = id; log(`Saruman whispers lies about ${nm(G.models[id])}.`, 'evil'); refresh(); };
    if (isAI('evil')) setD(window.AI ? AI.deceit(foes) : foes[0].id);
    else { const g0 = G; ask(`<h3>Saruman’s Deceit</h3><p>Choose one enemy Hero. He suffers -1 on Resist dice against Saruman’s powers.</p><div class="choice">${foes.map(f => `<button data-v="${f.id}">${esc(nm(f))}</button>`).join('')}</div>`, 'evil').then(r => { setD(+r.v); if (G === g0) depStart(); }); return; }
  }
  depStart();
};
window.stopGame = () => { if (G) { G.onOver = null; G.phase = 'over'; } FAST = false; };
/* Hero portraits for the army builder: the model as it stands on the table, drawn once on a small
   canvas of its own and kept as a picture. */
const portraits = new Map();
let pRenderer = null, pScene = null, pCam = null;
window.WT_PORTRAIT = (side, uid, optIds = []) => {
  const key = side + '|' + uid + '|' + optIds.join(','), done = portraits.get(key);
  if (done) return done;
  // the sculpted model of this unit is still loading: draw the old figure now, and the new one when it has arrived
  const tb = window.FigFiles && FigFiles.table()[UNITS[uid].warBeast], car = optIds.map(id => (UNITS[uid].opts || []).find(o => o.id === id)).find(o => o && o.chariot),
    pu = tb && tb.ridden ? UNITS[uid].warBeast : car ? car.chariot : uid;   // a Troll Brute's entry shows the beast with its rider, and a Hero on a Chariot is one model with it
  const pend = !!(window.FigModel && FigModel.pending(pu));
  if (pend) FigModel.load([pu]).then(() => { portraits.delete(key); const img = document.querySelector('img.portrait[data-portrait="' + key + '"]'); if (img) img.src = WT_PORTRAIT(side, uid, optIds); });
  if (!pRenderer) {
    pRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    pRenderer.setSize(160, 160); pRenderer.outputEncoding = THREE.sRGBEncoding; pRenderer.toneMapping = THREE.ACESFilmicToneMapping; pRenderer.toneMappingExposure = 1.15;
    pScene = new THREE.Scene();
    pScene.add(new THREE.HemisphereLight(0xeae4d2, 0x2a2622, .7));
    const key = new THREE.DirectionalLight(0xffe2b5, 1.9); key.position.set(-3, 5, 6); pScene.add(key);
    const rimL = new THREE.DirectionalLight(0xe2c37f, 1.3); rimL.position.set(4, 3, -5); pScene.add(rimL);
    pCam = new THREE.PerspectiveCamera(30, 1, .05, 100);
  }
  // makeModel works on G.models; give it an empty game of its own so the real one is untouched
  const real = G, u = UNITS[uid];
  G = { models: [], fx: {} };
  let m;
  try { m = pu !== uid && !car ? makeModel(side, pu, 0, [], { ridden: 1 }) : makeModel(side, uid, 0, optIds.map(id => u.opts.find(o => o.id === id)).filter(Boolean)); } finally { G = real; }
  const fig = buildFigure(m); fig.rotation.y = .35; pScene.add(fig);
  const box = new THREE.Box3().setFromObject(fig), h = box.max.y - box.min.y;
  const big = h > 2.2 || m.mount, r = big ? h * .42 : h * .3, cy = box.max.y - (big ? h * .4 : h * .26);
  const dist = r / Math.tan(15 * Math.PI / 180);
  pCam.position.set(0, cy + r * .25, dist); pCam.lookAt(0, cy, 0);
  pRenderer.render(pScene, pCam);
  const url = pRenderer.domElement.toDataURL('image/png');
  pScene.remove(fig);
  if (!pend) portraits.set(key, url);
  return url;
};
window.resumeGame = () => {
  if (!live() && !restoreBattle()) return; $('hud').hidden = false;
  if (pending || G.duel) $('modal').hidden = false;   // the question that was open when the player went to the menu
  if (isGuest()) WTGAME.resync();
  refresh(); if (G.phase === 'over') showOver(); if (G.phase === 'deploy' && G.dep && $('modal').hidden) { G.dep.asking = 0; depContinue(); }
};
window.claude?.hot?.snapshot?.(() => (G && !busy && !G.duel && !G.training && !NET ? { G } : { G: null }));
const boot = d => { if (d && d.G && d.G.models && d.G.v === 3) { takeBattle(d.G); setTimeout(() => window.refreshResume && window.refreshResume(), 0); } };
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});


/* ================= Keeping the battle: it is saved in this browser and survives a refresh ================= */
const SAVE = 'wartable-battle';
const live = () => !!G && G.phase !== 'over' && !G.training && !G.lesson && !G.left;
/* A battle can only be picked up between two actions. Everything the game waits for in the middle of one is
   a dialog, a pause, a moving figure or a click on the table, so without any of those it is a safe moment. */
const quiet = () => live() && ['deploy', 'move', 'shoot', 'fight'].includes(G.phase) && !busy && !aiBusy && !pending && !G.backPick && !asleep && !tweens.length && !G.duel && !G.compel && !G.lightning && !(G.placeW && !G.placeW.arrive) && !G.vinePick && !(G.phase === 'deploy' && G.dep && G.dep.asking);
let saveDue = false, saveT = 0;
function saveSoon() { if (!live() || isGuest()) return; saveDue = true; if (!saveT) saveT = setTimeout(saveTry, 60); }
function saveTry() { saveT = 0; if (saveDue && live() && !saveBattle()) saveT = setTimeout(saveTry, 200); }
function saveBattle() {
  if (!quiet() || isGuest()) return false;
  saveDue = false;
  const rec = { at: Date.now(), g: G, log: logHist, rolls: rollHist, ai: window.AI && AI.keep ? AI.keep() : null, net: isHost() && window.WTNET ? WTNET.keep() : null };
  const put = o => { try { localStorage.setItem(SAVE, JSON.stringify(o, (k, v) => k === 'onOver' || k === 'pick' ? undefined : v)); return true; } catch (e) { return false; } };
  // a full browser store: keep the battle without the long list of rolls
  if (!put(rec)) put(Object.assign(rec, { rolls: [], log: [] }));
  if (window.WTACC) WTACC.soon();
  try { sessionStorage.setItem('wartable-tab', 'battle'); } catch (e) { }
  return true;
}
function dropSave() { saveDue = false; try { localStorage.removeItem(SAVE); } catch (e) { } if (window.WTACC) WTACC.soon(); }
const rawSave = () => { try { return JSON.parse(localStorage.getItem(SAVE)); } catch (e) { return null; } };
function readSave() { const r = rawSave(); return fitsSave(r) ? r : null; }
/* a battle from a version of the game that no longer fits is left alone */
const fitsSave = r => !(!r || !r.g || r.g.v !== 3 || !Array.isArray(r.g.models) || !r.g.models.every(m => UNITS[m.uid]) || !['good', 'evil'].every(s => r.g.sides[s] && ARMY[r.g.sides[s].key]));
function takeBattle(g, r = {}) {
  dropWaiting(); FAST = false; NET = null; actor = null; sel = null; rsel = null; undo = []; group.clear(); rgroup.clear(); focusF = null; markHover = null; busy = false; pending = null; netOverShown = false;
  spotCache.clear(); holdCache = null; objSig = '';
  G = g; G.duel = null; G.pick = null; G.compel = null; G.lightning = null; G.onOver = null; if (G.rng == null) G.rng = Math.floor(Math.random() * 2 ** 32) | 0;
  setMap(G.map);
  logHist = r.log && r.log.length ? r.log : G.log.slice().reverse(); rollHist = r.rolls || [];
  if (window.AI && AI.restore) AI.restore(r.ai, G.ctrl);
  buildFigures(); renderLog(); loadFigures();
}
function restoreBattle() {
  const r = readSave(); if (!r) return false;
  try { takeBattle(r.g, r); } catch (e) { console.warn('the saved battle could not be opened', e); G = null; dropSave(); return false; }
  $('modal').hidden = true; tray('The battle goes on', [{ label: G.turn ? `Turn ${G.turn}, right where it was saved` : 'Deployment, right where it was saved', side: 'n', dice: [] }]);
  if (r.net && window.WTNET) NET = WTNET.rehost(r.net);
  homeCam((NET && NET.side) || humanSide() || 'good');
  return true;
}
/* for the menu: the battle that Continue opens */
window.WTSAVE = {
  get live() { return live(); },
  info() { const r = live() ? { g: G, at: Date.now() } : readSave(); return r && { at: r.at, turn: r.g.turn, good: r.g.sides.good.naam, evil: r.g.sides.evil.naam, online: !!r.net }; },
  now: saveBattle, get quiet() { return quiet(); },
  /* for the account (js/account.js) */
  stored: rawSave, fits: fitsSave, get online() { return !!NET; }, get playing() { return live() && !$('hud').hidden; },
  /* the battle of the account takes the place of the one in this browser (null: there is none any more). When the old one is still on the table the page starts afresh */
  take(r) {
    const old = localStorage.getItem(SAVE);
    try { r ? localStorage.setItem(SAVE, JSON.stringify(r)) : localStorage.removeItem(SAVE); } catch (e) { try { if (old) localStorage.setItem(SAVE, old); } catch (e2) { } return false; }
    if (live()) { saveDue = false; G.left = 1; setTimeout(() => location.reload(), 0); } else window.refreshResume && window.refreshResume();
    return true;
  }
};
addEventListener('pagehide', () => { if (saveDue) saveBattle(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && saveDue) saveBattle(); });

/* ================= The full log: every line and every roll, by turn ================= */
const PH_NAME = { deploy: 'Deployment', priority: 'Priority', move: 'Move phase', shoot: 'Shoot phase', fight: 'Fight phase', end: 'End phase', over: 'After the battle' };
let lvT = 0;
function logViewSoon() { if ($('logView').hidden || lvT) return; lvT = setTimeout(() => { lvT = 0; renderLogView(); }, 120); }
function renderLogView() {
  if (!G) return;
  const dice = $('lvDice').checked;
  const items = logHist.map(e => ({ at: e.at || 0, turn: e.turn, ph: e.ph, e })).concat(dice ? rollHist.map(r => ({ at: r.at, turn: r.turn, ph: r.ph, r })) : []);
  items.sort((a, b) => a.at - b.at);
  const turns = new Map();
  for (const it of items) { const k = it.turn == null ? 0 : it.turn; if (!turns.has(k)) turns.set(k, []); turns.get(k).push(it); }
  const keys = [...turns.keys()].sort((a, b) => b - a);
  const dieTxt = (v, ok, a) => `<b class="ld ${ok === true ? 'y' : ok === false ? 'n' : ''}">${a ? a.nat : v}</b>${addTxt(a) ? `<b class="plus">${addTxt(a).trim()}</b>` : ''}`;
  const rollLine = g => `<li class="lr ${g.side || ''}"><span>${esc(g.label)}</span> ${g.dice.map((v, i) => dieTxt(v, g.oks ? g.oks[i] : g.ok, addOf(g, i))).join('')}${g.res ? ` <i>${esc(g.res)}</i>` : ''}</li>`;
  $('lvBody').innerHTML = keys.length ? keys.map(k => {
    let ph = null;
    const rows = turns.get(k).map(it => {
      let h = '';
      if (it.ph && it.ph !== ph) { ph = it.ph; h += `<li class="lph">${esc(PH_NAME[ph] || ph)}</li>`; }
      if (it.e) return h + `<li class="le ${it.e.s || ''}">${esc(it.e.t)}</li>`;
      return h + `<li class="lroll"><span class="lt">${esc(it.r.title)}</span><ul>${it.r.groups.map(rollLine).join('')}</ul></li>`;
    }).join('');
    return `<section class="lturn"><h5>${k ? 'Turn ' + k : 'Before the battle'}</h5><ul>${rows}</ul></section>`;
  }).join('') : '<p class="muted">Nothing has happened yet.</p>';
}
function openLogView(on) {
  const v = $('logView'); v.hidden = !on; $('tLog').classList.toggle('on', on); $('tLog').setAttribute('aria-expanded', String(on));
  if (on) { renderLogView(); $('lvBody').scrollTop = 0; }
}
$('tLog').onclick = () => openLogView($('logView').hidden);
$('lvClose').onclick = () => openLogView(false);
$('lvDice').onchange = () => renderLogView();

