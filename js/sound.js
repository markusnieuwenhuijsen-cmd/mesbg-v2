/* War Table – sound and music. window.WTSND. The files are in js/audio/ (CREDITS.txt says who made them); they are under js/ so that the
   installed apps, which only fetch the folders they know, take them along.
   Music: one piece for the menus, and in a battle the music of the side that the player leads (two players at one table, or two NPCs:
   each next piece is for the side that has Priority). Effects: the engine calls tray(), shot(), fire(), ride() and fall() where the
   table shows them, and look() at every refresh, which hears in the log and in G what else is new. So an online guest hears them too.
   A browser lets a page make sound only after the first click or key. */
window.WTSND = (() => {
  const KEY = 'wartable-sound', DIR = 'js/audio/', WEB = location.protocol !== 'file:';   // from disk the browser lets nobody read the files: then plain <audio>, no Web Audio
  const TRACKS = {
    menu: ['wanderer'],
    good: ['traveling-minstrels', 'heroes-rite', 'silvan-sanctuary', 'breaking-the-chains'],
    evil: ['dangerous-symphony', 'siege-of-laurelmor', 'into-the-shadows', 'casualties-of-war']
  };
  const FX = ['dice1', 'dice2', 'dice3', 'sword1', 'sword2', 'sword3', 'bow', 'fire', 'blast', 'horse', 'man1', 'man2', 'woman', 'orc1', 'orc2', 'troll', 'wolf', 'magicgood', 'magicevil', 'drums', 'horngood', 'hornevil', 'heroicgood', 'heroicevil'];
  const WOMEN = /^(eowyn|galadriel|arwen|tauriel|sigrid|tilda|hilda)/;
  const $ = id => document.getElementById(id), one = a => a[Math.floor(Math.random() * a.length)];
  const set = { on: true, music: 45, fx: 70 };
  try { Object.assign(set, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(set)); } catch (e) { } };
  const off = () => !set.on || window.WT_TEST_SOUND === 'off';
  const game = () => typeof G !== 'undefined' && G && !G.training && !$('hud').hidden ? G : null;
  const heard = [];   // the last sounds, for the tests

  /* ---------- music ---------- */
  const el = new Audio(); el.preload = 'none';
  let ctx = null, gain = null, awake = false, mode = null, track = null, sting = false, level = 0, goal = 0, ramp = 0, blobbed = false;
  const at = {};   // how far each list has come
  const loud = v => { level = v; const x = v * (set.music / 100) ** 2; if (gain) gain.gain.value = x; else el.volume = Math.min(1, x); };
  function fade(to, then) {
    clearInterval(ramp); goal = to;
    ramp = setInterval(() => { const d = goal - level; if (Math.abs(d) <= .05) { clearInterval(ramp); loud(goal); then && then(); } else loud(level + Math.sign(d) * .05); }, 50);
  }
  function wanted() {
    const g = game(); if (!g) return 'menu';
    if (NET) return NET.side;
    const men = ['good', 'evil'].filter(s => g.ctrl[s] !== 'ai');
    return men.length === 1 ? men[0] : 'both';
  }
  function play(name) {
    track = name; blobbed = false; heard.push(name); el.src = `${DIR}music/${name}.mp3`; loud(0); go(); fade(1);
  }
  function go() { const p = el.play(); if (p) p.catch(() => { }); }
  function next() {
    sting = false; mode = wanted();
    const k = mode === 'both' ? game().priority || 'good' : mode, list = TRACKS[k];
    at[k] = at[k] == null ? Math.floor(Math.random() * list.length) : (at[k] + 1) % list.length;
    play(list[at[k]]);
  }
  el.addEventListener('ended', () => { if (awake && !off()) next(); });
  // an installed app may not be able to stream: then the whole file is fetched first. If that fails too, the same piece is not asked for again at once
  el.addEventListener('error', async () => {
    const t = track; if (!WEB || blobbed || !t || off()) return; blobbed = true;
    try {
      const r = await fetch(`${DIR}music/${t}.mp3`); if (!r.ok) return;
      const b = new Blob([await r.arrayBuffer()], { type: 'audio/mpeg' }); if (t !== track || off()) return;
      el.src = URL.createObjectURL(b); go();
    } catch (e) { }
  });
  function tick() {
    if (!awake) return;
    if (off() || !set.music || document.hidden) { if (!el.paused) el.pause(); return; }
    if (!track) return next();
    if (wanted() !== mode) { mode = wanted(); return fade(0, next); }   // another screen or another side
    if (el.paused && !el.ended && !el.error) { go(); }
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', tick);

  /* ---------- effects ---------- */
  const buf = {}, last = {};
  async function load(n) { try { const r = await fetch(`${DIR}fx/${n}.mp3`); if (r.ok) buf[n] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { } }
  const quiet = () => off() || !set.fx || !game() || FAST;
  /* opt: vol 0-1, rate (slower is lower), wait in ms, gap: not again within this many ms, as: the name that the gap counts for */
  function fx(n, opt = {}) {
    if (quiet()) return;
    const now = performance.now(), as = opt.as || n;
    if (opt.gap && now - (last[as] || -1e9) < opt.gap) return; last[as] = now;
    heard.push(n); if (heard.length > 200) heard.splice(0, 100);
    if (!awake || document.hidden) return;
    const v = (opt.vol == null ? 1 : opt.vol) * (set.fx / 100) ** 2;
    if (ctx) {
      if (!buf[n]) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf[n]; s.playbackRate.value = opt.rate || 1; g.gain.value = v;
      s.connect(g).connect(ctx.destination); s.start(ctx.currentTime + (opt.wait || 0) / 1000);
    } else setTimeout(() => { const a = new Audio(`${DIR}fx/${n}.mp3`); a.volume = v; a.playbackRate = opt.rate || 1; const p = a.play(); if (p) p.catch(() => { }); }, opt.wait || 0);
  }
  const vary = () => .93 + Math.random() * .14;
  function tray(title, groups) {
    if (quiet()) return;
    const n = groups.reduce((a, g) => a + g.dice.length, 0);
    if (n) fx(n > 3 ? 'dice3' : n > 1 ? 'dice2' : 'dice1', { vol: .8, rate: vary(), gap: 150, as: 'dice' });
    if (title === 'Duel') for (let i = 0; i < 3; i++) fx(one(['sword1', 'sword2', 'sword3']), { vol: .55, rate: vary(), wait: 700 + i * 260 + Math.random() * 90 });
    if (title.includes('Demolition Charge') || title === 'Conjure Lightning') fx('blast', { vol: .8, wait: 500, gap: 800 });
  }
  const shot = m => fx('bow', { vol: .8, rate: (m.engine ? .6 : 1) * vary(), gap: 60 });
  const fire = () => fx('fire', { gap: 200 });
  const ride = m => { if (!quiet() && isCav(m) && !flag(m, 'fly')) fx('horse', { vol: .5, rate: vary(), gap: 500 }); };
  function fall(m) {
    if (quiet()) return;
    const kw = U(m).kw, has = (...a) => a.some(k => kw.some(w => w.includes(k)));
    if (m.engine || has('Siege Engine', 'Chariot', 'Spirit')) return;
    const v = has('Troll', 'Monster') ? 'troll' : has('Orc', 'Goblin', 'Uruk') ? one(['orc1', 'orc2']) : has('Warg', 'Beast', 'Spider', 'Eagle') ? 'wolf' : WOMEN.test(m.uid) ? 'woman' : one(['man1', 'man2']);
    fx(v, { vol: .7, rate: vary(), wait: 350, gap: 120, as: 'fall' });
  }
  /* ---------- what is new in the battle ---------- */
  let gid = null, seen = 0, turn = 0, over = false;
  function look() {
    const g = game(); if (!g || FAST) return;
    const upTo = g.logN || 0;
    if (gid !== g.gid) { gid = g.gid; seen = upTo; turn = g.turn; over = !!g.over; tick(); return; }   // a battle that starts or is taken up again begins in silence
    const fresh = g.log.filter(e => e.n > seen).reverse(); seen = upTo;   // after Undo the log is shorter
    const begun = g.turn !== turn && g.turn > 0 && !['deploy', 'priority', 'over'].includes(g.phase);
    if (begun) { turn = g.turn; if (g.priority === 'evil') { fx('hornevil', { vol: .6 }); fx('drums', { vol: .7, wait: 900 }); } else fx('horngood', { vol: .6 }); last.horn = performance.now(); }
    for (const e of fresh) {
      const s = e.s === 'evil' ? 'evil' : 'good';
      if (/takes up the war drum/.test(e.t)) fx('drums', { vol: .8, gap: 4000 });
      else if (/ declares Heroic |^“For Frodo!”|\b(blows|sounds) the .*Horn|[Hh]orn of .* sounds/.test(e.t)) fx('heroic' + s, { vol: .6, gap: 4000, as: 'horn' });
      else if (/ casts /.test(e.t)) fx('magic' + s, { vol: .8, gap: 300 });
    }
    if (g.over && !over) {
      over = true; const me = wanted(), w = g.over.win;
      if (w && awake && !off() && set.music) { const won = me === 'both' || w === me; sting = true; fade(0, () => play(won ? 'victory' : 'defeat')); }
    }
    if (!sting) tick();
  }

  /* ---------- waking up, and the panel ---------- */
  function wake() {
    if (off()) return;
    if (!awake) {
      awake = true;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (WEB && AC) try { ctx = new AC(); gain = ctx.createGain(); ctx.createMediaElementSource(el).connect(gain).connect(ctx.destination); FX.forEach(load); } catch (e) { ctx = gain = null; }
      if (gain) el.volume = 1;
      tick();
    }
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { });
  }
  for (const t of ['click', 'touchend', 'keydown']) addEventListener(t, wake, true);
  function draw() {
    $('sndOn').checked = set.on; $('sndMusic').value = set.music; $('sndFx').value = set.fx;
    $('sndMusic').disabled = $('sndFx').disabled = !set.on;
    for (const b of [$('mSound'), $('tSound')]) { b.classList.toggle('soundoff', !set.on); b.lastElementChild.textContent = set.on ? 'Sound' : b.id === 'tSound' ? 'Muted' : 'Sound off'; }
  }
  const open = on => { $('soundMenu').hidden = !on; for (const b of ['mSound', 'tSound']) $(b).setAttribute('aria-expanded', String(on)); };
  for (const b of ['mSound', 'tSound']) $(b).onclick = () => open($('soundMenu').hidden);
  addEventListener('pointerdown', e => { if (!$('soundMenu').hidden && !e.target.closest('#soundMenu,#mSound,#tSound')) open(false); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !$('soundMenu').hidden) { e.stopPropagation(); open(false); } }, true);
  $('sndOn').onchange = e => { set.on = e.target.checked; save(); draw(); wake(); tick(); };
  $('sndMusic').oninput = e => { set.music = +e.target.value; save(); loud(level); tick(); };
  $('sndFx').oninput = e => { set.fx = +e.target.value; save(); };
  $('sndFx').onchange = () => fx('dice2', { vol: .8 });
  draw();
  return { tray, shot, fire, ride, fall, look, heard, state: () => ({ ...set, awake, mode, track, playing: !el.paused, ctx: ctx && ctx.state, loaded: Object.keys(buf).length, time: el.currentTime, error: el.error && el.error.message }) };
})();
