/* War Table – rules engine, part 6 of 16: the log, dialogs, Courage, wounds and animation. The parts share their names and load in this order (index.html). */
/* ================= Dice, chronicle, messages ================= */
const PIPS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] };
/* 3D dice that tumble onto the table. Each army has its own dice; the 6 carries its emblem. */
const DICE_EMB = {
  MOTW: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l1.3 3.2v11.6h-2.6V4.7z" fill="currentColor"/><path d="M6.5 16.3h11v1.6h-11z" fill="currentColor"/><path d="M11 17.9h2v3.4h-2z" fill="currentColor"/><circle cx="12" cy="22.4" r="1.3" fill="currentColor"/><path d="M12 6v8.6" stroke="rgba(0,0,0,.35)" stroke-width=".5"/></svg>',
  WH: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7.2 21.5c-2-1.6-3.3-4.2-3.4-6.8l-.4-5c-.1-.9 1.2-1.1 1.4-.2l.8 4.1.4-.1-.6-8.6c-.1-1 1.5-1.1 1.6-.1l.7 7.9h.4l.2-9.7c0-1 1.6-1 1.6 0l.1 9.7h.4l.8-8.6c.1-1 1.6-.9 1.6.1l-.4 8.9h.4l1.3-6.2c.2-1 1.7-.7 1.5.3l-1.4 8.5c-.3 2.7-1.4 5.3-3.4 7z"/></svg>'
};
const FACE_ROT = { 1: 'rotateX(0deg)', 2: 'rotateX(-90deg)', 3: 'rotateY(-90deg)', 4: 'rotateY(90deg)', 5: 'rotateX(90deg)', 6: 'rotateY(180deg)' };
const FACE_POS = { 1: 'translateZ(var(--h))', 2: 'rotateX(90deg) translateZ(var(--h))', 3: 'rotateY(90deg) translateZ(var(--h))', 4: 'rotateY(-90deg) translateZ(var(--h))', 5: 'rotateX(-90deg) translateZ(var(--h))', 6: 'rotateY(180deg) translateZ(var(--h))' };
/* the faces that catch the light and lie in the shade when a value faces the player */
const FACE_UP = { 1: 2, 2: 6, 3: 2, 4: 2, 5: 1, 6: 2 }, FACE_SIDE = { 1: 4, 2: 4, 3: 1, 4: 6, 5: 4, 6: 3 };
const diceKey = side => side === 'good' || side === 'evil' ? (G && G.sides[side] ? G.sides[side].key : side) : 'n';
const dieEmblem = key => DICE_EMB[key] || (typeof armyLook === 'function' && ARMY[key] ? armyLook(key).svg : '');
let animDice = true;
/* One die. The number rolled always shows as pips; the 6 has gold pips and carries the emblem of the army. A result that a bonus lifts above 6 gets its number beside it. */
function die(value, side, ok) {
  const v = Math.max(1, Math.min(6, value || 1)), key = diceKey(side), emb = dieEmblem(key);
  const faces = [1, 2, 3, 4, 5, 6].map(n => `<i class="f f${n}${n === FACE_UP[v] ? ' up' : n === FACE_SIDE[v] ? ' sd' : ''}" style="transform:${FACE_POS[n]}">${n === 6 ? emb : ''}${PIPS[n].map(([x, y]) => `<b style="left:${x * 26 - 2}%;top:${y * 26 - 2}%"></b>`).join('')}</i>`).join('');
  const r = (a, b) => a + Math.random() * (b - a);
  const tilt = `rotateX(${r(-19, -14).toFixed(1)}deg) rotateY(${r(13, 19).toFixed(1)}deg) rotateZ(${r(-5, 5).toFixed(1)}deg)`;
  const spin = `--sx:${(Math.round(r(2, 4)) * 180 + r(0, 90)).toFixed(0)}deg;--sy:${(Math.round(r(2, 3)) * 180 + r(0, 90)).toFixed(0)}deg;--tx:${r(-46, -26).toFixed(0)}px;--dl:${r(0, .15).toFixed(2)}s`;
  const moving = animDice && !reduce && !FAST;
  return `<span class="dw ${ok === true ? 'ok' : ok === false ? 'no' : ''} ${moving ? 'thrown' : ''}" role="img" aria-label="${value || v}"><span class="cube dk-${key} ${side || ''} ${moving ? 'tumbling' : ''}" style="--final:${tilt} ${FACE_ROT[v]};${spin}">${faces}</span>${value > 6 ? `<span class="dv">${value}</span>` : ''}</span>`;
}
/* the number to roll, "(4+)" at the end of a label, stands out as a gold tag */
const labelHTML = t => esc(t).replace(/\((\d(?:\/\d)?\+)\)/g, '<b class="need">$1</b>').replace(/\((\d(?:\/\d)?\+),/g, '(<b class="need">$1</b>,');
/* What was added to a roll. g.dice holds the result; g.add[i] = { nat, mod, might } says how it came about: the die shows the number rolled and the bonus stands beside it, "(+2)" */
const addOf = (g, i) => (g.add && g.add[i]) || null;
const signed = n => (n > 0 ? '+' : '−') + Math.abs(n);
const addTxt = a => !a ? '' : (a.mod ? ` (${signed(a.mod)})` : '') + (a.might ? ` (+${a.might} Might)` : '');
/* for a roll that Might may have raised: `was` is the roll before askMight, `now` after it. Spread it into the group: { dice: [now], ...raised(was, now) } */
const raised = (was, now) => now > was ? { add: [{ nat: was, mod: 0, might: now - was }] } : {};
const dieAdd = (v, side, ok, a) => a ? `<span class="da">${die(a.nat, side, ok)}${addTxt(a) ? `<b class="plus">${addTxt(a).trim()}</b>` : ''}</span>` : die(v, side, ok);
const diceHTML = g => g.dice.map((v, i) => dieAdd(v, g.side, g.oks ? g.oks[i] : g.ok, addOf(g, i))).join('');
const rollGood = g => g.oks ? g.oks.some(Boolean) : g.ok;
const rollHTML = g => `<div class="roll${g.dice.length ? '' : ' plain'}"><span class="rl">${labelHTML(g.label)}</span>${g.dice.length ? `<span class="rd">${diceHTML(g)}</span>` : ''}${g.res ? `<em class="${rollGood(g) ? 'y' : 'n'}">${esc(g.res)}</em>` : ''}</div>`;
/* Good and Evil each roll one die against the other (Priority, deployment): side by side, the higher one lit */
function versusHTML(g, e, end) {
  const half = (r, o) => `<div class="vh ${r.side} ${r.dice[0] > o.dice[0] ? 'won' : ''}"><span class="rl">${labelHTML(r.label)}</span>${die(r.dice[0], r.side, r.dice[0] === o.dice[0] ? null : r.dice[0] > o.dice[0])}<b class="vn">${r.dice[0]}</b></div>`;
  return `<div class="versus">${half(g, e)}<span class="vx">vs</span>${half(e, g)}</div>${end ? `<p class="vend">${esc(end.label)}: <em>${esc(end.res)}</em></p>` : ''}`;
}
const isVersus = gs => gs.length === 3 && gs[0].side === 'good' && gs[1].side === 'evil' && gs[0].dice.length === 1 && gs[1].dice.length === 1 && !gs[2].dice.length && gs[2].side === 'n';
const traysHTML = groups => isVersus(groups) ? versusHTML(...groups) : compact(groups).map(rollHTML).join('');
/* rolls of the same kind in a row (e.g. 8 Strikes at the same model) become one line */
function compact(groups) {
  const out = [];
  for (const g of groups) {
    const p = out[out.length - 1];
    if (p && g.dice.length === 1 && p.label === g.label && p.side === g.side && (p.oks || p.dice.length === 1)) {
      if (!p.oks) { p.oks = [p.ok]; p.tally = {}; if (p.res) p.tally[p.res] = 1; }
      if (p.add || g.add) (p.add = p.add || [])[p.dice.length] = addOf(g, 0);
      p.dice.push(g.dice[0]); p.oks.push(g.ok); if (g.res) p.tally[g.res] = (p.tally[g.res] || 0) + 1;
      p.res = Object.entries(p.tally).map(([k, n]) => `${n}× ${k}`).join(' · ');
    } else out.push(Object.assign({}, g, { dice: g.dice.slice() }, g.add ? { add: g.add.slice() } : null));
  }
  return out;
}
let trayGroups = [];
function tray(title, groups, keep, at) {
  if (!groups.length) return;
  at = at || stamp();
  if (isHost()) NET.send({ t: 'tray', title, groups, keep: !!keep, at });
  if (G && !G.training) { rollHist.push({ at, turn: G.turn, ph: G.phase, title, groups: compact(groups) }); if (rollHist.length > 800) rollHist.splice(0, rollHist.length - 800); logViewSoon(); }
  WTSND.tray(title, groups);
  trayGroups = keep ? trayGroups.concat(groups) : groups;
  $('diceTitle').textContent = title; $('diceBody').innerHTML = `<div class="fresh">${traysHTML(trayGroups)}</div>`;
  $('dice').scrollTop = 0;
  if (!UI.dice && !FAST && !G.training) {
    const t = $('toast'), rolled = compact(groups).filter(g => g.dice.length), shown = rolled.slice(-3), more = rolled.length - shown.length;
    t.innerHTML = `<b class="tt">${esc(title)}</b><span class="more">${more > 0 ? `${more} more · ` : ''}show all dice</span><div class="fresh">${isVersus(groups) ? versusHTML(...groups) : (shown.length ? shown : groups.slice(-1)).map(rollHTML).join('')}</div>`;
    const cd = $('card'); t.style.bottom = !cd.hidden && innerWidth <= 760 ? (cd.offsetHeight + 72) + 'px' : '';
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 5000); $('viewDot').hidden = false;
  }
}
let toastT = 0;
const stamp = () => performance.timeOrigin + performance.now();
function log(t, side) {
  const e = { t, s: side || '', n: (G.logN = (G.logN || 0) + 1), at: stamp(), turn: G.turn, ph: G.phase };
  G.log.unshift(e); if (G.log.length > 150) G.log.length = 150; logHist.push(e); renderLog(); logViewSoon();
}
function renderLog() { const ol = $('logList'); ol.textContent = ''; for (const e of G.log.slice(0, 80)) { const li = document.createElement('li'); li.textContent = e.t; if (e.s) li.className = e.s; ol.appendChild(li); } }
let flashT = 0;
function flash(t) { if (FAST) return; if (isHost() && G && (actor || whoActs() === peerSide())) { NET.send({ t: 'flash', text: t }); return; } const h = $('hint'); h.textContent = t; h.classList.add('bad'); h.classList.remove('off'); clearTimeout(flashT); flashT = setTimeout(() => { h.classList.remove('bad'); h.classList.toggle('off', !UI.hint); renderHint(); }, 2800); }

/* ================= Dialogs ================= */
let pending = null;
/* a question waits for its answer: on the screen, or behind "Back to choice" while the player looks at a Hero. A step of the game hangs on it,
   so nothing else may start until it is answered: a second question would take its place, and that step would wait for ever. */
const questionOpen = () => !!pending && (!$('modal').hidden || !!$('peekbar') && !$('peekbar').hidden);
const ANSWER_FIRST = 'Answer the open question first.';
$('box').addEventListener('change', e => { const i = e.target; if (i.type !== 'radio' || !/^h\d+$/.test(i.name)) return; const d = i.closest('.hrow') && i.closest('.hrow').querySelector('.hdesc'); if (d) d.textContent = i.value ? HEROIC_TXT[i.value] || '' : ''; });
/* A docked choice: everything above its Confirm row goes into a scrolling body, so the buttons never sit under the row. */
function dockBody() {
  const box = $('box'), kids = [...box.children];
  if (kids.length < 2 || !kids[kids.length - 1].classList.contains('btnrow') || box.querySelector(':scope > .dockbody')) return;
  const body = document.createElement('div'); body.className = 'dockbody';
  kids.slice(0, -1).forEach(k => body.appendChild(k));
  box.insertBefore(body, box.firstChild);
}
function ask(html, owner) { return new Promise(res => { askOwner = owner || 'any'; $('box').innerHTML = html; $('modal').hidden = false; if (G) { $('modal').classList.add('dock'); dockBody(); } pending = res; applyOwner(); const f = $('box').querySelector('button:not([disabled])'); f && f.focus(); }); }
$('box').addEventListener('click', e => {
  const b = e.target.closest('[data-v]'); if (!b || !pending) return;
  const vals = {}; $('box').querySelectorAll('input,select').forEach(i => { if (i.type === 'radio') { if (i.checked) vals[i.name] = i.value; else if (!(i.name in vals)) vals[i.name] = ''; return; } vals[i.name || i.id] = i.type === 'checkbox' ? i.checked : i.value; });
  const p = pending; pending = null; $('modal').hidden = true; p({ v: b.dataset.v, vals });
});
/* A die that has not been thrown yet: the army's emblem on every face, no pips */
function blankDie(side) {
  const key = diceKey(side), emb = dieEmblem(key) || '<em>?</em>';
  return `<span class="dw"><span class="cube blank dk-${key} ${side}" style="--final:rotateX(-17deg) rotateY(16deg)">${[1, 2, 3, 4, 5, 6].map(n => `<i class="f${n === 2 ? ' up' : n === 4 ? ' sd' : ''}" style="transform:${FACE_POS[n]}">${emb}</i>`).join('')}</span></span>`;
}
/* The player throws his own dice: before a roll of a human player the table waits for a click on "Roll dice". NPC rolls go on by themselves.
   groups: the rolls that are shown together; one click per player covers all of them (null: always ask). side: who rolls, 'any' for a roll of both armies.
   opt: text (a line under the title), need (the number to reach), n (how many dice to show), shared (one die decides for both: either player may click).
   Online each player clicks for his own dice, one after the other. View > "Ask before I roll dice" switches the question off for that player only. */
let peerAsks = true;   // online, on the host: the choice of the other player
const asksRoll = side => !isAI(side) && (NET && side === peerSide() ? peerAsks : UI.askRoll !== false);
/* who must click before a roll of this side (nobody in a fast game, in training or in most tests) */
const gateFor = side => FAST || !G || G.training || window.WT_TEST_ROLL === 'auto' ? [] : ['good', 'evil'].filter(s => (side === 'any' || s === side) && asksRoll(s));
async function rollGate(groups, side, title, opt = {}) {
  const who = gateFor(side); if (!who.length) return;
  if (groups) { const done = groups.rolled || (groups.rolled = {}); if (done[side]) return; done[side] = 1; }
  if (NET && who.length > 1 && !opt.shared) { for (const s of who) await rollGate(null, s, title, opt); return; }
  const was = busy, dice = side === 'any' ? ['good', 'evil'] : Array(Math.max(1, Math.min(6, opt.n || 1))).fill(side);
  busy = true;
  await ask(`<h3>${esc(title)}</h3>${opt.text ? `<p>${labelHTML(opt.text)}</p>` : ''}
    <div class="needline toroll">${dice.map(blankDie).join('')}${opt.need ? `<span>needs <b class="need">${opt.need}+</b></span>` : ''}</div>
    <div class="btnrow"><button class="seal rolldice" data-v="go">Roll dice</button></div>`, who.length > 1 ? 'any' : who[0]);
  busy = was;
}
/* Fate is optional: a human player is asked before each Fate roll; the NPC always spends it.
   what: 'hero' (his own Wound), 'mount' (the Mount's Fate) or 'rider' (Horse Lord: his own Fate to save his Mount). */
/* what: 'hero' his own Fate, 'mount' his Mount's, 'rider' his own for his Mount, 'guard' that of the Herald `by` for his King's Champion */
async function askFate(t, what, by) {
  if (isAI(t.side) || window.WT_TEST_FATE === 'auto') return true;
  const onMount = what === 'mount' || what === 'rider', pts = what === 'guard' ? by.F : what === 'mount' ? t.mount.F : what === 'hero' ? fateOf(t) : t.F, wl = onMount ? t.mount.w : t.w;
  const whom = onMount ? `${esc(nm(t))}’s ${esc(MOUNTS[t.mount.key].naam)}` : esc(nm(t));
  const r = await ask(`<h3>Spend Fate?</h3><p>${whom} is about to suffer a Wound (${wl} Wound${wl === 1 ? '' : 's'} left).</p>
    <p>Spend a Fate point${what === 'guard' ? ` of a ${esc(nm(by))} (The Life Guard)` : what === 'rider' ? ` of ${esc(nm(t))}’s own${flag(t, 'horseLord') ? ' (Horse Lord)' : ''}` : ''} and roll a D6: on a ${!onMount && what !== 'guard' && flag(t, 'arkenstone') ? '3+ the Wound is prevented, and on a 4+ the Fate point is not spent' : '4+ the Wound is prevented'}. (${pts} Fate left${what === 'hero' && pts > t.F ? `, ${pts - t.F} of it of ${mountPts(t, 'F') ? 'his Mount' : 'his family'}` : ''})</p>
    <div class="btnrow"><button class="seal" data-v="y">Yes, roll Fate</button><button data-v="n">No, take the Wound</button></div>`, t.side);
  if (r.v !== 'y') log(`${nm(t)} does not spend Fate.`, t.side);
  return r.v === 'y';
}
/* I am the Master (Azog): when he strikes an enemy Hero he may choose to use it; the NPC always does */
async function chooseMaster(w, t) {
  if (w.uid !== 'azog' || !isHero(t) || w.side === t.side) return false;
  if (isAI(w.side)) return true;
  const r = await ask(`<h3>I am the Master</h3><p>${esc(nm(w))} strikes ${esc(nm(t))}. Use <b>I am the Master</b>? A natural 3+ on the To Wound roll always wounds, whatever the Defence.</p><div class="btnrow"><button class="seal" data-v="y">Yes</button><button data-v="n">No</button></div>`, w.side);
  return r.v === 'y';
}
/* For the Shire! (TTA, Merry and Pippin of The Fellowship): within 3" of Boromir they may spend his Might points as if they were their own. */
const mightDonor = m => { if (!flag(m, 'forTheShire')) return m; const b = alive(m.side).find(o => o.uid === 'boromir' && edge(o, m) <= 3); return b && might(b) > 0 ? b : m; };
/* in a question about a roll: the die itself, and the number it must reach */
const needHTML = (roll, side, need, add) => `<div class="needline">${dieAdd(roll, side, undefined, add)}<span>${add && add.mod ? 'makes' : 'rolled'} <b>${roll}</b></span><i>→</i><span>needs <b class="need">${need}+</b></span></div>`;
/* add: what is in the roll already, { nat, mod } (To Wound) */
/* Lethal Aim (Narzug): one free Might Point each turn, for the rolls of his own shots */
const freeAim = (m, label) => G.phase === 'shoot' && flag(m, 'lethalAim') && !m.st.aimed && ['To Hit roll', 'To Wound roll', 'In The Way Test'].includes(label) ? 1 : 0;
async function askMight(m, roll, need, label, add) {
  // Legolas cannot use Gimli's Might for To Hit, To Wound or In The Way Tests of a shot: only his own counts
  if (G.phase === 'shoot' && passOn(m) && m.pass.uid === 'gimli' && passLeft(m, 'M') > 0) {
    const his = passLeft(m, 'M'), p = m.pass; m.pass = null; m.M -= his; const M = m.M;
    try { return await askMight(m, roll, need, label, add); } finally { m.pass = p; p.own.M -= M - m.M; m.M += his; }
  }
  if (!isHero(m) || roll >= need || need > 6) return roll;
  const gap = need - roll, pay = mightDonor(m), aim = freeAim(m, label); if (gap - aim > might(pay)) return roll;
  if (aim) {   // Lethal Aim (Narzug): the free Might Point first
    const own = gap - 1, yes = isAI(m.side) ? !own || !!(window.AI && AI.might(m, roll + 1, need, label, add)) : (await ask(`<h3>Lethal Aim</h3><p>${esc(nm(m))} – ${esc(label)}</p>${needHTML(roll, m.side, need, add)}<p>Use his free Might Point of this turn${own ? ` and ${own} Might of his own (${mightTxt(pay)})` : ''}?</p><div class="btnrow"><button class="seal" data-v="y">Yes</button><button data-v="n">No</button></div>`, m.side)).v === 'y';
    if (!yes) return roll;
    m.st.aimed = 1; if (own) spendMight(pay, own); log(`Lethal Aim: ${nm(m)} uses his free Might Point${own ? ` and ${own} of his own` : ''}.`, m.side); return need;
  }
  if (isAI(m.side)) { if (window.AI && AI.might(m, roll, need, label, add)) { spendMight(pay, gap); log(`${nm(m)} spends ${gap} Might${pay !== m ? ` (Boromir's Might, For the Shire!)` : ''}.`, m.side); return roll + gap; } return roll; }
  const r = await ask(`<h3>Spend Might?</h3><p>${esc(nm(m))} – ${esc(label)}</p>
    ${needHTML(roll, m.side, need, add)}
    <p>Spend ${gap} Might to succeed? (${mightTxt(pay)}${pay !== m ? ', Boromir’s Might' : ''})</p><div class="btnrow"><button class="seal" data-v="y">Yes, ${gap} Might</button><button data-v="n">No</button></div>`, m.side);
  if (r.v === 'y') { spendMight(pay, gap); log(`${nm(m)} spends ${gap} Might${pay !== m ? ' (Boromir’s, For the Shire!)' : ''}.`, m.side); return roll + gap; }
  return roll;
}

/* ================= Courage ================= */
function sarumanSees(m) { const s = alive('evil').find(o => o.uid === 'saruman'); return s && s !== m && canSee(m, s); }
/* Crown of Morgul: an enemy within 6" of the Witch-king wearing it, or charging him, cannot pass Courage Tests automatically */
const crownBlocks = (m, vs) => alive(other(m.side)).some(w => flag(w, 'crown') && (edge(w, m) <= 6 || vs === w));
/* Bodyguard: the Hero this model guards is the General, or, if he is of another people (Eorl, for the Citadel Guard in Fields of Celebrant; Saruman, for the Huscarls), the Hero of
   the highest Heroic Tier who shares its Faction keyword */
const guardedHero = m => {
  const gen = G.models[G.sides[m.side].general], shares = o => ['Gondor', 'Rohan', 'Dunland'].some(k => kwHas(m, k) && kwHas(o, k));
  if (!gen || (armyOf(m) !== 'FC' && !kwHas(m, 'Dunland')) || shares(gen)) return gen;
  return G.models.filter(o => o.side === m.side && isHero(o) && shares(o)).sort((a, b) => TIERS[b.tier].rank - TIERS[a.tier].rank)[0] || null;
};
function courageAuto(m, why, vs) {
  const side = m.side;
  if (crownBlocks(m, vs)) return G.passed[m.id + why] ? 'already passed this turn' : '';
  if (why === 'broken' && flag(m, 'chariot')) return 'Chariot';   // Rules Manual p.98
  if (flag(m, 'fearless') || m.fx.enrage) return 'Fearless';
  if (flag(m, 'boundShadow') && alive(side).some(o => o !== m && (kwHas(o, 'Ringwraith') || o.uid === 'necromancer') && !hiddenM(o) && edge(o, m) <= 6 + 1e-6)) return 'Bound in Shadow';   // the Castellan
  if (m.st.campGuard) return 'Defends the camp';   // Storm the Camp
  if (why === 'broken' && onwards(m)) return 'Onwards Men of Esgaroth';
  if (kwHas(m, 'Iron Hills') && alive(side).some(o => flag(o, 'lordIronHills') && !hiddenM(o) && edge(o, m) <= flag(o, 'lordIronHills') + 1e-6)) return 'Lord of the Iron Hills';
  if (m.st.farCharge) return 'Faramir’s Charge';
  if (lordsWill(m)) return 'His lord’s will';
  // Bodyguard (Beregond): while the General he guards is alive, he passes every Courage Test (TTA: same Faction as the General)
  const guarded = flag(m, 'bodyguard') ? guardedHero(m) : null; if (guarded && guarded.alive && !hiddenM(guarded) && guarded !== m) return 'Bodyguard';
  // Aura of Command: the caster and friends within 6"
  const aura = G.powers.find(p => p.key === 'aura' && G.models[p.caster].alive && G.models[p.caster].side === side && edge(G.models[p.caster], m) <= 6);
  if (aura) return 'Aura of Command';
  // Lead through fear (Minas Morgul): Orcs within 3" of a friendly Spirit charge Terror models without fear
  if (why === 'terror' && armyOf(m) === 'MM' && kwHas(m, 'Orc') && alive(side).some(o => o !== m && kwHas(o, 'Spirit') && edge(o, m) <= 3)) return 'Lead through fear';
  if (flag(m, 'nest') && liveProps().some(o => o.kind === 'nest' && o.owner === side && Math.hypot(o.x - m.x, o.z - m.z) - o.r - m.r <= 3)) return 'Fearless near its Nest';
  if (hoardGold(m) >= 4) return 'Fearless (the Dragon’s Hoard)';
  if (why === 'terror' && G.fx.durburz === side && mGoblin(m) && alive(side).some(d => flag(d, 'durburz') && edge(d, m) <= 6)) return 'Durbûrz’s Will';
  if (m.fx.meat) return 'Fearless (meat’s back on the menu)';
  if (m.st.ringDrag && why === 'terror') return 'Sauron’s Will';
  if (m.fx.hymn) return 'Hymn of Elbereth';
  if (mGoblin(m) && alive(side).some(b => flag(b, 'goblinMastery') && edge(b, m) <= 6)) return 'Goblin Mastery';
  const fury = G.powers.find(p => POWERS[p.key].kw && G.models[p.caster].alive && G.models[p.caster].side === side && kwHas(m, POWERS[p.key].kw) && edge(G.models[p.caster], m) <= 6);
  if (fury) return POWERS[fury.key].naam;
  if (side === 'good' && G.sides.good.key === 'MOTW' && alive('good').some(o => o.uid === 'aragorn')) return 'This day we fight!';
  if (kwHas(m, 'Dunland') && alive(side).some(o => o.uid === 'oathmaker' && edge(o, m) <= 6)) return 'Bloodoath';
  if (G.sides[side].key === 'FI' && alive(side).some(o => o.uid === 'theodred' && !hiddenM(o))) return 'Protect the Prince';   // Fords of Isen: everyone is his Sworn Protector
  if (flag(m, 'sworn') && alive().some(o => armySide(o) === side && [].concat(flag(m, 'sworn')).includes(o.uid) && !hiddenM(o))) return 'Sworn Protector';   // Raza, while Suladân lives; Bard, while any of his children does
  if (flag(m, 'puppet') && masterNear(m)) return 'The Master’s Puppet';
  if (G.sides[side].key === 'AOD' && alive(side).some(o => o.uid === 'brand' && !hiddenM(o))) return 'Protect the King';   // Army of Dale: everyone is his Sworn Protector
  if (hurinGuarded(m)) return 'In Defence of the King';
  if (armyOf(m) === 'GE' && kwHas(m, 'Rohan')) { if (m.uid === 'eomer') return 'Fear no enemy'; const eo = alive(side).find(o => o.uid === 'eomer' && !hiddenM(o)); if (eo && canSee(m, eo)) return 'Fear no enemy'; }
  if (G.passed[m.id + why]) return 'already passed this turn';
  return '';
}
/* Birth of an Alliance (Fields of Celebrant): +1 to Courage and Intelligence Tests within 6" of both a friendly Rohan Hero and a friendly Gondor Hero */
const alliance = m => armyOf(m) === 'FC' && ['Rohan', 'Gondor'].every(k => alive(m.side).some(o => isHero(o) && kwHas(o, k) && !hiddenM(o) && edge(o, m) <= 6)) ? 1 : 0;
function courageBonus(m, why) {
  const side = m.side; let bonus = alliance(m);
  if (m.gob && isCav(m)) bonus++;   // Lethal Union
  if (flag(m, 'familyBond') && nearSisters(m)) bonus++;   // Family Bond (Bain)
  if (side === 'good' && G.sides[side].key === 'NUM' && kwHas(m, 'Númenor')) bonus++;   // The Resolve of Men (Numenor): +1 to Courage Tests
  // Ursine Fury: this turn a charge on a Terror model costs -1 on the Courage Test
  if (why === 'terror' && G.sides[other(side)] && G.sides[other(side)].ursine === G.turn) bonus--;
  if (alive(side).some(o => o.gear.horn && edge(o, m) <= 24)) bonus++;
  if (alive(other(side)).some(o => o.hornBlown === G.turn && edge(o, m) <= 24)) bonus--;   // Horn of the Hammerhand (Erkenbrand)
  if (side === 'evil' && G.sides.evil.key === 'WH' && sarumanSees(m)) bonus++;
  if (fireFor(m)) bonus++;   // The Campfire (The Three Trolls)
  if (armyOf(m) === 'GD' && kwHas(m, 'Dale') && alive(side).some(o => o.uid === 'girion' && o !== m && !hiddenM(o) && canSee(m, o))) bonus++;   // Girion's Last Stand (Garrison of Dale)
  if (armyOf(m) === 'EAS' && kwHas(m, 'Easterling') && (G.sides[side].broken || brokenNow(side))) bonus++;   // No quarter was asked... (The Easterlings)
  if (armyOf(m) === 'BD' && kwHas(m, 'Orc') && alive(side).some(o => o.uid === 'dark_lord_sauron' && !hiddenM(o))) bonus++;   // Victory is at hand (Barad-dûr)
  if (G.sides[side].key === 'RIV') bonus++; // Protection of Imladris
  if (why === 'terror' && armyOf(m) === 'GT' && kwHas(m, 'Goblin') && !G.sides[side].broken && !brokenNow(side)) bonus++;   // Strength in Numbers (Goblin-town)
  if (why === 'terror' && armyOf(m) === 'AH' && kwHas(m, 'Orc') && !isHero(m) && alive(side).some(o => o !== m && isHero(o) && !hiddenM(o) && edge(o, m) <= 6)) bonus++;   // The Pale Orc's Demands (Azog's Hunters)
  if (why === 'terror' && flag(m, 'steely')) bonus += 2;   // Steely Nerve (Watchers of Kârna)
  if (why === 'terror' && flag(m, 'boldest')) bonus += 2;   // Boldest of the Bold (Cirion): +2 to a Courage Test to Charge a Terror model
  // Drums in the Deep (the Depths of Moria army, or a Drum being played) and Harbinger of Evil; penalties of this kind do not stack
  if (mGoblin(m) && (drumsDeep(side) || liveProps().some(o => o.kind === 'drum' && o.owner === side && drumPlaying(o)))) bonus++;
  if (gundabadHorn(side) && kwHas(m, 'Gundabad')) bonus += 2;   // The Horn of Gorgoroth
  const pen = G.powers.some(p => p.key === 'dismay' && G.models[p.caster].side !== side && G.models[p.caster].alive && edge(G.models[p.caster], m) <= 6)
    || drumsDeep(other(side)) || liveProps().some(o => o.kind === 'drum' && o.owner !== side && drumPlaying(o))
    || (!flag(m, 'harbinger') && alive(other(side)).some(h => flag(h, 'harbinger') && edge(h, m) <= flag(h, 'harbinger')))   // a Harbinger ignores enemy Harbingers
    || eyeNear(m);   // The Great Eye (Army of the Great Eye)
  if ((flag(m, 'caveDweller') || kwHas(m, 'Orc') || kwHas(m, 'Goblin')) && byDwarfMirror(m, other(side))) bonus--;   // Dwarven Mirrors (Khazad-dûm)
  if (gundabadHorn(other(side))) bonus -= 2;   // The Horn of Gorgoroth: -2, not cumulative with the penalties of 1 above
  // Terror in the Night (The Black Riders): in range of the Harbinger of Evil of more than one Ringwraith it is -2 instead of -1
  else if (!flag(m, 'harbinger') && G.sides[other(side)] && G.sides[other(side)].key === 'BR' && alive(other(side)).filter(h => kwHas(h, 'Ringwraith') && flag(h, 'harbinger') && edge(h, m) <= flag(h, 'harbinger')).length > 1) bonus -= 2;
  else if (pen) bonus--;
  return bonus;
}
/* Riches Beyond Renown (the Golden King): when an enemy Hero within 12" and in his sight takes a Courage Test he may spend Will points,
   after seeing the roll, each one lowering the test by 1. He spends just enough to make a passed test fail. Returns the points spent. */
async function richesBeyond(m, tot, need, groups) {
  if (!isHero(m) || tot < need) return 0;
  const g = alive(other(m.side)).find(o => flag(o, 'riches') && will(o) > 0 && edge(o, m) <= 12 && canSee(o, m));
  if (!g) return 0;
  const k = tot - need + 1; if (k > will(g)) return 0;
  let go;
  if (isAI(g.side)) go = k <= 2 || (k <= 3 && (m.general || flag(m, 'terror')));
  else go = (await ask(`<h3>${esc(nm(g))}: Riches Beyond Renown</h3><p>${esc(nm(m))} passes a Courage Test by ${k - 1}. Spend ${k} Will point${k > 1 ? 's' : ''} (${will(g)} left) to make it fail? He may still spend Might or Will to recover.</p><div class="btnrow"><button class="seal" data-v="y">Spend ${k} Will</button><button data-v="n">No</button></div>`, g.side)).v === 'y';
  if (!go) return 0;
  spendWill(g, k); groups.push({ label: `Riches Beyond Renown: ${nm(g)} spends ${k} Will (-${k})`, side: g.side, dice: [] });
  log(`Riches Beyond Renown: ${nm(g)} spends ${k} Will to shake ${nm(m)}’s nerve.`, g.side);
  return k;
}
/* Sigils of Defiance: the War Mûmak that bears them (an upgrade, or the Royal War Mûmak) */
const sigilsOn = b => !!(b && (flag(b, 'sigils') || (b.bup && b.bup.sigils)));
async function courage(m, why, groups, opt = {}) {
  const side = m.side;
  const autoWhy = opt.resolve ? 'Heroic Resolve' : courageAuto(m, why, opt.vs);
  if (autoWhy) { groups.push({ label: `Courage ${nm(m)}: ${autoWhy}`, side, dice: [], ok: true, res: 'passed' }); return true; }
  const bonus = courageBonus(m, why) + (opt.mod || 0);
  await rollGate(groups, side, 'Courage Test', { text: `${nm(m)}${bonus ? ` · ${bonus > 0 ? '+' : ''}${bonus} on the roll` : ''}`, need: S(m).c, n: 2 });
  const r = [d6(), d6()]; let reroll = '';
  if (G.sides[side].key === 'LA' && r.includes(1)) { for (let i = 0; i < 2; i++) if (r[i] === 1) r[i] = d6(); reroll = ', 1s re-rolled'; }
  const need = S(m).c;
  // Faithful Servant: on Snowmane, Théoden re-rolls a failed Courage Test to Charge a Terror model
  if (why === 'terror' && flag(m, 'faithful') && r[0] + r[1] + bonus < need) { groups.push({ label: `Faithful Servant: ${nm(m)} re-rolls`, side, dice: r.slice() }); r[0] = d6(); r[1] = d6(); reroll += ', re-rolled'; }
  let tot = r[0] + r[1] + bonus, used = '';
  tot -= await richesBeyond(m, tot, need, groups);   // the Golden King may spend Will to lower an enemy Hero's test
  if (tot < need && isHero(m)) {
    const gap = need - tot, woe = flag(m, 'willOfEvil'), wAv = woe ? castWill(m) : will(m);
    // a Ringwraith spends Might first and never its last Will point (Will of Evil: at 0 Will it is banished)
    if (gap <= wAv + might(m)) { const wv = woe ? Math.max(0, gap - might(m)) : Math.min(gap, will(m)); spendWill(m, wv); spendMight(m, gap - wv); tot += gap; used = ` (+${[wv ? wv + ' Will' : '', gap - wv ? (gap - wv) + ' Might' : ''].filter(Boolean).join(', ')})`; }
  }
  const ok = tot >= need;
  groups.push({ label: `Courage ${nm(m)} ${need}+${bonus ? (bonus > 0 ? ' +' + bonus : ' ' + bonus) : ''}${used}${reroll}`, side, dice: r, ok, res: ok ? 'passed' : 'failed' });
  if (ok) G.passed[m.id + why] = 1;
  return ok;
}

/* ================= Wounds ================= */
function woundNeed(s, d) { const k = d - s; if (k <= -2) return [3]; if (k <= 0) return [4]; if (k <= 2) return [5]; if (k <= 4) return [6]; if (k === 5) return [6, 4]; if (k === 6) return [6, 5]; if (k === 7) return [6, 6]; return null; }
function partD(t, part) { if (part === 'pass' && passOn(t)) return passD(t.pass); if (part === 'howdah') return t.howdah.d; if (part === 'mount') return MOUNTS[t.mount.key].d + (t.gob && t.gob.sh ? 1 : 0) + (t.fx.shieldwall && flag(t, 'gleaming') ? 1 : 0); let d = S(t).d; if (t.fx.shieldwall) d += 1; return d; }
/* Poisoned Attacks: re-roll To Wound rolls of a natural 1 (with a bow only for Poisoned Attacks (bow); a blowpipe is always poisoned);
   with the Betrayer's Master of Poisons active within 6" they re-roll every failed To Wound roll instead */
function poisonNow(o) {
  const src = o.src, p = flag(src, 'poisoned'), mis = o.shot ? MISSILES[src.gear.missile] : null;
  return !!((p === 'all' && (o.strike || o.shot)) || (p === 'bow' && mis && mis.bow) || (mis && mis.poison));
}
/* any part of the model's base in Difficult Terrain */
const baseInDifficult = m => [[0, 0], [m.r, 0], [-m.r, 0], [0, m.r], [0, -m.r]].some(([x, z]) => inDifficult(m.x + x, m.z + z));
const poisonMastered = m => alive(m.side).some(b => b.fx.poisons && edge(b, m) <= 6);
/* Defenders of Dale (Garrison of Dale): in the own deployment zone (any part of the base) or within 6" of a friendly Windlance */
const defendsDale = m => inZone(m.side, m.x, m.z, -m.r) || alive(m.side).some(o => o.uid === 'dale_windlance' && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
/* Bring down the Dragon (Garrison of Dale): a Dale model re-rolls a failed To Hit roll when it shoots at a Monster */
const dragonBane = (m, t) => armyOf(m) === 'GD' && kwHas(m, 'Dale') && m.side !== t.side && isMonster(t);
/* Light armour (Rules Manual p.110): +1 Defence against Shooting Attacks, not counted in the profile */
const lightArmour = m => /light armour/i.test(U(m).gear || '');
async function woundRoll(o) {
  if (o.strike && o.src && o.src.side !== o.tgt.side && !o.extra) {
    if (armyOf(o.src) === 'KD') o.natReroll = true;   // "The wealth of Moria lay not in gold or jewels, but in Mithril" (Khazad-dûm)
    if (flag(o.src, 'monsterBane') && isMonster(o.tgt)) o.mod = (o.mod || 0) + 1;   // Torozul (Mardin)
    if (flag(o.src, 'mountainFighter') && baseInDifficult(o.tgt)) o.mod = (o.mod || 0) + 1;   // Mountain Fighters (Dwarf Ranger)
  }
  if (o.src && o.src.side !== o.tgt.side && unlikelyAllies(o.src)) o.natReroll = true;   // Unlikely Allies (Expedition to the East): any To Wound roll, also with a bow
  if (o.src && o.src.side !== o.tgt.side && !o.extra) {   // Reclamation of Moria
    if (o.strike && armyOf(o.src) === 'RM' && (G.sides[o.src.side].broken || brokenNow(o.src.side))) o.mod = (o.mod || 0) + 1;   // A Desperate Defence
    if (o.strike || o.shot) o.mod = (o.mod || 0) + loreMod(o.src, o.tgt);   // Loremaster (Flói)
  }
  if (o.strike && o.src && protects(o.src)) o.mod = (o.mod || 0) + 1;   // “I Shall Protect You” (Tauriel, Army of Lake-town)
  if (o.src && o.src.side !== o.tgt.side && !o.extra && armyOf(o.src) === 'GD' && kwHas(o.src, 'Dale')) {   // Garrison of Dale
    if (o.strike && defendsDale(o.src)) o.mod = (o.mod || 0) + 1;
    if (o.shot) o.mod = (o.mod || 0) + hatredOf(o.src, o.tgt);   // Bring down the Dragon: Hatred (Dragon) counts for shooting too (a Siege Engine: doSiegeShot)
  }
  if (o.strike && o.src && o.src.side !== o.tgt.side && !o.extra && standByMen(o.src)) o.mod = (o.mod || 0) + 1;   // Stand by our Men! (Hilda-Bianca)
  // Piercing Talons (War Bat): +1 To Wound when making Strikes in a turn in which it Charges
  if (o.strike && o.src && flag(o.src, 'piercingTalons') && o.src.st.charged) o.mod = (o.mod || 0) + 1;
  if (o.strike && o.src && o.src.side !== o.tgt.side && !o.extra && elvesOfMirkwood(o.src)) o.mod = (o.mod || 0) + 1;   // The Elves of Mirkwood (Halls of Thranduil)
  if (o.strike && o.src && !o.extra) o.mod = (o.mod || 0) + hillMod(o.src, o.tgt);   // Barbarous Killers, The Promise of Wealth (the Hill Tribes)
  if (o.shot || o.night) o.mod = (o.mod || 0) + nightMod(o.tgt, o.part || 'rider');   // Fighting at Night: any shot, whoever shoots and whoever is hit (night: that of a Siege Engine or a Dragon's breath, which the rules for shot do not touch)
  if (window.__wounds) window.__wounds.push({ src: o.src ? o.src.id : null, str: o.str, tgt: o.tgt ? o.tgt.id : null, mod: o.mod || 0 });   // read-only test hook
  const { tgt } = o; const part = o.part || 'rider';
  if (o.strike && o.src && o.src.priceGrief) o.failReroll = true;   // The Price of Grief (Éomer)
  if (o.strike && o.src && o.src.st.charged && isCav(o.src) && G.sides[o.src.side].eorl === G.turn) o.failReroll = true;   // The Charge of Eorl (Fields of Celebrant)
  if (o.strike && o.src && o.src.st.charged && armyOf(o.src) === 'GE' && kwHas(o.src, 'Gondor')) o.natReroll = true;   // Ride of Dol Amroth (The Grief of Éomer)
  if (o.strike && o.src && armyOf(o.src) === 'FC' && kwHas(o.src, 'Gondor') && byObjective(o.src)) o.natReroll = true;   // Gondor's Last Defence (Fields of Celebrant)
  if (o.strike && o.src && armyOf(o.src) === 'AT' && kwHas(o.src, 'Erebor') && inZone(o.src.side, o.src.x, o.src.z, -o.src.r)) o.natReroll = true;   // Erebor Treasure Hoard (Army of Thrór): any part of the base in the deployment zone counts as within
  if (o.strike && o.src && o.src.side !== tgt.side && longstanding(o.src)) o.natReroll = true;   // Long-standing Alliance (Defenders of Erebor)
  if (o.strike && o.src && o.src.side !== tgt.side && (girionNear(o.src) || menAndDwarves(o.src))) o.natReroll = true;   // Lord of Dale (Girion); Alliance of Men and Dwarves (Erebor & Dale)
  if (o.strike && o.src && o.src.side !== tgt.side && armyOf(o.src) === 'SL' && !isHero(o.src) && byObjective(o.src)) o.natReroll = true;   // Hold the Streets (Survivors of Lake-town)
  if (o.strike && o.src && o.src.side !== tgt.side && armyOf(o.src) === 'RMW' && kwHas(o.src, 'Elf')) o.natReroll = true;   // Knife Mastery (Rangers of Mirkwood)
  if (o.strike && o.src && o.src.side !== tgt.side && standTogether(o.src)) o.natReroll = true;   // We stand together (The Battle of Five Armies)
  if (o.strike && o.src && flag(o.src, 'wallBlades') && o.src.gear.spear && (tgt.st.chargedAt || []).includes(o.src.id)) o.mod = (o.mod || 0) + 1;   // Wall of Blades (Bard II, Knight of Dale)
  if (o.strike && o.src && o.src.side !== tgt.side && singing(o.src, 'bones')) o.natReroll = true;   // “Bones will be shattered” (the Goblin King)
  if (o.strike && o.src && o.src.side !== tgt.side && (howling(o.src.side) || trollHas(o.src, 'utensils'))) o.natReroll = true;   // Howl of the Wolf Pack; Kitchen Utensils (The Three Trolls)
  if (o.strike && o.src && o.src.st.counsel === 3) o.natReroll = true;   // Dubious Counsel (Alfrid)
  if (o.strike && o.src && flag(o.src, 'hasPrice') && masterNear(o.src)) o.natReroll = true;   // Everyone has a Price (the Lake-town Guard)
  if (o.strike && o.src && flag(o.src, 'puppet') && masterNear(o.src)) o.failReroll = true;   // The Master's Puppet (Braga)
  if ((o.strike || o.shot) && o.src && o.src.side !== tgt.side && stubborn(o.src)) o.failReroll = true;   // Stubborn to a Fault (Army of Lake-town)
  if (o.strike && o.src && o.src.side !== tgt.side && stoic(o.src.side)) o.failReroll = true;   // Stoic Defence (Army of Dale)
  if (o.strike && o.src && o.src.st.outnum && flag(o.src, 'bladelord')) { if (isCav(o.src)) o.natReroll = true; else o.failReroll = true; }   // Bladelord (Thranduil)
  if (o.strike && o.src) {   // the Hill Tribes (04, 02)
    if (o.src.st.called) o.failReroll = true;   // Call ‘the Beast’
    if (o.src.side !== tgt.side && ((flag(o.src, 'usurperKing') && isHero(tgt)) || targgNear(o.src))) o.natReroll = true;   // The Usurper King (Wulf), Dunlending Commander (Targg)
  }
  if (o.strike && o.src && o.src.st.fury) o.failReroll = true;   // Dwarven Fury (young Dwalin)
  if (o.strike && o.src && flag(o.src, 'recklessCharge') && o.src.st.charged) o.failReroll = true;   // Reckless Charge (Théodred)
  // I shall kill you if you touch him (Éowyn): re-roll 1s near Théoden, and every failed roll against the model that slew him
  if (o.strike && o.src && flag(o.src, 'touchHim')) {
    if (alive(o.src.side).some(t => t.uid === 'theoden' && edge(t, o.src) <= 3)) o.natReroll = true;
    const th = slainTheoden(o.src.side); if (th && th.slayer === tgt.id) o.failReroll = true;
  }
  if (o.strike && o.src && o.src.uid === 'azog' && armyOf(o.src) === 'GUN' && kwHas(tgt, 'Erebor')) o.failReroll = true;   // "Here ends your filthy bloodline!"
  if (o.strike && o.src && o.src.side !== tgt.side && willingHeart(o.src)) o.natReroll = true;   // “Loyalty, honour, a willing heart” (Thorin)
  if (o.strike && o.src && o.src.side !== tgt.side && toTheKing(o.src)) o.natReroll = true;   // “To the King!” (Erebor Reclaimed)
  if (o.strike && o.src && gifted(o.src, 'merry_fp', 'pippin_fp')) o.failReroll = true;   // Daggers of the Noldorin
  // Protect the little ones!: Boromir re-rolls failed To Wound rolls in Strikes within 3" of a friendly Fellowship Hobbit
  if (o.strike && o.src && o.src.uid === 'boromir' && hobbitNear(o.src)) o.failReroll = true;
  // The Bond of Fellowship: a Fellowship model within 3" of another friendly Fellowship model re-rolls a single failed To Wound roll in Strikes
  if (o.strike && o.src && o.src.side !== tgt.side && !o.once && armyOf(o.src) === 'FP' && G.models.some(f => f !== o.src && f.alive && f.side === o.src.side && armyOf(f) === 'FP' && edge(f, o.src) <= 3)) o.once = { why: 'The Bond of Fellowship', used: 0 };   // The Price of Grief: Éomer re-rolls all failed To Wound rolls in Strikes
  if (o.src && o.src.side !== tgt.side) {
    if (poisonNow(o)) { if (poisonMastered(o.src)) o.failReroll = true; else o.natReroll = true; }
    // Bring the City to its Knees (Legions of Mordor): friendly Heroes re-roll natural 1s To Wound in Strikes against enemy Heroes
    if (o.strike && isHero(o.src) && isHero(tgt) && armyOf(o.src) === 'LOM') o.natReroll = true;
  }
  // Strength of Brotherhood (Elladan / Elrohir): within 3″ of his brother, re-roll natural 1s To Wound when making Strikes
  if (o.strike && o.src && flag(o.src, 'twin') && alive(o.src.side).some(b => b.uid === flag(o.src, 'twin') && edge(b, o.src) <= 3)) o.natReroll = true;
  const durtuz = !!(o.strike && o.src && flag(o.src, 'durtuz') && isHero(tgt));   // Durtuz: a natural 5+ always wounds a Hero
  const blades = !o.useStr && o.strike && o.src && flag(o.src, 'blades');   // Blades of the Dead: Defence counts as 10 minus Courage
  const D = o.useStr ? (part === 'mount' ? MOUNTS[tgt.mount.key].s : isCav(tgt) ? U(tgt).stats[3] + (tgt.fx.enrage ? 2 : 0) : S(tgt).s)
    : blades ? Math.max(1, 10 - (part === 'mount' ? MOUNTS[tgt.mount.key].c + (tgt.mount.drained || 0) : flag(tgt, 'steely') ? Math.min(5, S(tgt).c) : bolCourage(tgt))) : partD(tgt, part) + (o.shot && part === 'rider' && lightArmour(tgt) ? 1 : 0);   // Light armour: +1 Defence against shooting. Steely Nerve: Blades of the Dead treat a Watcher's Courage as 5+
  let need = woundNeed(o.str, D);
  if (need && o.iAmTheMaster) need = [3];   // I am the Master (Azog): a natural 3+ always wounds a Hero
  if (need && o.anduril) need = need.length > 1 || need[0] > 4 ? [4] : need;
  if (!need) { o.groups.push({ label: `${o.label}: S${o.str} vs D${D}${blades ? ' (Blades of the Dead)' : ''}`, side: 'n', dice: [], ok: false, res: 'cannot wound' }); return false; }
  const hd = part === 'rider' && tgt.fx.hdefence && G.phase === 'fight';
  await rollGate(o.groups, o.src ? o.src.side : tgt.side, o.strike ? 'Strikes' : 'To Wound', { text: o.groups.strikes || o.label, need: o.groups.strikes ? 0 : hd ? 6 : need[0], n: o.groups.strikers || need.length });
  const rollOne = async n => {
    let v = d6(), again = false;   // a dice is never re-rolled twice
    if (o.natReroll && v === 1) { v = d6(); again = true; }
    if (o.failReroll && !again && Math.min(6, v + (o.mod || 0)) < n) { v = d6(); again = true; }
    if (o.once && !again && !o.once.used && Math.min(6, v + (o.mod || 0)) < n) { o.once.used = 1; o.groups.push({ label: `${o.once.why}: ${nm(o.src)} re-rolls a ${v}${addTxt({ mod: o.mod })} To Wound`, side: o.src.side, dice: [] }); v = d6(); }
    const nat = v; v = Math.min(6, v + (o.mod || 0));
    const add = { nat, mod: hd ? 0 : o.mod || 0, might: 0 }, was = v;   // what the player sees beside the die (Heroic Defence: only the natural roll counts)
    if (o.src && isHero(o.src) && !o.noMight && !hd && v < n) v = await askMight(o.src, v, n, 'To Wound roll', { ...add, tgt: tgt.id });   // tgt: the NPC weighs who is hit
    add.might = v - was;
    return { v, nat, add };
  };
  const a = await rollOne(need[0]); const dice = [a.v], add = [a.add]; let ok = hd ? a.nat === 6 : a.v >= need[0];
  // (Heroic Defence, Rules Manual, overrides any special rule: only a natural 6 wounds, so Durtuz applies only when hd is off)
  if (durtuz && !hd && a.nat >= 5) { ok = true; o.groups.push({ label: `Durtuz: a natural ${a.nat} always wounds a Hero`, side: o.src.side, dice: [] }); }
  else if (ok && need[1]) { const b = await rollOne(need[1]); dice.push(b.v); add.push(b.add); ok = hd ? b.nat === 6 : b.v >= need[1]; }
  o.groups.push({ label: `${o.label}${blades ? ` (Blades of the Dead: D${D})` : ''} (${hd ? 'natural 6 only' : need.join('/') + '+'})`, side: o.src ? o.src.side : 'n', dice, add, ok, res: ok ? 'wound' : 'no wound' });
  if (ok && o.strike && o.src && flag(o.src, 'udun') && !flag(tgt, 'fireImmune')) tgt.st.udun = 1;
  // Grasper & Keeper: a natural 6 that is not prevented deals 2 Wounds
  const riderW = tgt.w, mountW = tgt.mount ? tgt.mount.w : 0;
  const woundsLeft = () => part === 'mount' ? (isCav(tgt) ? tgt.mount.w : 0) : part === 'pass' ? (tgt.pass ? tgt.pass.w : 0) : part === 'howdah' ? (tgt.howdah ? tgt.howdah.w : 0) : tgt.w, before = woundsLeft();
  // where the Wound comes from (Blubbery Mass): a Magical Power, an Elven weapon in combat or an Elven missile weapon
  const by = o.by || (o.strike && o.src && elvenArms(o.src) ? 'elven' : o.shot && o.src && (MISSILES[o.src.gear.missile] || {}).elven ? 'elfshot' : undefined);
  if (ok) await wound(tgt, part, o.src, o.groups, { slay: o.slay, morgul: o.morgul, by });
  if (ok && o.shot && o.src && armyOf(o.src) === 'AH' && o.src.side !== tgt.side && tgt.alive && !tgt.engine && tgt.arrow !== 'rider' && (tgt.w < riderW || isCav(tgt) && tgt.mount.w < mountW)) { tgt.arrow = tgt.w < riderW ? 'rider' : 'mount'; log(`Morgul Arrows: the wound of ${nm(tgt)} festers.`, o.src.side); }
  if (ok && o.grasper && a.nat === 6 && tgt.alive && woundsLeft() > 0 && woundsLeft() < before) { o.groups.push({ label: 'Grasper & Keeper: a natural 6 – a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups, { by }); }
  // Crown of Morgul: on the turn his blade burns, any model Wounded by the Witch-king's Strikes is Set Ablaze
  if (ok && o.strike && o.src && o.src.crownLit === G.turn && tgt.alive && !tgt.ablaze) {
    if (flag(tgt, 'fireImmune')) o.groups.push({ label: `${nm(tgt)}: immune to fire`, side: tgt.side, dice: [] });
    else { tgt.ablaze = 1; log(`${nm(tgt)} is Set Ablaze by the Witch-king’s burning blade.`, o.src.side); }
  }
  if (ok && o.mult > 1 && tgt.alive) { o.groups.push({ label: `Missing Scale: ${o.mult} Wounds in all`, side: 'n', dice: [] }); log(`The shot finds the missing scale: ${nm(tgt)} suffers ${o.mult} Wounds.`, o.src ? o.src.side : ''); for (let k = 1; k < o.mult && tgt.alive; k++) await wound(tgt, part, o.src, o.groups, { by }); }
  if (ok && o.src && G.phase === 'fight' && o.src.side !== tgt.side) { if (flag(o.src, 'deathTouch')) await deathTouch(tgt, o.groups); else if (flag(tgt, 'deathTouch')) await deathTouch(o.src, o.groups); }
  if (ok && o.strike && o.src && flag(o.src, 'murderous') && !tgt.alive) o.src.st.murder = (o.src.st.murder || 0) + 1;
  if (ok && o.strike && o.src && (flag(o.src, 'mightyBlow') || o.mighty) && tgt.alive) { o.groups.push({ label: 'Mighty Blow: a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups, { by }); }
  // Cleaving Blow: a natural 6 To Wound in a Strike does 2 Wounds; Elfbane (and other Banes): D3 Wounds on that race
  if (ok && o.cleave && a.nat === 6 && tgt.alive) { o.groups.push({ label: 'Cleaving Blow: a natural 6 – a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups, { by }); }
  if (ok && o.bane && part === 'rider' && tgt.alive) { const n = d3(); o.groups.push({ label: `${o.bane === true ? U(o.src).flags.bane : o.bane}bane: ${n} Wound${n > 1 ? 's' : ''} in all`, side: o.src.side, dice: [n] }); for (let k = 1; k < n && tgt.alive; k++) await wound(tgt, part, o.src, o.groups, { by }); }
  if (ok && o.strike && o.src && flag(o.src, 'venom') && tgt.alive) (o.src.st.venom = o.src.st.venom || []).push(tgt.id);
  if (ok && o.strike && o.src && flag(o.src, 'slowVenom') && part === 'rider' && tgt.alive && tgt.w < before && !tgt.slowed) { tgt.slowed = 1; G.ver++; log(`Slow-acting Venom: ${nm(tgt)} has 1 Fight and 1 Attack less for the rest of the battle.`, o.src.side); }
  if (ok && o.trollSpear && a.nat === 6 && tgt.alive) { o.groups.push({ label: 'Troll spear: a natural 6 – a second Wound', side: 'n', dice: [] }); await wound(tgt, part, o.src, o.groups, { by }); }
  // Riding Dagger (Sharkû): a Strike against him, not his Warg, that fails To Wound earns its maker a Strength 4 hit
  if (!ok && o.strike && o.src && o.src.alive && o.src.side !== tgt.side && part === 'rider' && flag(tgt, 'ridingDagger') && tgt.alive && !tgt.fx.transfix && !tgt.paralysed) await woundRoll({ src: tgt, str: 4, tgt: o.src, part: isCav(o.src) ? easier(4, o.src) : 'rider', groups: o.groups, label: `Riding Dagger S4 → ${nm(o.src)}` });
  if (o.guthwine && a.nat === 6 && !o.extra && tgt.alive) await woundRoll(Object.assign({}, o, { extra: 1, part: part === 'mount' && !tgt.mount ? 'rider' : part, label: o.label + ' (Gúthwinë)' }));
  return ok;
}
/* “If they won't talk, we'll make them squawk!” (Goblin-town): the Goblin King and Grinnah each keep one Hero they slew in combat as a prisoner (prisonerVP) */
function takePrisoner(src, t) {
  if (!src || !src.alive || armyOf(src) !== 'GT' || !['goblin_king', 'grinnah'].includes(src.uid) || src.side === t.side || G.phase !== 'fight' || !isHero(t) || isMonster(t) || src.prisoner != null) return;
  src.prisoner = t.id; log(`${nm(src)} takes ${nm(t)} prisoner.`, src.side);
}
async function wound(t, part, src, groups, opt = {}) {
  if (!t.alive) return;
  if (isCharge(t)) return woundCharge(t, groups, opt);   // it may go off
  if (part === 'pass') { if (passOn(t)) await woundPassenger(t, src, groups, opt); return; }
  if (part === 'howdah') {
    if (!t.howdah || t.howdah.w <= 0) return;
    t.howdah.w--; hurt(t); log(`The Howdah of ${nm(t)} is struck (${t.howdah.w} Wound${t.howdah.w === 1 ? '' : 's'} left).`, t.side); G.ver++;
    if (t.howdah.w <= 0) await howdahGone(t, groups);
    return;
  }
  if (part === 'mount' && isCav(t)) {
    // Home of the Horse Lords (Kingdom of Rohan army bonus): friendly models pass the Horse Lord roll on a natural 5+
    if (flag(t, 'horseLord')) { const hl = armyOf(t) === 'KR' ? 5 : 6; await rollGate(groups, t.side, 'Horse Lord', { text: nm(t), need: hl }); const r = d6(); groups.push({ label: 'Horse Lord', side: t.side, dice: [r], ok: r >= hl, res: r >= hl ? 'ignored' : '' }); if (r >= hl) return; }
    const mk = MOUNTS[t.mount.key];
    for (;;) {
      const pool = t.mount.F > 0 ? 'mount' : (flag(t, 'horseLord') || mk.mwf) && t.F > 0 ? 'rider' : null; if (!pool) break;
      if (pool === 'rider' && !flag(t, 'horseLord') && (isAI(t.side) || window.WT_TEST_FATE === 'auto')) break;   // a Hero Mount: the rider may spend his own Fate on it; the NPC keeps it for the rider
      if (!(await askFate(t, pool))) break;
      if (pool === 'mount') t.mount.F--; else t.F--; hurt(t);
      let f = d6(); if (flag(t, 'narya') && f < 4) f = d6();
      const ok = f >= 4; groups.push({ label: `Fate for ${mk.naam}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' }); if (ok) return;
    }
    hurt(t, opt.morgul ? t.mount.w : 1); t.mount.w = opt.morgul ? 0 : t.mount.w - 1;
    if (t.mount.w <= 0) { t.mount.alive = 0; log(`${nm(t)}'s ${mk.naam} is slain.`, t.side); await thrown(t, groups); }
    return;
  }
  // Master of the Dark Wild: before Fate, on a 2+ a friendly Beast within 2" may take the Wound instead
  if (flag(t, 'darkWild') && !opt.passed) {
    const bs = alive(t.side).filter(o => o !== t && kwHas(o, 'Beast') && edge(o, t) <= 2);
    if (bs.length) {
      await rollGate(groups, t.side, 'Master of the Dark Wild', { text: nm(t), need: 2 });
      const r = d6(), ok = r >= 2;
      groups.push({ label: `Master of the Dark Wild: ${nm(t)}`, side: t.side, dice: [r], ok, res: ok ? 'a Beast may take the Wound' : 'he takes it' });
      if (ok) {
        let b = null;
        if (isAI(t.side)) b = window.AI && AI.darkWild ? AI.darkWild(t, bs) : null;
        else { const q = await ask(`<h3>Master of the Dark Wild</h3><p>${esc(nm(t))} is about to suffer a Wound. A friendly Beast within 2″ may take it instead.</p><div class="btnrow col">${bs.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''} left</button>`).join('')}<button class="seal" data-v="n">${esc(nm(t).split(' ')[0])} takes it</button></div>`, t.side); b = q.v === 'n' ? null : G.models[+q.v] || null; }
        if (b && b.alive) { log(`Master of the Dark Wild: ${nm(b)} takes the Wound meant for ${nm(t)}.`, t.side); return wound(b, 'rider', src, groups, { passed: 1 }); }
      }
    }
  }
  // "Come here maggot!" (Goroth): before Fate, on a 2+ a friendly Mordor Orc within 1" takes the Wound instead
  if (flag(t, 'maggot') && !opt.passed && part !== 'mount') {
    const os = alive(t.side).filter(o => o !== t && kwHas(o, 'Mordor Orc') && edge(o, t) <= 1);
    if (os.length) {
      await rollGate(groups, t.side, '“Come here maggot!”', { text: nm(t), need: 2 });
      const r = d6(), ok = r >= 2;
      groups.push({ label: `“Come here maggot!”: ${nm(t)} (2+)`, side: t.side, dice: [r], ok, res: ok ? 'an Orc takes the Wound' : 'he takes it' });
      if (ok) {
        let b = null;
        if (isAI(t.side)) b = os.slice().sort((x, y) => isHero(x) - isHero(y) || x.w - y.w)[0];
        else { const q = await ask(`<h3>“Come here maggot!”</h3><p>${esc(nm(t))} is about to suffer a Wound. A friendly Mordor Orc within 1″ may take it instead.</p><div class="btnrow col">${os.map(o => `<button data-v="${o.id}">${esc(nm(o))}</button>`).join('')}<button class="seal" data-v="n">Goroth takes it</button></div>`, t.side); b = q.v === 'n' ? null : G.models[+q.v] || null; }
        if (b && b.alive) { log(`“Come here maggot!”: ${nm(b)} takes the Wound meant for ${nm(t)}.`, t.side); return wound(b, 'rider', src, groups, { passed: 1 }); }
      }
    }
  }
  if (kwHas(t, 'Bear') && armyOf(t) === 'BE') await rollGate(groups, t.side, 'Great Resilience', { text: nm(t), need: 6 });
  if (greatResilience(t, groups)) return;
  // The Life Guard: a Herald touching the King's Champion of his own group may spend his Fate points for him; they go first, the Champion's own point last
  if (t.uid === 'kings_champion') for (const h of alive(t.side).filter(o => flag(o, 'lifeGuard') && o.wb === t.wb && baseTouch(o, t))) while (h.F > 0) {
    if (!(await askFate(t, 'guard', h))) break;
    h.F--; hurt(h); const f = d6(), ok = f >= 4;
    groups.push({ label: `The Life Guard: Fate of a ${nm(h)}`, side: t.side, dice: [f], ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`The Life Guard: a ${nm(h)} spends Fate and saves ${nm(t)} from a Wound.`, t.side); return; }
  }
  while (fateOf(t) > 0) {
    if (!(await askFate(t, 'hero'))) break;
    const need = flag(t, 'arkenstone') ? 3 : 4;   // the Arkenstone passes Fate on a 3+
    spendFate(t); let f = d6(); if (flag(t, 'narya') && f < 4) f = d6();
    if (f < 4 && (flag(t, 'nenya') || flag(t, 'vilya'))) { groups.push({ label: `${flag(t, 'vilya') ? 'Vilya' : 'Nenya'}: ${nm(t)} re-rolls Fate`, side: t.side, dice: [f] }); f = d6(); }
    if (f === 1 && t.gear.mithril) { groups.push({ label: `Mithril Coat: ${nm(t)} re-rolls a Fate roll of 1`, side: t.side, dice: [f] }); f = d6(); }
    if (f < need && armyOf(t) === 'RMW' && kwHas(t, 'Dwarf')) { groups.push({ label: `Dwarven Resilience: ${nm(t)} re-rolls Fate`, side: t.side, dice: [f] }); f = d6(); }   // Rangers of Mirkwood
    const was = f; if (f < need) f = await askMight(t, f, need, 'Fate roll');
    const ok = f >= need, free = need === 3 && f >= 4; if (free) { t.F++; hurt(t, -1); }   // and on a 4 or better the Fate point is not spent
    groups.push({ label: `Fate ${nm(t)}${need === 3 ? ' (the Arkenstone, 3+)' : ''}`, side: t.side, dice: [f], ...raised(was, f), ok, res: ok ? free ? 'saved, the Fate point is free' : 'saved' : 'failed' });
    if (ok) { log(`${nm(t)} escapes a Wound thanks to Fate.`, t.side); return; }
  }
  // Eternal Willpower (the Undying): his Will points can be spent as Fate points (never the last one: Will of Evil). The flag may hold another name (the Necromancer, the Castellan)
  const willFate = typeof flag(t, 'eternalWill') === 'string' ? flag(t, 'eternalWill') : 'Eternal Willpower';
  while (flag(t, 'eternalWill') && t.W > 1 && t.w <= 1 && (isAI(t.side) || window.WT_TEST_FATE === 'auto' || (await ask(`<h3>${willFate}</h3><p>${esc(nm(t))} is about to suffer a Wound. Spend a Will point as a Fate point (${t.W} Will left)?</p><div class="btnrow"><button class="seal" data-v="y">Spend Will (4+ saves)</button><button data-v="n">No</button></div>`, t.side)).v === 'y')) {
    t.W--; let f = d6(); const was = f; if (f < 4) f = await askMight(t, f, 4, 'Fate roll'); const ok = f >= 4;
    groups.push({ label: `${willFate}: ${nm(t)} (Will as Fate)`, side: t.side, dice: [f], ...raised(was, f), ok, res: ok ? 'saved' : 'failed' });
    if (ok) { log(`${nm(t)} spends Will as Fate and escapes a Wound (${willFate}).`, t.side); return; }
  }
  // Sigils of Defiance: the Mûmak and the models in its Howdah prevent a Wound on a natural 6
  if (sigilsOn(t) || (t.on != null && sigilsOn(G.models[t.on]))) { await rollGate(groups, t.side, 'Sigils of Defiance', { text: nm(t), need: 6 }); const r = d6(); groups.push({ label: `Sigils of Defiance ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'prevented' : 'wounded' }); if (r === 6) { log(`Sigils of Defiance: the Wound on ${nm(t)} is prevented.`, t.side); return; } }
  // The Crown of Kings (Durin): a Wound is prevented on a natural 6
  if (flag(t, 'crownKings')) { await rollGate(groups, t.side, 'The Crown of Kings', { text: nm(t), need: 6 }); const r = d6(); groups.push({ label: `The Crown of Kings ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'prevented' : 'wounded' }); if (r === 6) { log(`The Crown of Kings: the Wound on ${nm(t)} is prevented.`, t.side); return; } }
  // Stone Troll Endurance (The Three Trolls)
  if (trollHas(t, 'endurance')) { await rollGate(groups, t.side, 'Stone Troll Endurance', { text: nm(t), need: 6 }); const r = d6(); groups.push({ label: `Stone Troll Endurance ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'ignored' : 'wounded' }); if (r === 6) { log(`Stone Troll Endurance: ${nm(t)} ignores a Wound.`, t.side); return; } }
  // Raise the Banners, the Banner of Angmar: Gundabad models ignore a Wound on a natural 6; Berserkers pass Oblivious to Pain on a 5+ instead
  const angmar = raisedBanner(t.side, 'angmar') && kwHas(t, 'Gundabad');
  if (flag(t, 'oblivious') || angmar) { const n = angmar && t.uid === 'gundabad_berserker' ? 5 : 6; await rollGate(groups, t.side, flag(t, 'oblivious') ? 'Oblivious to Pain' : 'The Banner of Angmar', { text: nm(t), need: n }); const r = d6(), ok = r >= n; groups.push({ label: `${flag(t, 'oblivious') ? 'Oblivious to Pain' : 'The Banner of Angmar'} ${nm(t)}`, side: t.side, dice: [r], ok, res: ok ? 'ignored' : 'wounded' }); if (ok) return; }
  // Plenty of Orcs: the Great Beast's Commander losing his last Wound while riding it costs the Howdah a Wound instead
  if (flag(t, 'plentyOrcs') && t.on != null && t.w <= 1) { const b = G.models[t.on]; if (b && b.alive && b.howdah && b.howdah.w > 0) { log(`Plenty of Orcs: another Orc takes command; the Howdah of ${nm(b)} suffers the Wound.`, t.side); return wound(b, 'howdah', src, groups); } }
  // “Abominations, mutations, deviations” (the Goblin King): a Wound is ignored on a natural 6
  if (singing(t, 'mutate')) { await rollGate(groups, t.side, '“Abominations, mutations, deviations”', { text: nm(t), need: 6 }); const r = d6(); groups.push({ label: `“Abominations”: ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'ignored' : 'wounded' }); if (r === 6) { log(`The song of the Goblin King: ${nm(t)} ignores the Wound.`, t.side); return; } }
  // Whipped into a frenzy (Usurpers of Edoras): a Wound on a Hill Tribesman or Hill Tribes Chieftain is ignored on a natural 6
  if (armyOf(t) === 'UE' && ['hill_tribesman', 'hill_chieftain'].includes(t.uid)) { await rollGate(groups, t.side, 'Whipped into a frenzy', { text: nm(t), need: 6 }); const r = d6(); groups.push({ label: `Whipped into a frenzy: ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'ignored' : 'wounded' }); if (r === 6) { log(`Whipped into a frenzy: ${nm(t)} ignores the Wound.`, t.side); return; } }
  // Blubbery Mass (the Goblin King): prevented on a 3+, 4+ against an Elven missile weapon; Magical Powers and Elven weapons in combat ignore it
  if (flag(t, 'blubber') && opt.by !== 'magic' && opt.by !== 'elven') { const n = opt.by === 'elfshot' ? 4 : 3; await rollGate(groups, t.side, 'Blubbery Mass', { text: nm(t), need: n }); const r = d6(), ok = r >= n; groups.push({ label: `Blubbery Mass ${nm(t)} (${n}+)`, side: t.side, dice: [r], ok, res: ok ? 'prevented' : 'wounded' }); if (ok) { log(`Blubbery Mass: the Wound does not harm ${nm(t)}.`, t.side); return; } }
  if (flag(t, 'lordRing') && (t.w <= 1 || opt.slay || opt.morgul) && await ringSustains(t, groups)) { t.lost += t.w - 1; hurt(t, t.w - 1); t.w = 1; return; }
  t.w--; t.lost++; hurt(t);
  if (t.uid === 'saruman') for (const o of alive(t.side)) unmask(o, 'is betrayed by the Wound Saruman suffers');
  if (t.gob && t.w > 0) await marauderLoss(t);
  if (opt.slay && t.w > 0) { log(`${nm(t)} cannot survive the Wound and is slain outright.`, t.side); t.lost += t.w; hurt(t, t.w); t.w = 0; }
  if (opt.morgul && t.w > 0) { log(`${opt.morgul === 'soul' ? 'Drain Soul' : 'The Morgul Blade'}: ${nm(t)} loses all remaining Wounds.`, t.side); t.lost += t.w; hurt(t, t.w); t.w = 0; }
  if (t.w <= 0 && t.foot) return chariotWrecked(t, groups);   // the Hero who rides a Chariot goes on on foot
  if (t.w <= 0) {
    if (flag(t, 'unholy')) t.weak = ['magic', 'elven', 'elfshot'].includes(opt.by) ? 1 : 0;   // Unholy Resurrection: -1
    if (src) src.kills++;
    if (src && src.alive && chalFoe(src, t) && src.M < (U(src).mwf || [0])[0]) { src.M++; log(`${nm(src)} wins the Heroic Challenge and regains a Might point.`, src.side); }
    if (src && src.alive && t.general && G.phase === 'fight' && flag(src, 'generalHunter') && src.M < (U(src).mwf || [0])[0]) { src.M++; log(`General Hunter: ${nm(src)} slays the enemy General and regains a Might point.`, src.side); }
    if (src && src.alive && src.side !== t.side && G.phase === 'fight' && G.sides[src.side].key === 'DN') hoardRoll(src, groups);
    // Power from Death (Muzgûr) and Essence Leech (Khamûl): slaying an enemy in Combat gives back a Will point spent earlier
    if (src && src.alive && src.side !== t.side && G.phase === 'fight' && (flag(src, 'powerDeath') || flag(src, 'essenceLeech')) && src.W < (U(src).mwf || [0, 0])[1]) { src.W++; log(`${flag(src, 'powerDeath') ? 'Power from Death' : 'Essence Leech'}: ${nm(src)} regains a Will point.`, src.side); }
    if (src && src.alive) await chronicler(src, t);
    if (src && src.alive && t.general && flag(src, 'herald')) src.heraldWon = 1;   // Herald of Victory: a 6" banner from now on
    goldDeath(t, src); artDeath(t, src);
    livingLore(t, src);
    await timeOfHeroes(t, src);
    if (src) t.slayer = src.id;   // Unbreakable Bond: the model that slew him is noted
    if (src && (src.uid === 'bolg' || flag(src, 'torturer')) && src.side !== t.side && G.phase === 'fight') src.deathN = (src.deathN || 0) + 1;   // The Bringer of Death: Bolg counts the enemies he kills in Combat, and so does the Keeper of the Dungeons (Torturer)
    takePrisoner(src, t);
    await scavenge(src, t, groups);   // Loot the Bodies, Tasty Fingers
    if (src && flag(src, 'precious') && t.gear.ring && G.phase === 'fight') { src.gear.ring = 1; log(`The Precious: ${nm(src)} has the One Ring again.`, src.side); }
    kill(t);
    if (t.mount && t.mount.alive && MOUNTS[t.mount.key].unit) await mountLoosesRider(t, groups);   // the rider is slain: his Great Eagle may stay and fight
    for (const n of G.models.filter(o => o.alive && o.st.passDue)) { n.st.passDue = 0; await thrownTest(n, groups); }
    if (flag(t, 'warBeast')) await beastSlain(t, groups);
  } else {
    log(`${nm(t)} is wounded (${t.w} left).`, t.side);
    if (flag(t, 'survival')) await survivalInstinct(t, groups);
    if (flag(t, 'warBeast')) await stampedeTest(t, groups);
  }
}
/* The One Ring (the Dark Lord Sauron): each time he would lose his last Wound, on a 2+ he stays with 1 Wound left */
async function ringSustains(t, groups) {
  await rollGate(groups, t.side, 'The One Ring', { text: `${nm(t)} would lose his last Wound`, need: 2 });
  let r = d6(); const was = r; if (r < 2) r = await askMight(t, r, 2, 'The One Ring (Fate of Sauron)');
  const ok = r >= 2;
  groups.push({ label: `The One Ring: ${nm(t)} (2+)`, side: t.side, dice: [r], ...raised(was, r), ok, res: ok ? 'he stays with 1 Wound' : 'the Ring is lost' });
  if (ok) log(`The One Ring sustains ${nm(t)}: he stays in the battle with 1 Wound.`, t.side);
  return ok;
}
/* Survival Instinct: every Wound that is not prevented calls for a Courage Test; a failure and it flees */
async function survivalInstinct(t, groups) {
  G.survN = (G.survN || 0) + 1;
  const ok = await courage(t, 'survival' + G.survN, groups);
  if (!ok) { log(`Survival Instinct: ${nm(t)} turns tail and flees the battle.`, t.side); goldDeath(t, null); kill(t, 'flees the battle (Survival Instinct)'); }
}
/* The Dragon's Hoard: a model slaying an enemy in Combat finds gold on a 6 */
const hoardGold = m => (G && G.sides && G.sides[m.side] && G.sides[m.side].key === 'DN' && m.gold) || 0;
function hoardRoll(src, groups) {
  const r = d6(); groups.push({ label: `The Dragon’s Hoard: ${nm(src)}`, side: src.side, dice: [r], ok: r === 6, res: r === 6 ? 'gold!' : 'no gold' });
  if (r !== 6) return;
  src.gold = (src.gold || 0) + 1; G.ver++;
  log(`The Dragon’s Hoard: ${nm(src)} claims gold from the fallen (${src.gold} gold).`, src.side);
}
/* Great Resilience (The Beornings): a Wound on a friendly Bear model is ignored on a natural 6 */
function greatResilience(t, groups) {
  if (!kwHas(t, 'Bear') || armyOf(t) !== 'BE') return false;
  const r = d6(); groups.push({ label: `Great Resilience ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'ignored' : 'wounded' });
  if (r === 6) log(`Great Resilience: ${nm(t)} shrugs off the Wound.`, t.side);
  return r === 6;
}
/* Thrown Rider rolls due from knockDown (Rules Manual p.70-71): run before anything else happens to the rider */
async function flushThrown(groups = []) {
  for (const m of G.models.filter(x => x.alive && x.st.thrownDue)) {
    m.st.thrownDue = 0; if (!m.mount) continue;
    // Sure-footed Steed (Brego): before he is parted from a living Brego, a 6 (Might may help) keeps the rider mounted and on his feet
    if (m.mount.alive && isCav(m) && flag(m, 'sureFooted')) {
      await rollGate(groups, m.side, 'Sure-footed Steed', { text: nm(m), need: 6 });
      let r = d6(); const was = r; if (r < 6) r = await askMight(m, r, 6, 'Sure-footed Steed');
      groups.push({ label: `Sure-footed Steed: ${nm(m)} (6)`, side: m.side, dice: [r], ...raised(was, r), ok: r >= 6, res: r >= 6 ? 'stays mounted' : 'thrown' });
      if (r >= 6) { m.prone = 0; setProne(m); G.ver++; log(`Sure-footed Steed: ${nm(m)} stays mounted.`, m.side); continue; }
    }
    await thrown(m, groups);
  }
}
/* the one route for a Mount that loses its rider (Rules Manual p.70 Separated Mounts): Attacks 0 flees; otherwise a Courage Test on the Mount's own Courage. A pass would leave an unridden Mount model, which the engine does not have, so the rule's fallback applies and the Mount is removed. */
async function mountLoosesRider(t, groups, passes) {
  const mt = t.mount, mk = MOUNTS[mt.key] || {};
  if (!mk.a) { mt.alive = 0; log(`${nm(t)}'s ${mk.naam || 'Mount'} has Attacks 0 and flees as soon as it has no rider.`, t.side); return; }
  if (passes) { mt.alive = 0; return standAlone(t, mt, mk); }   // Radagast Dismounts from his Great Eagle: it passes automatically
  await rollGate(groups, t.side, 'Thrown from the saddle', { text: `The Mount of ${nm(t)} takes a Courage Test; then the rider rolls`, n: 2 });
  const r = [d6(), d6()], tot = r[0] + r[1], need = mk.c || 7, pass = tot >= need;
  groups.push({ label: `Mount Courage: ${nm(t)}`, side: t.side, dice: r, ok: pass, res: pass ? 'passed' : 'fled' });
  if (mk.unit) { mt.alive = 0; log(`${nm(t)}'s ${mk.naam} takes a Courage Test (${tot} vs ${need}): ${pass ? 'it stays and fights' : 'it flees'}.`, t.side); return pass ? standAlone(t, mt, mk) : null; }
  log(`${nm(t)}'s ${mk.naam} takes a Courage Test (${tot} vs ${need}): ${pass ? 'passed' : 'failed'}. No unridden Mount model is on the table, so it is removed.`, t.side);
  mt.alive = 0;
}
/* a Mount that stays and fights without its rider: a model of its own, with the Wounds it has left, where the Cavalry model stood (or as near as there is room) */
function standAlone(t, mt, mk) {
  const n = makeModel(t.side, mk.unit, t.wb, []); n.w = mt.w; n.x = t.x + 30; n.z = t.z; n.rot = t.rot;
  let at = null;
  for (let ring = 0; ring < 8 && !at; ring++) for (let k = 0; k < (ring ? 16 : 1); k++) {
    const d = ring * .6, a = t.rot + Math.PI + k / 16 * Math.PI * 2, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d;
    if (Math.abs(x) > HALF - n.r || Math.abs(z) > HALF - n.r || terrainBlock(x, z, n.r, 1)) continue;
    if (G.models.some(o => o !== n && o.alive && o.on == null && Math.hypot(o.x - x, o.z - z) < o.r + n.r - .001 && !(o === t && ring === 0 && !t.alive))) continue;
    at = { x, z }; break;
  }
  if (!at) { G.models.pop(); log(`There is no room for the ${mk.naam}: it leaves the battle.`, t.side); return null; }
  if (mt.M != null && isHero(n)) { n.M = mt.M; n.W = mt.W; n.F = mt.F; n.tier = U(n).tier; }   // a Hero Mount keeps the Might, Will and Fate it has left
  n.x = at.x; n.z = at.z; n.st = { act: 2, moved: .001, separated: 1 };
  G.sides[t.side].start++; refigure(n); snap(n); G.ver++;
  log(`The ${mk.naam} stays and fights on without ${nm(t).split(',')[0]}.`, t.side);
  return n;
}
async function thrown(t, groups) {
  if (t.gob) return marauderThrown(t, groups);
  // Expert Rider (Rules Manual p.70 and the Cavalry rules): a Cavalry model with the rule may re-roll the dice on a Thrown Rider Test
  const expert = isCav(t) && flag(t, 'expertRider');
  const mount = t.mount, pas = t.pass ? passengerOff(t) : null;   // his Passenger is thrown too
  if (mount && mount.alive && MOUNTS[mount.key].unit) { t.mount = null; sizeModel(t); t.mount = mount; }   // the rider stands on his own base, so his Mount finds room beside him
  if (mount && mount.alive) await mountLoosesRider(t, groups);
  t.mount = null; sizeModel(t); refigure(t);
  await thrownTest(t, groups);
  if (pas) await thrownTest(pas, groups);
}
async function thrownTest(t, groups) {
  await rollGate(groups, t.side, 'Thrown Rider Test', { text: `${nm(t)}: 1 Knocked Flying, 2-5 he cannot act this turn, 6 he lands on his feet` });
  let r = d6();
  if (r < 6 && flag(t, 'expertRider')) { const r2 = d6(); groups.push({ label: `Expert Rider re-rolls the Thrown Rider Test: ${nm(t)}`, side: t.side, dice: [r, r2], ok: r2 === 6, res: 'the new roll stands' }); r = r2; }   // Expert Rider (Rules Manual p.125): re-roll any Thrown Rider Test
  if (r === 1) { groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: false, res: 'Knocked Flying' }); t.prone = 1; t.st.knocked = 1; setProne(t); await woundRoll({ str: 3, tgt: t, groups, label: 'Fall S3' }); }
  else if (r < 6) { groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: false, res: 'cannot act this turn' }); t.st.knocked = 1; }
  else groups.push({ label: `Thrown Rider ${nm(t)}`, side: t.side, dice: [r], ok: true, res: 'leaps into action' });
  G.ver++;
}
function visKill(m) { WTSND.fall(m); const g = objs[m.id]; if (g) tween(700, k => { g.rotation.z = 1.4 * ease(k); g.position.y = baseY(m) - k * .3; }, () => { g.visible = false; g.rotation.z = 0; }); }
function kill(m, how) {
  if (!m.alive) return;
  if (m.mad) sane(m);   // he falls as a casualty of his own army
  if (m.uid === 'boromir_wt') G.sides[m.side].mindFails = 1;   // Broken Mind: Boromir is slain, so Denethor fails his next test
  goldDeath(m, null); artDeath(m, null); hurtRest(m);
  m.alive = 0; G.ver++;
  // The Price of Grief (Éomer): if Théoden or Éowyn is removed as a casualty, a friendly Éomer in the army re-rolls failed To Wound rolls in Strikes for the rest of the game
  if (m.uid === 'theoden' || m.uid === 'eowyn') G.models.forEach(o => { if (o.alive && o.side === m.side && o.uid === 'eomer') o.priceGrief = 1; });
  // Claim the Throne (Freca): the enemy General falls within 6" of him
  if (m.general) for (const o of alive(other(m.side))) if (flag(o, 'claimThrone') && !o.throne && !hiddenM(o) && edge(o, m) <= 6 + 1e-6) { o.throne = 1; log(`Claim the Throne: friendly Dunland models treat ${nm(o)} as a banner (6″) from now on.`, o.side); }
  if (!/flees/.test(how || '')) { m.slain = 1; if (flag(m, 'unholy')) leaveMarker(m); }
  if (isHero(m)) for (const o of alive(other(m.side))) if (flag(o, 'moneybags') && edge(o, m) <= 3 + 1e-6) saveTheGold(o, `${nm(m)} is gone`);
  if (sel === m.id) sel = null;
  log(`${nm(m)} ${how || 'is slain'}.`, m.side);
  if (m.pass) passengerOff(m).st.passDue = 1;   // the rider is slain: his Passenger is thrown (Thrown Rider Test in wound)
  if (m.drumOf != null) takeUpDrum(m);
  if (m.gear.banner && !isHero(m)) passBanner(m);
  if (flag(m, 'narsil') && ['LA', 'NUM'].includes(G.sides[m.side].key) && G.models.some(o => o.side === m.side && o.alive && flag(o, 'shards'))) {
    G.props = G.props || []; G.props.push({ id: 300 + G.props.length, kind: 'shards', owner: null, side: m.side, x: m.x, z: m.z, r: .35 });
    log('Narsil breaks beneath its fallen king. If Isildur reaches the shards he may take them up.', m.side);
  }
  visKill(m);
  G.powers = G.powers.filter(p => p.caster !== m.id);
  newCommander(m);
}
/* the Commander of a War Beast is slain: another model in the Howdah takes his place at once (Rules Manual, War Beasts) */
function newCommander(m) {
  if (m.on == null) return;
  const b = G.models[m.on]; if (!b || !b.alive || b.cmd !== m.id) return;
  const p = ridersOf(b).filter(o => o !== m).sort((a, c) => (isHero(c) ? 1 : 0) - (isHero(a) ? 1 : 0))[0];
  if (!p) return;
  b.cmd = p.id; p.seat = 0; syncAboard(b); snap(p);
  log(`${nm(p)} takes the Commander’s place on ${nm(b)}.`, b.side);
}
/* Rules Manual p.80: a Warrior banner bearer removed as a casualty may pass his banner to a friendly Warrior in base contact
   that is not Prone or Engaged and whose profile may take a banner. That model takes the wargear its banner option gives
   and drops the rest (a Warrior of Minas Tirith drops his spear and shield). */
function passBanner(m) {
  const opt = o => (UNITS[o.uid].opts || []).find(x => x.banner && !x.up);
  const to = alive(m.side).filter(o => o !== m && !isHero(o) && !o.gear.banner && !o.prone && !engaged(o) && touching(o, m) && opt(o) && o.drumOf == null && !o.crewRole)
    .sort((a, b) => edge(a, m) - edge(b, m))[0];
  if (!to) return;
  const ex = {}, kit = kitOf(to.uid, [opt(to)], ex);
  to.gear = kit.gear; if (kit.mount && !to.mount) to.mount = kit.mount;
  if (ex.noShield) to.noShield = 1; else delete to.noShield;
  m.gear.banner = 0; G.ver++;
  log(`${nm(to)} takes up the banner of the fallen ${nm(m)}.`, m.side);
  if (objs[to.id]) refigure(to);
}
function checkExhaust(m) { if (m.W <= 0) { const n = G.powers.length; G.powers = G.powers.filter(p => !(p.caster === m.id && p.dur === 'e')); if (G.powers.length < n) log(`The lasting powers of ${nm(m)} fade.`, m.side); } }

/* ================= Animation ================= */
const tweens = [];
const tween = (dur, fn, done) => tweens.push({ t0: performance.now(), dur: reduce || FAST ? 1 : dur, fn, done });
const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
function animPath(m, pts) {
  const g = objs[m.id]; if (!g) return;
  WTSND.ride(m);
  const segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); L += d; }
  g.rotation.y = m.rot;
  tween(Math.min(1300, 250 + L * 90), k => {
    let t = ease(k) * L, i = 0; while (i < segs.length - 1 && t > segs[i]) { t -= segs[i]; i++; }
    const f = segs[i] ? t / segs[i] : 1, x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, z = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f;
    g.position.set(x, heightAt(x, z) + (flag(m, 'fly') ? Math.sin(k * Math.PI) * 2.5 : Math.abs(Math.sin(k * Math.PI * Math.max(1, Math.round(L / 1.6)))) * .1), z);
  }, () => snap(m));
}
function snap(m) { if (m.cmd != null) syncAboard(m); const g = objs[m.id]; if (g) { g.position.set(m.x, baseY(m), m.z); g.rotation.y = m.rot; } }
function snapRot(m) { const g = objs[m.id]; if (g) g.rotation.y = m.rot; }

