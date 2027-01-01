/* The Three Trolls with their Campfire, and the Wolf Pack of Angmar: sculpted GLB files in models/trolls-and-wolves/ (sources in SOURCES.md there). See figmodel.js.
   The Wild Warg borrows the lone Isengard Warg; the Wild Warg Chieftain and the Fell Warg are in assault-on-lothlorien.js. 'campfire' is no unit but a marker (objMesh in js/game/05-movement.js). */
(function () {
  const one = f => ({ far: 'models/' + f + '.glb', close: 'models/' + f + '.glb' });
  FigFiles.add({
    bill_troll: { hero: one('trolls-and-wolves/bill_troll') },
    bert_troll: { hero: one('trolls-and-wolves/bert_troll') },
    tom_troll: { hero: one('trolls-and-wolves/tom_troll') },
    campfire: { fire: one('trolls-and-wolves/campfire') },
    werewolf: { sword: one('trolls-and-wolves/werewolf') },
    wild_warg: { sword: one('assault-on-lothlorien/isengard_warg') }
  });
})();
