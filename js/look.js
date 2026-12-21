/* War Table – how the armies look in the menus: an emblem and a colour for each army card.
   Emblems are simple shapes drawn for this app. An army without an entry here gets the emblem of its side. */
const EMBLEMS = {
  moon: '<circle cx="32" cy="32" r="22"/><circle cx="42" cy="28" r="19" class="fill"/><circle cx="21" cy="27" r="3" class="fill"/><path d="M16 41c3 2 6 2 9 0" class="fill"/>',
  tree: '<path d="M32 58V22"/><path d="M32 26c-4-6-10-8-16-8M32 26c4-6 10-8 16-8M32 34c-6-5-14-6-20-3M32 34c6-5 14-6 20-3M32 42c-5-4-11-4-15-1M32 42c5-4 11-4 15-1"/><path d="M32 10l1.6 3.4 3.4 1.6-3.4 1.6L32 20l-1.6-3.4-3.4-1.6 3.4-1.6z" class="fill"/>',
  leaf: '<path d="M32 56C14 44 14 20 32 8c18 12 18 36 0 48z"/><path d="M32 56V14M32 24l-7-5M32 32l8-6M32 40l-9-6M32 46l7-5"/>',
  star: '<path d="M32 6l5 15 15-5-10 13 14 8-16 2 2 16-10-12-10 12 2-16-16-2 14-8-10-13 15 5z"/><circle cx="32" cy="32" r="5" class="fill"/>',
  hand: '<path d="M22 56V30c0-3 4-3 4 0V14c0-3 4-3 4 0v14V10c0-3 4-3 4 0v18V13c0-3 4-3 4 0v19 2c2-4 4-7 6-7 2 0 2 2 1 4-3 6-5 12-9 17-2 3-5 5-9 5z"/>',
  eye: '<path d="M6 32s11-14 26-14 26 14 26 14-11 14-26 14S6 32 6 32z"/><path d="M32 22c3 4 3 16 0 20-3-4-3-16 0-20z" class="fill"/>',
  flame: '<path d="M32 58c-11 0-17-8-15-18 1-7 7-11 7-19 5 4 7 9 6 14 3-3 4-8 3-14 9 7 15 15 13 25-1 7-7 12-14 12z"/><path d="M32 58c-4 0-7-3-6-8 1-4 4-5 4-9 4 3 7 7 6 11-1 4-2 6-4 6z" class="fill"/>',
  claw: '<path d="M14 50c6-4 10-14 10-26M28 54c4-6 6-18 4-32M42 52c2-8 2-20-2-30M18 24l6-10 4 10M30 20l4-12 3 12M38 22l6-10 1 12"/>',
  wing: '<path d="M8 46c8-2 14-8 18-18 2 8 6 12 12 14-4-10-2-22 6-30 0 10 4 18 12 22-6 0-10 4-12 10-8-4-18-4-24 2-4 4-8 2-12 0z"/>',
  axe: '<path d="M32 58V8"/><path d="M32 14c10 0 16 6 16 14s-6 14-16 14M32 14c-10 0-16 6-16 14s6 14 16 14"/>',
  swords: '<path d="M10 10l32 32M54 10L22 42M40 46l8 8M24 46l-8 8M44 38l8 8M20 38l-8 8"/>'
};
const ARMY_LOOK = {
  MOTW: { c: '#4f74b3', e: 'tree' },
  LL: { c: '#7f9a54', e: 'leaf' },
  LA: { c: '#8a9cc0', e: 'star' },
  RIV: { c: '#6b8fb0', e: 'star' },
  LIN: { c: '#7fa3b8', e: 'star' },
  WH: { c: '#8d8a86', e: 'hand' },
  LS: { c: '#a27a4a', e: 'hand' },
  US: { c: '#8a6a3a', e: 'hand' },
  DM: { c: '#c0583a', e: 'flame' },
  MO: { c: '#a8644a', e: 'claw' },
  DN: { c: '#b0763a', e: 'wing' },
  DS: { c: '#c8823a', e: 'wing' },
  MM: { c: '#7fae98', e: 'moon' },
  BG: { c: '#b8402e', e: 'eye' }
};
function armyLook(key) {
  const A = ARMY[key], l = ARMY_LOOK[key] || { c: A && A.side === 'evil' ? '#b0453a' : '#5b84c4', e: A && A.side === 'evil' ? 'eye' : 'swords' };
  return { color: l.c, svg: `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true">${EMBLEMS[l.e] || EMBLEMS.swords}</svg>` };
}
