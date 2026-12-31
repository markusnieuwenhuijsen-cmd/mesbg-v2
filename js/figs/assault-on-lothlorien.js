/* Assault on Lothlórien: the Wild Warg Chieftain, the Bat Swarm, the Mirkwood Spiders and the Wargs without a rider, sculpted GLB files in models/assault-on-lothlorien/ (sources in SOURCES.md there). See figmodel.js. */
(function () {
  const one = f => ({ far: 'models/assault-on-lothlorien/' + f + '.glb', close: 'models/assault-on-lothlorien/' + f + '.glb' });
  FigFiles.add({
    wild_warg_chieftain: { hero: one('wild_warg_chieftain') },
    bat_swarm: { sword: one('bat_swarm') },
    giant_spider: { sword: one('giant_spider') },
    hunting_spider: { sword: one('hunting_spider') },
    fell_warg: { sword: one('fell_warg') },
    isengard_warg: { sword: one('isengard_warg') }
  });
})();
