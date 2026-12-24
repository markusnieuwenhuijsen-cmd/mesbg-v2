/* Moria and Depths of Moria: the Heroes and warriors, one sculpted model per kind. See figmodel.js. */
(function () {
  FigFiles.add({
    durburz: { hero: { far: 'models/moria_durburz.glb', close: 'models/moria_durburz.glb' } },
    druzhag: { hero: { far: 'models/moria_druzhag.glb', close: 'models/moria_druzhag.glb' } },
    groblog: { hero: { far: 'models/moria_groblog.glb', close: 'models/moria_groblog.glb' } },
    ashrak: { hero: { far: 'models/moria_ashrak.glb', close: 'models/moria_ashrak.glb' } },
    // the Moria Goblin Warriors: one model per weapon (bow, spear, else shield and sword)
    gob_w: { archer: { far: 'models/moria_gob_archer.glb', close: 'models/moria_gob_archer.glb' },
             spear: { far: 'models/moria_gob_spear.glb', close: 'models/moria_gob_spear.glb' },
             sword: { far: 'models/moria_gob_sword.glb', close: 'models/moria_gob_sword.glb' } },
    // the Blackshield Warriors: spear or sword
    bs_w: { spear: { far: 'models/moria_bs_spear.glb', close: 'models/moria_bs_spear.glb' },
            sword: { far: 'models/moria_bs_sword.glb', close: 'models/moria_bs_sword.glb' } },
    prowler: { sword: { far: 'models/moria_prowler.glb', close: 'models/moria_prowler.glb' } },
    dweller: { sword: { far: 'models/moria_dweller.glb', close: 'models/moria_dweller.glb' } },
    cave_troll: { sword: { far: 'models/moria_cave_troll.glb', close: 'models/moria_cave_troll.glb' } }
  });
})();
