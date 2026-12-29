/* Assault on Lothlórien: the Wild Warg Chieftain, the Bat Swarm and the Mirkwood Spiders, sculpted GLB files in models/assault-on-lothlorien/ (sources in SOURCES.md there). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/assault-on-lothlorien/' + f + '.glb', close: 'models/assault-on-lothlorien/' + f + '.glb' });
  FigFiles.add({
    wild_warg_chieftain: { hero: one('wild_warg_chieftain') },
    bat_swarm: { sword: one('bat_swarm') },
    giant_spider: { sword: one('giant_spider') },
    hunting_spider: { sword: one('hunting_spider') }
  });
})();
