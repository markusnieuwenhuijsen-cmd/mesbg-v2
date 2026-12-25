/* Uglúk's Scouts: Uglúk, Uruk-hai Scout Captain (MESBG_Cleaned, index 65389e267d15b591). The warriors of this list are
   the models in white-hand.js (Uruk-hai Scout) and the Isengard Orc Warrior. See models/scouts/SOURCES.md. */
(function () {
  FigFiles.add({
    ugluk: { hero: { far: 'models/scouts/ugluk_hero.glb', close: 'models/scouts/ugluk_hero.glb' } },
    mauhur: { sword: { far: 'models/scouts/mauhur_hero.glb', close: 'models/scouts/mauhur_hero.glb' } },
    grishnakh: { sword: { far: 'models/scouts/grishnakh_hero.glb', close: 'models/scouts/grishnakh_hero.glb' } },
    snaga: { sword: { far: 'models/scouts/snaga_hero.glb', close: 'models/scouts/snaga_hero.glb' } },
    uruk_drummer: { sword: { far: 'models/scouts/uruk_drummer.glb', close: 'models/scouts/uruk_drummer.glb' }, own: ['drum'] }   // the drum is part of the sculpt
  });
})();
