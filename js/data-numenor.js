/* War Table – Numenor (army list). Units, profiles, points and option names from Tabletop Admiral (game data 2026.12.25, faction "Numenor"):
   Elendil, Isildur, the Captain of Numenor and the Warrior of Numenor. They are the same units as in The Last Alliance and use the same
   figures and data (UNITS). Army rules: the three TTA army bonuses below. Rule texts are TTA's own definitions.
   Stats are [Move, Fight, Shoot, Strength, Defence, Attacks, Wounds, Courage, Intelligence]; mwf = [Might, Will, Fate]. */

/* Numenor army bonuses (TTA text). Built: Blood of Numenor (Resistant to Magic near a Unique Numenor Hero), The Resolve of Men (+1 Courage),
   The Line of Kings (the Unique General gains General Hunter and must accept a Heroic Challenge). */
const NUMENOR_BONUSES = {
  'Blood of Numenor': 'Friendly Numenor models gain the Resistant to Magic special rule whilst they are within 6″ of a friendly Unique Numenor Hero model.',
  'The Resolve of Men': 'Friendly Numenor models gain a bonus of +1 to any Courage tests they have to take.',
  'The Line of Kings': 'If they have the Unique keyword, your General gains the General Hunter special rule. Additionally, your General must always accept a Heroic Challenge directed at them.'
};

/* Registration: The Numenor is open to players (OPEN_LISTS: numenor). Composition: a unique Numenor Hero (Elendil or Isildur). */
Object.assign(ARMY, {
  NUM: {
    naam: 'Numenor', side: 'good',
    heroes: { elendil: 'legend', isildur: 'valour', cap_num: 'fortitude' },
    warriors: ['num_w'],
    regels: [
      ['Blood of Numenor', NUMENOR_BONUSES['Blood of Numenor']],
      ['The Resolve of Men', NUMENOR_BONUSES['The Resolve of Men']],
      ['The Line of Kings', NUMENOR_BONUSES['The Line of Kings']],
      ['Composition', 'The army must include a unique Numenor Hero (Elendil or Isildur). Warriors of Numenor are Numenor models.']
    ]
  }
});
