/* War Table – how the armies look in the menus: an emblem and a colour for each army card.
   Emblems are simple shapes drawn for this app. An army without an entry here gets the emblem of its side. */
const EMBLEMS = {
  moon: '<path d="M44 51A22 22 0 1 1 44 13 19 19 0 1 0 44 51z"/><circle cx="48" cy="32" r="2.5" class="fill"/>',
  tree: '<path d="M32 58V22"/><path d="M32 26c-4-6-10-8-16-8M32 26c4-6 10-8 16-8M32 34c-6-5-14-6-20-3M32 34c6-5 14-6 20-3M32 42c-5-4-11-4-15-1M32 42c5-4 11-4 15-1"/><path d="M32 10l1.6 3.4 3.4 1.6-3.4 1.6L32 20l-1.6-3.4-3.4-1.6 3.4-1.6z" class="fill"/>',
  leaf: '<path d="M32 56C14 44 14 20 32 8c18 12 18 36 0 48z"/><path d="M32 56V14M32 24l-7-5M32 32l8-6M32 40l-9-6M32 46l7-5"/>',
  star: '<path d="M32 6l5 15 15-5-10 13 14 8-16 2 2 16-10-12-10 12 2-16-16-2 14-8-10-13 15 5z"/><circle cx="32" cy="32" r="5" class="fill"/>',
  hand: '<path d="M22 56V30c0-3 4-3 4 0V14c0-3 4-3 4 0v14V10c0-3 4-3 4 0v18V13c0-3 4-3 4 0v19 2c2-4 4-7 6-7 2 0 2 2 1 4-3 6-5 12-9 17-2 3-5 5-9 5z"/>',
  eye: '<path d="M6 32s11-14 26-14 26 14 26 14-11 14-26 14S6 32 6 32z"/><path d="M32 22c3 4 3 16 0 20-3-4-3-16 0-20z" class="fill"/>',
  flame: '<path d="M32 58c-11 0-17-8-15-18 1-7 7-11 7-19 5 4 7 9 6 14 3-3 4-8 3-14 9 7 15 15 13 25-1 7-7 12-14 12z"/><path d="M32 58c-4 0-7-3-6-8 1-4 4-5 4-9 4 3 7 7 6 11-1 4-2 6-4 6z" class="fill"/>',
  claw: '<path d="M14 50c6-4 10-14 10-26M28 54c4-6 6-18 4-32M42 52c2-8 2-20-2-30M18 24l6-10 4 10M30 20l4-12 3 12M38 22l6-10 1 12"/>',
  wing: '<path d="M8 46c8-2 14-8 18-18 2 8 6 12 12 14-4-10-2-22 6-30 0 10 4 18 12 22-6 0-10 4-12 10-8-4-18-4-24 2-4 4-8 2-12 0z"/>',
  axe: '<path d="M32 58V8"/><path d="M32 14c10 0 16 6 16 14s-6 14-16 14M32 14c-10 0-16 6-16 14s6 14 16 14"/>',
  ring: '<circle cx="32" cy="32" r="23"/><circle cx="32" cy="32" r="15"/><path d="M32 9v0M14 25c1-3 3-6 6-8M50 39c-1 3-3 6-6 8" />',
  whitetree: '<path d="M32 58V26M22 58h20M32 44c-9 0-15-5-16-13M32 44c9 0 15-5 16-13M32 34c-6-2-9-7-9-13M32 34c6-2 9-7 9-13"/><g class="fill"><circle cx="32" cy="18" r="3"/><circle cx="21" cy="17" r="2.6"/><circle cx="43" cy="17" r="2.6"/><circle cx="14" cy="28" r="2.6"/><circle cx="50" cy="28" r="2.6"/><path d="M32 4l1.4 3.2 3.4.3-2.6 2.2.8 3.3-3-1.8-3 1.8.8-3.3-2.6-2.2 3.4-.3z"/></g>',
  horse: '<path d="M18 56c0-12 4-18 10-23-5 2-9 5-13 4-4-2-4-7-1-10l11-13 1-8 6 6c13 3 20 15 20 28 0 6-1 11-3 16z"/><path d="M33 13c9 5 13 14 12 26"/><circle cx="27" cy="22" r="2.2" class="fill"/>',
  sun: '<circle cx="32" cy="32" r="11"/><path d="M32 6v9M32 49v9M6 32h9M49 32h9M14 14l6 6M44 44l6 6M50 14l-6 6M20 44l-6 6"/>',
  ship: '<path d="M8 44h48c-3 8-9 12-16 12H22C14 56 10 51 8 44zM32 44V8"/><path d="M36 12c10 5 14 14 14 26H36zM28 16c-7 5-11 12-12 22h12z"/>',
  serpent: '<path d="M14 54c14 4 34 2 34-8 0-9-28-6-28-16 0-7 12-9 20-6"/><path d="M40 24c5 2 12 0 14-6-3-6-11-8-15-3-2 3-1 7 1 9zM54 18l6 1M54 18l5-4"/><circle cx="46" cy="16.5" r="1.8" class="fill"/>',
  tusks: '<path d="M22 10c-3 8-3 16 0 24M42 10c3 8 3 16 0 24M24 34c2 12-2 20-12 20M40 34c-2 12 2 20 12 20M22 10c6-4 14-4 20 0M32 32v24"/>',
  tower: '<path d="M22 58l4-30-8-18 14 12 14-12-8 18 4 30zM16 58h32"/><circle cx="32" cy="13" r="3.5" class="fill"/>',
  peak: '<path d="M4 54l18-34 8 14 8-20 22 40z"/><path d="M16 32l6 5 5-6M33 27l5 5 7-5"/>',
  paw: '<path d="M32 32c9 0 16 8 16 15 0 6-5 8-9 7-5-1-9-1-14 0-4 1-9-1-9-7 0-7 7-15 16-15z"/><ellipse cx="12" cy="29" rx="4" ry="6"/><ellipse cx="24" cy="17" rx="4.5" ry="7"/><ellipse cx="40" cy="17" rx="4.5" ry="7"/><ellipse cx="52" cy="29" rx="4" ry="6"/>',
  staff: '<path d="M32 60V24M32 24c-8-2-10-10-5-15 5-4 13-1 13 6 0 5-6 7-8 4"/><path d="M20 40c4-1 8 1 12 6M44 34c-5 0-9 3-12 8"/>',
  swords: '<path d="M10 10l32 32M54 10L22 42M40 46l8 8M24 46l-8 8M44 38l8 8M20 38l-8 8"/>'
};
/* the headings under which the army cards stand, in this order; g in ARMY_LOOK is one of them */
const ARMY_GROUPS = ['The Fellowship', 'Gondor and Númenor', 'Rohan', 'Elves', 'Dwarves', 'Eagles and Beornings', 'Mordor', 'Isengard', 'Moria and the North', 'Dragons', 'Harad and Umbar', 'Other armies'];
const ARMY_LOOK = {
  FP: { c: '#c9a45c', e: 'ring', g: 'The Fellowship' },
  BF: { c: '#8fa06a', e: 'ring', g: 'The Fellowship' },
  MOTW: { c: '#4f74b3', e: 'tree', g: 'Gondor and Númenor' },
  MT: { c: '#9aa7ba', e: 'whitetree', g: 'Gondor and Númenor' },
  NUM: { c: '#5f86c9', e: 'star', g: 'Gondor and Númenor' },
  FC: { c: '#6f9a86', e: 'horse', g: 'Rohan' },
  KR: { c: '#5f9a55', e: 'horse', g: 'Rohan' },
  RH: { c: '#a99a55', e: 'swords', g: 'Rohan' },
  RO: { c: '#c08a45', e: 'sun', g: 'Rohan' },
  RE: { c: '#7fa04a', e: 'horse', g: 'Rohan' },
  RT: { c: '#c2a24a', e: 'horse', g: 'Rohan' },
  FI: { c: '#5d9a9a', e: 'swords', g: 'Rohan' },
  GE: { c: '#7a86b8', e: 'horse', g: 'Rohan' },
  LL: { c: '#7f9a54', e: 'leaf', g: 'Elves' },
  LA: { c: '#8a9cc0', e: 'star', g: 'Elves' },
  RIV: { c: '#6b8fb0', e: 'star', g: 'Elves' },
  LIN: { c: '#7fa3b8', e: 'ship', g: 'Elves' },
  TC: { c: '#4f7fae', e: 'peak', g: 'Dwarves' },
  ER: { c: '#4a9a8c', e: 'peak', g: 'Dwarves' },
  IH: { c: '#a65a3a', e: 'axe', g: 'Dwarves' },
  KD: { c: '#7c93b8', e: 'axe', g: 'Dwarves' },
  DE: { c: '#b5483a', e: 'swords', g: 'Dwarves' },
  AT: { c: '#d0a040', e: 'peak', g: 'Dwarves' },
  EG: { c: '#b08a55', e: 'wing', g: 'Eagles and Beornings' },
  RA: { c: '#9a7a55', e: 'staff', g: 'Eagles and Beornings' },
  BE: { c: '#a8703f', e: 'paw', g: 'Eagles and Beornings' },
  WH: { c: '#8d8a86', e: 'hand', g: 'Isengard' },
  LS: { c: '#a27a4a', e: 'hand', g: 'Isengard' },
  US: { c: '#8a6a3a', e: 'hand', g: 'Isengard' },
  DM: { c: '#c0583a', e: 'flame', g: 'Moria and the North' },
  MO: { c: '#a8644a', e: 'claw', g: 'Moria and the North' },
  GUN: { c: '#8b95a3', e: 'peak', g: 'Moria and the North' },
  DN: { c: '#b0763a', e: 'wing', g: 'Dragons' },
  DS: { c: '#c8823a', e: 'flame', g: 'Dragons' },
  MM: { c: '#7fae98', e: 'moon', g: 'Mordor' },
  BG: { c: '#b8402e', e: 'tower', g: 'Mordor' },
  AGE: { c: '#c9622e', e: 'eye', g: 'Mordor' },
  LOM: { c: '#a8503a', e: 'axe', g: 'Mordor' },
  HAR: { c: '#c79a3c', e: 'tusks', g: 'Harad and Umbar' },
  COR: { c: '#7a6a9a', e: 'serpent', g: 'Harad and Umbar' }
};
function armyLook(key) {
  const A = ARMY[key], l = ARMY_LOOK[key] || { c: A && A.side === 'evil' ? '#b0453a' : '#5b84c4', e: A && A.side === 'evil' ? 'eye' : 'swords' };
  return { color: l.c, group: l.g || 'Other armies', svg: `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true">${EMBLEMS[l.e] || EMBLEMS.swords}</svg>` };
}
