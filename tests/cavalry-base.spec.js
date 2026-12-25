// Cavalry stands on the base of its Mount: 40 mm, always (the project owner, 25 Dec). A rider on foot keeps his own base (25 mm).
// Every cavalry unit in the rules data is checked, so a new one cannot come in with another size.
const { test, expect, startSmall } = require('./helpers');
const fs = require('fs'), path = require('path'), vm = require('vm');

function dataUnits() {
  const ctx = { window: {} };
  vm.createContext(ctx);
  // every data file, in the order index.html loads them, so a new army file (Minas Tirith's knights, say) is checked too
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const f of [...new Set([...html.matchAll(/js\/(data[\w-]*\.js)/g)].map(m => m[1]))]) {
    const p = path.join(__dirname, '..', 'js', f);
    if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8'), ctx, { filename: f });
  }
  const { UNITS, MOUNTS } = vm.runInContext('({ UNITS, MOUNTS })', ctx);
  return { UNITS, MOUNTS };
}

test('every cavalry unit has a 40 mm Mount, and a rider on foot keeps his own base', async ({ app }) => {
  const ctx = dataUnits();
  const cavalry = Object.entries(ctx.UNITS || {}).filter(([, u]) => u.cavalry);
  expect(cavalry.length).toBeGreaterThan(0);
  const bad = cavalry.filter(([, u]) => !ctx.MOUNTS[u.cavalry] || ctx.MOUNTS[u.cavalry].base !== 40).map(([id, u]) => `${id}: ${u.cavalry} ${ctx.MOUNTS[u.cavalry] && ctx.MOUNTS[u.cavalry].base}`);
  expect(bad).toEqual([]);
  const { page, errors } = app;
  await startSmall(page);
  const res = await page.evaluate(keys => {
    const G = ENGINE.G, m = G.models[0];
    const out = {};
    for (const key of keys) {
      m.mount = { key, w: 1, alive: 1, F: 0 }; ENGINE.sizeModel(m);
      out[key] = Math.round(m.r * 50);
    }
    m.mount = null; ENGINE.sizeModel(m);
    out.foot = Math.round(m.r * 50);
    return out;
  }, [...new Set(cavalry.map(([, u]) => u.cavalry))]);
  for (const [key, mm] of Object.entries(res)) if (key !== 'foot') expect(mm, `mount ${key}`).toBe(40);
  expect(errors).toEqual([]);
});
