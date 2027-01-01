/* War Table – "Learn to play": five short lessons on the real table, for people who do not know the game or the app yet.
   A lesson is a small battle (startGame with opts.lesson) that this file sets up, plus a list of steps. The rules engine plays it as any
   other battle; this file only watches the state of the battle and shows what to do next. Nothing of a lesson is saved, counted or
   learned from by the NPC.
   A step: t (text, or a function that gives it), done (when the player has done it), btn (a step to read: the text of its button instead),
   hl (what to light up on the screen, a CSS selector), pin (the models to point at), when , enter (run at its start),
   lost (the step can no longer be done: the lesson offers to start again). */
(() => {   // a function of its own: names such as look and place are taken by the rules engine
const $ = id => document.getElementById(id), E = window.ENGINE, STORE = 'wartable-lessons';
const touch = () => matchMedia('(pointer: coarse)').matches;
const Tap = () => touch() ? 'Tap' : 'Click', tap = () => touch() ? 'tap' : 'click';
const G = () => E.G, us = uid => G().models.filter(m => m.side === 'good' && m.alive && (!uid || m.uid === uid)), them = () => G().models.filter(m => m.side === 'evil' && m.alive);
const spears = () => us('w_mt').filter(m => m.gear.spear), bows = () => us('w_mt').filter(m => m.gear.missile), cap = () => us('cap_mt')[0], orcs = () => them().filter(m => m.uid === 'orc_w');
const sel = () => E.dbg.sel, asking = () => !$('modal').hidden, boxHas = q => asking() && !!$('box').querySelector(q), title = () => { const h = asking() && $('box').querySelector('h3'); return h ? h.textContent : ''; };
const ORDER = ['deploy', 'priority', 'move', 'shoot', 'fight', 'end', 'over'];
const past = ph => ORDER.indexOf(G().phase) > ORDER.indexOf(ph);   // every lesson stays within one turn
const myMove = () => G().phase === 'move' && G().active === 'good' && !asking();

/* the practice field: open grass where the lessons are, with woods, rocks and a wall round it. It is not one of the battlefields to choose from. */
function field() {
  if (MAPS.lesson) return;
  const both = l => l.concat(l.map(([x, z, ...r]) => [-x, -z, ...r])), t = MAPS.classic.theme;
  MAPS.lesson = { id: 'lesson', name: 'The Practice Field', about: '', hills: [{ x: -17, z: 13, r: 5.5, h: 1.8 }, { x: 17, z: -13, r: 5.5, h: 1.8 }], walls: [], doors: [],
    lowWalls: [[-17, -4.2, -11, -3.8, .55], [11, 3.8, 17, 4.2, .55]],
    areas: [{ x: 16, z: 16, r: 5, kind: 'wood' }, { x: -16, z: -16, r: 5, kind: 'wood' }],
    trees: both([[14, 14, 1], [17.5, 13.5, 0], [15.5, 17.5, 1], [18.5, 17, 0], [12.8, 17.6, 0], [20, 7, 1]]), rocks: both([[9, 18, 1], [19, -1, 1.1]]),
    theme: Object.assign({}, t, { patches: [], debris: [], bare: [], paths: [{ pts: [[2, 24], [6, 12], [8, 0], [7, -12], [3, -24]], col: 'rgba(120,96,62,.45)', w: 1.5 }] }) };
}
const war = (hero, f) => [{ hero, opts: [], f: f.filter(x => x.n) }];
const roster = (sp, bow, orc, scenario = 'to_the_death') => ({ limit: 300, scenario, map: 'lesson', ctrl: { good: 'human', evil: 'ai' }, sides: {
  good: { key: 'MOTW', gen: 'Captain of Minas Tirith', warbands: war('cap_mt', [{ uid: 'w_mt', n: sp, opt: 'shsp' }, { uid: 'w_mt', n: bow, opt: 'bow' }]) },
  evil: { key: 'WH', gen: 'Isengard Orc Captain', warbands: war('orc_cap', [{ uid: 'orc_w', n: orc, opt: 'sp' }]) } } });
/* put models on their places: a list of [x, z], in the order of the models */
function stand(ms, spots) { ms.forEach((m, i) => { [m.x, m.z] = spots[i]; m.rot = m.side === 'good' ? Math.PI : 0; E.snap(m); }); G().ver++; }
/* the camera: over the point (x, z), d inches away; an upright phone stands further back */
function look(x, z, d) { const c = E.cam, k = innerWidth < innerHeight ? 1.45 : 1; c.controls.target.set(x, 0, z); c.camera.position.set(x, d * k * .72, z + d * k * .7); c.controls.update(); }
/* straight into a phase, without the rolls before it */
function phase(ph, turn = 2) { const g = G(); Object.assign(g, { phase: ph, turn, priority: 'good', active: 'good', chooser: 'good', prioWho: 'good', mv: { sub: 'normal', queue: [], hero: null } }); g.ver++; }
/* where a lesson is not about Might the Captains have none, so no question about it comes up */
const noMight = () => { for (const m of G().models) m.M = 0; };

const LESSONS = [
  { id: 'table', name: 'The table', about: 'Look around, pick a model and read its profile.',
    setup() {
      phase('move', 1);
      stand([cap()], [[0, 9]]); stand(spears(), [[-1.5, 7.5], [0, 7], [1.5, 7.5]]); stand(bows(), [[-3, 9], [3, 9]]);
      stand(them().filter(m => m.uid === 'orc_cap'), [[0, -10]]); stand(orcs(), [[-2.5, -8.5], [-.8, -8], [.8, -8], [2.5, -8.5]]);
      look(0, 1, 34);
    },
    steps: [
      { t: 'Welcome. In front of you stands a small company of Gondor; across the table wait the Orcs of Isengard. You lead <b class="good">Good</b> (blue), the computer leads <b class="evil">Evil</b> (red).', btn: 'Begin' },
      { t: () => `Look around. ${touch() ? 'Drag one finger over the table to turn it' : 'Drag over the table with the left mouse button to turn it'}.`, enter: s => { s.a = angle(); }, done: s => turned(s.a, angle()) > .3 },
      { t: () => `Come closer: ${touch() ? 'spread or pinch two fingers' : 'use the scroll wheel'}.`, enter: s => { s.d = dist(); }, done: s => Math.abs(dist() / s.d - 1) > .07 },
      { t: '<b>Camera</b> always brings you back to the view of the whole table.', hl: '#tCam', enter: s => listen(s, '#tCam'), done: s => s.hit, after: () => setTimeout(() => L && look(0, 1, 34), 700) },
      { t: () => `${Tap()} your <b>Captain</b>. He has a crown, because he is a Hero.`, pin: () => [cap()], done: () => sel() === cap().id },
      { t: 'This is his card. Open the whole profile with <b>Show profile</b>.', when: () => !E.UI.profile, hl: '#card [data-ui="profile"]', done: () => E.UI.profile },
      { t: '<b>Mv</b> how far he moves, in inches. <b>Fv</b> his Fight: it decides a drawn fight. <b>Sv</b> what he must roll to hit with a bow. <b>S</b> his Strength, against the enemy’s <b>D</b>, Defence.', hl: '#card .prof', btn: 'Next' },
      { t: '<b>A</b> how many dice he rolls in a fight. <b>W</b> how many Wounds he can take. <b>C</b> Courage and <b>I</b> Intelligence: he must reach that number with two dice. Below it stand his gear and his special rules.', hl: '#card .prof', btn: 'Next' },
      { t: 'Press <b>Hide profile</b> to see more of the table.', when: () => innerWidth <= 760 && E.UI.profile, hl: '#card [data-ui="profile"]', done: () => !E.UI.profile || $('card').hidden },
      { t: () => `You may measure at any time. Press <b>Measure</b>, then ${tap()} two places on the table.`, hl: '#tMeasure', done: () => /^Measured/.test($('hint').textContent), after: () => { if ($('tMeasure').classList.contains('on')) setTimeout(() => L && $('tMeasure').classList.contains('on') && $('tMeasure').click(), 1200); } },
      { t: 'Good to know: <b>Undo</b> takes back a move as long as nobody has rolled dice, <b>Log</b> shows every roll of the battle and <b>View</b> switches panels on and off.', hl: '#tUndo,#tLog,#tView', btn: 'Finish' }
    ], units: [3, 2, 4] },

  { id: 'move', name: 'Move and shoot', about: 'Priority, moving, a group, and your first arrow.',
    setup() {
      noMight(); G().lessonDice = [5, 2];
      stand([cap()], [[0, 10]]); stand(spears(), [[-1.5, 7], [0, 7], [1.5, 7]]); stand(bows(), [[-5, 7], [5, 7]]);
      stand(them().filter(m => m.uid === 'orc_cap'), [[0, -14]]); stand(orcs(), [[-5, -11], [0, -11], [5, -11]]);
      look(0, 1, 30); G().phase = 'priority'; E.newTurn();
    },
    /* the Orcs come closer, out in the open */
    async enemy(ph) { if (ph === 'move') for (const o of them()) await E.doMove(o, o.x, o.z + 4.5, true, true); },
    steps: [
      { t: 'A turn has five phases: <b>Priority, Move, Shoot, Fight</b> and <b>End</b>. You see them at the top. First both sides roll for Priority. Press <b>Roll dice</b>.', hl: '#box .seal', done: () => G().phase !== 'priority' || boxHas('[data-v="good"]') },
      { t: 'You rolled higher, so you choose. The side with Priority does everything first this turn. Take it.', hl: '#box [data-v="good"]', done: () => myMove() },
      { t: () => `The Move Phase. ${Tap()} a Warrior in the middle to pick him.`, pin: () => spears().filter(m => !m.st.moved), done: () => { const m = G().models[sel()]; return !!m && spears().includes(m) || past('move') } },
      { t: () => `He may move up to 6″. ${Tap()} an open place on the table.${touch() ? '' : ' The line shows his way and how far it is.'} He may not come within 1″ of an enemy, his <b>Control Zone</b>, unless he charges.`, pin: () => [], done: () => spears().some(m => m.st.moved) || past('move') },
      { t: () => `Now an <b>archer</b>. A bow can still shoot after half a move: 3″ or less. Pick him and move him a little.`, pin: () => bows().filter(m => !m.st.moved),
        done: () => bows().some(m => m.st.moved && m.st.moved <= 3.000001) || past('move'), lost: () => bows().every(m => m.st.moved > 3.000001), undo: 'That was more than 3″, so he cannot shoot this turn. Press <b>Undo</b> and try a shorter move.', undoIf: () => bows().some(m => m.st.moved > 3.000001) },
      { t: () => `You can move several models together. Press <b>Group</b>, ${tap()} the Warriors that have not moved, then ${tap()} the table.`, hl: '#tGroup', pin: () => spears().filter(m => !m.st.moved), done: () => spears().filter(m => m.st.moved).length > 1 || past('move') },
      { t: 'You need not move everyone. When you are ready, the gold button at the top ends your moves. Then the enemy moves.', hl: '#next', done: () => past('move') },
      { t: () => `The Shoot Phase. Pick an <b>archer</b>, then ${tap()} an <b>Orc</b>. He hits on a 4+, or a 5+ if he has moved.`, enter: () => { G().lessonDice = [5, 6, 6, 6]; }, pin: () => { const m = G().models[sel()]; return m && bows().includes(m) && !m.st.shot ? orcs() : bows().filter(m => !m.st.shot && !(m.st.moved > 3.000001)); },
        done: () => bows().some(m => m.st.shot) && !E.dbg.busy, after: () => { G().lessonDice = null; }, lost: () => G().phase === 'fight' || bows().every(m => m.st.moved > 3.000001) },
      { t: () => `A hit! After that he rolled <b>To Wound</b>: the Strength of the bow against the Defence of the Orc. The better the armour, the higher the roll must be.${orcs().length < 3 ? ' The Orc had one Wound, so he is out of the battle.' : ''}`, btn: 'Next' },
      { t: 'The arrow must have a clear way. Models and trees between the two may stop it (<b>In The Way</b>), and Good never shoots into a fight with friends in it. When both sides have shot, the Fight Phase comes. That is the next lesson.', btn: 'Finish' }
    ], units: [3, 2, 3] },

  { id: 'fight', name: 'Charge and fight', about: 'Charge an Orc, support with a spear and win the Duel.',
    setup() {
      noMight(); phase('move');
      stand([cap()], [[0, 9]]); stand(spears(), [[-2.5, 5.8], [-3.6, 6.6], [2.5, 5.8]]);   // just too far to walk round the Orc, so there is room for a friend behind the man who charges
      stand(them().filter(m => m.uid === 'orc_cap'), [[0, -12]]); stand(orcs(), [[-2.5, 0], [2.5, 0]]);
      look(0, 2, 17);
    },
    async enemy() { },
    steps: [
      { t: () => `Two Orcs stand close. You fight an enemy by <b>charging</b> him: moving until the bases touch. Pick the front Warrior on the left, then ${tap()} the Orc before him.`, pin: () => sel() === spears()[0].id ? [orcs()[0]] : [spears()[0]], done: () => spears().some(m => m.st.charged) || past('move') },
      { t: () => `The man behind him has a <b>spear</b>. From the second row he can support: he adds his own die to the fight. Pick him, then ${tap()} the friend who is fighting.`, pin: () => sel() === spears()[1].id ? spears().filter(m => m.st.charged) : [spears()[1]], done: () => us().some(m => E.supportingNow(m)) || spears()[1].st.act === 2 || past('move') },
      { t: 'He ran at the Orc himself: that is a charge too, and two against one is just as good. With <b>Undo</b> you could still try the spear.', when: () => G().phase === 'move' && spears()[1].st.charged, btn: 'Next' },
      { t: 'Now the other Orc. Charge him with your third Warrior.', when: () => spears().filter(m => m.st.charged).length < 2 && !spears()[2].st.moved, pin: () => sel() === spears()[2].id ? [orcs()[1]] : [spears()[2]], done: () => spears().filter(m => m.st.charged).length > 1 || spears()[2].st.act === 2 || past('move') },
      { t: 'All set. End your moves.', hl: '#next', done: () => past('move') },
      { t: 'Nobody here has a bow, so go straight on to the Fight Phase.', hl: '#next', done: () => past('shoot') },
      { t: () => `Every fight has a marker. The side with Priority chooses the order. ${Tap()} a marker to begin.`, hl: '#markers .mk', done: () => asking() || G().fights.some(f => f.done), lost: () => G().phase !== 'fight' || !G().fights.length },
      { t: 'Here you see who fights. With <b>Shielding</b> you roll twice as many dice, but you cannot strike if you win. Leave it open this time and roll.', hl: '#box .seal', done: () => !!G().duel || G().fights.some(f => f.done) },
      { t: () => boxHas('.rolldice') ? 'You won, so your men strike. For each Attack you roll <b>To Wound</b>: your Strength against his Defence says how high you must roll.' : 'The <b>Duel</b>: both sides roll a die for each Attack, and the highest single die wins. Is it a draw, then the higher Fight wins. You won. Press the button to strike.', hl: '#duelGo,#box .rolldice', done: () => !G().duel || boxHas('#duelClose') },
      { t: 'The loser <b>Backs Away</b> 1″ and the winners strike: a roll To Wound, just as with the bow. Could he not step back, he would be <b>Trapped</b> and you would strike twice as often.', hl: '#duelClose', done: () => !G().duel, after: () => { G().lessonDice = null; look(0, 2, 17); } },   // back from the close-up: on a phone the other marker would be off the screen
      { t: () => G().backPick ? `Your side lost this one, so your man must Back Away. ${Tap()} the gold band beside him to choose where.` : 'Now a fight of your own. These dice are not laid ready: you may lose.', when: () => G().fights.some(f => !f.done), hl: '#markers .mk,#box .seal,#duelGo,#duelClose', done: () => G().fights.every(f => f.done) && !G().duel && !asking() && !E.dbg.busy },
      { t: 'That was the Fight Phase. In the End Phase effects run out, and then a new turn begins with a new roll for Priority.', btn: 'Finish' }
    ], units: [3, 0, 2],
    duel: shield => { if (!G().fights.some(f => f.done)) laid(shield, [5, 3, 2], [3, 2], [6, 6, 6]); } },

  { id: 'heroes', name: 'Heroes', about: 'Might, Will and Fate, and what a Heroic Action does.',
    setup() {
      phase('move');
      const oc = them().find(m => m.uid === 'orc_cap'); oc.M = 0;
      stand([cap()], [[0, 5]]); stand(spears(), [[-3, 7], [3, 7]]); stand([oc], [[0, 0]]); stand(orcs(), [[-4, -7], [4, -7]]);
      look(0, 2, 17);
    },
    async enemy() { },
    steps: [
      { t: () => `Heroes can bend a battle to their will. ${Tap()} your <b>Captain</b>.`, pin: () => [cap()], done: () => sel() === cap().id },
      { t: 'He has three stores of points, and they do not come back. <b>Might</b> raises one of his dice by 1 for each point. <b>Will</b> is for magic: to cast it or to resist it. <b>Fate</b> may save him: on a 4+ a Wound is prevented.', hl: '#card .mwf,#card .status', btn: 'Next', after: () => E.startMovePhase() },
      { t: 'At the start of a phase a Hero may also pay 1 Might for a <b>Heroic Action</b>. With a Heroic Move he goes before everyone else, and friends within 6″ may go with him. We save his Might: leave it on <b>No</b> and confirm.', hl: '#box .seal', done: () => !asking() && G().phase === 'move' || past('move') },
      { t: () => `Across from him stands their Captain. Charge him!`, pin: () => sel() === cap().id ? them().filter(m => m.uid === 'orc_cap') : [cap()], done: () => cap() && cap().st.charged || past('move') },
      { t: 'End your moves, and then the Shoot Phase.', hl: '#next', done: () => past('shoot') },
      { t: 'In the Fight Phase the choices are different. With a <b>Heroic Combat</b> he fights first, and if every enemy in that fight falls he may move and fight again. Choose <b>No</b> once more and confirm.', when: () => asking(), hl: '#box .btnrow .seal', done: () => !asking() },
      { t: () => `${Tap()} the marker and roll the dice.`, hl: '#markers .mk,#box .seal', done: () => !!G().duel || G().fights.some(f => f.done), lost: () => G().phase !== 'fight' || !G().fights.length },
      { t: () => cap() && cap().M > 0 ? 'His 5 beats your 4. Now spend <b>1 Might</b>: your 4 becomes a 5. That is a draw, and your Captain has the higher Fight (5 against 4).' : 'His 5 beats your 4. With Might you could have made that 4 a 5, but your Captain has none left.', when: () => !!G().duel && !boxHas('#duelClose'), enter: s => { s.m = cap() ? cap().M : 0; }, hl: '#box [data-might]', done: s => !cap() || !s.m || cap().M < s.m || !G().duel || boxHas('#duelClose') },
      { t: () => G().backPick ? `Your Captain must Back Away. ${Tap()} the gold band beside him.` : 'Finish the fight. From here the dice are your own. The table asks you itself when a point of Might or Fate can help.', hl: '#duelGo,#duelClose,#box .seal', done: () => G().fights.every(f => f.done) && !G().duel && !asking() && !E.dbg.busy },
      { t: 'Spend Might when it matters: to win a Duel, to wound a strong enemy, or to act before the other side does.', btn: 'Finish' }
    ], units: [2, 0, 2],
    duel: shield => { if (!G().fights.some(f => f.done)) laid(shield, [4, 2], [5, 1], []); } },

  { id: 'win', name: 'Winning the battle', about: 'Objectives, Victory Points, and an army that breaks.',
    scenario: 'domination',
    setup() {
      noMight(); phase('move', 5); const g = G(), r = g.obj[0].r;
      g.obj = [[0, 0], [-13, 5], [13, 7], [-13, -7.5], [13, -5]].map(([x, z], id) => ({ id, kind: 'obj', x, z, r }));
      stand([cap()], [[1.5, 1.5]]); stand(spears(), [[0, 2.2], [-1.5, 1.8], [-13, 7]]); stand(bows(), [[13, 9], [12, 9.5]]);
      stand(them().filter(m => m.uid === 'orc_cap'), [[-12, -9]]); stand(orcs(), [[0, -2.2], [-14, -9], [-5, -9], [-4, -10], [-3, -11], [-2, -12]]);
      for (const m of orcs().slice(2)) { m.alive = 0; const f = E.figure(m.id); if (f) f.visible = false; }
      const e = g.sides.evil; e.broken = 1; look(0, 0, innerWidth < innerHeight ? 58 : 38);   // a phone sees less of the width, and all five objectives must show
    },
    steps: [
      { t: 'Killing is not enough: a <b>scenario</b> says how you win. This is Domination. There are five objectives on the table, and you score for each one where you have more models within 3″ than the enemy.', pin: () => G().obj.map(o => ({ x: o.x, z: o.z, height: .2 })), btn: 'Next' },
      { t: () => `At the top you can see how it stands. ${Tap()} the <b>score</b>.`, hl: '#objBar', done: () => asking() },
      { t: 'Here are all the <b>Victory Points</b> as they are now. Points also come from the enemy General and from breaking the enemy army. Close it when you have seen it.', hl: '#box .seal', done: () => !asking() },
      { t: 'The Orcs have lost more than half their models: their army is <b>Broken</b>. Each of them must now pass a Courage Test with two dice before he may act, or he runs away.', hl: '#turn', btn: 'Next' },
      { t: 'When one army has only a quarter of its models left, the battle ends and the points are counted. The most Victory Points win, not the most kills.', btn: 'Next' },
      { t: 'Before a real battle you muster an army. Every model costs <b>points</b> and both sides have the same limit. Each Hero leads a <b>Warband</b> of Warriors. A sample army stands ready for every list, so you can start at once.', btn: 'Finish' }
    ], units: [3, 2, 6] }
];

/* ---------- the dice of the first Duel ---------- */
/* good and evil: what their first dice show (every die after these is a 1); then: the rolls that follow. Shielding doubles the dice. */
function laid(shield, good, evil, then) {
  const n = side => [...$('box').querySelectorAll(`.col.${side} .who`)].map(w => { const m = G().models[+w.dataset.mid], sup = /support/.test(w.parentNode.textContent); return sup ? (shield && side === 'good' ? 0 : 1) : E.S(m).a * (shield && side === 'good' ? 2 : 1); }).reduce((a, b) => a + b, 0);
  const row = (k, vals) => Array.from({ length: k }, (_, i) => vals[i] || 1);
  G().lessonDice = [...row(n('good'), good), ...row(n('evil'), evil), ...(shield ? [] : then)];
}
document.addEventListener('click', e => {
  if (!L || !L.duel) return;
  const b = e.target.closest && e.target.closest('#box [data-v="go"]'); if (!b || !/^(Fight|Duel roll)$/.test(title())) return;
  const s = $('box').querySelector('[name="shield_good"]'); L.duel(!!(s && s.checked));
}, true);

/* ---------- playing a lesson ---------- */
let L = null, at = 0, S = {}, timer = 0, raf = 0, keptProfile = null, over = false, shown = '';
const angle = () => { const c = E.cam, d = c.camera.position.clone().sub(c.controls.target); return Math.atan2(d.x, d.z); };
const dist = () => E.cam.camera.position.distanceTo(E.cam.controls.target);
const turned = (a, b) => { const d = Math.abs(a - b) % (2 * Math.PI); return Math.min(d, 2 * Math.PI - d); };
function listen(s, q) { const b = document.querySelector(q); b.addEventListener('click', () => { s.hit = 1; }, { once: true }); }
const learned = () => { try { const a = JSON.parse(localStorage.getItem(STORE)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
function learn(id) { const a = learned(); if (!a.includes(id)) { a.push(id); try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) { } } }

const coach = document.createElement('section'); coach.id = 'coach'; coach.hidden = true; coach.setAttribute('aria-label', 'Lesson');
const pins = document.createElement('div'); pins.id = 'pins'; pins.setAttribute('aria-hidden', 'true');
document.body.append(pins, coach);

function start(id) {
  halt();
  L = LESSONS.find(l => l.id === id) || LESSONS[0]; at = 0; over = false; shown = '';
  if (keptProfile == null) keptProfile = E.UI.profile;
  if (innerWidth <= 760 && E.UI.profile) { E.UI.profile = false; E.applyView(); }
  document.body.classList.add('lesson'); window.showScreen(null); $('modal').hidden = true;
  field(); const [sp, bow, orc] = L.units;
  window.startGame(roster(sp, bow, orc, L.scenario), { lesson: L.id });
  L.setup(); E.refresh(); E.select(null);
  coach.hidden = false; go(0);
  timer = setInterval(tick, 150); raf = requestAnimationFrame(point);
}
/* stop watching; the battle on the table is thrown away */
function halt() {
  clearInterval(timer); cancelAnimationFrame(raf); if (!L) return;
  L = null; coach.hidden = true; pins.textContent = ''; light(''); document.body.classList.remove('lesson');
  if (G() && G().lesson) { G().lessonDice = null; window.stopGame(); }
}
function leave(to) {
  halt();
  if (keptProfile != null) { E.UI.profile = keptProfile; keptProfile = null; E.applyView(); try { localStorage.setItem('wartable-view', JSON.stringify(E.UI)); } catch (e) { } }
  $('hud').hidden = true; $('modal').hidden = true; if (to) window.showScreen(to);
}
const step = () => L.steps[at];
function go(i) {
  while (i < L.steps.length && L.steps[i].when && !L.steps[i].when()) i++;
  if (i >= L.steps.length) return finish();
  at = i; S = {}; if (step().enter) step().enter(S); draw();
}
function next() { const s = step(); if (s.after) s.after(); if (L) go(at + 1); }
function finish() {
  learn(L.id); over = true; pins.textContent = ''; light('');
  const n = LESSONS[LESSONS.indexOf(L) + 1];
  coach.innerHTML = `<h4>Lesson finished: ${L.name}</h4><p>${n ? `Next: <b>${n.name}</b>. ${n.about}` : 'You know enough for your first battle. Play it small, 300 points or so, against the NPC as Squire. Every card and every question on the table explains itself.'}</p>
    <div class="btnrow">${n ? `<button class="seal" data-coach="lesson:${n.id}">Next lesson</button>` : '<button class="seal" data-coach="battle">To my first battle</button>'}<button data-coach="list">All lessons</button></div>`;
}
function draw() {
  const s = step(), bad = $('hint').classList.contains('bad') ? $('hint').textContent : '', lost = s.lost && s.lost(), fix = !lost && s.undoIf && s.undoIf();
  const text = lost ? 'That moment has passed: this turn it can no longer be done. No harm done, just start the lesson again.' : fix ? s.undo : typeof s.t === 'function' ? s.t() : s.t;
  const html = `<div class="chead"><h4>${L.name}</h4><span>${at + 1} / ${L.steps.length}</span><button class="x" data-coach="list" aria-label="Leave the lesson">×</button></div>
    <p aria-live="polite">${text}</p>${bad ? '<p class="cbad"></p>' : ''}
    ${lost ? '<div class="btnrow"><button class="seal" data-coach="again">Start again</button></div>' : s.btn ? `<div class="btnrow"><button class="seal" data-coach="next">${s.btn}</button></div>` : ''}`;
  if (html + bad !== shown) { shown = html + bad; coach.innerHTML = html; if (bad) coach.querySelector('.cbad').textContent = bad; }
  light(lost ? '' : fix ? '#tUndo' : s.hl);
}
function light(q) {
  const on = new Set(q ? document.querySelectorAll(q) : []);
  document.querySelectorAll('.coachlit').forEach(e => { if (!on.has(e)) e.classList.remove('coachlit'); });
  on.forEach(e => e.classList.add('coachlit'));
}
function tick() {
  if (!L) return;
  if ($('hud').hidden || !G() || G().lesson !== L.id) { const menu = $('hud').hidden; return menu ? leave() : halt(); }   // the player went to the menu, or another battle has begun
  place(); if (over) return;
  const s = step();
  if (!s.btn && s.done(S)) return next();
  draw();
}
/* the panel hangs just below the top bar, which is two rows high on a phone */
function place() { const b = Math.round($('top').getBoundingClientRect().bottom) + 6; if (coach.style.top !== b + 'px') coach.style.top = b + 'px'; }
/* gold arrows above the models of this step */
function point() {
  raf = requestAnimationFrame(point); if (!L || over) return;
  const s = step(), ms = s.pin && !(s.lost && s.lost()) && !(s.undoIf && s.undoIf()) && !asking() ? s.pin().filter(Boolean) : [];
  while (pins.children.length < ms.length) pins.append(document.createElement('i'));
  while (pins.children.length > ms.length) pins.lastChild.remove();
  ms.forEach((m, i) => { const v = new THREE.Vector3(m.x, E.heightAt(m.x, m.z) + (m.height || 1.3) + .55, m.z).project(E.cam.camera); const p = pins.children[i]; const y = (1 - v.y) / 2 * innerHeight; p.hidden = v.z > 1 || y < coach.getBoundingClientRect().bottom + 50 && (v.x + 1) / 2 * innerWidth < coach.getBoundingClientRect().right; p.style.left = (v.x + 1) / 2 * innerWidth + 'px'; p.style.top = y + 'px'; });
}
coach.addEventListener('click', e => {
  const b = e.target.closest('[data-coach]'); if (!b || !L) return; const k = b.dataset.coach;
  if (k === 'next') next();
  else if (k === 'again') start(L.id);
  else if (k === 'list') leave('scrLearn');
  else if (k === 'battle') { leave(); $('mNpc').click(); }
  else if (k.startsWith('lesson:')) start(k.slice(7));
});

/* ---------- the page with the lessons ---------- */
function drawList() {
  const got = learned(), first = LESSONS.find(l => !got.includes(l.id));
  $('learnList').innerHTML = LESSONS.map((l, i) => `<button class="lesson-card ${l === first ? 'now' : ''}" data-lesson="${l.id}"><span class="ln">${got.includes(l.id) ? '✓' : i + 1}</span><span><b>${l.name}</b><small>${l.about}</small></span>${l === first ? `<em>${i ? 'Next' : 'Start here'}</em>` : ''}</button>`).join('');
}
$('learnList').addEventListener('click', e => { const b = e.target.closest('[data-lesson]'); if (b) start(b.dataset.lesson); });
window.WTLEARN = { draw: drawList, start, leave: () => leave('scrLearn'), lessons: LESSONS.map(l => l.id), get at() { return L && { id: L.id, step: at, steps: L.steps.length, over }; },
  async enemy(ph) { const l = LESSONS.find(x => x.id === (G() && G().lesson)); if (l && l.enemy) await l.enemy(ph); } };
})();
