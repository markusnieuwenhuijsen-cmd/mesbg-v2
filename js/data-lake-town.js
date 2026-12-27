/* War Table – The people of Lake-town, shared by the lists that have them: Bard the Bowman (`bard`), Bard's Family (`bards_family`, one entry of three models:
   `bain`, `sigrid`, `tilda`) and Alfrid the Councillor (`alfrid`). Profiles, points, wargear and rules from Tabletop Admiral (game data 2026.12.23).
   Their Heroic tiers differ per list and are in the ARMY entry of each list. The Master of Lake-town, Braga and the Lake-town Guard are in js/data-army-of-lake-town.js.
   Bard's Windlance is an option of Army of Lake-town only and is added in that file; the engine itself is `dale_windlance` in js/data-dale.js. */
const lakeHero = (name, pts, stats, mwf, heroics, more) => Object.assign({
  name, side: 'good', hero: 1, unique: 1, pts, base: 25, kw: ['Man', 'Lake-town', 'Infantry', 'Unique'], stats, mwf,
  melee: { type: 'hand' }, heroics, rules: [], flags: {}, opts: [], look: { kind: 'man', style: 'gondorCaptain', height: 1.3 }
}, more);
Object.assign(UNITS, {
  bard: lakeHero('Bard the Bowman', 130, [6, 5, 3, 4, 4, 3, 3, 4, 4], [3, 3, 3], ['Heroic Accuracy', 'Heroic Resolve', 'Heroic Strength', 'Heroic Strike'], {
    missile: 'greatbow', gear: 'Hand weapon, great bow',
    rules: ['Sharpshooter', 'Sworn Protector (Bain)', 'Sworn Protector (Sigrid)', 'Sworn Protector (Tilda)', 'Rapid Fire', 'Swift Shot', 'Windlance Trained', 'The Black Arrow'],
    flags: { sharpshooter: 1, sworn: ['bain', 'sigrid', 'tilda'], avenges: ['bain', 'sigrid', 'tilda'], rapidFire: 1, swiftShot: 1, downHere: 1, windlanceTrained: 1, blackArrow: 1 } }),
  /* the entry in the list: one choice, three Heroes. They have no points of their own; val is what each is worth to the NPC */
  bards_family: lakeHero('Bard’s Family', 60, [6, 3, 4, 3, 3, 1, 2, 6, 7], [1, 3, 2], [], {
    team: ['bain', 'sigrid', 'tilda'], gear: 'Bain, Sigrid and Tilda', rules: ['Bard’s Family'] }),
  bain: lakeHero('Bain, Son of Bard', 0, [6, 3, 4, 3, 3, 1, 2, 6, 7], [1, 3, 2], ['Heroic Strike'], {
    val: 25, gear: 'Hand weapon', rules: ['Bard’s Family', 'Family Bond'], flags: { familyBond: 1 }, look: { kind: 'man', style: 'gondor', height: 1.2 } }),
  sigrid: lakeHero('Sigrid', 0, [6, 2, 4, 2, 2, 1, 1, 7, 7], [0, 1, 2], [], {
    val: 18, melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed', rules: ['Bard’s Family', 'Fearful', 'Da! Down Here!'], flags: { unarmed: 1, fearful: 1, holdBack: 1 }, look: { kind: 'man', style: 'gondor', height: 1.2 } }),
  tilda: lakeHero('Tilda', 0, [6, 1, 4, 2, 2, 1, 1, 8, 7], [0, 1, 2], [], {
    val: 17, melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed', rules: ['Bard’s Family', 'Fearful', 'Da! Down Here!'], flags: { unarmed: 1, fearful: 1, holdBack: 1 }, look: { kind: 'man', style: 'gondor', height: 1 } }),
  alfrid: lakeHero('Alfrid the Councillor', 30, [6, 2, 4, 3, 3, 1, 1, 8, 7], [1, 3, 1], [], {
    melee: { type: 'hand', unarmed: 1 }, gear: 'Unarmed', rules: ['Fearful', 'Dubious Counsel'], flags: { unarmed: 1, fearful: 1, dubiousCounsel: 1, holdBack: 1 } })
});
Object.assign(RULE_TEXT, Object.fromEntries([['Bain', 'Bain'], ['Sigrid', 'Sigrid'], ['Tilda', 'Tilda']].map(([k, n]) => [`Sworn Protector (${k})`, [`While ${n} is alive and on the battlefield, this model passes every Courage Test.`, 1]])), {
  'Rapid Fire': ['If he hits a target with his great bow he may shoot again, at a model within 3″ of the first target (it may be the same one), and once more if that shot hits too: three shots a turn at most.', 1],
  'Swift Shot': ['He never suffers the -1 To Hit for Moving and shooting.', 1],
  'The Black Arrow': ['With a Windlance, once per game: he declares it before the To Hit roll. He may re-roll a failed To Hit roll and failed In The Way Tests, and a hit is always Dead On: there is no roll on the Scatter Table.', 1],
  'Bard’s Family': ['Bain, Sigrid and Tilda count as three models and only join an army with Bard. If one of them is slain, Bard must Charge an enemy whenever he Activates and can, first of all the model that slew a member of his family.', 1],
  'Family Bond': ['Within 3″ of Sigrid or Tilda, Bain has 2 Attacks and +1 to his Courage Tests.', 1],
  'Da! Down Here!': ['Within 6″ of Sigrid or Tilda, Bard has +1 Fight; within 6″ of both he may also re-roll one D6 of his Duel Roll. If one of them is Engaged within 6″ of him, in another Combat, he may declare a Heroic Combat for free; if it succeeds he must Move to join her Combat, or as close to her as he can.', 1],
  'Dubious Counsel': ['At the start of his Activation Alfrid may choose another friendly Lake-town Hero within 6″ and roll a D6, changing it by 1 for each Will Point he spends. 1: the Hero loses a Might Point and Alfrid gains it. 2: he regains a Will Point. 3: he re-rolls To Wound rolls of a natural 1 in Strikes this turn. 4: he is Fearless this turn. 5: he has +1 Fight this turn. 6: he regains a Might Point.', 1]
});
