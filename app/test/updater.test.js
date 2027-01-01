/* The updater against a pretend GitHub: node --test app/test
   Android's Store.java goes through the main cases too when WT_JAVA_CP names its classes and org.json (app.yml does that). */
const { test } = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Store } = require('../windows/updater');

const sha = t => crypto.createHash('sha1').update(`blob ${Buffer.byteLength(t)}\0${t}`).digest('hex');
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'wt-'));
const OLD = '2027-01-01T00:00:00.000Z', NEW = '2027-01-02T00:00:00Z', HEAD = 'a'.repeat(40);

function bundle(files) {
  const b = dir();
  for (const [p, t] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(b, 'game', p)), { recursive: true }); fs.writeFileSync(path.join(b, 'game', p), t); }
  fs.writeFileSync(path.join(b, 'files.json'), JSON.stringify({ at: OLD, files: Object.fromEntries(Object.entries(files).map(([p, t]) => [p, sha(t)])) }));
  return b;
}
function github(files, { at = NEW, serve = files } = {}) {
  const asked = [];
  const f = async url => {
    asked.push(url);
    if (url.endsWith('/commits/main')) return Response.json({ sha: HEAD, commit: { committer: { date: at }, tree: { sha: 'b'.repeat(40) } } });
    if (url.includes('/git/trees/')) return Response.json({ truncated: false, tree: Object.entries(files).map(([p, t]) => ({ path: p, type: 'blob', sha: sha(t) })) });
    const p = decodeURIComponent(url.split(HEAD + '/')[1]);
    return p in serve ? new Response(serve[p]) : new Response('', { status: 404 });
  };
  f.asked = asked; return f;
}
const V1 = { 'index.html': 'one', 'js/a.js': 'a', 'models/x.glb': 'big' };
const V2 = { 'index.html': 'two', 'js/a.js': 'a', 'js/new file.js': 'n', 'tests/t.js': 'not for the app' };
const read = (s, p) => { const f = s.file(p); return f && fs.readFileSync(f, 'utf8'); };

test('downloads only what changed, and still has it after a restart without internet', async () => {
  const b = bundle(V1), home = dir(), gh = github(V2);
  const s = new Store(b, home, gh); await s.update();
  assert.equal(read(s, 'index.html'), 'two'); assert.equal(read(s, 'js/a.js'), 'a'); assert.equal(read(s, 'js/new file.js'), 'n');
  assert.equal(s.file('models/x.glb'), null); assert.equal(s.file('tests/t.js'), null);
  assert.equal(gh.asked.length, 4); assert.deepEqual(s.status, { done: true, got: 2, total: 2 });
  const again = new Store(b, home, async () => { throw new Error('offline'); }); await again.update();
  assert.equal(read(again, 'index.html'), 'two'); assert.equal(again.status.done, true);
});
test('a damaged or missing file changes nothing', async () => {
  for (const serve of [{ ...V2, 'index.html': 'hacked' }, { 'index.html': 'two' }]) {
    const b = bundle(V1), home = dir(), s = new Store(b, home, github(V2, { serve })); await s.update();
    assert.equal(read(s, 'index.html'), 'one'); assert.equal(s.status.done, true);
    assert.equal(read(new Store(b, home), 'index.html'), 'one');
  }
});
test('an older main is not installed over a newer app, nor an old download over a newer app', async () => {
  const s = new Store(bundle(V1), dir(), github(V2, { at: '2026-01-01T00:00:00Z' })); await s.update();
  assert.equal(read(s, 'index.html'), 'one');
  const home = dir(), b = bundle(V1); const n = new Store(b, home, github(V2)); await n.update();
  const f = JSON.parse(fs.readFileSync(path.join(b, 'files.json'))); f.at = '2028-01-01T00:00:00.000Z'; fs.writeFileSync(path.join(b, 'files.json'), JSON.stringify(f));
  assert.equal(read(new Store(b, home), 'index.html'), 'one');
});
test('"Play without updating" keeps the old version', async () => {
  const gh = github(V2); let s;
  const slow = async (url, o) => { if (url.includes(HEAD + '/')) s.skip(); if (o.signal.aborted) throw new Error('stopped'); return gh(url); };
  s = new Store(bundle(V1), dir(), slow); await s.update();
  assert.equal(read(s, 'index.html'), 'one'); assert.equal(s.status.done, true);
});
test('odd names are not files of the game', () => {
  const s = new Store(bundle(V1), dir());
  for (const p of ['__proto__', 'constructor', '../files.json', 'js/../../x']) assert.equal(s.file(p), null);
});

/* the same with Android's Store.java, which needs a real address to download from */
test('Android: changed files, a damaged file, an older main, and a restart without internet', { skip: !process.env.WT_JAVA_CP }, async () => {
  const java = async (b, home, gh) => {
    const srv = gh && require('http').createServer(async (q, r) => { const a = await gh(q.url); r.writeHead(a.status); r.end(Buffer.from(await a.arrayBuffer())); });
    if (srv) await new Promise(r => srv.listen(0, '127.0.0.1', r));
    const at = `http://127.0.0.1:${srv ? srv.address().port : 9}`;
    try {
      const { stdout } = await require('util').promisify(require('child_process').execFile)('java', ['-cp', process.env.WT_JAVA_CP, path.join(__dirname, 'StoreCheck.java'), b, home, at]);
      return JSON.parse(stdout.trim().split('\n').pop());
    } finally { if (srv) srv.close(); }
  };
  const b = bundle(V1), home = dir(), v1 = { 'index.html': 'one', 'js/a.js': 'a', 'js/new file.js': null, 'models/x.glb': 'big', 'tests/t.js': null };
  const v2 = { 'index.html': 'two', 'js/a.js': 'a', 'js/new file.js': 'n', 'models/x.glb': null, 'tests/t.js': null };
  assert.deepEqual(await java(b, home, github(V2, { serve: { ...V2, 'index.html': 'hacked' } })), v1);
  assert.deepEqual(await java(b, home, github(V2, { at: '2026-01-01T00:00:00Z' })), v1);
  assert.deepEqual(await java(b, home, github(V2)), v2);
  assert.deepEqual(await java(b, home, null), v2);
});
