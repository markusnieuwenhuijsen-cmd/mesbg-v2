/* War Table - Minas Tirith (data only, step 1). Profiles, points, wargear, options, Heroic tiers and rule names from
   Tabletop Admiral (game data pack /mnt/project-files/tta/tta-game-pack.json, faction "Minas Tirith").
   Rule texts are TTA's own definitions. Not yet registered in UNITS or OPEN_LISTS: the army stays closed until its rules
   are built and tested. Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence];
   mwf = [Might, Will, Fate]. Generated from the pack; do not edit by hand. */

const MINAS_TIRITH_UNITS = {
  cirion: { name: "Cirion, Lieutenant of Amon Barad", side: 'good', hero: 1, pts: 65, base: 25, legacy: 1, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 3, 4, 6, 2, 2, 6, 6], mwf: [2, 2, 1],
    wargear: ["Armour", "Shield", "Hand weapon"], heroicTier: "Hero of Fortitude", heroics: ["Heroic Resolve", "Heroic Strike"],
    rules: ["Boldest of the Bold"], opts: [] },
  knight_of_the_white_tower: { name: "Knight of the White Tower", side: 'good', hero: 1, pts: 75, base: 25, legacy: 1, unique: 0,
    kw: ["Hero", "Infantry", "Man"], stats: [6, 6, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 1, 1],
    wargear: ["Heavy armour", "Hand weapon", "White Sword of Gondor"], heroicTier: "Hero of Fortitude", heroics: ["Heroic Strike"],
    rules: ["The Bladelord's Skill"], opts: [] },
  h_rin_the_tall: { name: "Húrin the Tall, Warden of the Keys", side: 'good', hero: 1, pts: 80, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 4, 4, 6, 2, 2, 5, 5], mwf: [3, 1, 1],
    wargear: ["Heavy armour", "The Warden's Sword"], heroicTier: "Hero of Valour", heroics: ["Heroic Resolve", "Heroic Strength", "Heroic Strike"],
    rules: ["In Defence of the King (Hurin)", "Line of Command", "The Warden's Sword"], opts: [{"name": "Horse", "pts": 20}] },
  ingold: { name: "Ingold, Warden of the Rammas Echor", side: 'good', hero: 1, pts: 70, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    wargear: ["Heavy armour", "Shield", "Hand weapon"], heroicTier: "Hero of Fortitude", heroics: ["Heroic Defence", "Heroic Strike"],
    rules: ["Shieldwall", "Resolute Fighter"], opts: [] },
  beregond: { name: "Beregond, Guard of the Citadel", side: 'good', hero: 1, pts: 65, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 3, 4, 6, 2, 2, 6, 5], mwf: [2, 2, 2],
    wargear: ["Heavy armour", "Hand weapon", "Longbow"], heroicTier: "Hero of Fortitude", heroics: ["Heroic Accuracy"],
    rules: ["Bodyguard", "An Unlikely Friendship"], opts: [] },
  boromir: { name: "Boromir, Captain of the White Tower", side: 'good', hero: 1, pts: 160, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 7, 4, 4, 6, 3, 3, 4, 5], mwf: [6, 3, 3],
    wargear: ["Heavy armour", "Hand weapon", "Horn of Gondor"], heroicTier: "Hero of Valour", heroics: ["Heroic Challenge", "Heroic Strength", "Heroic Strike"],
    rules: ["Leader (Citadel Guard)", "Son of Gondor"], opts: [{"name": "Banner of Minas Tirith", "pts": 40}, {"name": "Horse", "pts": 20}, {"name": "Shield", "pts": 5}] },
  faramir: { name: "Faramir, Captain of Gondor", side: 'good', hero: 1, pts: 100, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 6, 3, 4, 5, 3, 2, 4, 4], mwf: [3, 3, 2],
    wargear: ["Armour", "Hand weapon", "Bow"], heroicTier: "Hero of Valour", heroics: ["Heroic Accuracy", "Heroic Defence", "Heroic Resolve", "Heroic Strike"],
    rules: ["Leader (Citadel Guard)", "Resistant to Magic", "Sharpshooter", "A Chance for Faramir, Captain of Gondor to show his Quality", "Woodland Creature", "Wizard's Pupil"], opts: [{"name": "Horse", "pts": 20}, {"name": "Shield (Without Bow)", "pts": 5}, {"name": "Exchange armour and bow for heavy armour", "pts": 0}] },
  denethor: { name: "Denethor, Steward of Gondor", side: 'good', hero: 1, pts: 50, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 4, 4, 6, 2, 2, 5, 5], mwf: [2, 3, 1],
    wargear: ["Heavy armour", "Hand weapon"], heroicTier: "Hero of Valour", heroics: ["Heroic Defence"],
    rules: ["Leader (Citadel Guard)", "Leader (Guard of the Fountain Court)", "Broken Mind"], opts: [] },
  irolas: { name: "Irolas, Captain of the Guard", side: 'good', hero: 1, pts: 65, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Man"], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 1, 2],
    wargear: ["Heavy Armour", "Hand weapon"], heroicTier: "Hero of Fortitude", heroics: ["Heroic Defence"],
    rules: ["Leader (Citadel Guard)", "Sworn Protector (Denethor)", "Defend the White City!", "Captain of the Citadel Guard"], opts: [] },
  captain_of_minas_tirith: { name: "Captain of Minas Tirith", side: 'good', hero: 1, pts: 60, base: 25, legacy: 0, unique: 0,
    kw: ["Hero", "Infantry", "Man"], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 1, 1],
    wargear: ["Heavy Armour", "Hand weapon", "Shield"], heroicTier: "Hero of Fortitude", heroics: ["Heroic March"],
    rules: ["Shieldwall"], opts: [] },
  gondor_avenger_bolt_thrower: { name: "Gondor Avenger Bolt Thrower", side: 'good', hero: 1, pts: 60, base: 40, legacy: 0, unique: 0,
    kw: ["Small Siege Engine", "Siege Engine"], stats: [0, 0, 0, 7, 9, null, 3, null, null], mwf: [0, 0, 0],
    wargear: [], heroicTier: "Minor Hero", heroics: [],
    rules: ["Rapid Fire (Bolt Thrower)"], opts: [{"name": "Swift Reload", "pts": 20}] },
  peregrin_took: { name: "Peregrin Took, Guard of the Citadel", side: 'good', hero: 1, pts: 25, base: 25, legacy: 0, unique: 1,
    kw: ["Hero", "Infantry", "Unique", "Hobbit"], stats: [4, 3, 3, 2, 4, 1, 2, 5, 6], mwf: [1, 1, 2],
    wargear: ["Armour", "Hand weapon"], heroicTier: null, heroics: ["Heroic Defence"],
    rules: ["Resistant to Magic", "Throw Stones (range 8\", Strength 1)"], opts: [{"name": "Elven cloak", "pts": 5}] },
  warrior_of_minas_tirith: { name: "Warrior of Minas Tirith", side: 'good', hero: 0, pts: 8, base: 25, legacy: 0, unique: 0,
    kw: ["Warrior", "Infantry", "Man"], stats: [6, 4, 4, 3, 5, 1, 1, 7, 7], mwf: null,
    wargear: ["Heavy Armour", "Hand weapon"], heroicTier: null, heroics: [],
    rules: ["Shieldwall"], opts: [{"name": "War horn and Shield", "pts": 26}, {"name": "Banner", "pts": 25}, {"name": "Shield and spear", "pts": 2}, {"name": "Bow", "pts": 1}, {"name": "Shield", "pts": 1}] },
  minas_tirith_siege_crew: { name: "Minas Tirith Siege Crew", side: 'good', hero: 0, pts: 0, base: 25, legacy: 0, unique: 0,
    kw: ["Warrior", "Infantry", "Man"], stats: [6, 3, 4, 3, 5, 1, 1, 7, 7], mwf: null,
    wargear: ["Heavy Armour", "Hand weapon"], heroicTier: null, heroics: [],
    rules: ["Shieldwall"], opts: [] },
  knight_of_minas_tirith: { name: "Knight of Minas Tirith", side: 'good', hero: 0, pts: 15, base: 25, legacy: 0, unique: 0,
    kw: ["Warrior", "Cavalry", "Man"], stats: [6, 4, 4, 3, 6, 1, 1, 7, 7], mwf: null,
    wargear: ["Heavy Armour", "Hand weapon", "Shield", "Lance", "Horse"], heroicTier: null, heroics: [],
    rules: ["Shieldwall"], opts: [{"name": "Exchange lance and shield for banner", "pts": 25}] },
  guard_of_the_fountain_court: { name: "Guard of the Fountain Court", side: 'good', hero: 0, pts: 10, base: 25, legacy: 0, unique: 0,
    kw: ["Warrior", "Infantry", "Elite", "Man"], stats: [6, 4, 4, 3, 6, 1, 1, 7, 6], mwf: null,
    wargear: ["Heavy Armour", "Hand weapon", "Spear"], heroicTier: null, heroics: [],
    rules: ["Bodyguard", "Protectors of the White Tree"], opts: [] },
  citadel_guard: { name: "Citadel Guard", side: 'good', hero: 0, pts: 8, base: 25, legacy: 0, unique: 0,
    kw: ["Warrior", "Infantry", "Elite", "Man"], stats: [6, 4, 4, 3, 5, 1, 1, 7, 6], mwf: null,
    wargear: ["Heavy Armour", "Hand weapon"], heroicTier: null, heroics: [],
    rules: ["Bodyguard"], opts: [{"name": "Longbow", "pts": 1}, {"name": "Spear", "pts": 1}] },
};

const MINAS_TIRITH_RULE_TEXT = {"A Chance for Faramir, Captain of Gondor to show his Quality": "Should Faramir's Army be Broken, then from that point onwards Faramir may re-roll any failed To Wound rolls when making Strikes. Additionally, should Faramir's Army be Broken, then Faramir may declare a Heroic Resolve each turn for free.", "An Unlikely Friendship": "Whilst within 3\" of a friendly Pippin, Beregond may re-roll any failed To Wound Rolls when making Strikes.", "Bodyguard": "All models with this special rule in an Army must select a Hero to bodyguard; this will automatically be the General if they have the same Faction keyword as this model. If the General does not have the same Faction keyword as this model, then they will bodyguard the Hero with the highest Heroic Tier amongst those who have the same Faction keyword (if there are multiple of the same Heroic Tier, you may choose which will be bodyguarded). All models of this type must choose the same Hero to bodyguard.\n                So long as the bodyguarded Hero is alive and on the battlefield, all models who are bodygaurding that Hero will automatically pass all Courage Tests they are required to take.", "Boldest of the Bold": "Cirion gains a bonus of +2 to his Courage Test when attempting to Charge an enemy with the Terror special rule. Additionally, when an enemy model with the Blades of the Dead special rule makes Strikes against Cirion, he treats his Courage value as a 4+ rather than 6+ (before any modifiers are applied).", "Broken Mind": "During each Priority Phase, after Priority has been determined, Denethor must take an Intelligence Test. If the test is passed, all is fine and Denethor acts as normal. If the test is failed, then during this turn Denethor is controlled by the opposing player and will be Activated during the player's Activation Phase as if he is one of their models, and may even Charge and fight models from his own Army. When Denethor is Activated by the opposing player he is still considered to be a friendly model, and so friendly models cannot target him with shooting attacks or Magical Powers that cause damage, and may not make Strikes against him if they beat him in a Combat. When Denethor is under the control of the opposing player, they cannot use any of Denethor's Might, Will, or Fate Points. Even when under the control of the opposing player, Denethor always counts as a model in his controlling player's Army.\n                If Boromir is part of the same Army, then Denethor will automatically pass this Intelligence Test so long as Boromir is alive. However, should Boromir be slain, then Denethor will automatically fail the next Intelligence Test he has to make for this special rule.", "Captain of the Citadel Guard": "Friendly Citadel Guard within 3\" of Irolas gain a bonus of +1 To Wound when making Strikes", "Defend the White City!": "Irolas may use the Shielding special rule even though he is not armed with a shield. If Irolas elects to shield, and wins the ensuing Combat, he may make a single Strike against one enemy model that was involved in the Combat.", "Heroic Accuracy": "", "Heroic Challenge": "", "Heroic Defence": "", "Heroic March": "", "Heroic Resolve": "", "Heroic Strength": "", "Heroic Strike": "", "In Defence of the King (Hurin)": "Whilst he is within 3\" of your **General**, so long as your **General** has the **Gondor** Keyword, Húrin automatically passes any Courage Tests he is required to take and may re-roll To Wound Rolls of a natural 1 when making Strikes.", "Leader (Citadel Guard)": "A model with this special rule can include Warrior models of the type listed in brackets in their Warband.", "Leader (Guard of the Fountain Court)": "A model with this special rule can include Warrior models of the type listed in brackets in their Warband.", "Line of Command": "Whilst Húrin is alive and on the battlefield, your opponent cannot gain any Victory Points for Wounding or slaying the enemy **General**, as long as your **General** has the **Gondor** Keyword.", "Protectors of the White Tree": "If this model is within 6\" of a friendly **Gondor General**, it is treated as having the Dominant (2) special rule.", "Rapid Fire (Bolt Thrower)": "A Gondor Avenger Bolt Thrower doesn't shoot like a normal **Siege Engine**. Instead, it may make D6 shooting attacks in the same way as a normal Missile Weapon. No Scatter is required for these shots; they will either hit or miss. Each shot may be fully resolved before determining the target of the next one. Shots fired by a Gondor Avenger Bolt Thrower do not kill their targets outright if they Wound them.", "Resistant to Magic": "Every time this model is targeted by a Magical Power, they gain an additional free dice when making a Resist Test, even if they have no Will Points remaining or decide not to use any Will Points. This is cumulative with other rules that confer a similar effect.", "Resolute Fighter": "Ingold and friendly **Gondor Warrior* models within 3\" of him do not Back Away if they lose a Combat - their opponent must Back Away instead. It is important to note that models benefitting from this special rule can still be Trapped as normal, and a player should check to see if the model would be Trapped under normal circumstances should their side lose the Combat. If the model would be Trapped then opposing models will apply the effects of being Trapped, such as any of their special rules for making Strikes against a Trapped model, and will still make two To Wound Rolls for each Strike as they would against any other Trapped model.", "Sharpshooter": "When a model with this special rule makes a Shooting Attack that targets a **Cavalry** model, it may choose either the rider or the Mount as its target. Additionally, if a model with this special rule hits a **Cavalry** model that it targeted with a Shooting Attack, it does not need to make the In The Way Test to see which part of the model it hits - it will automatically hit the part of the model it targeted, either rider or Mount.", "Shieldwall": "If this model is carrying a shield, then whilst it is in base contact with two or more other friendly models who also have this special rule and are carrying a shield, then this model receives an additional +1 bonus to its Defence. In Combat, this bonus is calculated before the model Backs Away.\n                Models that are Prone or have the **Cavalry** keyword cannot benefit from, or provide an ally with the benefit from, this special rule.", "Son of Gondor": "In a turn in which he Charges, Boromir gains a bonus of +1 To Wound when making Strikes.", "Sworn Protector (Denethor)": "Models with this special rule will have a specific model listed in brackets as part of the special rule. Whilst the named model is alive and on the battlefield, this model automatically passes all Courage Tests it is required to make.", "The Bladelord's Skill": "If this model is Engaged in Combat with an enemy **Hero**, it may re-roll a single D6 during the Duel Roll.", "The Warden's Sword": "", "Throw Stones (range 8\", Strength 1)": "If this model does not Move during the Move Phase, it may make a Shooting Attack during the following Shoot Phase. The Strength and range of this Shooting Attack will be shown in the model's profile.", "Wizard's Pupil": "Whilst Faramir is alive and on the battlefield, if you win the roll to choose who has Priority, and choose to give Priority to your opponent, then until the end of the turn Faramir and friendly **Warrior** models within 3\" of him gain the Dominant (2) special rule.", "Woodland Creature": "A model with this special rule may Move through woods and forests that are classed as Difficult Terrain as if they are Open Ground. If a **Cavalry** model has this special rule, but their Mount does not, then this rule does not apply to the Mount. If a Mount has this special rule, then they will still gain their Cavalry Charge bonuses when they Charge, even if the rider does not have this special rule. This special rule may be used by models that are not yet on the battlefield."};

/* Registration, group 1 (warriors and the Captain). Loaded after data.js. Heroes already in data.js (Captain of Minas Tirith,
   Peregrin, Beregond, Warrior of Minas Tirith) are reused; points and options were checked against the TTA pack.
   The army is in OPEN_LISTS (js/data.js). */
Object.assign(UNITS, {
  knight_mt: { name: 'Knight of Minas Tirith', side: 'good', pts: 15, base: 25, cavalry: 'horse', shieldBase: 1, lance: 1,
    kw: ['Man', 'Gondor', 'Cavalry'], stats: [6, 4, 4, 3, 6, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, shield, hand weapon, lance, horse', rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [{ id: 'banner', naam: 'Exchange lance and shield for banner', pts: 25, banner: 1, noLance: 1, noShield: 1 }], look: { kind: 'man', style: 'citadel', height: 1.3 } },
  fountain_guard: { name: 'Guard of the Fountain Court', side: 'good', pts: 10, base: 25, spear: 1,
    kw: ['Man', 'Gondor', 'Infantry', 'Elite'], stats: [6, 4, 4, 3, 6, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon, spear', rules: ['Bodyguard', 'Protectors of the White Tree'], flags: { bodyguard: 1, protectorsTree: 1 },
    opts: [], look: { kind: 'man', style: 'citadel', height: 1.3 } },
  citadel_guard: { name: 'Citadel Guard', side: 'good', pts: 8, base: 25,
    kw: ['Man', 'Gondor', 'Infantry', 'Elite'], stats: [6, 4, 4, 3, 5, 1, 1, 7, 6], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Bodyguard'], flags: { bodyguard: 1 },
    opts: [{ id: 'longbow', naam: 'Longbow', pts: 1, missile: 'longbow' }, { id: 'spear', naam: 'Spear', pts: 1, spear: 1 }],
    look: { kind: 'man', style: 'citadel', height: 1.3 } }
});

Object.assign(ARMY, {
  MT: {
    naam: 'Minas Tirith', side: 'good',
    heroes: { cap_mt: 'fortitude', avenger: 'minor' },
    warriors: ['w_mt', 'knight_mt', 'fountain_guard', 'citadel_guard'],
    regels: [
      ['Faramir’s Charge', 'When a mounted Faramir Charges, friendly Gondor Cavalry Warriors within 6″ of where he began his Activation are Fearless until the end of the turn, and have +1 Fight if they Charge.'],
      ['“Do you think the eyes of the white tower are blind?”', 'Once per game, before the roll for Priority, Denethor may win that roll automatically while he is alive.'],
      ['“Is there a captain here who still has the courage to do his lord’s will?”', 'While Denethor is alive, Faramir passes every Courage Test, and he must Charge if he is able to.'],
      ['Warbands', 'Citadel Guard may only join the warband of Boromir, Faramir, Denethor or Irolas; a Guard of the Fountain Court only that of Denethor. If Denethor is in the army, he must be the General.']
    ]
  }
});

/* Registration, group 2 (heroes). The eight new heroes of the list, with TTA points, stats, Heroic tiers and options. Heroes without a
   wired model are marked noModel (as in the Fellowship file) until the model table is done. */
Object.assign(UNITS, {
  cirion: { name: 'Cirion, Lieutenant of Amon Barad', side: 'good', hero: 1, unique: 1, legacy: 1, pts: 65, base: 25, shieldBase: 1, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 5, 3, 4, 6, 2, 2, 6, 6], mwf: [2, 2, 1],
    melee: { type: 'hand' }, gear: 'Armour, Shield, Hand weapon',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Resolve','Heroic Strike'],
    rules: ['Boldest of the Bold'], flags: { boldest: 1 },
    opts: [] },
  knight_wt: { name: 'Knight of the White Tower', side: 'good', hero: 1, unique: 0, legacy: 1, pts: 75, base: 25, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Man','Gondor'], stats: [6, 6, 4, 4, 6, 2, 2, 6, 5], mwf: [2, 1, 1],
    melee: { type: 'hah' }, gear: 'Heavy armour, Hand weapon, White Sword of Gondor',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Strike'],
    rules: ['The Bladelord\'s Skill'], flags: { bladelord: 1, whiteSword: 1 },
    opts: [] },
  hurin: { name: 'Húrin the Tall, Warden of the Keys', side: 'good', hero: 1, unique: 1, pts: 80, base: 25, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 5, 4, 4, 6, 2, 2, 5, 5], mwf: [3, 1, 1],
    melee: { type: 'hah', masterForged: 1 }, gear: 'Heavy armour, The Warden\'s Sword',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Resolve','Heroic Strength','Heroic Strike'],
    rules: ['In Defence of the King (Hurin)','Line of Command','The Warden\'s Sword'], flags: {},
    opts: [{id: "horse",naam: "Horse",pts: 20,mount: "horse"}] },
  ingold: { name: 'Ingold, Warden of the Rammas Echor', side: 'good', hero: 1, unique: 1, pts: 70, base: 25, shieldBase: 1, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 5, 4, 4, 7, 2, 2, 6, 6], mwf: [2, 2, 2],
    melee: { type: 'hand' }, gear: 'Heavy armour, Shield, Hand weapon',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence','Heroic Strike'],
    rules: ['Shieldwall','Resolute Fighter'], flags: { shieldwall: 1 },
    opts: [] },
  boromir_wt: { name: 'Boromir, Captain of the White Tower', side: 'good', hero: 1, unique: 1, pts: 160, base: 25, horn: 1, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 7, 4, 4, 6, 3, 3, 4, 5], mwf: [6, 3, 3],
    melee: { type: 'hand' }, gear: 'Heavy armour, Hand weapon, Horn of Gondor',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Challenge','Heroic Strength','Heroic Strike'],
    rules: ['Leader (Citadel Guard)','Son of Gondor'], flags: { leaderCitadel: 1, sonOfGondor: 1, hornOfGondor: 1 },
    opts: [{id: "horse",naam: "Horse",pts: 20,mount: "horse"}, {id: "shield",naam: "Shield",pts: 5,shield: 1}] },
  faramir: { name: 'Faramir, Captain of Gondor', side: 'good', hero: 1, unique: 1, pts: 100, base: 25, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 6, 3, 4, 5, 3, 2, 4, 4], mwf: [3, 3, 2],
    melee: { type: 'hand' }, missile: 'bow', gear: 'Armour, Hand weapon, Bow',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Accuracy','Heroic Defence','Heroic Resolve','Heroic Strike'],
    rules: ['Leader (Citadel Guard)','Resistant to Magic','Sharpshooter','A Chance for Faramir, Captain of Gondor to show his Quality','Woodland Creature','Wizard\'s Pupil'], flags: { leaderCitadel: 1, resistMagic: 1, sharpshooter: 1, woodland: 1 },
    opts: [{id: "horse",naam: "Horse",pts: 20,mount: "horse"}, {id: "shield_without_bow",naam: "Shield (Without Bow)",pts: 5,shield: 1,noMissile: 1}, {id: "exchange_armour_and_bow_for_heavy_armour",naam: "Exchange armour and bow for heavy armour",pts: 0,armour: 1,noMissile: 1}] },
  denethor: { name: 'Denethor, Steward of Gondor', side: 'good', hero: 1, unique: 1, pts: 50, base: 25, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 5, 4, 4, 6, 2, 2, 5, 5], mwf: [2, 3, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, Hand weapon',
    heroicTier: 'Hero of Valour', heroics: ['Heroic Defence'],
    rules: ['Leader (Citadel Guard)','Leader (Guard of the Fountain Court)','Broken Mind'], flags: { leaderCitadel: 1, leaderFountain: 1, brokenMind: 1 },
    opts: [] },
  irolas: { name: 'Irolas, Captain of the Guard', side: 'good', hero: 1, unique: 1, pts: 65, base: 25, noModel: 1, look: { kind: 'man', style: 'citadel', height: 1.3 },
    kw: ['Hero','Infantry','Unique','Man','Gondor'], stats: [6, 5, 4, 4, 6, 2, 2, 6, 6], mwf: [2, 1, 2],
    melee: { type: 'hand' }, gear: 'Heavy Armour, Hand weapon',
    heroicTier: 'Hero of Fortitude', heroics: ['Heroic Defence'],
    rules: ['Leader (Citadel Guard)','Sworn Protector (Denethor)','Defend the White City!','Captain of the Citadel Guard'], flags: { leaderCitadel: 1 , sworn: 'denethor', defendWhiteCity: 1 },
    opts: [] },
});

Object.assign(ARMY.MT.heroes, {denethor: 'valour',beregond: 'fortitude',cirion: 'fortitude',knight_wt: 'fortitude',hurin: 'valour',ingold: 'fortitude',boromir_wt: 'valour',faramir: 'valour',irolas: 'fortitude'});

/* The Gondor Avenger Bolt Thrower: the builder entry is the Siege Veteran, whose warband holds only the engine and its crew (as in
   js/data-mordor.js and js/data-corsair.js). `rapid` in its engine: it shoots with doShoot, not with the Scatter Table (js/game.js). */
Object.assign(MISSILES, { avenger: { naam: 'Avenger Bolt Thrower', r: 36, s: 7, siege: 1 } });
Object.assign(UNITS, {
  avenger: {
    name: 'Minas Tirith Siege Veteran (Avenger Bolt Thrower)', side: 'good', hero: 1, pts: 60, base: 25,
    entry: 'Gondor Avenger Bolt Thrower', siege: { engine: 'bolt thrower', unit: 'mt_avenger', crew: [['mt_siege_crew', 2]] },
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 3, 4, 3, 5, 1, 1, 7, 7], mwf: [1, 1, 1],
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', heroics: [], rules: ['Siege Veteran'], flags: { siegeVet: 1 },
    opts: [{ id: 'swift', naam: 'Swift Reload', pts: 20, ammo: 'swift' }], look: { kind: 'man', style: 'citadel', height: 1.3 }
  },
  mt_avenger: {
    name: 'Gondor Avenger Bolt Thrower', side: 'good', pts: 0, base: 40, engineOnly: 1,
    kw: ['Siege Engine', 'Gondor'], stats: [0, 0, 0, 7, 9, 0, 3, 0, 0], mwf: null,
    melee: { type: 'none', unarmed: 1 }, gear: 'Range 0"-36", Strength 7 (Small Siege Engine)',
    rules: ['Siege Engine (Small)', 'Rapid Fire (Bolt Thrower)'], flags: { siegeEngine: 1, immovable: 1 },
    engine: { s: 7, min: 0, max: 36, large: 0, direct: 1, rapid: 1 },
    missile: 'avenger', opts: [], look: { kind: 'siegeBow', height: 1.2 }
  },
  mt_siege_crew: {
    name: 'Minas Tirith Siege Crew', side: 'good', pts: 0, base: 25, crewOnly: 1,
    kw: ['Man', 'Gondor', 'Infantry'], stats: [6, 3, 4, 3, 5, 1, 1, 7, 7], mwf: null,
    melee: { type: 'hand' }, gear: 'Heavy armour, hand weapon', rules: ['Shieldwall'], flags: { shieldwall: 1 },
    opts: [], look: { kind: 'man', style: 'citadel', height: 1.3 }
  }
});

/* Rule texts for the sheet: [text, built]. Built means the rule's effect is in the engine and has a test. Rules that are not
   built show as "no" on the sheet. A name that another army already defines keeps its text. */
const MINAS_TIRITH_BUILT = ['Rapid Fire (Bolt Thrower)', 'Resolute Fighter', 'Son of Gondor', 'Line of Command', 'Protectors of the White Tree', 'Captain of the Citadel Guard', 'Leader (Citadel Guard)', 'Leader (Guard of the Fountain Court)',
  'Broken Mind', 'Boldest of the Bold', 'The Bladelord\'s Skill', 'In Defence of the King (Hurin)', 'Sworn Protector (Denethor)', 'Defend the White City!', 'Wizard\'s Pupil', 'A Chance for Faramir, Captain of Gondor to show his Quality'];
for (const [name, text] of Object.entries(MINAS_TIRITH_RULE_TEXT)) {
  if (!(name in RULE_TEXT)) RULE_TEXT[name] = [text, MINAS_TIRITH_BUILT.includes(name) ? 1 : 0];
}
