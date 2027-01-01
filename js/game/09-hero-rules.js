/* War Table – rules engine, part 9 of 16: special rules of Heroes, Activation, charging and dismounting. The parts share their names and load in this order (index.html). */
/* ================= Army of the Great Eye: hero rules ================= */
/* Miasmatic Presence: Warriors (both sides) within 6" of the Tainted using it take no part in Heroic Actions or Stand Fast */
const miasma = m => !isHero(m) && G && G.models && G.models.some(t => t.alive && t.fx.miasma && edge(t, m) <= 6);
/* Gothmog's Right Hand: with his Enforcer within 3", Gothmog may pay a Heroic Move or March with the Enforcer's Will */
const enforcerOf = g => g && g.uid === 'gothmog' ? alive(g.side).find(o => flag(o, 'rightHand') && edge(o, g) <= 3) : null;
const rightHandOK = (m, h) => (h === 'Heroic Move' || h === 'Heroic March') && !!enforcerOf(m) && will(enforcerOf(m)) > 0;
async function rightHand(m, h) {
  if (!rightHandOK(m, h)) return false;
  const e = enforcerOf(m);
  let use = might(m) < heroicCost(m, h);
  if (!use) use = isAI(m.side) ? true : (await ask(`<h3>Gothmog’s Right Hand</h3><p>${esc(nm(m).split(',')[0])} declares a ${h}. Pay with a Will point of ${esc(nm(e))} (${will(e)} left) instead of his own Might?</p><div class="btnrow"><button class="seal" data-v="y">Use the Enforcer’s Will</button><button data-v="n">Spend Gothmog’s Might</button></div>`, m.side)).v === 'y';
  if (!use) return false;
  spendWill(e, 1); log(`${nm(m)} declares ${h}, paid with the Will of ${nm(e)} (Gothmog’s Right Hand).`, m.side);
  return true;
}
/* With Me! and At the Double!: Gothmog may measure from his Enforcer when he is within 3" of him */
const heroReach = (h, o) => { const e = enforcerOf(h); return Math.min(edge(o, h), e ? edge(o, e) : Infinity); };
/* Master of Battle (Gothmog): when an enemy Hero within 6" declares a Heroic Action, on a 2+ he may declare the same one for free */
async function masterOfBattle(dec, phase, groups) {
  const free = new Set();
  for (const g of alive().filter(o => flag(o, 'masterBattle') && !o.fx.transfix && !o.st.knocked && !o.paralysed)) {
    for (const [id, h] of Object.entries(dec)) {
      if (dec[g.id]) break;
      const e = G.models[id]; if (e.side === g.side || edge(e, g) > 6) continue;
      if (phase !== 'fight' && engaged(g) && (h === 'Heroic Move' || h === 'Heroic March')) continue;
      if (phase === 'fight' && !G.fights.some(f => f[g.side].includes(g.id))) continue;
      await rollGate(groups, g.side, 'Master of Battle', { text: `${nm(g)} answers the ${h} of ${nm(e)}`, need: flag(g, 'masterBattle') });
      const r = d6(), ok = r >= flag(g, 'masterBattle');
      groups.push({ label: `Master of Battle: ${nm(g)} answers ${nm(e)}'s ${h} (${flag(g, 'masterBattle')}+)`, side: g.side, dice: [r], ok, res: ok ? 'free' : 'not free' });
      const canPay = canDeclare(g, h, phase);
      if (!ok && !canPay) continue;
      let go;
      if (isAI(g.side)) go = ok ? true : (window.AI && AI.masterOfBattle ? AI.masterOfBattle(g, h, phase) : false);
      else go = (await ask(`<h3>Master of Battle</h3><p>${esc(nm(e))} declares a ${h} within 6″ of ${esc(nm(g).split(',')[0])}. ${ok ? `He rolled ${r}: he may declare a ${h} too, <b>for free</b>.` : `He rolled ${r}: he may still declare a ${h} for a Might point.`}</p><div class="btnrow"><button class="seal" data-v="y">Declare ${h}</button><button data-v="n">No</button></div>`, g.side)).v === 'y';
      if (!go) continue;
      dec[g.id] = h;
      if (ok) { free.add(g.id); log(`Master of Battle: ${nm(g)} answers with a ${h} of his own, for free.`, g.side); }
    }
  }
  return free;
}
/* Cool-headed (Thorin III Stonehelm): when an enemy declared a Heroic Action after him, he may change the type of his own.
   `at` says when each Hero declared (a higher number is later); a Hero without a number answered through Master of Battle, after everyone */
async function coolHeaded(dec, phase, at) {
  const when = id => at[id] == null ? Infinity : at[id];
  for (const m of alive().filter(o => flag(o, 'coolHeaded') && dec[o.id])) {
    const later = Object.keys(dec).filter(id => G.models[id].side !== m.side && when(id) > when(m.id)); if (!later.length) continue;
    const now = dec[m.id], opts = HEROIC[phase].filter(h => h !== now && canDeclare(m, h, phase)); if (!opts.length) continue;
    const said = later.map(id => ({ m: G.models[id], h: dec[id] }));
    const h = isAI(m.side) ? (window.AI && AI.coolHeaded ? AI.coolHeaded(m, now, opts, said) : now)
      : (await ask(`<h3>Cool-headed</h3><p>${said.map(o => `${esc(nm(o.m))} declares ${o.h}`).join(', ')}. ${esc(nm(m))} declared ${now}. He may change it.</p><div class="btnrow col"><button class="seal" data-v="">Keep ${now}</button>${opts.map(o => `<button data-v="${o}">${o}</button>`).join('')}</div>`, m.side)).v;
    if (!opts.includes(h)) continue;
    dec[m.id] = h; log(`Cool-headed: ${nm(m)} changes his ${now} into ${h}.`, m.side);
  }
}
/* Sap Fortitude: an enemy Hero within 6" of the Dwimmerlaik using it must pass an Intelligence Test or its Heroic Action is cancelled */
/* Imposing Presence (the Mûmak War Leader on his Royal War Mûmak): the first enemy Heroic Move each turn within 12" of the Mûmak
   is cancelled on a 4+, and its Might point is lost */
function imposingPresence(dec) {
  const groups = [];
  for (const [id, h] of Object.entries(dec)) {
    if (h !== 'Heroic Move') continue;
    const m = G.models[id], wl = alive(other(m.side)).find(o => flag(o, 'imposing') && o.on != null && G.models[o.on] && G.models[o.on].alive);
    if (!wl || G.sides[wl.side].imposed === G.turn) continue;
    const b = G.models[wl.on]; if (edge(b, m) > 12) continue;
    G.sides[wl.side].imposed = G.turn;
    const r = d6(), ok = r >= 4; groups.push({ label: `Imposing Presence: ${nm(m)}'s Heroic Move (4+ cancels)`, side: wl.side, dice: [r], ok, res: ok ? 'cancelled' : 'goes ahead' });
    if (ok) { delete dec[id]; log(`Imposing Presence: ${nm(m)}'s Heroic Move is cancelled by ${nm(wl)}, and the Might is lost.`, wl.side); }
  }
  if (groups.length) tray('Imposing Presence', groups);
}
/* The Lord of Blades (Amdûr): when an enemy Hero in a fight with him declares a Heroic Strike, he declares one for free
   (one already declared is changed to it; the Might spent on it is lost) */
function lordOfBlades(dec, phase) {
  if (phase !== 'fight') return;
  for (const a of alive().filter(o => flag(o, 'lordBlades'))) {
    if (dec[a.id] === 'Heroic Strike') continue;
    const foe = Object.entries(dec).find(([id, h]) => h === 'Heroic Strike' && G.models[id].side !== a.side && touching(G.models[id], a));
    if (!foe) continue;
    dec[a.id] = 'Heroic Strike'; log(`The Lord of Blades: ${nm(G.models[foe[0]])} declares a Heroic Strike, so ${nm(a)} declares one for free.`, a.side);
  }
}
async function sapFortitude(dec) {
  const groups = [];
  for (const [id, h] of Object.entries(dec)) {
    const m = G.models[id], dw = alive(other(m.side)).find(d => d.fx.sap && edge(d, m) <= 6); if (!dw) continue;
    await intGate(m, groups);
    if (!intTest(m, groups)) { delete dec[id]; log(`Sap Fortitude: ${nm(m)}'s ${h} is cancelled by ${nm(dw)}, and the Might is lost.`, dw.side); }
  }
  if (groups.length) tray('Sap Fortitude', groups);
}
/* the Will abilities of the named Ringwraiths: 1 Will each, at the start of the Move Phase or the Fight Phase, until the End Phase
   (never their last Will point: at 0 Will a Ringwraith is banished) */
const WRAITH_WILL = {
  move: [
    ['arcanaLeech', 'arcana', 'Arcana Leech', 'Until the End Phase he regains a Will point every time another model successfully casts a power within 6″.'],
    ['pall', 'pall', 'Pall of Darkness', 'Until the End Phase, shots at him or at any model within 6″ of him only hit on a 6.'],
    ['sapFort', 'sap', 'Sap Fortitude', 'Until the End Phase, an enemy Hero within 6″ declaring a Heroic Action must pass an Intelligence Test or it is cancelled and the Might lost.'],
    ['miasma', 'miasma', 'Miasmatic Presence', 'Until the End Phase, Warriors of both sides within 6″ get no Stand Fast! and take no part in Heroic Actions.'],
    ['poisonMaster', 'poisons', 'Master of Poisons', 'Until the End Phase, friendly models with Poisoned Attacks within 6″ re-roll all failed To Wound rolls with them.']],
  fight: [
    ['mimicry', 'mimic', 'Combat Mimicry', 'Choose an enemy he is fighting: until the End Phase he may use its Fight, Attacks and Strength.'],
    ['essenceLeech', 'essence', 'Essence Leech', 'Until the End Phase he gains +1 Fight, Strength or Attacks.'],
    ['ruleFear', 'ruleFear', 'Rule Through Fear', 'Until the End Phase, friendly Warriors treat him as a banner with a range of 6″.']]
};
const wraithUseful = (m, k) => {
  const foes = alive(other(m.side)), near = (o, r) => edge(o, m) <= r;
  if (k === 'arcanaLeech') return m.W < (U(m).mwf || [0, 0])[1] && alive().some(o => o !== m && U(o).powers && near(o, 12));
  if (k === 'pall') return foes.some(o => o.gear.missile && !engaged(o));
  if (k === 'sapFort') return foes.some(o => isHero(o) && might(o) > 0 && near(o, 14));
  if (k === 'miasma') return foes.some(o => !isHero(o) && near(o, 14)) && foes.some(o => isHero(o) && near(o, 18));
  if (k === 'poisonMaster') return alive(m.side).some(o => flag(o, 'poisoned') && near(o, 6));
  if (k === 'mimicry') return foes.some(o => touching(o, m) && (S(o).f > S(m).f || S(o).a > S(m).a || S(o).s > S(m).s));
  if (k === 'essenceLeech') return engaged(m);
  if (k === 'ruleFear') return alive(m.side).some(o => !isHero(o) && near(o, 6) && engaged(o));
  return false;
};
async function wraithWills(phase) {
  for (const m of alive().filter(o => flag(o, 'willOfEvil'))) for (const [k, fx, naam, txt] of WRAITH_WILL[phase]) {
    if (!flag(m, k) || m.fx[fx] || m.fx.transfix || m.paralysed || will(m) < 2 || !wraithUseful(m, k)) continue;
    let ch = null;
    if (isAI(m.side)) ch = window.AI && AI.wraithWill ? AI.wraithWill(m, k) : null;
    else {
      let extra = '';
      if (k === 'mimicry') extra = `<div class="btnrow col">${alive(other(m.side)).filter(o => touching(o, m)).map(o => `<button data-v="${o.id}">${esc(nm(o))} · F${S(o).f} A${S(o).a} S${S(o).s}</button>`).join('')}<button class="seal" data-v="n">Not now</button></div>`;
      else if (k === 'essenceLeech') extra = `<div class="btnrow"><button data-v="f">+1 Fight</button><button data-v="s">+1 Strength</button><button data-v="a">+1 Attack</button><button class="seal" data-v="n">Not now</button></div>`;
      else extra = `<div class="btnrow"><button class="seal" data-v="y">Spend a Will point</button><button data-v="n">Not now</button></div>`;
      const r = await ask(`<h3>${esc(nm(m))}: ${naam}</h3><p>${txt}</p><p class="muted">Costs 1 Will point (${will(m)} left).</p>${extra}`, m.side);
      ch = r.v === 'n' ? null : r.v;
    }
    if (!ch) continue;
    spendWill(m, 1);
    if (k === 'mimicry') { const o = G.models[+ch]; if (!o || !o.alive) continue; const st = S(o); m.fx.mimic = { f: st.f, a: st.a, s: st.s, of: o.id }; log(`Combat Mimicry: ${nm(m)} mirrors ${nm(o)} (Fight ${st.f}, Attacks ${st.a}, Strength ${st.s}).`, m.side); }
    else if (k === 'essenceLeech') { m.fx.essence = ch; log(`Essence Leech: ${nm(m)} gains +1 ${{ f: 'Fight', s: 'Strength', a: 'Attack' }[ch]} until the End Phase.`, m.side); }
    else { m.fx[fx] = 1; log(`${naam}: ${nm(m)} spends a Will point.`, m.side); }
    G.ver++;
  }
}
/* Seeping Decay (the Tainted): at the start of the Fight Phase, a natural 6 wounds each non-Spirit model in base contact with him */
async function seepingDecay() {
  for (const t of alive().filter(o => flag(o, 'seeping'))) {
    const near = alive().filter(o => o !== t && !kwHas(o, 'Spirit') && touching(o, t)); if (!near.length) continue;
    const groups = [];
    for (const o of near) {
      const parts = isCav(o) ? ['rider', 'mount'] : ['rider'];
      for (const part of parts) {
        if (!o.alive || (part === 'mount' && !isCav(o))) continue;
        await rollGate(groups, t.side, 'Seeping Decay', { text: `A D6 for every model touching ${nm(t)}: a 6 wounds`, need: 6 });
        const r = d6(); groups.push({ label: `Seeping Decay: ${part === 'mount' ? MOUNTS[o.mount.key].naam : nm(o)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'a Wound' : 'untouched' });
        if (r === 6) await wound(o, part, t, groups);
      }
    }
    tray('Seeping Decay', groups); G.ver++;
  }
}
/* The time of the Orc has come (Gothmog): once per game, at the start of a Fight Phase */
async function timeOfTheOrc() {
  for (const g of alive().filter(o => flag(o, 'timeOfOrc'))) {
    const sd = G.sides[g.side]; if (sd.orcTimeUsed || g.fx.transfix || g.paralysed) continue;
    const orcs = alive(g.side).filter(o => kwHas(o, 'Mordor Orc') && edge(o, g) <= orcTimeRange(g) && G.fights.some(f => f[g.side].includes(o.id) || f.sup[g.side].includes(o.id)));
    if (!orcs.length) continue;
    let go;
    if (isAI(g.side)) go = window.AI && AI.orcTime ? AI.orcTime(g, orcs) : orcs.length >= 4;
    else go = (await ask(`<h3>The time of the Orc has come</h3><p>Once per game: until the end of the turn, friendly Mordor Orcs ${orcTimeRange(g) === Infinity ? 'anywhere on the battlefield' : `within 12″ of ${esc(nm(g).split(',')[0])}`} re-roll failed To Wound rolls in their Strikes. ${orcs.length} of them ${orcs.length > 1 ? 'are' : 'is'} fighting now.</p><div class="btnrow"><button class="seal" data-v="y">Declare it</button><button data-v="n">Not yet</button></div>`, g.side)).v === 'y';
    if (!go) continue;
    sd.orcTimeUsed = 1; sd.orcTime = G.turn; log('“The time of the Orc has come!” Mordor Orcs ' + (orcTimeRange(g) === Infinity ? 'everywhere' : 'near Gothmog') + ' re-roll failed To Wound rolls this turn.', g.side); G.ver++;
  }
}
/* Dunlending War Cry (Army of Dunland): once per game, at the start of a Fight Phase */
async function dunlendingWarCry() {
  for (const t of alive().filter(o => flag(o, 'warCry') && armyOf(o) === 'DUN' && !hiddenM(o))) {
    const sd = G.sides[t.side]; if (sd.warCryUsed) continue;
    const men = alive(t.side).filter(o => kwHas(o, 'Dunland') && edge(o, t) <= flag(t, 'warCry') && G.fights.some(f => f[t.side].includes(o.id) || f.sup[t.side].includes(o.id)));
    if (!men.length) continue;
    const go = isAI(t.side) ? !!(window.AI && AI.warCry && AI.warCry(t, men))
      : (await ask(`<h3>Dunlending War Cry</h3><p>Once per game: until the end of the turn, friendly Dunland models within 12″ of ${esc(nm(t).split(' ')[0])} have +1 To Wound in their Strikes. ${men.length} of them ${men.length > 1 ? 'are' : 'is'} fighting now.</p><div class="btnrow"><button class="seal" data-v="y">Sound the war cry</button><button data-v="n">Not yet</button></div>`, t.side)).v === 'y';
    if (!go) continue;
    sd.warCryUsed = 1; sd.warCry = G.turn; log('Dunlending War Cry: Dunland models near Thrydan have +1 To Wound in their Strikes this turn.', t.side); G.ver++;
  }
}
/* Lethal Toxins (The Serpent Horde): once per game, at the start of a Fight Phase, an Active ability of Suladân. Friendly Harad models have Bane of Kings
   until the End Phase (02, flag 'baneKings') */
async function lethalToxins() {
  for (const t of alive().filter(o => o.uid === 'suladan' && armyOf(o) === 'SH' && !hiddenM(o))) {
    const sd = G.sides[t.side]; if (sd.toxins || t.fx.transfix || t.paralysed) continue;
    const men = alive(t.side).filter(o => kwHas(o, 'Harad') && !flag(o, 'baneKings') && G.fights.some(f => f[t.side].includes(o.id) || f.sup[t.side].includes(o.id)));
    if (!men.length) continue;
    const go = isAI(t.side) ? !!(window.AI && AI.lethalToxins && AI.lethalToxins(t, men))
      : (await ask(`<h3>Lethal Toxins</h3><p>Once per game: until the End Phase, all friendly Harad models have Bane of Kings and re-roll failed To Wound rolls. ${men.length} of them ${men.length > 1 ? 'are' : 'is'} fighting now.</p><div class="btnrow"><button class="seal" data-v="y">Use the toxins</button><button data-v="n">Not yet</button></div>`, t.side)).v === 'y';
    if (!go) continue;
    sd.toxins = G.turn; log('Lethal Toxins: Harad models re-roll failed To Wound rolls until the End Phase.', t.side); G.ver++;
  }
}
/* Seize Command (Umbar), in the End Phase: a General with a single Wound remaining, within 3" and in sight of a friendly Hasharin (not himself), may be
   removed as a casualty. Another Hero of the highest Heroic Tier left is then the General, and only he counts for Victory Points.
   seizeHeirs: the Heroes to choose from, empty when the rule cannot be used */
function seizeHeirs(side) {
  const gen = G.models[G.sides[side].general];
  if (G.sides[side].key !== 'UMB' || !gen || !gen.alive || gen.w !== 1 || !alive(side).some(h => h !== gen && h.uid === 'hasharin' && edge(h, gen) <= 3 + 1e-6 && canSee(h, gen))) return [];
  const hs = mustered(side).filter(o => o !== gen && isHero(o)), rank = o => TIERS[o.tier || 'minor'].rank, top = Math.max(...hs.map(rank));
  return hs.filter(o => rank(o) === top);
}
async function seizeCommand() {
  for (const side of ['good', 'evil']) for (let hs = seizeHeirs(side); hs.length; hs = seizeHeirs(side)) {
    const gen = G.models[G.sides[side].general];
    const ch = isAI(side) ? (window.AI && AI.seizeCommand ? AI.seizeCommand(gen, hs) : null)
      : (await ask(`<h3>Seize Command</h3><p>${esc(nm(gen))}, your General, has a single Wound remaining and a Hasharin is at his side. Remove him as a casualty and make another Hero the General? The old General no longer counts for Victory Points.</p><div class="btnrow col">${hs.map(o => `<button data-v="${o.id}">${esc(nm(o))} · ${o.w} Wound${o.w > 1 ? 's' : ''}</button>`).join('')}<button class="seal" data-v="n">Keep ${esc(nm(gen).split(',')[0])} as the General</button></div>`, side)).v;
    const next = ch == null || ch === 'n' ? null : hs.find(o => o.id === +ch); if (!next) break;
    gen.general = 0; next.general = 1; G.sides[side].general = next.id;
    kill(gen, 'falls to the blade of a Hasharin'); log(`Seize Command: ${nm(next)} is the new General.`, side); G.ver++; refresh();
  }
}
/* She is always hungry (Shelob): at the start of her Activation, not Engaged, she may eat a friend within 1" to re-roll one Duel dice this turn */
async function shelobHungry(m) {
  if (engaged(m) || m.fx.hungry) return;
  const food = alive(m.side).filter(o => o !== m && edge(o, m) <= 1); if (!food.length) return;
  let v = null;
  if (isAI(m.side)) v = window.AI && AI.shelobFeed ? AI.shelobFeed(m, food) : null;
  else { const q = await ask(`<h3>She is always hungry</h3><p>Shelob may kill a friendly model within 1″. If she does, until the end of the turn she may re-roll a single dice in any Duel Roll.</p><div class="btnrow col">${whoBtns(food)}<button class="seal" data-v="n">Let it live</button></div>`, m.side); v = q.v === 'n' ? null : G.models[+q.v] || null; }
  if (!v || !v.alive) return;
  kill(v, 'is devoured by Shelob'); m.fx.hungry = 1; G.ver++;
}
/* Swift Hunter (Cirith Ungol): while Heroic Actions are declared in the Move Phase, Shelob may kill a friend within 1" to declare a Heroic Move for free,
   without With Me!. said: what the NPC has declared already, for the question to the player */
async function swiftHunter(side, dec, at, said = []) {
  for (const m of alive(side).filter(o => o.uid === 'shelob' && armyOf(o) === 'CU' && !dec[o.id] && !o.paralysed && !hiddenM(o) && canDeclare(o, 'Heroic Move', 'move', true))) {
    const food = alive(side).filter(o => o !== m && !hiddenM(o) && edge(o, m) <= 1); if (!food.length) continue;
    let v;
    if (isAI(side)) v = window.AI && AI.swiftHunter ? AI.swiftHunter(m, food) : null;
    else { const q = await ask(`<h3>Swift Hunter</h3><p>Shelob may kill a friendly model within 1″. If she does, she declares a Heroic Move for free, without With Me!</p>${said.length ? `<p class="npcsay">The NPC declares: ${said.map(esc).join(' · ')}</p>` : ''}<div class="btnrow col">${whoBtns(food)}<button class="seal" data-v="n">Let it live</button></div>`, side); v = q.v === 'n' ? null : G.models[+q.v] || null; }
    if (!v || !v.alive) continue;
    kill(v, 'is devoured by Shelob'); m.st.swiftHunter = 1; dec[m.id] = 'Heroic Move'; at[m.id] = 0; G.ver++;
  }
}
/* Adaptive Fighter (Gorbag): having won, he backs one enemy of the Combat away in the direction he chooses before the others Back Away */
function adaptiveSpot(l, g) {
  const mates = alive(g.side).filter(o => o !== g);
  let best = null;
  for (let k = 0; k < 36; k++) {
    const a = k * Math.PI / 18, x = l.x + Math.sin(a) * BACK, z = l.z + Math.cos(a) * BACK;
    if (!clearOfFoes(l, x, z) || !backLineOk(l, l.x, l.z, x, z) || inTheWay(l, l.x, l.z, x, z, l.r, null).length) continue;
    // where he is most surrounded by Gorbag's side and furthest from his own friends
    const v = mates.filter(o => Math.hypot(o.x - x, o.z - z) - o.r - l.r <= 2).length * 2 - alive(l.side).filter(o => o !== l && Math.hypot(o.x - x, o.z - z) <= 3).length;
    if (!best || v > best.v) best = { x, z, mw: [], v };
  }
  return best;
}
/* Horn of the Hammerhand (Erkenbrand): once per game at the start of a Move Phase; until the End Phase enemies within 24" have -1 on Courage Tests */
async function hammerhandHorn() {
  for (const e of alive().filter(m => flag(m, 'hammerhand') && !m.hornBlown && !m.fx.transfix && !m.paralysed && !hiddenM(m))) {
    const foe = other(e.side), near = alive(foe).filter(o => edge(o, e) <= 24).length; if (!near) continue;
    const go = isAI(e.side) ? !!G.sides[foe].broken && near >= 3
      : (await ask(`<h3>Horn of the Hammerhand</h3><p>Once per game: until the End Phase, enemies within 24″ of ${esc(nm(e))} suffer -1 on Courage Tests (${near} now in range). Blow it this turn?</p><div class="btnrow"><button data-v="y">Blow the Horn</button><button class="seal" data-v="n">Not now</button></div>`, e.side)).v === 'y';
    if (go) { e.hornBlown = G.turn; log(`${nm(e)} blows the Horn of the Hammerhand: enemies within 24″ have -1 on Courage Tests this turn.`, e.side); }
  }
}
/* "The horn of Helm Hammerhand shall sound in the deep; one last time" (Ride Out): once per game at the start of a Move Phase; friendly Cavalry cause Terror until the end of the turn */
async function deepHorn() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s]; if (sd.key !== 'RO' || sd.deepHorn) continue;
    const cav = alive(s).filter(m => isCav(m) && !hiddenM(m)), near = cav.filter(m => alive(other(s)).some(o => edge(o, m) <= 10)).length; if (!cav.length) continue;
    const go = isAI(s) ? near * 2 >= cav.length
      : (await ask(`<h3>The horn of Helm Hammerhand</h3><p>Once per game: until the end of the turn friendly Cavalry (${cav.length} model${cav.length > 1 ? 's' : ''}) cause Terror. Sound it this turn?</p><div class="btnrow"><button data-v="y">Sound the horn</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (go) { sd.deepHorn = G.turn; G.ver++; log('The horn of Helm Hammerhand sounds in the deep, one last time: friendly Cavalry cause Terror this turn.', s); }
  }
}
/* "Death!" (Riders of Théoden): once per game at the start of a Fight Phase, an Active ability of Théoden: each friendly Rohan Hero within 12" of him may
   declare a free Heroic Combat or Heroic Strike (if he has it) this phase */
async function deathCry() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], t = alive(s).find(m => m.uid === 'theoden' && !hiddenM(m)); if (sd.key !== 'RT' || sd.death || !t || t.fx.transfix || t.paralysed) continue;
    const hs = alive(s).filter(m => isHero(m) && kwHas(m, 'Rohan') && !hiddenM(m) && (m === t || edge(m, t) <= 12) && G.fights.some(f => f[s].includes(m.id) || f.sup[s].includes(m.id))); if (!hs.length) continue;
    const go = isAI(s) ? hs.length >= Math.min(3, alive(s).filter(isHero).length)
      : (await ask(`<h3>“Death!”</h3><p>Once per game: each friendly Rohan Hero within 12″ of Théoden may declare a free Heroic Combat or Heroic Strike this phase (now fighting: ${esc(hs.map(m => nm(m).split(',')[0]).join(', '))}). Use it now?</p><div class="btnrow"><button data-v="y">Death!</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (!go) continue;
    sd.death = G.turn; for (const m of hs) m.st.death = 1;
    log('“Death!”: Théoden lets the Heroes of Rohan declare a free Heroic Combat or Heroic Strike.', s);
  }
}
/* Look to the Sun (Riders of Éomer): once per game, when his side starts to Activate in the Move Phase, while Gandalf is alive. Until the end of the
   turn enemies in or Supporting a Combat with friendly Cavalry that Charged this turn have -1 to their Duel Rolls (sunInEyes, in openCombat) */
async function lookToTheSun(side) {
  await chargeOfEorl(side);
  const sd = G.sides[side], gandalf = alive(side).find(m => m.uid === 'gandalf_white' && !hiddenM(m));
  if (sd.key !== 'RE' || sd.sun || !gandalf) return;
  const riders = alive(side).filter(m => isCav(m) && !hiddenM(m)), ready = riders.filter(m => !engaged(m) && alive(other(side)).some(o => edge(o, m) <= S(m).mv));
  const go = isAI(side) ? ready.length >= Math.min(4, Math.ceil(riders.length / 2)) && ready.length > 0
    : (await ask(`<h3>Look to the Sun</h3><p>Once per game: until the end of the turn, enemies in Combat with your Cavalry that Charges this turn suffer -1 to their Duel Rolls (${ready.length} rider${ready.length === 1 ? '' : 's'} within reach of an enemy now). Use it this turn?</p><div class="btnrow"><button data-v="y">Look to the Sun</button><button class="seal" data-v="n">Not now</button></div>`, side)).v === 'y';
  if (go) { sd.sun = G.turn; log('Look to the Sun: until the end of the turn, enemies facing Cavalry that Charged have -1 to their Duel Rolls.', side); }
}
/* The Charge of Eorl (Fields of Celebrant): once per game at the same moment, while Eorl is alive and mounted. Until the end of the turn his Cavalry must
   Charge when they Move, if able (forcedCharges), and re-roll failed To Wound rolls in Strikes if they Charged (woundRoll) */
async function chargeOfEorl(side) {
  const sd = G.sides[side], eorl = alive(side).find(m => m.uid === 'eorl' && !hiddenM(m) && isCav(m));
  if (sd.key !== 'FC' || sd.eorl || !eorl) return;
  const riders = alive(side).filter(m => isCav(m) && !hiddenM(m)), ready = riders.filter(m => !engaged(m) && alive(other(side)).some(o => edge(o, m) <= S(m).mv));
  const go = isAI(side) ? ready.length >= Math.min(4, Math.ceil(riders.length / 2)) && ready.length > 0
    : (await ask(`<h3>The Charge of Eorl</h3><p>Once per game: until the end of the turn your Cavalry must Charge when they Move, if able, and re-roll failed To Wound rolls in Strikes if they Charged (${ready.length} rider${ready.length === 1 ? '' : 's'} within reach of an enemy now). Use it this turn?</p><div class="btnrow"><button data-v="y">The Charge of Eorl</button><button class="seal" data-v="n">Not now</button></div>`, side)).v === 'y';
  if (go) { sd.eorl = G.turn; log('The Charge of Eorl: until the end of the turn his Cavalry must Charge if able, and re-roll failed To Wound rolls if they Charged.', side); }
}
/* To Arms! (young Thorin): once per game at the start of his Activation. Until the end of the turn friendly Erebor models within 3" of him have +1 Strength (S) */
async function toArms(m) {
  const near = alive(m.side).filter(o => kwHas(o, 'Erebor') && !hiddenM(o) && (o === m || edge(o, m) <= 3)), foes = alive(other(m.side)).filter(o => !hiddenM(o));
  const ready = near.filter(o => engaged(o) || foes.some(e => edge(e, o) <= S(o).mv));
  if (!foes.some(e => edge(e, m) <= 24)) return;   // nobody near enough for this turn: do not ask
  const go = isAI(m.side) ? ready.length >= 3
    : (await ask(`<h3>To Arms!</h3><p>Once per game: until the end of the turn all friendly Erebor models within 3″ of ${esc(nm(m))} have +1 Strength (${near.length} now within 3″, ${ready.length} of them in combat or within reach of an enemy). Use it this turn?</p><div class="btnrow"><button data-v="y">To Arms!</button><button class="seal" data-v="n">Not now</button></div>`, m.side)).v === 'y';
  if (go) { G.sides[m.side].toArms = G.turn; G.ver++; log(`To Arms! Until the end of the turn Erebor models within 3″ of ${nm(m)} have +1 Strength.`, m.side); }
}
const sunInEyes = (m, foes) => { const o = other(m.side); return G.sides[o].sun === G.turn && foes.some(c => isCav(c) && c.st.charged) ? 1 : 0; };
/* Piercing Cry (The Eagles): once per game at the start of a Move Phase, while Gwaihir lives. Enemies within 6" of him then cannot Charge this turn */
const cried = m => m.noCharge === G.turn;
async function piercingCry() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s], g = alive(s).find(m => m.uid === 'gwaihir' && !hiddenM(m)); if (sd.key !== 'EG' || sd.cry || !g) continue;
    const near = alive(other(s)).filter(o => !hiddenM(o) && !o.engine && !engaged(o) && edge(o, g) <= 6); if (!near.length) continue;
    const go = isAI(s) ? near.reduce((a, o) => a + (U(o).hero ? 60 : U(o).pts), 0) >= 60
      : (await ask(`<h3>Piercing Cry</h3><p>Once per game: enemies within 6″ of ${esc(nm(g))} cannot Charge this turn (${near.length} free enem${near.length === 1 ? 'y' : 'ies'} now in range). Use it this turn?</p><div class="btnrow"><button data-v="y">Piercing Cry</button><button class="seal" data-v="n">Not now</button></div>`, s)).v === 'y';
    if (!go) continue;
    sd.cry = G.turn; for (const o of alive(other(s))) if (!hiddenM(o) && edge(o, g) <= 6) o.noCharge = G.turn;
    log(`Piercing Cry: enemies within 6″ of ${nm(g)} cannot Charge this turn.`, s);
  }
}
async function invokeBruinen() {
  for (const s of ['good', 'evil']) {
    const sd = G.sides[s];
    if (sd.key !== 'RIV' || sd.bruinen || !sd.broken || !alive(s).some(m => m.uid === 'elrond' || m.uid === 'arwen')) continue;
    const spots = bruinenSpots(s); if (!spots.length) continue;
    let pick = null;
    if (isAI(s)) pick = window.AI && AI.bruinen ? AI.bruinen(s, spots) : spots[0];
    else {
      const top = [], used = new Set();
      for (const p of spots) { const k = p.hit.slice().sort().join(','); if (used.has(k)) continue; used.add(k); top.push(p); if (top.length === 4) break; }
      const r = await ask(`<h3>Invoke the Bruinen</h3><p>Your army is Broken. Once per game the river can rise: every enemy within 3″ of the marker rolls a D6 and on its Strength or more, or a 6, suffers a Strength 4 hit and is knocked Prone.</p>
        <div class="btnrow">${top.map((p, i) => `<button ${i ? '' : 'class="seal"'} data-v="${i}">Near ${esc(nm(G.models[p.hit[0]]))}: ${p.hit.length} enem${p.hit.length === 1 ? 'y' : 'ies'}</button>`).join('')}<button data-v="n">Not now</button></div>`, s);
      if (r.v !== 'n') pick = top[+r.v];
    }
    if (!pick) continue;
    sd.bruinen = G.turn;
    const by = G.models[pick.by], groups = [];
    log(`Invoke the Bruinen: ${nm(by)} calls the river, and the flood rises around ${pick.hit.length} enem${pick.hit.length === 1 ? 'y' : 'ies'}.`, s);
    for (const id of pick.hit) {
      const o = G.models[id]; if (!o.alive) continue;
      await rollGate(groups, s, 'Invoke the Bruinen', { text: 'A D6 for every enemy in the flood', n: pick.hit.length });
      const r = d6(), str = bruinenStr(o), ok = r === 6 || r >= str;
      groups.push({ label: `Bruinen: ${nm(o)} (S${str})`, side: s, dice: [r], ok, res: ok ? 'swept' : 'withstands' });
      if (!ok) continue;
      await woundRoll({ src: by, str: 4, tgt: o, groups, label: `Bruinen S4 → ${nm(o)}`, noMight: 1 });
      if (!o.alive) continue;
      knockDown(o); await flushThrown(groups);   // Thrown Rider roll, rider Knocked Flying on a 1
    }
    tray('Invoke the Bruinen', groups); G.ver++; refresh();
  }
}
/* Ursine Fury (The Beornings): before Heroic Actions, a D6 per friendly Bear model; any natural 6 makes charging Terror models harder this turn */
async function ursineFury() {
  for (const s of ['good', 'evil']) {
    if (G.sides[s].key !== 'BE') continue;
    const bears = alive(s).filter(m => kwHas(m, 'Bear')); if (!bears.length) continue;
    await rollGate(null, s, 'Ursine Fury', { need: 6, n: bears.length });
    const dice = bears.map(() => d6()), ok = dice.includes(6);
    tray('Ursine Fury', [{ label: `Ursine Fury: ${bears.map(b => nm(b)).join(', ')}`, side: s, dice, ok, res: ok ? 'a 6: -1 to charge Terror' : 'no 6' }]);
    if (ok) { G.sides[s].ursine = G.turn; log('Ursine Fury: this turn enemy models suffer -1 on Courage Tests to charge a model with Terror.', s); }
  }
}
async function startMovePhase() {
  G.phase = 'move'; G.mv = { sub: 'normal', queue: [], hero: null }; G.active = G.priority; refresh();
  for (const e of alive().filter(m => m.engine)) e.st.pushers = alive(e.side).filter(o => o !== e && !o.engine && o.on == null && baseTouch(o, e)).map(o => o.id);
  await ursineFury();
  await drumsInTheDeep(); await stoicDefence();
  await invokeBruinen();
  await hammerhandHorn(); await deepHorn();
  await piercingCry();
  await kardushRites();
  await temptationOfSauron();
  await wraithWills('move');
  await shatteredSpirit(); await wraithSteps(); await surpriseSteadfast();   // part 4d
  await freedAxe(); await combatSynergy('move');
  const dec = await declareHeroics('move'); G.dec = dec;
  for (const [id, h] of Object.entries(dec)) { const m = G.models[id];
    if (h === 'Heroic Resolve') m.fx.hresolve = 1; if (h === 'Heroic Channelling') m.fx.hchannel = 1; if (h === 'Heroic March') m.fx.hmarch = 1; }
  const movers = Object.entries(dec).filter(([, h]) => h === 'Heroic Move').map(([id]) => +id);
  const queue = await heroicOrder(movers, 'Heroic Move');
  G.mv = { sub: queue.length ? 'heroic' : 'normal', queue, hero: null };
  if (queue.length) nextHeroicMover(); else { G.active = G.priority; G.cur = null; await lookToTheSun(G.active); await stampedes(G.active); await aiEngines(G.active); }
  refresh();
}
/* Heroic Actions of the same kind on both sides: the player with Priority rolls, 1-3 Evil goes first, 4+ Good, and they alternate */
async function heroicOrder(ids, what) {
  const lists = { good: ids.filter(i => G.models[i].side === 'good'), evil: ids.filter(i => G.models[i].side === 'evil') }, queue = [];
  let s = lists.good.length ? 'good' : 'evil';
  if (lists.good.length && lists.evil.length) { await rollGate(null, G.priority, `${what}: who goes first?`, { text: '1-3 Evil, 4+ Good' }); const r = d6(); s = r >= 4 ? 'good' : 'evil'; tray(`${what} – who goes first?`, [{ label: `${SIDE[G.priority].naam} rolls`, side: G.priority, dice: [r], ok: true, res: SIDE[s].naam + ' first' }]); }
  while (lists.good.length || lists.evil.length) {
    if (lists[s].length) {
      // Rules Manual (Heroic Actions): two Heroes of one side are resolved in the order their controlling player chooses; the NPC keeps its own order
      let pick = lists[s][0];
      if (lists[s].length > 1 && !isAI(s) && window.WT_TEST_ORDER !== 'auto') {
        const r = await ask(`<h3>Who goes first?</h3><p>${esc(SIDE[s].naam)} – ${esc(what)}: two Heroes act. Pick the one that goes first.</p><div class="choice">${lists[s].map(i => `<button data-v="${i}">${esc(nm(G.models[i]))}</button>`).join('')}</div>`, s);
        if (lists[s].includes(+r.v)) pick = +r.v;
      }
      lists[s].splice(lists[s].indexOf(pick), 1); queue.push(pick);
    }
    s = other(s);
  }
  return queue;
}
function nextHeroicMover() {
  const id = G.mv.queue.shift(), h = G.models[id];
  if (!h || !h.alive || engaged(h) || h.fx.transfix) { log(`The Heroic Move of ${h ? nm(h) : 'a Hero'} is lost.`); if (G.mv.queue.length) return nextHeroicMover(); G.mv.sub = 'normal'; G.active = G.priority; G.cur = null; return; }
  G.mv.hero = id; G.active = h.side;
  if (h.on != null) { const b = G.models[h.on]; if (b && b.alive) b.st.withMe = h.id; }
  if (!isAI(h.side)) setSelFor(h.side, h.on != null ? h.on : id);
  log(`${nm(h)} acts first thanks to a Heroic Move.`, h.side);
  if (!isAI(G.priority) || !isAI(h.side)) flash(`Heroic Move: ${nm(h)} acts before the side with Priority.`);
}
/* a Hero’s optional shout (With Me!, At the Double!): the NPC always shouts; the test suite shouts unless it asks for the prompt */
async function shoutOK(m, phrase, what) {
  if (isAI(m.side) || window.WT_TEST_SHOUT === 'auto') return true;
  const r = await ask(`<h3>Shout “${esc(phrase)}”?</h3><p>${esc(nm(m))} may shout <b>${esc(phrase)}</b> as he Activates. Every friend within 6″ is then affected: each one must finish its ${what} within 6″ of him, or forgo its Activation.</p>
    <div class="btnrow"><button class="seal" data-v="y">Shout ${esc(phrase)}</button><button data-v="n">Keep quiet</button></div>`, m.side);
  return r.v === 'y';
}
/* Light of Eärendil (Gifts of Galadriel): at the start of his Activation Frodo rolls a D6; on a 3+ he counts as having cast Blinding Light */
function lightOfEarendil(m) {
  m.st.light = 1;
  const r = d6(), ok = r >= 3; tray('Light of Eärendil', [{ label: nm(m), side: m.side, dice: [r], ok, res: ok ? 'Blinding Light' : 'no light' }]);
  if (ok) G.powers.push({ caster: m.id, key: 'blinding', dur: 't' });
  log(`${nm(m)} holds up the Light of Eärendil and rolls ${r}: ${ok ? 'enemy shots at models within 6″ of him only hit on a 6 this turn' : 'nothing happens'}.`, m.side);
}
/* War Horn: once per game its bearer, in range of a friendly Hero's Stand Fast (or that Hero himself), makes that Stand Fast reach 3″ further.
   Asked when the first model that needs those 3″ is about to take its Courage Test. */
async function blowHorn(m, calls) {
  for (const s of calls) {
    const h = G.models[s.id], b = s.horned ? null : alive(m.side).find(o => o.gear.horn && !o.hornUsed && !o.fx.transfix && !o.st.compelled && (o === h || edge(o, h) <= s.r));
    if (!b) continue;
    if (!isAI(m.side) && window.WT_TEST_SHOUT !== 'auto') {
      const r = await ask(`<h3>Sound the War Horn?</h3><p>Once per game ${esc(nm(b))} may make the Stand Fast! of ${esc(nm(h))} reach 3″ further, to ${s.r + 3}″ this turn. ${esc(nm(m))} would then be in range and needs no Courage Test.</p>
    <div class="btnrow"><button class="seal" data-v="y">Sound the horn</button><button data-v="n">Take the Courage Test</button></div>`, m.side);
      if (r.v !== 'y') return null;
    }
    b.hornUsed = 1; s.horned = 1; s.r += 3; log(`${nm(b)} sounds the War Horn: the Stand Fast! of ${nm(h)} reaches ${s.r}″ this turn.`, m.side);
    return s;
  }
  return null;
}
/* Mindless Killers (Corsair Reaver): Activating more than 6″ from every friendly Corsair Bo'sun takes an Intelligence Test. Failed: he
   strikes a friend within 1″ (a Strength 3 hit) and must then Charge if he can; with no friend that near his Activation ends. For the
   rest of the turn he re-rolls failed To Wound rolls and has +1 To Wound with Strikes (m.st.mindless). */
const mindlessTest = m => !!flag(m, 'mindless') && !engaged(m) && !alive(m.side).some(o => o.uid === 'corsair_bosun' && edge(o, m) <= 6);
const mindlessHeld = m => { const t = m.st.mindless && !isAI(m.side) && berserkTarget(m); if (t) flash(`Mindless Killers: ${nm(m)} can charge an enemy, so he must.`); return !!t; };
async function mindlessKillers(m, charging) {
  const groups = []; await intGate(m, groups);
  const ok = intTest(m, groups); tray('Mindless Killers', groups);
  if (ok) return true;
  m.st.mindless = 1; undo = [];
  const near = alive(m.side).filter(o => o !== m && !o.engine && o.on == null && edge(o, m) <= 1);
  if (!near.length) { m.st.act = 2; G.cur = null; log(`Mindless Killers: ${nm(m)} has no friend within 1″ and his Activation ends.`, m.side); refresh(); return false; }
  const t = near.length === 1 ? near[0] : isAI(m.side) ? near.sort((a, b) => (U(a).pts || 0) - (U(b).pts || 0))[0] : await pickModel(m.side, 'Mindless Killers', `${esc(nm(m))} fails his Intelligence Test. Choose the friend within 1″ who suffers a Strength 3 hit.`, near, false);
  log(`Mindless Killers: ${nm(m)} turns on ${nm(t)}.`, m.side);
  await woundRoll({ src: m, str: 3, tgt: t, part: isCav(t) ? easier(3, t) : 'rider', noMight: 1, groups, label: `Mindless Killers S3 → ${nm(t)}` });
  tray('Mindless Killers', groups); G.ver++;
  return charging || !mindlessHeld(m);
}
/* which friendly Heroes benefit from his Stand Fast too: those with this keyword. Tyrannical Rule (Army of Gothmog): the Orc Heroes, from Gothmog's */
const standFastFor = m => m.uid === 'gothmog' && armyOf(m) === 'AOG' ? 'Orc' : flag(m, 'standFastKw') || false;
/* The Goblin King's Command: once per turn a Goblin Hero who begins his Activation within 3" of the Scribe may spend a Might Point, and the Goblin King regains one */
async function scribeCommand(m) {
  const sd = G.sides[m.side]; if (sd.key !== 'GT' || sd.command === G.turn || !isHero(m) || !kwHas(m, 'Goblin') || m.uid === 'goblin_king' || might(m) < 1) return;
  const king = alive(m.side).find(o => o.uid === 'goblin_king'); if (!king || king.M >= U(king).mwf[0] || !alive(m.side).some(o => o !== m && flag(o, 'kingsCommand') && !hiddenM(o) && edge(o, m) <= 3 + 1e-6)) return;
  const yes = isAI(m.side) ? king.M < 2 : (await ask(`<h3>The Goblin King’s Command</h3><p>${esc(nm(m))} is near the Scribe. Shall he spend a Might Point (${mightTxt(m)}), so that the Goblin King regains one (${king.M} left)?</p><div class="btnrow"><button class="seal" data-v="y">Yes</button><button data-v="n">No</button></div>`, m.side)).v === 'y';
  if (yes) { sd.command = G.turn; spendMight(m, 1); king.M++; log(`The Goblin King’s Command: ${nm(m)} spends a Might Point and the Goblin King regains one.`, m.side); G.ver++; }
}
async function beginActivation(m, charging) {
  await flushThrown();
  if (G.cur === m.id) return charging || !mindlessHeld(m);
  if (G.cur != null) { if (mindlessHeld(G.models[G.cur])) return false; finishActivation(G.models[G.cur]); }
  if (m.st.act === 2) { flash(`${nm(m)} has already activated.`); return false; }
  const groups = [];
  if ((flag(m, 'meatMenu') || flag(m, 'headTaker')) && !m.st.uglukAsked) { m.st.uglukAsked = 1; await uglukStart(m); if (!m.alive) return false; }
  if (flag(m, 'hungry') && !m.st.hungryAsked) { m.st.hungryAsked = 1; await shelobHungry(m); }
  if (G.sides[m.side].broken && (!engaged(m) || standFastOnly(m)) && !flag(m, 'warBeast') && m.on == null) {
    let pass = false; const sd = G.sides[m.side];
    if (m.st.headTaker) { groups.push({ label: `Head Taker ${nm(m)}`, side: m.side, dice: [], ok: true, res: 'passes' }); pass = true; }
    else if (m.fx.hresolve) pass = await courage(m, 'broken', groups, { resolve: 1 });
    else if (m.general && m.tier === 'legend' && !sd.lastStand) { sd.lastStand = 1; groups.push({ label: `Last Stand ${nm(m)}`, side: m.side, dice: [], ok: true, res: 'stands firm' }); pass = true; }
    else {
      const holds = extra => s => { const h = G.models[s.id]; return h.alive && (!s.pend || G.cur !== s.pend) && h !== m && heroicFor(h, m, true) && (edge(h, m) <= s.r + extra || flag(m, 'vanguard')) && (!isHero(m) || s.heroes === true || (s.heroes && kwHas(m, s.heroes))) && (!s.windlord || flag(m, 'eagle') || flag(m, 'wizard')) && canSee(m, h); };
      let sf = miasma(m) ? null : G.standFast.find(holds(0));
      if (!sf && !miasma(m)) sf = await blowHorn(m, G.standFast.filter(holds(3)));
      if (sf) { groups.push({ label: `Stand Fast from ${nm(G.models[sf.id])}`, side: m.side, dice: [], ok: true, res: 'stays' }); pass = true; }
      else pass = await courage(m, 'broken', groups);
    }
    tray('Broken army', groups, true);
    if (!pass) { m.st.act = 2; kill(m, 'flees the battle'); refresh(); return false; }
    if (isHero(m) && !m.ringOn && !flag(m, 'onlyAPony') && !flag(m, 'automatons')) { G.standFast.push({ id: m.id, pend: m.id, r: flag(m, 'curunir') || m.st.headTaker ? 12 : flag(m, 'standFast') || 6, heroes: flag(m, 'curunir') || m.st.headTaker ? true : standFastFor(m), windlord: !!flag(m, 'windlord') }); log(`${nm(m)} calls: Stand Fast!${m.st.headTaker ? ' (12″, Heroes and Warriors alike)' : ''}`, m.side); }
  }
  // Heroic Resolve (Rules Manual, Heroic Resolve section): an Engaged Hero of a Broken army may Activate only to call Stand Fast; nothing else
  if (G.sides[m.side].broken && isHero(m) && engaged(m)) { m.st.act = 2; if (G.cur === m.id) G.cur = null; log(`${nm(m)} calls Stand Fast from combat (Heroic Resolve).`, m.side); refresh(); return false; }
  m.st.act = 1; G.cur = m.id; scoutUse(m);
  if (mindlessTest(m) && !await mindlessKillers(m, charging)) return false;
  await scribeCommand(m);
  if (flag(m, 'callBeast')) await callBeast(m);
  if (flag(m, 'dubiousCounsel') && !m.st.counselled) { m.st.counselled = 1; await dubiousCounsel(m); }
  if (flag(m, 'toArms') && !G.sides[m.side].toArms) await toArms(m);
  if (gifted(m, 'frodo') && !m.st.light) { await rollGate(null, m.side, 'Light of Eärendil', { text: nm(m), need: 3 }); lightOfEarendil(m); }
  if (m.ringOn && !m.st.ringWill && !flag(m, 'notAwoken')) { m.st.ringWill = 1; if (!await sauronsWill(m)) return false; }
  if (G.mv.sub === 'heroic' && G.mv.hero === m.id && !m.st.swiftHunter) {
    // “With Me!” is optional (Rules Manual, Heroic Move section): it binds the friends around him, so the player chooses
    if (await shoutOK(m, 'With Me!', 'Move')) {
      // The Goblin King's Command: within 6" of the Scribe his With Me! reaches the whole battlefield
      const scribe = m.uid === 'goblin_king' && alive(m.side).some(o => flag(o, 'kingsCommand') && !hiddenM(o) && edge(o, m) <= 6 + 1e-6);
      for (const o of alive(m.side)) if (!m.ringOn && o !== m && (scribe || heroReach(m, o) <= 6) && (!engaged(o) || flag(o, 'warBeast')) && !o.st.act && heroicFor(m, o) && (!flag(m, 'windlord') || flag(o, 'eagle') || flag(o, 'wizard'))) { o.st.withMe = m.id; if (scribe) o.st.farMe = 1; }
      log(`${nm(m)} calls: With Me!`, m.side);
    } else log(`${nm(m)} keeps quiet: no With Me!`, m.side);
  }
  if ((m.fx.hmarch || (m.gear.drum && !charging && G.mv.sub !== 'heroic')) && !m.st.marched) {
    const drum = !m.fx.hmarch && m.gear.drum, rng = drum ? 12 : 6;
    // “At the Double!” is optional for a Heroic March (Rules Manual, Heroic March section); a war drum always works. The Hero himself never charges this phase either way.
    const shout = drum || await shoutOK(m, 'At the Double!', 'Move');
    m.st.marched = 1; m.st.atDouble = m.id;
    if (shout) for (const o of alive(m.side)) if (!m.ringOn && o !== m && (drum ? edge(o, m) : heroReach(m, o)) <= rng && !engaged(o) && !o.st.act && (drum ? !miasma(o) && !flag(o, 'loneHunter') : heroicFor(m, o)) && (!drum || kwHas(o, flag(m, 'drumKw') || 'Isengard'))) o.st.atDouble = m.id;
    log(drum ? `${nm(m)} beats the war drum: At the Double!` : shout ? `${nm(m)} calls: At the Double!` : `${nm(m)} keeps quiet: no At the Double!`, m.side);
  }
  if (flag(m, 'cunningMind') && ((m.st.atDouble != null && m.st.atDouble !== m.id) || (G.mv.sub === 'heroic' && m.st.withMe != null && G.mv.hero !== m.id))) await cunningMind(m, 'moves with a friend’s Heroic Action');
  return true;
}
/* Cunning Mind (Snaga): gaining from another Hero's Heroic Action gives back a spent Might point on a 5+ */
async function cunningMind(m, why) {
  if (m.st.cunning || !m.alive) return; m.st.cunning = 1;
  const max = (U(m).mwf || [0])[0]; if (m.M >= max) return;
  await rollGate(null, m.side, 'Cunning Mind', { text: `${nm(m)} regains a Might point`, need: 5 });
  const r = d6(), ok = r >= 5;
  tray('Cunning Mind', [{ label: `${nm(m)} ${why} (5+)`, side: m.side, dice: [r], ok, res: ok ? 'regains a Might point' : 'nothing' }]);
  if (ok) { m.M++; log(`Cunning Mind: ${nm(m)} regains a Might point.`, m.side); }
}
/* Uglúk at the start of his Activation: "Looks like meat's back on the menu, boys!" and Head Taker */
async function uglukStart(m) {
  const sd = G.sides[m.side], broken = !!sd.broken && !engaged(m) && flag(m, 'headTaker');
  const near = alive(m.side).filter(o => o !== m && !isHero(o) && edge(o, m) <= 2);
  const orcs = flag(m, 'meatMenu') ? near.filter(o => kwHas(o, 'Orc')) : [];
  const anyW = broken ? near : [];
  if (!orcs.length && !anyW.length) return;
  let ch;
  if (isAI(m.side)) ch = window.AI && AI.ugluk ? AI.ugluk(m, orcs, anyW, broken) : null;
  else {
    const r = await ask(`<h3>${esc(nm(m).split(',')[0])} looks around</h3>
      ${orcs.length ? `<p><b>“Looks like meat’s back on the menu, boys!”</b> Slay a friendly Orc Warrior within 2″: friendly Uruk-hai within 6″ become Fearless and gain +1 To Wound until the end of the turn${broken ? ' (and it counts as Head Taker)' : ''}.</p>` : ''}
      ${anyW.length ? `<p><b>Head Taker</b> Your army is Broken. Slay a friendly Warrior within 2″ instead of taking his Courage Test: he passes it, and his Stand Fast! reaches 12″ and holds Heroes and Warriors alike.</p>` : ''}
      <div class="btnrow">${orcs.length ? '<button class="seal" data-v="meat">Meat’s back on the menu</button>' : ''}${anyW.length ? '<button data-v="head">Head Taker</button>' : ''}<button data-v="n">Neither</button></div>`, m.side);
    if (r.v === 'n') return;
    const pool = r.v === 'meat' ? orcs : anyW;
    const v = pool.length === 1 ? pool[0] : G.models[+(await ask(`<h3>Which Warrior?</h3><div class="btnrow col">${whoBtns(pool)}</div>`, m.side)).v];
    ch = { k: r.v, id: v.id };
  }
  if (!ch) return;
  const v = G.models[ch.id]; if (!v || !v.alive) return;
  kill(v, `is slain by ${nm(m).split(',')[0]}`);
  if (ch.k === 'meat') {
    for (const o of alive(m.side)) if (kwHas(o, 'Uruk-hai') && edge(o, m) <= 6) o.fx.meat = 1;
    log('“Looks like meat’s back on the menu, boys!” Friendly Uruk-hai within 6″ are Fearless and gain +1 To Wound until the end of the turn.', m.side);
  }
  if (broken) { m.st.headTaker = 1; log(`Head Taker: ${nm(m)} needs no Courage Test this turn.`, m.side); }
  refresh();
}
/* Leader of the Beornings (Grimbeorn) and Berserk (Beorn the Bear): who may gain from Hero h's Heroic Actions and Stand Fast! */
function heroicFor(h, o, standFast) {
  if (h === o) return true;
  if (mistrust(h, o)) return false;   // Elves and Dwarves in Rangers of Mirkwood, Stand Fast! included
  if (!standFast && snubs(h, o)) return false;   // Air of Self-importance; Stand Fast! is not a Heroic Action
  // War Beasts: only their own Commander's Heroic Move or March affects them, and his With Me! or At the Double! affects only them
  if (flag(o, 'warBeast')) return o.cmd === h.id;
  if (h.on != null) return o.on === h.on;
  if (flag(o, 'loneHunter')) return false;   // Lone Hunter (Shelob): never benefits from other models' Heroic Actions
  if (miasma(o)) return false;               // Miasmatic Presence: Warriors near the Tainted take no part in Heroic Actions
  if (flag(h, 'packlord') && !kwHas(o, 'Warg') && !(armyOf(h) === 'WPA' && o.uid === 'werewolf')) return false;   // Packlord (Wild Warg Chieftain), Stand Fast! included
  if (flag(h, 'spiderKin') && !kwHas(o, 'Spider')) return false;
  if (flag(h, 'berserk') && !kwHas(o, 'Beorning')) return false;
  if (flag(h, 'beorningLeader') && !kwHas(o, 'Beorning') && !kwHas(o, 'Bear')) return false;
  if (flag(o, 'berserk') && !kwHas(h, 'Bear')) return false;
  return true;
}
function finishActivation(m) { if (!m) return; if (isAI(m.side) && m.st.act === 1 && G.phase === 'move') { const o = horseOffers(m)[0]; if (o) takeHorse(m, o); } if (m.st.walked && !m.st.moved) m.st.moved = m.st.walked; if (m.st.act === 1) { m.st.act = 2; G.lastAct = m.id; } if (G.cur === m.id) G.cur = null; secondBreakfast(m); letGoMad(); }
/* Second Breakfast (TTA, Bill the Pony): a friendly Fellowship model that ends its Activation in base contact with Bill may roll a D6; on a 5+ it regains
   one Might, Will or Fate point spent earlier in the battle (the first that is spent, in that order). Only one model may use it each turn. */
function secondBreakfast(m) {
  if (!m || !m.alive || armyOf(m) !== 'FP' || m.uid === 'bill' || G.sbTurn === G.turn) return;
  const b = alive(m.side).find(o => o.uid === 'bill' && touching(o, m)); if (!b) return;
  G.sbTurn = G.turn;
  const r = d6(), base = UNITS[m.uid].mwf || [0, 0, 0];
  if (r < 5) { log(`${nm(m)} has Second Breakfast with Bill the Pony and rolls ${r}: nothing regained.`, m.side); return; }
  const key = m.M < base[0] ? 'M' : m.W < base[1] ? 'W' : m.F < base[2] ? 'F' : null;
  if (!key) { log(`${nm(m)} has Second Breakfast with Bill the Pony and rolls ${r}: nothing to regain.`, m.side); return; }
  m[key]++; log(`${nm(m)} has Second Breakfast with Bill the Pony and regains a point of ${({ M: 'Might', W: 'Will', F: 'Fate' })[key]}.`, m.side);
}

const standFastOnly = m => !!(m.fx.hresolve && G.sides[m.side].broken && isHero(m) && !m.ringOn && !m.st.headTaker && m.st.act !== 2);
function canActivate(m, forAI) {
  if (G.phase !== 'move' || !m.alive || m.side !== G.active || (busy && !forAI)) return 'not their turn';
  if (m.st.act === 2) return 'already activated';
  if (G.scouts && !scoutOK(m)) return isHero(m) ? 'only Warriors scout ahead' : 'all Warg Scouts have been chosen';
  if (m.mad && !m.lent) return `the enemy controls him this turn (${madName(m)})`;
  if (m.st.after != null && G.models[m.st.after].alive && G.models[m.st.after].st.act !== 2) return `may Activate once ${nm(G.models[m.st.after]).split(',')[0]} has finished`;
  if (m.paralysed) return 'is Paralysed';
  if (m.fx.transfix) return 'is Transfixed';
  if (m.st.knocked) return 'cannot act this turn';
  if (m.on != null && !rappelOK(m)) return 'rides the War Beast: it moves with the Beast';
  if (m.engine) return 'a Siege Engine does not Activate: three models (two for a small one) that touch it at the start of the Move Phase may push it';
  if (engaged(m) && flag(m, 'warBeast')) { const sum = chargedStr(m); if (sum > S(m).s) return `is held fast: the models that charged it have Strength ${sum} together, more than its ${S(m).s}`; }
  else if (engaged(m) && !standFastOnly(m)) {
    // say who holds him: a charge from an enemy Heroic Move comes before the side with Priority moves
    const foes = alive(other(m.side)).filter(o => touching(m, o)), hm = foes.find(o => o.st.hmCharge);
    return hm ? `is locked in combat: ${nm(hm)} charged him with a Heroic Move, which goes before Priority` : `is locked in combat with ${foes.map(nm).join(', ')}`;
  }
  if (m.st.compelled) return 'was moved by Compel';
  if (G.mv && G.mv.sub === 'heroic') { const h = G.mv.hero; if (m.id !== h && m.st.withMe !== h) return 'only the Hero and his With Me group'; if (m.id !== h && G.models[h].on == null && G.models[h].st.act !== 2 && G.cur !== h && !G.models[h].st.moved) return 'the Hero goes first'; }
  return '';
}
const drumBonus = m => !!(m.gear.drum && !m.st.marched && !m.fx.hmarch && m.st.atDouble == null && G.mv && G.mv.sub !== 'heroic');
function moveBudget(m) {
  if (flag(m, 'immobile')) return 0;   // the Goblin Scribe
  if (stoicStand(m)) return 0;   // Stoic Defence (Army of Dale)
  if (m.st.stunned) return 0;   // Sam's Frying Pan, Oin's Hearing Trumpet: no Move this turn
  if (G.phase === 'fight' && G.hcMove && G.hcMove.ids.includes(m.id)) return hcMv(m) - (m.st.hcWalked || 0);   // a Heroic Combat or Barge move
  let mv = S(m).mv;
  if (m.st.atDouble != null || m.fx.hmarch || drumBonus(m)) mv += isCav(m) || flag(m, 'fly') ? 5 : 3;
  if (m.st.stood) mv -= Math.ceil(S(m).mv / 2);
  if (carrying(m) && !flag(m, 'burly')) mv = Math.floor(mv / 2);
  return Math.max(0, mv - (m.st.walked || 0));   // what he has already walked: up to a throw, or while still mounted
}
function endTether(m, x, z) {
  if (m.siegeOf != null) { const e = G.models[m.siegeOf]; if (e && e.alive && Math.hypot(x - e.x, z - e.z) - e.r - m.r > 6) return `siege crew must stay within 6″ of the ${nm(e)}`; }
  const hid = m.st.withMe != null && G.mv.sub === 'heroic' ? m.st.withMe : m.st.atDouble != null && m.st.atDouble !== m.id ? m.st.atDouble : null;
  if (hid == null || (m.st.farMe && hid === m.st.withMe)) return '';
  const h = G.models[hid]; if (!h.alive) return '';
  const rr = h.gear.drum && !h.fx.hmarch ? 12 : 6, en = rr === 6 ? enforcerOf(h) : null;
  const far = p => Math.hypot(x - p.x, z - p.z) - p.r - m.r > rr;
  return far(h) && (!en || far(en)) ? `must end within ${rr}″ of ${nm(h)}${en ? ' or his Enforcer' : ''}` : '';
}
/* Rappelling Lines (a War Mûmak upgrade): a model in the Howdah may climb down in its Activation. On a 2+ it is placed in base contact
   with the Mûmak and goes on with its move (it cannot shoot that turn); on a 1 it suffers Falling Damage and its Activation ends. */
const rappelOK = m => { const b = G.models[m.on]; return !!(b && b.alive && b.bup && b.bup.rappel && b.cmd !== m.id && !b.st.stampeded && !m.st.moved); };
async function rappelDown(m, x, z) {
  const b = G.models[m.on], a0 = Math.atan2(x - b.x, z - b.z), drop = seatOf(m)[2];
  let spot = null;
  for (let k = 0; k < 40 && !spot; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16, d = b.r + m.r + .03, sx = b.x + Math.sin(a) * d, sz = b.z + Math.cos(a) * d; if (!blockedAt(sx, sz, m, 1) && clearOfFoes(m, sx, sz)) spot = [sx, sz]; }
  if (!spot) { flash(`${nm(m)}: there is no room to climb down there.`); return false; }
  await rollGate(null, m.side, 'Rappelling Lines', { text: nm(m), need: 2 });
  const r = d6(), groups = [{ label: `Rappelling Lines: ${nm(m)} (2+)`, side: m.side, dice: [r], ok: r >= 2, res: r >= 2 ? 'climbs down' : 'falls' }];
  m.on = null; m.seat = null; m.x = spot[0]; m.z = spot[1]; m.rot = a0; m.st.rappelled = 1; snap(m); refigure(m);
  if (r === 1) {
    const n = 1 + Math.max(0, Math.floor(drop - m.height));
    log(`${nm(m)} loses his grip on the rope and falls from the Howdah (${n} Strength 3 hit${n > 1 ? 's' : ''}).`, m.side);
    for (let i = 0; i < n && m.alive; i++) await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Falling S3 → ${nm(m)}` });
    m.st.act = 2; m.st.moved = .001; tray('Rappelling Lines', groups); G.ver++; afterAction(); return false;
  }
  log(`${nm(m)} climbs down the Howdah’s ropes.`, m.side); tray('Rappelling Lines', groups); G.ver++;
  return true;
}
/* The Jump and Climb Tests along a path (Rules Manual p.32-34): 1 - he fails and his Activation ends (a climber falls Prone);
   2-5 - he gets across and stops there; 6 - he carries on. Returns the path he really follows. */
/* Mountain Dweller: of its own, from the army, or as a Moria Goblin of Moria (Skittering Warriors) */
const mountainDweller = m => !!flag(m, 'mountain') || (mGoblin(m) && G.sides[m.side].key === 'MO');
async function obstacleTests(m, pts, charging) {
  const res = { pts, stop: 0, landed: 0, fell: 0, why: '' }, s = samples(pts), cs = crossings(m, pts, s);
  if (!cs.length) return res;
  m.st.jumped = 1;   // whoever Jumps or Climbs cannot shoot this turn
  if (skipsTests(m)) return res;
  const cut = j => pts.slice(0, s[j].i).concat([[s[j].x, s[j].z]]), groups = [];
  const bonus = (flag(m, 'supremeAgility') ? 2 : 0) + (flag(m, 'caveDweller') ? 1 : 0), why = [flag(m, 'supremeAgility') && '+2 Supreme Agility', flag(m, 'caveDweller') && '+1 Cave Dweller'].filter(Boolean);
  const mtn = mountainDweller(m), old = flag(m, 'venerable');
  if (old) why.push('Venerable: the lowest of two dice');
  const roll = () => Math.min(6, (old ? Math.min(d6(), d6()) : d6()) + bonus);
  for (const c of cs) {
    const T = c.kind === 'jump' ? 'Jump Test' : 'Climb Test', over = c.what === 'ledge' ? (c.down ? 'down the ledge' : 'up the ledge') : 'over the ' + c.what;
    await rollGate(groups, m.side, T, { text: `${nm(m)} ${over}: 1 fails, 2-5 across and stops, 6 carries on` });
    let r = roll();
    if (r === 6 && flag(m, 'lumbering')) { groups.push({ label: `Lumbering: ${nm(m)} re-rolls the 6`, side: m.side, dice: [6] }); r = roll(); }
    if (r === 1 && mtn) { groups.push({ label: `Mountain Dweller: ${nm(m)} re-rolls the ${T}`, side: m.side, dice: [1] }); r = roll(); }
    if (r === 1 && c.kind === 'jump' && isCav(m) && flag(m, 'expertRider')) { const r2 = roll(); groups.push({ label: `Expert Rider re-rolls the ${T}: ${nm(m)}`, side: m.side, dice: [r2], ok: r2 > 1, res: 'the new roll stands' }); r = r2; }   // Expert Rider (Rules Manual p.125): re-roll any Jump Test
    const was = r;
    if (r === 1 && isHero(m)) r = await askMight(m, r, 2, T);
    else if (r === 5 && charging && isHero(m)) r = await askMight(m, r, 6, T);
    groups.push({ label: `${T}: ${nm(m)} ${over}${why.length ? ` (${why.join(', ')})` : ''}`, side: m.side, dice: [r], ...raised(was, r), ok: r > 1, res: r === 1 ? (c.kind === 'climb' ? 'falls' : 'stumbles') : r < 6 ? 'across, stops' : 'carries on' });
    if (r === 6) continue;
    let j = c.j;
    const bad = q => onEdge(m, q.x, q.z);
    if (r === 1 && !(c.kind === 'climb' && c.down)) { j--; while (j > 0 && bad(s[j])) j--; res.why = c.kind === 'climb' ? 'and falls' : `and stops at the ${c.what}`; }
    else { while (j < s.length - 1 && (bad(s[j]) || blockedAt(s[j].x, s[j].z, m))) j++; res.landed = 1; res.why = r === 1 ? 'and falls' : `and stops ${c.what === 'ledge' ? (c.down ? 'below the ledge' : 'on the ledge') : 'behind the ' + c.what}`; }
    res.pts = j > 0 ? cut(j) : [pts[0], pts[0].slice()]; res.stop = 1;
    if (r === 1) { res.landed = 0; res.fell = c.kind === 'climb' ? (c.down ? 1 + Math.max(0, Math.floor(c.h - m.height)) : -1) : 0; res.failed = 1; }
    break;
  }
  tray(cs[0].kind === 'jump' ? 'Jump' : 'Climb', groups);
  return res;
}
/* what follows a failed test: the Activation ends; a climber lies Prone at the foot, hurt if he came from above */
async function afterObstacle(m, run) {
  if (run.failed && isCav(m) && !run.fell) {   // a rider whose Mount refuses the Obstacle is Knocked Flying
    const groups = []; log(`${nm(m)} is thrown from the saddle.`, m.side);
    if (m.gob) await marauderThrown(m, groups);
    else { m.mount = null; sizeModel(m); refigure(m); m.prone = 1; m.st.knocked = 1; setProne(m); await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Knocked Flying S3 → ${nm(m)}` }); }
    tray('Knocked Flying', groups);
  }
  if (run.fell) {
    m.prone = isSwarm(m) ? 0 : 1; snap(m);
    if (run.fell > 0) { const groups = []; for (let i = 0; i < run.fell && m.alive; i++) await woundRoll({ str: 3, tgt: m, noMight: 1, groups, label: `Falling S3 → ${nm(m)}` }); tray('Falling', groups); }
  }
  if (run.failed) { m.st.act = 2; if (G.cur === m.id) G.cur = null; G.ver++; }
}
/* across an Obstacle and now inside a Control Zone: the closest such enemy must be charged, if the rest of the Move allows it */
function landedFoe(m, run) {
  if (!run.landed || !m.alive || noMarchCharge(m) || engaged(m)) return null;
  return alive(other(m.side)).filter(e => hasCZ(e) && !unseen(m, e) && edge(m, e) < 1 && !czStops(e, m.x, m.z, m)).sort((a, b) => edge(m, a) - edge(m, b)).find(e => chargeSpot(m, e)) || null;
}
/* a charge over a Barrier, or at a model in a Doorway, is remembered for as long as both stand where they are */
function linkCharge(m, e, spot) {
  const door = !spot.over && doorOf(e, m); if (!spot.over && !door) return;
  G.links = (G.links || []).filter(linkOn);
  G.links.push(Object.assign({ a: m.id, d: e.id, ax: m.x, az: m.z, dx: e.x, dz: e.z }, door ? { door: 1 } : {}));
  m.st.overCharge = 1;
}
async function doMove(m, x, z, forAI, quiet) {
  if (flag(m, 'chariot')) return chariotCharge(m, x, z, { forAI, quiet });
  if (flag(m, 'warBeast')) return doTrample(m, x, z, { forAI });
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (stoicStand(m)) return flash(STOIC_WHY);
  if (m.prone) return crawl(m, x, z);   // a Prone model may only Crawl (Rules Manual p.18), or Stand Up
  if (m.on != null && !(await rappelDown(m, x, z))) return;   // Rappelling Lines: climb down from the Howdah first
  const mc = mustCharge(m);
  if (mc) { if (forAI || isAI(m.side)) return doCharge(m, mc, forAI); return flash(`${nm(m)} accepted a Heroic Challenge and must charge ${nm(mc)}.`); }
  const lust = lustTargets(m);
  if (lust.length) { if (forAI || isAI(m.side)) return doCharge(m, lust[0], forAI); return flash(lustWhy(m, lust)); }
  const bz = berserkTarget(m);
  const fc = bz ? [] : forcedCharges(m);
  if (fc.length) { if (forAI || isAI(m.side)) return doCharge(m, fc[0], forAI); return flash(`${m.st.called ? 'Call ‘the Beast’' : revengeful(m) ? 'Wulf’s Revenge' : flag(m, 'recklessCharge') ? 'Reckless Charge' : hotTemper(m) ? 'Fiery Temper' : vengeful(m) ? 'Vengeful Fury' : m.priceGrief ? 'The Price of Grief' : G.sides[m.side].eorl === G.turn ? 'The Charge of Eorl' : 'Now for wrath, now for ruin'}: ${nm(m)} can charge an enemy, so he must.`); }
  if (bz) { if (forAI || isAI(m.side)) return doCharge(m, bz, forAI); return flash(`${nm(m)} ${bzWhy(m)}: he can charge an enemy, so he must.`); }
  const p = findPath(m, x, z, 'move');
  if (p.err) return flash('Cannot go there: ' + p.err);
  if (p.cost > moveBudget(m) + 1e-6) return flash(`Too far: ${fmt(p.cost)} of ${fmt(moveBudget(m))}.`);
  const t = endTether(m, x, z); if (t) return flash(t);
  if (!await beginActivation(m)) return;
  const run = await obstacleTests(m, p.pts), pts = run.pts, stop = run.stop, was = m.st.walked || 0;
  const last = pts[pts.length - 1], carry = carrying(m);
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: !stop && !m.st.jumped && (!m.st.walked || !!m.st.entered), grp: undoGrp });
  if (!m.st.from) m.st.from = [m.x, m.z];   // Strafing Attack
  m.rot = Math.atan2(last[0] - pts[pts.length - 2][0], last[1] - pts[pts.length - 2][1]);
  m.x = last[0]; m.z = last[1]; m.st.moved = was + pathCost(m, pts) || .001; G.ver++;
  if (carry) undo[undo.length - 1].drum = carryDrum(m);
  animPath(m, pts);
  log(`${nm(m)} moves ${fmt(m.st.moved)}${stop ? ' ' + run.why : ''}.`, m.side);
  goldPickup(m, pts); if (artPickup(m, pts)) undo[undo.length - 1].clean = false;
  if (takeShards(m)) undo[undo.length - 1].clean = false;
  if (flag(m, 'fellLight')) { undo[undo.length - 1].clean = false; await fellLight(m); }
  if (stop) await afterObstacle(m, run);
  const foe = stop && landedFoe(m, run); if (foe) return landCharge(m, foe);
  await strafe(m, m.st.from);
  if (!U(m).powers || castDone(m)) finishActivation(m);
  if (!quiet) afterAction();
  return true;
}
/* the length of a path (a list of [x, z] points) */
const polyLen = pts => pts.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/* Crawling (Rules Manual p.18): a Prone model Moves up to 1″ whatever the terrain, never by a Jump, Leap or Climb.
   It cannot Charge; to do anything else it must Stand Up. */
async function crawl(m, x, z) {
  const p = findPath(m, x, z, 'move');
  if (p.err) return flash('Cannot go there: ' + p.err);
  const d = polyLen(p.pts);
  if (d > 1 + 1e-6) return flash(`${nm(m)} is Prone: a Crawl is 1″ at most (${fmt(d)}″ asked).`);
  if (crossings(m, p.pts).length) return flash(`${nm(m)} is Prone and cannot Jump, Leap or Climb.`);
  if (!await beginActivation(m)) return;
  const last = p.pts[p.pts.length - 1], prev = p.pts[p.pts.length - 2] || [m.x, m.z];
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false, grp: undoGrp });
  m.rot = Math.atan2(last[0] - prev[0], last[1] - prev[1]);
  m.x = last[0]; m.z = last[1]; m.st.moved = (m.st.walked || 0) + d || .001; G.ver++;
  animPath(m, p.pts);
  log(`${nm(m)} crawls ${fmt(d)}″ and is still Prone.`, m.side);
  afterAction();   // the activation stays open: Stand Up may follow in the same Move (Rules Manual p.18, Example 18)
  return true;
}
async function landCharge(m, foe) {
  log(`${nm(m)} lands in the Control Zone of ${nm(foe)} and must charge.`, m.side);
  m.st.walked = m.st.moved; m.st.moved = 0;
  await doCharge(m, foe, true);
  if (!m.st.moved && !m.st.rode) { m.st.moved = m.st.walked; finishActivation(m); }
  return true;
}
/* where a thrower halts on his way into a charge: the first spot along the path 1" from the target; on the spot if he is that close already */
function throwStop(m, e, pts) {
  if (edge(m, e) <= 1) return { x: m.x, z: m.z, cost: 0, pts: null };
  const s = samples(pts); let k = s.findIndex(q => Math.hypot(q.x - e.x, q.z - e.z) - m.r - e.r <= 1.001); if (k < 0) k = s.length - 1;
  while (k > 0 && (onEdge(m, s[k].x, s[k].z) || blockedAt(s[k].x, s[k].z, m, 0))) k--;
  if (!k) return { x: m.x, z: m.z, cost: 0, pts: null };
  const way = pts.slice(0, s[k].i).concat([[s[k].x, s[k].z]]);
  return crossings(m, way).length ? null : { x: s[k].x, z: s[k].z, cost: pathCost(m, way), pts: way };   // nobody throws after a Jump or a Climb
}
/* ---------- Dismounting (Rules Manual p.69) ----------
   At any point of its Move a Cavalry model may Dismount: the rider is placed in base contact with where the Mount stands, not touching
   an enemy, and carries on on foot with his own Move less what he rode. There is no unridden Mount on the table, so it is removed. */
function canDismount(m) {
  if (!G || G.phase !== 'move' || !m.alive || !isCav(m) || m.side !== G.active || m.prone || m.on != null || engaged(m) || m.st.charged || m.st.knocked || m.paralysed || m.fx.transfix || m.st.atDouble === m.id) return false;
  if (m.st.act === 2) return !!(G.lastAct === m.id && G.cur == null && m.st.moved);   // he has just ridden: the last model to move
  return G.cur === m.id || !canActivate(m);
}
function dismountSpot(m, r, px, pz) {
  const a0 = Math.atan2(px - m.x, pz - m.z), R = m.r + r + .01, probe = { r, id: m.id, side: m.side, height: U(m).look ? U(m).look.height : 1.3, st: {}, fx: {}, uid: m.uid };
  for (let k = 0; k < 36; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 18, x = m.x + Math.sin(a) * R, z = m.z + Math.cos(a) * R;
    if (terrainBlock(x, z, r, 1) || Math.abs(x) > HALF - r || Math.abs(z) > HALF - r || levelAt(x, z) !== levelAt(m.x, m.z) || onEdge(probe, x, z)) continue;
    if (G.models.some(o => o.alive && o !== m && o.on == null && Math.hypot(o.x - x, o.z - z) < o.r + r + (o.side === m.side ? -.02 : .06))) continue;
    return { x, z, a };
  }
  return null;
}
async function doDismount(m, px, pz) {
  G.dismount = null;
  if (!canDismount(m)) return refresh();
  const footR = m.gob ? UNITS.gob_w.base / 50 : U(m).base / 50, sp = dismountSpot(m, footR, px, pz);
  if (!sp) { refresh(); return flash(`${nm(m)}: there is no room to dismount.`); }
  if (m.st.act !== 2 && !await beginActivation(m)) return;
  const rode = m.st.moved || m.st.walked || 0, mount = MOUNTS[m.mount.key].naam;
  let riders = [m], stays = null;
  if (m.gob) riders = marauderSplit(m, sp);
  else {
    const beast = m.mount; m.mount = null; delete m.gear.lance;   // a lance is dropped; a war spear is kept
    if (!isHero(m) && m.gear.shield && m.gear.missile && MISSILES[m.gear.missile].bow) {
      const v = isAI(m.side) ? 'bow' : (await ask(`<h3>Dismount</h3><p>On foot ${esc(nm(m))} can carry a shield or a bow, not both. Which one does he keep?</p><div class="btnrow"><button class="seal" data-v="shield">The shield</button><button data-v="bow">The bow</button></div>`, m.side)).v;
      if (v === 'shield') delete m.gear.missile; else delete m.gear.shield;
    }
    const n = m.pass ? passengerOff(m) : null;   // the Passenger Dismounts too and can Move no further
    const was = { x: m.x, z: m.z }; m.x = sp.x; m.z = sp.z; sizeModel(m); refigure(m);
    if (MOUNTS[beast.key].unit) stays = standAlone(Object.assign({}, m, was, { alive: 0 }), beast, MOUNTS[beast.key]);
    if (n) { setDown(n, m); if (Math.hypot(n.x - m.x, n.z - m.z) < n.r + m.r) { const q = dismountSpot(m, n.r, n.x + (n.x - m.x), n.z + (n.z - m.z)); if (q) { n.x = q.x; n.z = q.z; } } refigure(n); }
  }
  m.rot = sp.a; snap(m); undo.length = 0;
  for (const o of riders) { o.st.walked = rode; o.st.moved = 0; o.st.act = o === m ? 1 : 0; o.st.dismounted = 1; }
  G.cur = m.id; setSelFor(m.side, m.id); G.ver++;
  log(`${riders.length > 1 ? `The Goblins of ${nm(m)}` : nm(m)} dismount${riders.length > 1 ? '' : 's'}; the ${mount} ${stays ? 'stays beside him' : 'leaves the battle'}. ${fmt(moveBudget(m))} of Move left.`, m.side);
  if (moveBudget(m) < .05) for (const o of riders) finishActivation(o);
  refresh(); return true;
}
/* Faramir's Charge (Minas Tirith army bonus): when a mounted Faramir Charges, friendly Gondor Cavalry Warriors within 6" of where he began
   his Activation are Fearless until the end of the turn and have +1 Fight if they Charge. He has not moved yet when this is called. */
function faramirCharge(m) {
  if (m.uid !== 'faramir' || armyOf(m) !== 'MT' || !isCav(m)) return;
  const near = alive(m.side).filter(o => o !== m && !isHero(o) && isCav(o) && kwHas(o, 'Gondor') && edge(o, m) <= 6 + 1e-6);
  for (const o of near) o.st.farCharge = 1;
  if (near.length) log(`Faramir’s Charge: ${near.length} Knight${near.length > 1 ? 's' : ''} within 6″ of Faramir ${near.length > 1 ? 'are' : 'is'} Fearless this turn, with +1 Fight on the Charge.`, m.side);
}
/* Pluck (War Bat): when it Charges, it may pick one enemy model on a 25mm base that it moved over; on a D6 of 4+ that model is knocked Prone.
   The path is the charge path (spot.pts). The picked model is the human's choice, the NPC takes the first one in the path. */
async function pluck(m, e, pts, groups) {
  const seen = new Set(), over = [];
  for (let i = 1; i < pts.length; i++) {
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .1));
    for (let k = 0; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n;
      for (const o of G.models) if (o.alive && o !== m && o !== e && o.side !== m.side && o.on == null && U(o).base === 25 && !seen.has(o.id) && Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02) { seen.add(o.id); over.push(o); }
    }
  }
  if (!over.length) return;
  let pick = over[0];
  if (!isAI(m.side) && over.length > 1) {
    const v = (await ask(`<h3>Pluck</h3><p class="sub">${esc(nm(m).split(',')[0])} may pick one enemy on a 25mm base it moved over: on a 4+ it is knocked Prone.</p><div class="btnrow">${over.map((o, i) => `<button data-v="${i}">${esc(nm(o).split(',')[0])}</button>`).join('')}</div>`, m.side)).v;
    pick = over[+v] || over[0];
  }
  await rollGate(groups, m.side, 'Pluck', { text: nm(pick), need: 4 });
  const r = d6(), ok = r >= 4 && pick.alive;
  groups.push({ label: `Pluck: ${nm(m)} on ${nm(pick)}`, side: m.side, dice: [r], ok, res: ok ? 'knocked Prone' : 'holds its feet' });
  tray('Pluck', groups);
  if (ok) { await knockOver(pick, groups, m); log(`${nm(pick)} is plucked off its feet by ${nm(m)}.`, m.side); }
}
/* Devastating Charge (War goat): when it Charges, a D6 for every enemy of the size of a Man or smaller it is now fighting: on a 5+ Knocked to the Ground */
async function devastatingCharge(m, groups) {
  const foes = alive(other(m.side)).filter(o => touching(o, m) && !o.prone && !isCav(o) && !isMonster(o) && !flag(o, 'chariot') && U(o).base <= 25);
  if (!foes.length) return;
  const g = [];
  await rollGate(g, m.side, 'Devastating Charge', { text: foes.map(nm).join(', '), need: 5, n: foes.length });
  for (const o of foes) {
    const r = d6(), ok = r >= 5; g.push({ label: `Devastating Charge: ${nm(o)} (5+)`, side: m.side, dice: [r], ok, res: ok ? 'knocked down' : 'keeps standing' });
    if (ok) { await knockOver(o, g, m); if (o.prone) log(`${nm(o)} is Knocked to the Ground by the charge of ${nm(m)}.`, m.side); }
  }
  tray('Devastating Charge', g);
}
async function doCharge(m, e, forAI, pref) {
  if (flag(m, 'chariot')) return chariotCharge(m, e.x, e.z, { forAI, through: true });
  if (flag(m, 'warBeast')) return doTrample(m, e.x, e.z, { forAI });
  if (e.on != null) return flash(`${nm(e)} rides a War Beast and cannot be charged.`);
  if (sparedBy(m.side, e)) return flash(`Broken Mind: ${nm(e)} is still a friend of ${SIDE[m.side].naam}, who cannot charge him.`);
  if (e.traitor && e.side !== m.side) return flash(`A Traitor Within: ${SIDE[m.side].naam} takes ${nm(e)} for a friend and cannot charge him.`);
  if (e.engine) return flash(`A Siege Engine cannot be charged: move a model into base contact and, if it does nothing else this turn, it disables the engine in the End Phase.`);
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (stoicStand(m)) return flash(STOIC_WHY);
  if (m.st.stunned) return flash(`${nm(m)} cannot Move this turn.`);
  if (m.prone) return flash(`${nm(m)} is Prone and cannot charge.`);
  if (m.on != null && !(await rappelDown(m, e.x, e.z))) return;   // Rappelling Lines: climb down, then charge
  if (cried(m)) return flash(`Piercing Cry: ${nm(m)} cannot charge this turn.`);
  if (justCame(m)) return flash(`${nm(m)} has just arrived and cannot charge this turn.`);
  if (m.st.atDouble != null && m.st.atDouble !== m.id && flag(m, 'cunningMind') && !m.st.act) { m.st.atDouble = null; log(`Cunning Mind: ${nm(m)} ignores the Heroic March and acts as normal.`, m.side); }
  if (noMarchCharge(m)) return flash('No charging while At the Double.');
  const mc = mustCharge(m);
  if (mc && mc !== e) { if (forAI || isAI(m.side)) e = mc; else return flash(`${nm(m)} accepted a Heroic Challenge and must charge ${nm(mc)}.`); }
  const lust = mc ? [] : lustTargets(m);
  if (lust.length && !lust.includes(e)) { if (forAI || isAI(m.side)) e = lust[0]; else return flash(lustWhy(m, lust)); }
  // the model that slew one of his family comes before every other enemy he can Charge
  const kin0 = !m.st.act || G.cur === m.id ? slainKin(m) : [], first = kin0.length ? berserkTarget(m) : null, slew = o => kin0.some(k => k.slayer === o.id);
  if (first && slew(first) && !slew(e)) { if (forAI || isAI(m.side)) e = first; else return flash(`${nm(m)} can charge ${nm(first)}, who slew his kin, so he must.`); }
  const ghost = e.ringOn && e.side !== m.side && !seesRing(m);
  if (!ghost && !seesToCharge(m, e)) return flash(`${nm(m)} cannot see ${nm(e)} at the start of its move.`);
  if (ghost && m.st.ghostFail === e.id) return flash(`${nm(m)} has lost sight of ${nm(e)} this turn.`);
  let spot = chargeSpot(m, e, pref); if (!spot) return flash(`${nm(e)} is out of reach.`);
  if (spot.tread && spot.tread.length && !forAI && !isAI(m.side)) {
    const rest = spot.tread.filter(o => !spot.crushed.includes(o)), names = l => l.map(o => esc(nm(o))).join(', ');
    if ((await ask(`<h3>Relentless Advance</h3><p>There is no clear way to ${esc(nm(e))}: ${esc(nm(m))} must charge through friends.${rest.length ? ` A Strength 3 hit on: ${names(rest)}.` : ''}${spot.crushed.length ? ` Slain, because it ends on top of them: ${names(spot.crushed)}.` : ''}</p><div class="btnrow"><button class="seal" data-v="y">Charge through</button><button data-v="n">Do not charge</button></div>`, m.side)).v !== 'y') return;
  }
  if (!await beginActivation(m, true)) return;
  const groups = [];
  if (ghost && !m.st.ringDrag) {
    const pen = Math.floor(Math.max(0, edge(m, e))), auto = flag(m, 'intellect'); await intGate(m, groups);
    const r = auto ? [] : [d6(), d6()], need = S(m).i, ok = auto || r[0] + r[1] - pen >= need;
    groups.push({ label: `Intelligence ${nm(m)} ${auto ? '(Superior Intellect)' : need + '+'}${pen && !auto ? ` −${pen} (invisible, ${pen}″ away)` : ''}`, side: m.side, dice: r, ok, res: ok ? 'finds him' : 'cannot find him' });
    tray('Charging an invisible model', groups);
    if (!ok) { m.st.ghostFail = e.id; log(`${nm(m)} cannot find the invisible ${nm(e)} and may charge someone else.`, m.side); refresh(); return afterAction(); }
  }
  if (flag(m, 'fearful') || G.fx.thunder === m.side || G.powers.some(p => p.key === 'instill' && G.models[p.caster].alive && G.models[p.caster].side !== m.side && edge(G.models[p.caster], m) <= 6)) {
    const ok = await courage(m, 'fearful', groups); tray(flag(m, 'fearful') ? 'Fearful' : G.fx.thunder === m.side ? 'Call Thunder' : 'Instill Fear', groups);
    if (!ok) { m.st.noMove = 1; m.st.act = 2; G.cur = null; log(`${nm(m)} dares not charge.`, m.side); return afterAction(); }
  }
  if (terrorOf(e, m) && inAmbush(m)) log(`Ambush: ${nm(m)} charges out of nowhere and needs no Courage Test.`, m.side);
  else if (terrorOf(e, m) && !m.st.ringDrag && !courageAuto(m, 'terror', e) && await steadfast(m, `the Terror of ${nm(e)}`, groups)) tray('Terror', groups);
  else if (terrorOf(e, m) && !m.st.ringDrag) {
    const ok = await courage(m, 'terror', groups, { vs: e }); tray('Terror', groups);
    if (!ok) { m.st.noMove = 1; m.st.act = 2; G.cur = null; if (flag(e, 'visage')) m.st.visage = 1; log(`${nm(m)} freezes in terror before ${nm(e)}${flag(e, 'visage') ? ' (Visage of Terror: no shooting, and no Heroic Combat move, this turn)' : ''}.`, m.side); return afterAction(); }
  }
  faramirCharge(m);
  // a throwing weapon may be hurled at the model about to be charged (Rules Manual p.107): the thrower halts 1" away, throws
  // without the -1 for moving, then completes the charge, or goes on with the rest of his Move if the target falls
  let threw = false;
  const tKey = flag(m, 'trollChain') ? 'chain' : shieldReady(m) && !(m.gear.missile && MISSILES[m.gear.missile].thrown) ? 'shieldthrow' : [m.gear.missile, m.gear.missile2].find(k => k && MISSILES[k].thrown && !MISSILES[k].goblinShot), TW = tKey && MISSILES[tKey];
  if (TW && TW.thrown && !engaged(m) && !m.st.shots && !m.st.threw && !m.st.jumped) {
    const keep = m.gear.missile, x0 = m.x, z0 = m.z, halt = throwStop(m, e, spot.pts);
    m.gear.missile = tKey; if (tKey === 'shieldthrow') m.gear.missileKeep = keep;
    if (halt) { m.x = halt.x; m.z = halt.z; G.ver++; }
    const info = halt ? shotInfo(m, e) : { err: 'no room' };
    if (halt) { m.x = x0; m.z = z0; G.ver++; }
    if (!info.err) {
      let go;
      if (isAI(m.side)) go = window.AI && AI.throwOnCharge ? AI.throwOnCharge(m, e, info) : true;
      else go = (await ask(`<h3>Throw during the charge?</h3><p class="sub">${esc(nm(m).split(',')[0])} may halt 1″ from ${esc(nm(e).split(',')[0])}, hurl the ${esc(TW.naam)} (S${TW.s}) and then finish the charge. It then cannot shoot in the Shoot Phase this turn.</p>
        <div class="btnrow"><button class="seal" data-v="y">Throw, then charge</button><button data-v="n">Just charge</button></div>`, m.side)).v === 'y';
      if (go) {
        threw = true;
        undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false });
        if (halt.cost) { m.x = halt.x; m.z = halt.z; m.st.walked = (m.st.walked || 0) + halt.cost; G.ver++; animPath(m, halt.pts); if (!FAST) await sleep(500); }
        await doShoot(m, e, { charge: true });
        m.st.shots = Math.max(1, shotsAllowed(m)); m.st.threw = 1;
      }
    }
    if (!flag(m, 'trollChain') && !(TW.smoke && m.smokeOut)) m.gear.missile = keep;
    delete m.gear.missileKeep;
    if (threw && !m.alive) return afterAction();
    if (threw && !e.alive) { log(`${nm(e)} falls before the charge: ${nm(m)} may still move or charge another enemy (${fmt(moveBudget(m))} left).`, m.side); G.ver++; refresh(); return afterAction(); }
    if (threw && touching(m, e)) {
      m.st.charged = 1; m.st.moved = (m.st.walked || 0) + .001; m.st.chargeTerrain = roughCharge(m); if (G.mv && G.mv.sub === 'heroic') m.st.hmCharge = 1;
      m.rot = Math.atan2(e.x - m.x, e.z - m.z); snapRot(m); e.rot = Math.atan2(m.x - e.x, m.z - e.z); snapRot(e); G.ver++; noteCharge(m, e);
      log(`${nm(e)} is dragged into base contact: the charge is made without ${nm(m)} taking a step.`, m.side);
      await greedTest(m);
      if (!U(m).powers || castDone(m)) finishActivation(m);
      afterAction(); return true;
    }
    if (threw) { spot = chargeSpot(m, e, pref); if (!spot) { log(`${nm(e)} is no longer within reach.`, m.side); finishActivation(m); refresh(); return afterAction(); } }
  }
  const run = await obstacleTests(m, spot.pts, 1), was = m.st.walked || 0;
  if (run.stop) {   // the charge breaks off at the Obstacle
    const pts = run.pts, last = pts[pts.length - 1];
    undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: false });
    m.x = last[0]; m.z = last[1]; m.st.moved = was + pathCost(m, pts) || .001; G.ver++; animPath(m, pts);
    log(`${nm(m)} sets out to charge ${nm(e)} ${run.why}.`, m.side);
    await relentlessHits(m, pts, groups);
    await afterObstacle(m, run);
    const foe = landedFoe(m, run); if (foe) return landCharge(m, foe);
    if (!U(m).powers || castDone(m)) finishActivation(m);
    afterAction(); return true;
  }
  unmask(m, 'charges');
  const whirl = [e, ...(spot.also || [])].filter(t => t.alive && G.sides[t.side].key === 'LA' && kwHas(t, 'Rivendell') && !isCav(t) && !engaged(t) && !t.st.whirled);
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), t: { id: e.id, rot: e.rot }, clean: !groups.length && !threw && !whirl.length && !m.st.jumped && !was });
  if (!m.st.from) m.st.from = [m.x, m.z];
  m.x = spot.x; m.z = spot.z; m.st.moved = was + spot.cost || .001; m.st.charged = 1; m.st.chargeTerrain = roughCharge(m); if (G.mv && G.mv.sub === 'heroic') m.st.hmCharge = 1;
  m.rot = Math.atan2(e.x - m.x, e.z - m.z); e.rot = Math.atan2(m.x - e.x, m.z - e.z); snapRot(e); linkCharge(m, e, spot); G.ver++; noteCharge(m, e);
  animPath(m, spot.pts);
  log(`${nm(m)} charges ${nm(e)}${spot.also && spot.also.length ? ' and ' + spot.also.map(nm).join(' and ') : ''} (${fmt(spot.cost)})${spot.over || (G.links || []).some(L => L.a === m.id && linkOn(L)) ? ', who defends his position' : ''}.`, m.side);
  goldPickup(m, spot.pts); artPickup(m, spot.pts);
  if (spot.tread && spot.tread.length) { undo[undo.length - 1].clean = false; await relentlessHits(m, spot.pts, groups); }
  if (takeShards(m)) undo[undo.length - 1].clean = false;
  if (flag(m, 'devastating')) await devastatingCharge(m, groups);
  if (flag(m, 'pluck')) await pluck(m, e, spot.pts, groups);
  if (onElk(m)) {
    undo[undo.length - 1].clean = false;
    if (await elkCharge(m, e, spot.also)) {   // Majestic Steed: nobody is left in base contact, so he goes on with the rest of his Move
      m.st.walked = m.st.moved; m.st.moved = 0; m.st.charged = 0; m.st.rode = 1; m.st.overCharge = 0; G.ver++;
      log(`${nm(m)} rides on: he may still move or charge another enemy (${fmt(moveBudget(m))} left).`, m.side); refresh(); afterAction(); return true;
    }
  }
  if (await fullForceCharge(m)) {   // Wraiths on Wings: nobody is left in base contact, so it goes on with its Activation
    m.st.walked = m.st.moved; m.st.moved = 0; m.st.charged = 0; m.st.rode = 1; m.st.overCharge = 0; G.ver++;
    if (moveBudget(m) < .05) { await stopAndStrafe(m) || (m.st.moved = m.st.walked, (!U(m).powers || m.st.cast) && finishActivation(m), afterAction()); return true; }
    log(`${nm(m)} flies on: it may still move or charge another enemy (${fmt(moveBudget(m))} left).`, m.side); refresh(); afterAction(); return true;
  }
  if (whirl.length) await whirlOfSteel(m, whirl);
  await greedTest(m);
  if (flag(m, 'fellLight')) { undo[undo.length - 1].clean = false; await fellLight(m); }
  if (!U(m).powers || castDone(m)) finishActivation(m);
  afterAction();
  return true;
}
/* ---------- Heroic Challenge (Rules Manual 2024, p.68-69) ----------
   G.chal holds { by, tgt, acc }: it lasts until one of the two Heroes is slain. */
const chalList = () => (G.chal || (G.chal = []));
const tierRank = m => TIERS[m.tier] ? TIERS[m.tier].rank : 0;
const chalLive = c => G.models[c.by].alive && G.models[c.tgt].alive;
/* does m get the Challenge bonus against t? */
const chalFoe = (m, t) => !!(G && G.chal && G.chal.some(c => chalLive(c) && ((c.by === m.id && c.tgt === t.id) || (c.acc && c.tgt === m.id && c.by === t.id))));
function challengeTargets(m) {
  const L = chalList();
  if (m.ringOn || L.some(c => chalLive(c) && (c.by === m.id || (c.acc && c.tgt === m.id)))) return [];
  return foesOf(m.side).filter(e => isHero(e) && !e.ringOn && tierRank(e) >= tierRank(m) && edge(m, e) <= 6
    && !L.some(c => chalLive(c) && c.acc && (c.by === e.id || c.tgt === e.id))
    && !L.some(c => !c.acc && c.by === e.id && c.tgt === m.id));
}
/* Unbreakable Bond (Elladan / Elrohir): a Hero Engaged with the model that slew his brother must declare a free Heroic Challenge against him
   (even if he could not declare one normally, and whatever the tier) unless a Challenge already stands between them */
function bondKiller(m) {
  const b = flag(m, 'twin'); if (!b || !m.alive) return null;
  const br = G.models.find(o => o.uid === b && o.side === m.side && !o.alive);
  const k = br && br.slayer != null ? G.models[br.slayer] : null;
  if (!k || !k.alive || !isHero(k) || k.side === m.side || !touching(m, k)) return null;
  const L = chalList();
  if (L.some(c => chalLive(c) && (c.by === m.id || c.tgt === m.id || c.by === k.id || c.tgt === k.id))) return null;
  if (L.some(c => !c.acc && c.by === k.id && c.tgt === m.id)) return null;   // he already declined this model's Challenge
  return k;
}
async function issueChallenge(m, only) {
  const tg = only ? [only] : challengeTargets(m); if (!m.alive || !tg.length) return;
  let t;
  if (isAI(m.side)) t = tg.slice().sort((a, b) => tierRank(b) - tierRank(a) || S(a).f - S(b).f || a.w - b.w)[0];
  else if (tg.length === 1) t = tg[0];
  else { const r = await ask(`<h3>Heroic Challenge</h3><p>Whom does ${esc(nm(m))} challenge?</p><div class="choice">${tg.map(e => `<button data-v="${e.id}">${esc(nm(e))}</button>`).join('')}</div>`, m.side); t = G.models[+r.v] || tg[0]; }
  let acc;
  if (t.general && G.sides[t.side].key === 'NUM' && U(t).unique) acc = true;   // The Line of Kings (Numenor): the General must accept
  else if (isAI(t.side)) acc = S(t).f + t.w + might(t) >= S(m).f + m.w + might(m) - 1;
  else acc = (await ask(`<h3>Heroic Challenge</h3><p>${esc(nm(m))} challenges ${esc(nm(t))}.</p>
    <p class="sub">Accept: both Heroes get +1 Attack and +1 To Wound against each other while they fight, and must charge each other until one falls. Decline: only the challenger gets the bonus, and ${esc(nm(t).split(',')[0])} may never challenge him back.</p>
    <div class="btnrow"><button class="seal" data-v="y">Accept</button><button data-v="n">Decline</button></div>`, t.side)).v === 'y';
  chalList().push({ by: m.id, tgt: t.id, acc: acc ? 1 : 0 });
  log(`${nm(m)} challenges ${nm(t)}, who ${acc ? 'accepts' : 'declines'}.`, m.side);
  tray('Heroic Challenge', [{ label: `${nm(m)} → ${nm(t)}`, side: m.side, dice: [], ok: acc, res: acc ? 'accepted' : 'declined' }]);
  G.ver++;
}
/* an accepted Challenge: when either Hero Activates he must charge the other if he can */
function mustCharge(m) {
  if (cried(m) || justCame(m)) return null;
  if (!G.chal || m.st.ringDrag) return null;
  const c = G.chal.find(c => c.acc && chalLive(c) && (c.by === m.id || c.tgt === m.id)); if (!c) return null;
  const f = G.models[c.by === m.id ? c.tgt : c.by];
  if (touching(m, f) || (f.ringOn && !seesRing(m)) || !seesToCharge(m, f)) return null;
  return chargeSpot(m, f) ? f : null;
}
/* ---------- Skin-changer (Beorn and Grimbeorn, Tabletop Admiral) ----------
   At the start of his Activation the model may change form: the other form is placed in base contact
   with him (not if there is no room), then he carries on with his Activation and may still charge.
   Wounds, Might, Will and Fate stay the same: it is one model object whose profile (uid) changes. */
const formName = uid => UNITS[uid].kw.includes('Bear') ? 'Bear' : 'Man';
function canChangeForm(m) {
  if (!flag(m, 'skinChanger') || !m.alive || !G || G.phase !== 'move' || m.side !== G.active || !U(m).form) return false;
  if (m.st.formed || m.st.moved || m.st.cast || m.st.sang || m.st.shots || engaged(m)) return false;
  if (G.cur !== m.id && canActivate(m, true)) return false;
  if (G.cur === m.id && m.st.act !== 1) return false;
  if (berserkTarget(m)) return false; // Berserk: he must charge instead
  return !!formSpot(m, U(m).form);
}
/* where the new form goes: in base contact with the old one, on open ground, not touching an enemy; towards pref (or the nearest enemy) if possible */
function formSpot(m, nu, pref) {
  const r2 = UNITS[nu].base / 50, probe = { r: r2 }, R = m.r + r2 + .01;
  const foe = pref || foesOf(m.side).filter(e => !e.ringOn).sort((a, b) => cdist(a, m) - cdist(b, m))[0];
  const a0 = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : m.rot;
  for (let k = 0; k < 32; k++) {
    const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 16, x = m.x + Math.sin(a) * R, z = m.z + Math.cos(a) * R;
    if (blockedAt(x, z, probe, 1)) continue;
    if (alive(other(m.side)).some(e => Math.hypot(e.x - x, e.z - z) - e.r - r2 <= .06)) continue;
    return { x, z };
  }
  return null;
}
async function changeForm(m, pref) {
  if (!canChangeForm(m)) return false;
  const nu = U(m).form, spot = formSpot(m, nu, pref);
  if (!spot) { flash(`${nm(m)}: there is no room to place the ${formName(nu)}.`); return false; }
  if (!await beginActivation(m)) return false;
  if (!m.alive) return false;
  const was = nm(m), x0 = m.x, z0 = m.z;
  m.uid = nu; m.x = spot.x; m.z = spot.z; m.st.formed = 1;
  m.rot = Math.atan2(spot.x - x0, spot.z - z0);
  if (UNITS[nu].missile) m.gear.missile = UNITS[nu].missile; else delete m.gear.missile;
  sizeModel(m); refigure(m); undo.length = 0; G.ver++;
  log(`Skin-changer: ${was} becomes ${nm(m)}.`, m.side);
  refresh();
  return true;
}
const bzWhy = m => flag(m, 'avenges') && slainKin(m).length ? 'must avenge his family' : lordsWill(m) ? 'must do his lord’s will' : m.st.mindless ? 'fails his Intelligence Test (Mindless Killers)' : 'is Berserk';
/* Reckless Charge (Théodred), all Cavalry of Ride Out ("Now for wrath, now for ruin, and the red dawn") and, once Théoden or Éowyn has fallen, The Price of Grief (Éomer): when he Moves he must Charge if possible.
   Returns the enemies he can charge, the nearest first. */
const hotTemper = m => !!flag(m, 'fieryTemper') && m.kills > 0;   // Fiery Temper (Dáin): once he has killed an enemy
const vengeful = m => { const k = kiliLost(m); return !!k && !!k.slain; };   // Vengeful Fury (Tauriel): Kili was slain
const revengeful = m => m.uid === 'wulf' && armyOf(m) === 'BH';   // Wulf's Revenge (Besiegers of the Hornburg)
function forcedCharges(m) {
  return flag(m, 'recklessCharge') || hotTemper(m) || vengeful(m) || m.priceGrief || (armyOf(m) === 'RO' && isCav(m)) || (isCav(m) && G.sides[m.side].eorl === G.turn) || revengeful(m) || m.st.called ? chargeable(m) : [];
}
/* the enemies he can charge now, the nearest first */
function chargeable(m) {
  if (!m.alive || m.st.moved || m.prone || noMarchCharge(m) || engaged(m) || m.arrived === G.turn || m.st.noMove || m.st.stunned) return [];
  const list = [];
  for (const e of foesOf(m.side)) {
    if (e.ringOn || e.traitor || e.on != null || e.engine || edge(m, e) > moveBudget(m) + .2 || !seesToCharge(m, e)) continue;
    const sp = chargeSpot(m, e); if (sp && !endTether(m, sp.x, sp.z)) list.push({ e, c: sp.cost });
  }
  return list.sort((a, b) => a.c - b.c).map(o => o.e);
}
/* Berserk (Beorn the Bear): if at the start of his Activation he can charge an enemy, he must */
function berserkTarget(m) {
  // Unbreakable Bond (Elladan / Elrohir): once the brother is slain, the model must Charge an enemy if it can, and prefers the model that slew him
  // Bard's Family: Bard does the same once one of his children is slain
  const lost = slainKin(m), bond = lost.length > 0;
  if (!(flag(m, 'berserk') || bond || m.st.mindless || lordsWill(m)) || !m.alive || m.st.formed || m.st.moved || m.prone || noMarchCharge(m) || engaged(m) || justCame(m) || cried(m) || m.st.noMove) return null;
  let best = null, killer = null;
  for (const e of foesOf(m.side)) {
    if (e.ringOn || edge(m, e) > moveBudget(m) + .2 || !seesToCharge(m, e)) continue;
    const sp = chargeSpot(m, e); if (!sp || endTether(m, sp.x, sp.z)) continue;
    if (bond && lost.some(k => k.slayer === e.id) && (!killer || sp.cost < killer.c)) killer = { e, c: sp.cost };
    if (!best || sp.cost < best.c) best = { e, c: sp.cost };
  }
  if (killer) return killer.e;   // Unbreakable Bond: prioritise the model that killed the brother
  return best ? best.e : null;
}
/* ---------- The One Ring (Isildur) ---------- */
const onlyVsInvisible = o => { const foes = alive(other(o.side)).filter(e => touching(e, o)); return foes.length > 0 && foes.every(e => e.ringOn); };
const canRing = m => m.gear.ring && m.alive && !m.st.moved && !engaged(m) && (!canActivate(m) || G.cur === m.id);
async function ringPut(m) {
  if (!canRing(m) || m.ringOn) return;
  if (!await beginActivation(m)) return;
  const groups = [];
  m.ringOn = 1; m.st.ringWill = 1;
  log(`${nm(m)} puts on the One Ring and vanishes from sight.`, m.side);
  if (isCav(m)) { log(`${nm(m)}'s horse bolts and flees the battle.`, m.side); m.mount.alive = 0; await thrown(m, groups); }
  setGhost(m); if (groups.length) tray('The One Ring', groups);
  G.ver++; refresh();
}
async function ringOff(m) {
  if (!canRing(m) || !m.ringOn || m.st.ringStuck) return;
  if (!await beginActivation(m)) return;
  const groups = [], ok = await courage(m, 'ring', groups); tray('The One Ring', groups);
  if (ok) { m.ringOn = 0; setGhost(m); log(`${nm(m)} takes off the One Ring.`, m.side); }
  else { m.st.ringStuck = 1; log(`${nm(m)} cannot bring himself to take off the Ring this turn.`, m.side); }
  G.ver++; refresh();
}
/* Sauron's Will: at the start of the Ringbearer's Activation, on a 1-2 the enemy moves him (here: towards and into the nearest enemy) */
/* Sauron's Will: 3+ keeps control; Call of Morgul (an enemy Minas Morgul army) makes it 4+ */
const ringNeed = m => G.sides[other(m.side)] && G.sides[other(m.side)].key === 'MM' ? 4 : 3;
async function sauronsWill(m) {
  await rollGate(null, m.side, 'Sauron’s Will', { text: `${nm(m)} wears the Ring`, need: ringNeed(m) });
  let r = d6(); const groups = [];
  // Call of Morgul (Minas Morgul): -1 on the roll, so the Ring-bearer needs a 4+
  const need = ringNeed(m);
  const was = r; if (r < need) r = await askMight(m, r, need, 'Sauron’s Will');
  groups.push({ label: `Sauron’s Will: ${nm(m)} (${need}+${need > 3 ? ', Call of Morgul' : ''})`, side: m.side, dice: [r], ...raised(was, r), ok: r >= need, res: r >= need ? 'keeps control' : 'the Ring pulls him' });
  tray('The One Ring', groups);
  if (r >= need) return true;
  m.st.ringDrag = 1;
  if (!isAI(other(m.side))) { await steerRingbearer(m, other(m.side)); if (undo.length) undo[undo.length - 1].clean = false; finishActivation(m); afterAction(); return false; }
  log(`Sauron’s Will: the Ring drags ${nm(m)} towards the enemy.`, other(m.side));
  const foe = alive(other(m.side)).filter(e => !e.ringOn).sort((a, b) => cdist(a, m) - cdist(b, m))[0];
  let done = false;
  if (foe && chargeSpot(m, foe) && canSee(m, foe)) done = await doCharge(m, foe, true);
  if (!done && foe) {
    const L = cdist(foe, m) || 1, dx = (foe.x - m.x) / L, dz = (foe.z - m.z) / L;
    for (const k of [1, .75, .5, .25]) { const d = Math.min(moveBudget(m) * k, Math.max(0, edge(m, foe) - 1.2)); if (d < .3) break; if (await doMove(m, m.x + dx * d, m.z + dz * d, true, true)) { done = true; break; } }
  }
  finishActivation(m); afterAction();
  return false;
}
/* Sauron's Will, with a human opponent: that player makes the Ringbearer's move, and may make him Charge (he passes the Terror
   Test). He cannot be made to take off the Ring, pick anything up or leave the table. */
async function steerRingbearer(m, s) {
  log(`Sauron’s Will: ${SIDE[s].naam} moves ${nm(m)} this Activation.`, s);
  const mv = moveBudget(m), charges = alive(s).filter(e => canSee(m, e) && !touching(m, e)).map(e => ({ e, sp: chargeSpot(m, e) })).filter(o => o.sp).sort((a, b) => a.sp.cost - b.sp.cost).slice(0, 8);
  const r = await ask(`<h3>Sauron’s Will</h3><p>The Ring has mastered ${esc(nm(m))}. You move him this Activation, up to ${fmt(mv)}, or make him charge one of your models.</p><div class="btnrow col">${charges.map(o => `<button data-v="c${o.e.id}">Charge ${esc(nm(o.e))} (${fmt(o.sp.cost)})</button>`).join('')}<button class="seal" data-v="m">Move him: click a spot</button><button data-v="n">Leave him where he is</button></div>`, s);
  if (r.v[0] === 'c') return void await doCharge(m, G.models[+r.v.slice(1)], true);
  if (r.v !== 'm') return;
  await new Promise(done => { G.compel = { caster: alive(s)[0].id, target: m.id, full: 3, done }; G.ver++; refresh(); flash(`Click where ${nm(m)} must go (max ${fmt(mv)}).`); });
}
/* see-through while the Ring is worn */
function setGhost(m) {
  const g = objs[m.id]; if (!g || !g.userData.body) return;
  g.userData.body.traverse(o => {
    if (!o.isMesh) return;
    if (m.ringOn) { if (!o.userData.mat0) { o.userData.mat0 = o.material; const mk = x => { const c = x.clone(); c.transparent = true; c.opacity = .28; c.depthWrite = false; return c; }; o.material = Array.isArray(o.material) ? o.material.map(mk) : mk(o.material); } }
    else if (o.userData.mat0) { o.material = o.userData.mat0; delete o.userData.mat0; }
  });
}
/* The Last Alliance: the Shards of Narsil. Isildur takes them up by ending a move in contact with them. */
function takeShards(m) {
  if (!flag(m, 'shards') || m.shardsHeld || m.st.ringDrag) return false;
  const o = liveProps().find(p => p.kind === 'shards' && p.side === m.side && Math.hypot(m.x - p.x, m.z - p.z) - m.r - p.r <= 1 + 1e-6);
  if (!o) return false;
  o.gone = 1; m.shardsHeld = 1; G.ver++;
  log(`${nm(m)} takes up the shards of Narsil: +1 To Wound with Strikes for the rest of the battle.`, m.side);
  return true;
}
/* The Last Alliance: Whirl of Steel. A Rivendell Infantry model that was not Engaged, charged for the first time this turn, rolls a D6: a 6 wounds the charger. */
async function whirlOfSteel(m, list) {
  const groups = [];
  for (const t of list) {
    if (!m.alive) break;
    t.st.whirled = 1;
    await rollGate(groups, t.side, 'Whirl of Steel', { text: `${nm(m)} charges: a 6 wounds`, need: 6, n: list.length });
    const r = d6(); groups.push({ label: `Whirl of Steel: ${nm(t)}`, side: t.side, dice: [r], ok: r === 6, res: r === 6 ? 'a Wound' : 'no harm' });
    if (r !== 6) continue;
    let part = 'rider';
    if (isCav(m)) { const p = d6(); part = p <= 3 ? 'mount' : 'rider'; groups.push({ label: 'Mount or rider', side: t.side, dice: [p], ok: true, res: part === 'mount' ? MOUNTS[m.mount.key].naam : 'the rider' }); }
    log(`Whirl of Steel: ${nm(t)} meets the charge of ${nm(m)} with a flash of blades.`, t.side);
    await wound(m, part, t, groups);
  }
  tray('Whirl of Steel', groups); G.ver++;
}
function terrorOf(e, m) { return !!(flag(e, 'terror') || singing(e, 'yelp') || (e.gear.orcrist && ORCRIST.some(k => kwHas(m, k))) || (e.gob && isCav(e)) || (flag(e, 'spiderKin') && alive(e.side).some(o => o !== e && kwHas(o, 'Spider') && edge(o, e) <= 3)) || e.fx.lay || G.powers.some(p => p.key === 'terrifying' && p.caster === e.id) || (e.gear.brand && (isCav(m) || flag(m, 'beast')))); }
const RING = Array.from({ length: 36 }, (_, i) => i / 36 * Math.PI * 2);
const spotCache = new Map();
/* Spots in base contact with e. With pref: the reachable spot nearest that point; otherwise the cheapest. */
function contactSpots(m, e, gap, pref, mode, ok) {
  const budget = moveBudget(m) - (mode === 'charge' && drumBonus(m) ? 3 : 0), key = [m.id, e.id, gap, mode, G.ver, budget, pref ? Math.round(pref.x * 4) + ',' + Math.round(pref.z * 4) : '', relent ? 'r' + (relent.land || 0) : ''].join('|');
  if (spotCache.has(key)) return spotCache.get(key);
  const door = mode === 'charge' ? doorOf(e, m) : null;
  const ring = RING.map(a => ({ x: e.x + Math.sin(a) * (e.r + m.r + gap), z: e.z + Math.cos(a) * (e.r + m.r + gap) }));
  if (mode === 'charge') {
    // spots in base contact with the target and a second enemy next to it, so one charge can reach both
    const R1 = e.r + m.r + gap;
    for (const o of alive(e.side)) {
      if (o === e || o.traitor) continue;
      const R2 = o.r + m.r + gap, d = Math.hypot(o.x - e.x, o.z - e.z);
      if (d >= R1 + R2 || d <= Math.abs(R1 - R2)) continue;
      const a = (R1 * R1 - R2 * R2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, R1 * R1 - a * a)), ux = (o.x - e.x) / d, uz = (o.z - e.z) / d;
      for (const sg of [-1, 1]) ring.push({ x: e.x + ux * a - uz * h * sg, z: e.z + uz * a + ux * h * sg, both: o });
    }
  }
  const cands = ring
    .map(c => Object.assign(c, { d: Math.hypot(c.x - m.x, c.z - m.z), p: pref ? Math.hypot(c.x - pref.x, c.z - pref.z) : 0 }))
    .filter(c => c.d <= budget + 1e-6 || (c.d < .02))
    .filter(c => (!LEDGES.length || Math.abs(levelAt(c.x, c.z) - levelAt(e.x, e.z)) < .3) && !(door && doorTaken(door, e, c.x, c.z)))
    .filter(c => !endBlocked(m, c.x, c.z, mode === 'charge' ? e : null) && (!ok || ok(c)));
  cands.sort((a, b) => pref ? a.p - b.p : a.d - b.d);
  let best = null;
  for (const c of cands) {
    if (!pref && best && c.d >= best.cost) break;
    const p = c.d < .02 ? { pts: [[m.x, m.z], [c.x, c.z]], cost: 0 } : findPath(m, c.x, c.z, mode, mode === 'charge' ? e : null);
    if (p.err || p.cost > budget + 1e-6) continue;
    if (endTether(m, c.x, c.z)) continue;
    if (!best || (!pref && p.cost < best.cost)) best = { x: c.x, z: c.z, cost: p.cost, pts: p.pts, also: mode === 'charge' ? alive(e.side).filter(o => o !== e && !o.traitor && !o.engine && Math.hypot(c.x - o.x, c.z - o.z) - o.r - m.r < .03) : [] };
    if (pref) break;
  }
  if (spotCache.size > 300) spotCache.clear();
  spotCache.set(key, best);
  return best;
}
function chargeSpot(m, e, pref) {
  if (G.scouts) return null;   // Warg Scouts do not Charge
  if (e.engine || e.on != null || (e.traitor && e.side !== m.side) || ownFriend(m.side, e)) return null;
  const s = contactSpots(m, e, .005, pref, 'charge'), o = overSpot(m, e); if (!s && !o && flag(m, 'relentless')) return relentSpot(m, e, pref); if (!s || !o) return s || o;
  if (pref) return Math.hypot(pref.x - o.x, pref.z - o.z) < Math.hypot(pref.x - s.x, pref.z - s.z) ? o : s;
  return crossings(m, s.pts).length ? o : s;   // round the Barrier when he can, over it when he would have to jump or climb
}
/* Relentless Advance (Gundabad Ogre): with no clear way to the enemy it charges through friendly Orcs, Goblins and Bats. First a place that is free
   of friends; ending on top of one, which slays him, is only offered to a player. */
function relentSpot(m, e, pref) {
  let s = null;
  try { for (const land of isAI(m.side) ? [0] : [0, 1]) { relent = { id: m.id, land }; s = contactSpots(m, e, .005, pref, 'charge'); if (s) break; } } finally { relent = null; }
  return s && Object.assign({}, s, trodden(m, s.pts));
}
/* the friends a charge along these points goes through, and those it ends on top of */
function trodden(m, pts) {
  const last = pts[pts.length - 1], hit = (o, x, z) => Math.hypot(x - o.x, z - o.z) < o.r + m.r - .02, path = samples(pts);
  const tread = alive(m.side).filter(o => !hiddenM(o) && relentFriend(m, o) && path.some(p => hit(o, p.x, p.z)));
  return { tread, crushed: tread.filter(o => hit(o, last[0], last[1])) };
}
async function relentlessHits(m, pts, groups) {
  if (!flag(m, 'relentless')) return;
  const { tread, crushed } = trodden(m, pts); if (!tread.length) return;
  log(`Relentless Advance: ${nm(m)} charges through ${tread.map(nm).join(', ')}.`, m.side);
  for (const o of tread) if (crushed.includes(o)) { groups.push({ label: `Relentless Advance: ${nm(m)} ends on top of ${nm(o)}`, side: m.side, dice: [], ok: false, res: 'slain' }); kill(o, `is trampled by ${nm(m)}`); }
    else await woundRoll({ str: 3, tgt: o, noMight: 1, groups, label: `Relentless Advance S3 → ${nm(o)}` });
  tray('Relentless Advance', groups); G.ver++;
}
/* ---------- Supporting with a spear or a pike (Rules Manual p.104) ----------
   Only Infantry may Support, and only a friend on the same size of base or a smaller one. A friend in a Combat has one spear behind him;
   a pike may stand behind a pike that Supports, so a friend has two Supports at most. */
const canSpear = m => !isCav(m) && !!(m.gear.spear || (flag(m, 'spearMastery') && (m.gear.missile === 'tspear' || m.gear.missile2 === 'tspear')) || flag(m, 'chittering'));   // Chittering Hordes: supports as if it had a spear
const spearReady = m => canSpear(m) && m.alive && !m.prone && !m.fx.transfix && !m.paralysed && !m.st.shot && !m.st.knocked && !m.st.fightHeroic && !engaged(m);
const spearFits = (m, f) => f !== m && f.side === m.side && f.alive && footBase(f) <= footBase(m) && (!flag(m, 'chittering') || !!flag(f, 'chittering'));
/* who Supports whom as the models stand now: Map of supporter id -> { f: the friend in the Combat, front: the pike in between, or null }.
   spent: ids that cannot Support any more this Fight Phase. over: tells if the Combat of a friend has been fought.
   A model stays with the friend its player chose (st.supports) if it can, and as many friends as possible get their spear */
function spearSupports(spent, over) {
  const spears = alive().filter(m => !(spent && spent.has(m.id)) && spearReady(m)), out = new Map(), taken = new Map(), opts = new Map();
  const wish = (m, a) => a.sort((p, q) => (q.id === m.st.supports) - (p.id === m.st.supports));
  for (const m of spears) opts.set(m.id, wish(m, alive(m.side).filter(f => touching(f, m) && spearFits(m, f) && engaged(f) && !f.ringOn && !onlyVsInvisible(f) && !(over && over(f)))));
  const place = (m, seen) => opts.get(m.id).some(f => {
    if (seen.has(f.id)) return false; seen.add(f.id);
    const by = taken.get(f.id); if (by && !place(by, seen)) return false;
    taken.set(f.id, m); return true;
  });
  spears.sort((a, b) => (a.st.supports == null) - (b.st.supports == null));
  for (const m of spears) place(m, new Set());
  for (const [id, m] of taken) out.set(m.id, { f: G.models[id], front: null });
  const first = new Map(out), used = new Set();
  for (const m of spears) {
    if (!m.gear.pike || out.has(m.id)) continue;
    const front = wish(m, alive(m.side).filter(o => o.gear.pike && first.has(o.id) && !used.has(o.id) && touching(o, m) && spearFits(m, o)))[0]; if (!front) continue;
    used.add(front.id); out.set(m.id, { f: first.get(front.id).f, front });
  }
  return out;
}
let spearMemo = null;
const spearsNow = () => { const k = `${G.ver}|${G.turn}|${G.phase}`; if (!spearMemo || spearMemo.G !== G || spearMemo.k !== k) spearMemo = { G, k, map: spearSupports() }; return spearMemo.map; };
/* the friend this model stands behind and Supports, or null. In the Fight Phase the Combats say so */
function supportedBy(m) {
  if (G.phase === 'fight' && G.fights.length) { const f = G.fights.find(f => f.sup[m.side].includes(m.id)); return f ? G.models[(f.supOf || {})[m.id]] || G.models[f[m.side][0]] : null; }
  const s = spearsNow().get(m.id); return s ? s.front || s.f : null;
}
const supportingNow = m => !!supportedBy(m);
/* a friend a spear or pike could stand behind: in a Combat, or (for a pike) a pike that Supports one who is */
const inSupportLine = (m, f) => engaged(f) || !!(m.gear.pike && f.gear.pike && (spearsNow().get(f.id) || { front: 1 }).front === null);
/* why m cannot Support this friend, or '' */
function supportBar(m, f) {
  if (!inSupportLine(m, f)) return `${nm(f)} is not in a fight`;
  if (footBase(f) > footBase(m)) return `${nm(f)} has a bigger base than ${nm(m)}, so ${nm(m)} cannot support`;
  if (!spearFits(m, f)) return `${nm(m)} cannot support ${nm(f)}`;
  const direct = engaged(f), by = [...spearsNow()].find(([id, s]) => id !== m.id && (direct ? !s.front && s.f === f : s.front === f));
  return by ? `${nm(f)} already has the support of ${nm(G.models[by[0]])}: only one spear per friend` : '';
}
const canSupport = (m, f) => canSpear(m) && f !== m && f.side === m.side && f.alive && !supportBar(m, f);
/* a friend this spear can support, and the spot behind must not touch an enemy */
function supportSpot(m, f, pref) {
  if (!canSupport(m, f)) return null;
  const en = alive(other(m.side));
  return contactSpots(m, f, .005, pref, 'move', c => en.every(o => Math.hypot(c.x - o.x, c.z - o.z) - o.r - m.r > .05));
}
function supportReach(m) {
  if (!canSpear(m) || stoicStand(m) || m.st.moved || engaged(m) || m.prone) return [];
  const b = moveBudget(m);
  return alive(m.side).filter(o => o !== m && edge(m, o) <= b + .05 && engaged(o) && canSupport(m, o));
}
async function doSupport(m, f, forAI, pref) {
  const reason = canActivate(m, forAI); if (reason) return flash(`${nm(m)}: ${reason}.`);
  if (m.st.moved) return flash(`${nm(m)} has already moved.`);
  if (stoicStand(m)) return flash(STOIC_WHY);
  if (m.prone) return flash(`${nm(m)} is Prone: choose Stand up first.`);
  if (canSpear(m) && f !== m && f.side === m.side && supportBar(m, f)) return flash(`${supportBar(m, f)}.`);
  const spot = supportSpot(m, f, pref); if (!spot) return flash(`${nm(m)} cannot reach a spot behind ${nm(f)}.`);
  if (!await beginActivation(m)) return;
  undo.push({ id: m.id, x: m.x, z: m.z, rot: m.rot, prev: JSON.stringify(m.st), clean: 1 });
  const foe = alive(other(m.side)).filter(o => touching(o, f)).sort((a, b) => cdist(a, f) - cdist(b, f))[0];
  m.x = spot.x; m.z = spot.z; m.st.moved = spot.cost || .001; m.st.supports = f.id;
  m.rot = foe ? Math.atan2(foe.x - m.x, foe.z - m.z) : Math.atan2(f.x - m.x, f.z - m.z); G.ver++;
  animPath(m, spot.pts);
  log(`${nm(m)} moves ${fmt(spot.cost)} to support ${nm(f)} with its spear.`, m.side);
  if (!U(m).powers || castDone(m)) finishActivation(m);
  afterAction();
  return true;
}
/* clicking the ground close to an enemy or to a friend in combat snaps into base contact */
