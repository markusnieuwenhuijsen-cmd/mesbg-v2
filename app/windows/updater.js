/* Which version of the game the app plays, and how it gets the newest one.
   The app carries a whole copy of the game. When it starts it asks GitHub for the list of files of `main`, with the git
   fingerprint (blob sha) of each, downloads only what changed, checks every fingerprint, and then switches over at once.
   Without internet, or when something goes wrong, it plays the version it has. Android does the same in Store.java. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = 'markusnieuwenhuijsen-cmd/mesbg-v2';
const OURS = /^(index\.html$|css\/|js\/|img\/|models\/)/;   // the same rule is in prepare.mjs and Store.java
const SHA = /^[0-9a-f]{40}$/;

class Store {
  /* bundle: the folder made by prepare.mjs; home: a folder of the app's own to keep downloads in */
  constructor(bundle, home, fetcher, api = 'https://api.github.com', raw = 'https://raw.githubusercontent.com') {
    Object.assign(this, { bundle, home, fetcher, api, raw });
    this.blobs = path.join(home, 'blobs');
    this.status = { done: false, got: 0, total: 0 };
    this.stop = new AbortController();
    fs.mkdirSync(this.blobs, { recursive: true });
    this.own = JSON.parse(fs.readFileSync(path.join(bundle, 'files.json'), 'utf8'));
    this.now = this.own;
    try {
      const kept = JSON.parse(fs.readFileSync(path.join(home, 'current.json'), 'utf8'));
      // a freshly installed app can be newer than an old download; a lost file means the download is no use
      if (kept.at > this.own.at && Object.entries(kept.files).every(([p, sha]) => this.has(p, sha))) this.now = kept;
    } catch (e) { }
  }
  has(p, sha) { return this.own.files[p] === sha || fs.existsSync(path.join(this.blobs, sha)); }
  /* the file on disk for a path of the game, or null */
  file(p) {
    const sha = Object.hasOwn(this.now.files, p) ? this.now.files[p] : null;
    if (!sha) return null;
    return this.own.files[p] === sha ? path.join(this.bundle, 'game', p) : path.join(this.blobs, sha);
  }
  skip() { this.stop.abort(); this.status.done = true; }
  async get(url, ms) {
    const r = await this.fetcher(url, { signal: AbortSignal.any([this.stop.signal, AbortSignal.timeout(ms)]), cache: 'no-store' });
    if (!r.ok) throw new Error(`${r.status} for ${url}`);
    return r;
  }
  async update() {
    try {
      const head = await (await this.get(`${this.api}/repos/${REPO}/commits/main`, 6000)).json();
      const at = new Date(head.commit.committer.date).toISOString();
      if (!SHA.test(head.sha) || at <= this.now.at) return;
      const tree = await (await this.get(`${this.api}/repos/${REPO}/git/trees/${head.commit.tree.sha}?recursive=1`, 15000)).json();
      if (tree.truncated) return;
      const files = {};
      for (const f of tree.tree) if (f.type === 'blob' && OURS.test(f.path) && SHA.test(f.sha)) files[f.path] = f.sha;
      if (!files['index.html']) return;
      const todo = Object.entries(files).filter(([p, sha]) => !this.has(p, sha));
      this.status.total = todo.length;
      const worker = async () => {
        for (let job; (job = todo.shift());) {
          const [p, sha] = job;
          const data = Buffer.from(await (await this.get(`${this.raw}/${REPO}/${head.sha}/${p.split('/').map(encodeURIComponent).join('/')}`, 120000)).arrayBuffer());
          if (crypto.createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex') !== sha) throw new Error('damaged: ' + p);
          this.write(path.join(this.blobs, sha), data);
          this.status.got++;
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
      if (this.stop.signal.aborted) return;
      const next = { at, files };
      this.write(path.join(this.home, 'current.json'), JSON.stringify(next));
      this.now = next;
      const keep = new Set(Object.values(files));
      for (const b of fs.readdirSync(this.blobs)) if (!keep.has(b)) fs.rmSync(path.join(this.blobs, b), { force: true });
    } catch (e) { console.log('No update: ' + e.message); this.stop.abort(); } finally { this.status.done = true; }
  }
  // never leaves half a file under its real name
  write(to, data) { fs.writeFileSync(to + '.part', data); fs.renameSync(to + '.part', to); }
}
module.exports = { Store };
