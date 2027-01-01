/* War Table – rules engine, part 16 of 16: online play, window.WTGAME and window.ENGINE. The parts share their names and load in this order (index.html). */
/* ================= Online play: one screen runs the game, the other is a window onto it ================= */
const NETX = { undo: null, lookSel: null };
const peerSide = () => NET ? other(NET.side) : null;
function setSelFor(side, id) { if (isHost() && side === peerSide()) rsel = id; else sel = id; }
const netJSON = () => JSON.stringify(G, (k, v) => (k === 'duel' || k === 'onOver' || k === 'rng') ? undefined : k === 'treasure' ? -1 : k === 'log' && Array.isArray(v) ? v.slice(0, 60) : v);
let snapT = 0;
function netSnapSoon() { if (!isHost() || snapT) return; snapT = setTimeout(netSnapNow, 30); }
function netSnapNow() {
  clearTimeout(snapT); snapT = 0; if (!isHost() || !G) return;
  NET.send({ t: 'snap', g: netJSON(), sel: rsel, group: [...rgroup], focus: focusF ? G.fights.indexOf(focusF) : -1, busy, undo: undoSide() });
}
function withActor(fn) {
  const hs = sel, hg = [...group];
  sel = rsel; group.clear(); rgroup.forEach(i => group.add(i)); actor = peerSide();
  let r;
  try { r = fn(); } finally {
    rsel = sel; rgroup.clear(); group.forEach(i => rgroup.add(i));
    sel = hs; group.clear(); hg.forEach(i => group.add(i)); actor = null;
    setTimeout(() => { clearPrev(); refresh(); }, 0);
  }
  return r;
}
function boxVals() { return [...$('box').querySelectorAll('input,select')].map(i => ({ name: i.name || i.id, type: i.type, value: i.value, checked: !!i.checked })); }
function applyOwner() {
  if (!NET) return;
  const box = $('box'); box.querySelectorAll('.netwait').forEach(x => x.remove());
  const own = el => { const mg = el.closest('[data-might]'); return mg ? G.models[+mg.dataset.might].side : askOwner; };
  for (const el of box.querySelectorAll('button,input,select')) {
    if (el.dataset.peek != null) continue;
    const o = own(el); if (o === 'any' || o === 'local' || o === NET.side) continue;
    if (!el.dataset.lock) { el.dataset.lock = '1'; el.disabled = true; }
  }
  if (askOwner === 'good' || askOwner === 'evil') { if (askOwner !== NET.side) box.insertAdjacentHTML('beforeend', `<p class="netwait">Waiting for your opponent (${SIDE[askOwner].naam})…</p>`); }
}
/* the guest tells the host whether he wants the "Roll dice" question */
function tellAskRoll() { if (isGuest()) NET.send({ t: 'askroll', on: UI.askRoll !== false }); }
let mirrorT = 0;
function mirrorSoon() {
  if (!isHost() || mirrorT) return;
  mirrorT = setTimeout(() => { mirrorT = 0; if (!isHost()) return; NET.send({ t: 'modal', html: $('box').innerHTML, hidden: $('modal').hidden || askOwner === 'local', owner: askOwner, dock: $('modal').classList.contains('dock') }); }, 20);
}
new MutationObserver(mirrorSoon).observe($('box'), { childList: true, subtree: true, attributes: true, characterData: true });
new MutationObserver(mirrorSoon).observe($('modal'), { attributes: true });
// guest: a click in the dialog goes to the screen that runs the game
$('box').addEventListener('click', e => {
  if (!NET || e.target.closest('[data-peek]')) return;
  if (e.target.closest('[data-lock]')) { e.stopImmediatePropagation(); return; }
  if (!isGuest() || askOwner === 'local') return;
  e.stopImmediatePropagation();
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  NET.send({ t: 'boxclick', v: b.dataset.v != null ? b.dataset.v : null, might: b.dataset.might != null ? b.dataset.might : null, id: b.id || null, vals: boxVals() });
}, true);
function netBoxClick(m) {
  if ($('modal').hidden) return;
  const box = $('box'); let el = null;
  if (m.might != null) el = box.querySelector(`[data-might="${m.might}"]`);
  else if (m.id) el = box.querySelector('#' + CSS.escape(m.id));
  else if (m.v != null) el = [...box.querySelectorAll('[data-v]')].find(x => x.dataset.v === m.v);
  if (!el) return;
  const o = el.closest('[data-might]') ? G.models[+el.closest('[data-might]').dataset.might].side : askOwner;
  if (!(o === 'any' || o === peerSide())) return;
  if (o === peerSide()) for (const v of m.vals || []) {
    for (const i of box.querySelectorAll('input,select')) {
      if ((i.name || i.id) !== v.name) continue;
      if (i.type === 'radio') { if (i.value === v.value) i.checked = v.checked; }
      else if (i.type === 'checkbox') i.checked = v.checked;
      else i.value = v.value;
    }
  }
  if (el.dataset.lock) { delete el.dataset.lock; el.disabled = false; }
  el.click();
}
function netHostMsg(m) {
  if (!G || !isHost()) return;
  const busyNote = () => NET.send({ t: 'flash', text: 'One moment…' });
  switch (m.t) {
    case 'click': { if (busy && !G.backPick) return busyNote(); const model = m.mid != null ? G.models[m.mid] : null, pt = m.pt ? new V(m.pt.x, m.pt.y, m.pt.z) : null; return withActor(() => clickAt(model, pt, !!m.shift)); }
    case 'card': if (busy) return busyNote(); return withActor(() => { sel = m.mid; return cardAct(m.act, G.models[m.mid]); });
    case 'next': if (busy || aiBusy) return busyNote(); return withActor(() => pressNext().finally(() => refresh()));
    case 'undo': return withActor(() => doUndo());
    case 'esc': return withActor(() => escape());
    case 'box': return withActor(() => { if ((G.phase === 'deploy' || (G.phase === 'move' && mine(G.active))) && !blocked()) boxSelect(m.ids.map(i => G.models[i]).filter(groupable)); });
    case 'fight': return withActor(() => { if (G.phase === 'fight' && !busy && mine(G.priority) && !blocked() && G.fights[m.k]) openCombat(G.fights[m.k]); });
    case 'boxclick': return netBoxClick(m);
    case 'askroll': peerAsks = m.on !== false; return;
    case 'resync': netSnapNow(); clearTimeout(mirrorT); mirrorT = 0; mirrorSoon(); return;
  }
}
function netApply(m) {
  const ng = JSON.parse(m.g), og = G;
  G = ng;
  if (og && JSON.stringify(og.edge || null) !== JSON.stringify(ng.edge || null)) homeCam(NET.side);
  const newMap = MAP.id !== ((window.MAPS || {})[G.map] ? G.map : 'classic'); setMap(G.map);
  if (newMap || !og || og.models.length !== ng.models.length || !Object.keys(objs).length) buildFigures();
  else for (const n of ng.models) {
    const o = og.models[n.id];
    if ((o.mount && o.mount.key) !== (n.mount && n.mount.key) || o.uid !== n.uid) { sizeModel(n); refigure(n); continue; }
    if (o.alive && !n.alive) { if (n.reserve) visLeave(n); else visKill(n); continue; }
    if (!o.alive && n.alive) { refigure(n); continue; }
    if (!n.alive) continue;
    if (Math.hypot(n.x - o.x, n.z - o.z) > .01) animPath(n, [[o.x, o.z], [n.x, n.z]]);
    else if (n.rot !== o.rot) snapRot(n);
    if (n.prone !== o.prone) setProne(n);
  }
  if (NETX.lookSel == null) sel = m.sel;
  group.clear(); for (const i of m.group || []) group.add(i);
  busy = !!m.busy; NETX.undo = m.undo;
  const ff = m.focus >= 0 ? G.fights[m.focus] : null;
  if (ff && (!focusF || focusF.k !== ff.k)) focusFight(ff); else if (!ff && focusF) unfocusFight(); else if (ff) focusF = ff;
  const lastN = logHist.length ? logHist[logHist.length - 1].n || 0 : 0;
  for (const e of G.log.slice().reverse()) if ((e.n || 0) > lastN) logHist.push(e);
  logViewSoon();
  renderLog(); clearPrev(); refresh();
  if (G.phase === 'over' && G.over && !netOverShown) { netOverShown = true; if (window.WTNET) WTNET.over(); recordBattle(); showOver(); }
}
function netModal(m) {
  if (askOwner === 'local' && !$('modal').hidden) return;
  askOwner = m.owner || 'any';
  const box = $('box'); box.innerHTML = m.html;
  box.querySelectorAll('[data-lock]').forEach(el => { el.removeAttribute('data-lock'); el.disabled = false; });
  box.querySelectorAll('.netwait').forEach(x => x.remove());
  $('modal').classList.toggle('dock', !!m.dock);
  $('modal').hidden = !!m.hidden;
  applyOwner();
}
function netGuestMsg(m) {
  if (!isGuest()) return;
  if (m.t === 'snap') return netApply(m);
  if (!G) return;
  if (m.t === 'modal') return netModal(m);
  if (m.t === 'tray') return tray(m.title, m.groups, m.keep, m.at);
  if (m.t === 'flash') return flash(m.text);
}
window.WTGAME = {
  hostStart(roster, net) { peerAsks = true; startGame(roster, { net }); return { t: 'snap', g: netJSON(), sel: null, group: [], focus: -1, busy: false, undo: null }; },
  guestStart(net, snap) {
    NET = net; G = null; FAST = false; actor = null; sel = null; group.clear(); undo = []; netOverShown = false; logHist = []; rollHist = []; askOwner = 'any'; NETX.lookSel = null;
    for (const k in objs) { scene.remove(objs[k]); delete objs[k]; } hitMeshes.length = 0;
    $('modal').hidden = true; $('hud').hidden = false;
    netApply(snap); tellAskRoll();
    homeCam(NET.side);
    tray('Deployment', [{ label: 'Adjust your deployment, then press Deployment done', side: 'n', dice: [] }]);
    refresh();
    // the sculpted models for this battle's units: a guest never runs startGame, so load them here as the host does
    if (window.FigModel) FigModel.load(G.models.map(m => m.uid).concat(['good', 'evil'].some(s => G.sides[s].key === 'TT') ? 'campfire' : [])).then(() => { if (!G) return; objSig = null; G.models.forEach(m => { const o = objs[m.id]; if (o && FigModel.stale(m, o)) refigure(m); }); });
  },
  hostMsg: netHostMsg, guestMsg: netGuestMsg,
  testClick(mid, pt) { const model = mid != null ? G.models[mid] : null; if (isGuest()) { if (blocked()) { sel = mid; NETX.lookSel = mid; return; } NETX.lookSel = null; return NET.send({ t: 'click', mid, pt, shift: false }); } return clickAt(model, pt ? new V(pt.x, 0, pt.z) : null, false); },
  resync() { if (isHost()) { netSnapNow(); clearTimeout(mirrorT); mirrorT = 0; mirrorSoon(); } else if (isGuest()) { tellAskRoll(); NET.send({ t: 'resync' }); } },
  snap() { return { t: 'snap', g: netJSON(), sel: rsel, group: [...rgroup], focus: focusF ? G.fights.indexOf(focusF) : -1, busy, undo: undoSide() }; },
  sig() { return G ? [G.ver, G.turn, G.phase, G.active, G.priority, G.cur, G.fights.filter(f => f.done).length].join('|') : ''; },
  get running() { return !!G && !!NET && G.phase !== 'over'; },
  get side() { return NET && NET.side; },
  stop() { if (G) G.left = 1; if (isHost()) dropSave(); NET = null; }
};

/* Engine interface for the NPC */
window.ENGINE = {
  hillFight, hillMod, targgNear, revengeFoe, wulfsRevenge, calledBeast, callBeast, scavenge, chargeable,
  rivalBehind, swiftHunter,
  night, tooDark, nightMod, darkEyes, litUp, NIGHT_SIGHT, isSwarm, ruthlessSavagery, webHit,
  inCamp, setCamp, campLate, campFull, guardCamps, inCampOf, headCount, quarterAt, quarterMen, takeObjectives, ownedObjs, fortify, fortOf, leadsObjs, atEnemyEdge, artsHeld, clashPoints, hurt, tallyOf, artsOf, artMoved, artTurn, buried, uncover, artPickup, artMates, passArt, artDeath, artPoints, scenOf, depDone, deployMove, tooFarBack, nearFoe, zoneWords,
  tierRank, arrives, waitMen, snapEdge, clickArrive, arriveRoll, comeOn, armiesWait, escapedHeroes, arrivalsLeft, arrivals, arrivePlan, arrivePoints, exitSpot, exitTable, escapedN, battleEnds, leadPoints, objRange, mustered, timeOfHeroes, wipedOut,
  lethalToxins, seizeHeirs, seizeCommand,
  dunlendingWarCry, warCry, warChiefFavour, guardedHero,
  timeOfTheOrc, orcTime, ruthlessAssault,
  kingNear, elvesOfMirkwood, glaiveFree, onElk, elkCharge, canDragonFire, dragonFire, dragonFireFoes,
  downHere, saveAtMarkers, slainKin, dubiousCounsel, moneybags, masterNear, coinTarget, masterCoin, priceOfGreed, snubs, heroicFor, letHimGoDeclare, letHimGo,
  unlikelyAllies, spoilsPieces, spoilsSpots, pieceGap, pieceAt, pieceName, treasureDue, hideTreasure, autoTreasure, depHide, searchable, searchTerrain, spoilsVP, fielded,
  canLore, loreTarget, loremaster, aimLore, loreMod, lastStandDefence,
  hoardHas, trollHas, campfires, fireFor, fireBanner, fireVP, markerDue, markerWhy, setMarker, autoMarkers, depPlaceMarker, depSkipMarkers, chooseNight, livestockFor, canEat, eatLivestock, canStash, setStash, stashNear, removeStashes, npcStash, npcEat, savvyFighters, lingeringCold, isCold, doTrollMeal, doRoast, doSquash, roastFire, emptyBags, feral, feralCharging, howling, wolfHowl,
  dwarfMirrors, mirrorWhy, setDwarfMirror, depPlaceMirror, autoDwarfMirrors, removeDwarfMirrors, byDwarfMirror,
  canAmbush, ambushPieces, ambushPlans, ambushMen, ambushEdge, mercenaryAmbush, nextMove, clickAt,
  hasMattock, toArms, coolHeaded, ereborFree, fatherSon, obstacleTests, mountainDweller, rerollPriority, hornOfGorgoroth, raiseTheBanners, courageBonus, secondBreakfast, bannerFor, mightDonor,
  unholyResurrection, unholyMarks, unholyEnd, spotWhy, spotsNear, clickWatcher, wraithSteps, shatteredSpirit, surpriseAttack, surprised, surpriseSteadfast, castDone, maxCasts, potency, masterRange, seesRing, ringOfPower, executioner, canDeclare, marchesToDrum, scoreVP, finishGame, newTurn,
  brokenMind, madden, sane, canTake, lend, giveBack, armySide, standing, bondKiller, issueChallenge, allianceMod, mType, doomOn, doomStop,
 poisonNow, richesBeyond, sigilsOn, rappelOK, rappelDown, serpentTarget, imposingPresence, lordOfBlades, newCommander, courage,
 courageAuto, thrown, canSpear,
  get G() { return G; }, get TREE_FADE() { return TREE_FADE; }, piercingCry, chargeOfEorl, intTest, corrupted, forcedCharges, hammerhandHorn, elvenArms, baneOf, baneVs, galadrielsLocks, family, familyPayer, fateOf, longTermDeposit, atDeposit, combatSynergy, goodSort, hearingTrumpet, companyCare, herbTargets, spiritTargets, npcCare, chronicler, steadfast, freedAxe, rallies, throwOrcrist, kingsProtector, moreBlades, kiliLost, noMarchCharge, toTheKing, protectedYoung, freeTwoHanded, axemenNear, headbutt, marchWill, mountLoosesRider, lookToTheSun, deathCry, deepHorn, passengerOff, passLeft, horseOffers, takeHorse, finishActivation, askMight, seatPassenger, casualties, whipsFree, ringNeed, castWill, banishWill, willOfEvilEnd, temptationOfSauron, fellLight, kardushRites, crownFire, hordesOfMordor, riderOrMount, finishGame, unbrokenWhy, homeCam, camera, depPlaceObj, depDone, canDeployNow, hiddenM, objSpotWhy, edgeSg, depContinue, propHidden, fromTheDeep, brokenNow, heroicCost, canDeclare, letGoTarget, letHimGo, letHimGoDeclare, andFlame, burnAblaze, applyPower, woundRoll, kill, drumFor, dragTo, startShootPhase, refigure, riseWatcher, tentacleSpot, smother, isDrummer, drumPlaying, inRuins, burnSupplies, scoreVP, dominance, canSing, singSong, lorienMod, mirrorPrio, isAI, other, S, U, alive, edge, cdist, touching, engaged, hasCZ, canSee, los, findPath, chargeSpot, moveBudget, endTether,
  canActivate, canShoot, shotInfo, shootNeed, castable, canTarget, thrown, seesToCharge, canSee, hatredOf, dominance, voiceStart, courageBonus, shotsAllowed, doMove, doCharge, pluck, doShoot, standUp, beginActivation, finishActivation, castResolve, voiceStart, vineSpotFor, clickVine, askVineSpot,
  woundNeed, easier, isCav, isHero, isMonster, flag, kwHas, might, will, heightAt, inWood, inZone, blockedAt, terrorOf, courageAuto, courageBonus, partD, crossings, obstacle, LEDGES, DOORS, levelAt, doorOf, overSpot, linkOn, czStops, holders, landedFoe, skipsTests, kin, unmask, foesOf, barrierOf, canDismount, doDismount, throwStop, doBarge,
  doBackAway, dropSpot, barrierOf, pickBackAway, backAwayAll, crawl, polyLen, startHcMove, declareHeroics, peekHero, peekBack, askFate, askMight, castMenu, get selG() { return selG; }, get backG() { return backG; },   // Back Away, Make Way and the Heroic Combat move (tests)
  cavCharging, best, leader, topF, spendMight, hcMoveTo, hcMv, pushOut, doCompel, doBarge, doHurl, doRend, stampedeTest, allianceMod, sleep, refresh, get FAST() { return FAST; }, LOWWALLS, WALLS, HALF, AREAS, TREES, ROCKS, HILLS, areaAt, inDifficult, setMap, get MAP() { return MAP; }, get dbg() { return { busy, aiBusy, modal: !$('modal').hidden, sel, cur: G && G.cur }; }, snap, get cam() { return { camera, controls }; }, supportSpot, doSupport, snapTarget, besideFriend, badgesOf, supportReach, contactSpots, spotCache, tray, die, get UI() { return UI; }, applyView,
  /* used by the automated tests */
  canScreech, screech, aimScreech, fullForce, fullForceCharge, strafer, strafeTargets, strafe, strafeOdds, canStopStrafe, stopAndStrafe, huntRingbearer, huntReach, willOfEvilEnd,
  ancientFoe, singing, goblinSong, swapWithMe, wargScouts, scoutsDone, justCame, inAmbush, freeCombat, cavExtra, morgulArrows, mountPts, atHome, goblinAmmo, lugPlan, doLug, lugCharges, scribeCommand, might, fateOf, lightArmour, armyOf, wouldBeTrapped, royalBonds, longstanding, menAndDwarves, otherRace, standTogether, girionNear, defendsDale, dragonBane, canShoot, poisonNow, costMul, pathCost, objPoints, objHolder, objCount, casualties, pairCombats, openCombat, hasShield, setupObjectives, courage, foresight, drumsDeep, drumsInTheDeep, stoicDefence, stoicStand, allianceMod, allianceRe, takeShards, endPhase, figureOpacity: id => { let o = 1; const g = objs[id]; if (g && g.userData.body) g.userData.body.traverse(x => { if (x.isMesh) for (const mt of [].concat(x.material)) o = Math.min(o, mt.transparent ? mt.opacity : 1); }); return o; }, d6, newTurn, challengeTargets, issueChallenge, chalFoe, fireOK, getFire, fireObj, shieldReady, shieldShootable, aimShield, animosity, scoutsMod, uglukStart, cunningMind, resolveDuel, flagOf: flag, invokeBruinen, bruinenSpots, stanceRe, armyResist, freePoints, resist, mType, mustCharge, ringPut, ringOff, sauronsWill, setGhost, canRing,
  isCharge, lugCharges, lugMates, lugPlan, doLug, aimLug, demolitions, goOff, blastHits, blastCounts, strikeCharges, moveGreatEye, greatEyeRing, eyeNear, eyeSpots, eyeScore, doSiegeShot, aiEngines, moveEngine, engineMoveWhy, siegeInfo, siegeFiring, disableEngines, inArc, flingBack, ballistaeAssault, mindlessTest, smokeBombed,
  bucketAreas, deployProblems, deployAuto, terrainBlock, driveField, chariotPath, chariotCharge, chariotTurn, chariotOrder, chariotCanMove, chariotWrecked, boardChariot, crewFor, joinCrew, devastatingCharge, twirls, twirlCross, yanad, hotTemper, rapidBolt,
  doTrample, runStampede, stampedes, stampedeTest, tramplePath, syncAboard, ridersOf, seatOf, chargedStr, howdahGone, beastSlain, fallFrom, aimHowdah, startMovePhase,
  unitWith, wound, knockDown, flushThrown, mountLoosesRider, doSupport, supportSpot, supportBar, canSupport, repairCombats, supportingNow, outnumbered, engaged, thrown, afterObstacle, obstacleTests, breathFire, placeNests, moveNest, goldSetup, goldPickup, goldDeath, reclaimGold, lustTargets, goldVP, hoardGold, hoardRoll, cannotGetOut, backAwaySpot, canWill, durburzWill, callousLeadership, survivalInstinct, afterStrikes, doMaw, doMomentum, makeModel, marauderLoss, marauderThrown, deathTouch, paralyse, paralyseRecover, sizeModel, select, figure: id => objs[id], canChangeForm, changeForm, formSpot, berserkTarget, heroicFor, heroicOrder, startFightPhase, nextShoot, looseList, shootBar, ursineFury, greatResilience, doCrush, bannerFor, kitOf, passBanner, nextMove, heroIcon
};
