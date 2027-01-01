/* The Book of Battles: every finished battle, kept on this device and, where the table runs as an
   artifact with a signed-in viewer, also in that viewer's own private store, so it follows them to other devices. */
(() => {
  const LS = 'wartable-battles-v1', MAX = 1000;
  let list = [];
  try { const s = JSON.parse(localStorage.getItem(LS)); if (Array.isArray(s)) list = s.filter(b => b && b.id); } catch (e) { }
  let db = null, col = null, state = 'local';
  const saveLocal = () => { try { localStorage.setItem(LS, JSON.stringify(list.slice(-MAX))); } catch (e) { } };
  const emit = () => window.dispatchEvent(new Event('wt-record'));
  const sort = () => list.sort((a, b) => (a.at || 0) - (b.at || 0));
  const timeout = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  (async () => {
    try {
      let c = window.claude;
      for (let i = 0; i < 40 && !(c && c.use); i++) { await new Promise(r => setTimeout(r, 250)); c = window.claude; }
      if (!c || !c.use) return;
      state = 'connecting'; emit();
      const [d, u] = await Promise.all([c.use('db'), c.use('user')]);
      if (!d || !u) { state = 'local'; emit(); return; }
      const id = await u.id(); if (!id) { state = 'local'; emit(); return; }
      const path = 'data/users/' + id + '/battles';
      const snap = await timeout(d.collection(path).get(), 10000);
      db = d; col = path;
      const have = new Set(list.map(b => b.id)), remote = new Set();
      for (const doc of snap.docs) { const b = doc.data(); remote.add(doc.id); if (b && b.id && !have.has(b.id)) list.push(JSON.parse(JSON.stringify(b))); }
      sort(); saveLocal(); state = 'synced'; emit();
      // battles fought here before signing in go up too, one at a time
      for (const b of list) if (!remote.has(b.id)) { try { await db.doc(col + '/' + b.id).set(b); } catch (e) { } }
    } catch (e) { state = 'local'; emit(); }
  })();
  window.WTREC = {
    all: () => list.slice(),
    get state() { return state; },
    set state(s) { if (s !== state) { state = s; window.dispatchEvent(new Event('wt-record-state')); } },
    /* for the account (js/account.js): battles from another device, and leaving some out */
    merge(more) { const have = new Set(list.map(b => b.id)), add = more.filter(b => b && b.id && b.good && b.evil && !have.has(b.id)); if (!add.length) return; list.push(...add); sort(); saveLocal(); emit(); },
    keepOnly(f) { const n = list.length; list = list.filter(f); if (list.length !== n) { saveLocal(); emit(); } },
    add(b) {
      if (!b || !b.id || list.some(x => x.id === b.id)) return;
      list.push(b); sort(); saveLocal(); emit();
      if (db) db.doc(col + '/' + b.id).set(b).catch(() => { });
    },
    async clear() {
      const ids = list.map(b => b.id); list = []; saveLocal(); emit();
      if (window.WTACC) WTACC.cleared();
      if (db) for (const id of ids) { try { await db.doc(col + '/' + id).delete(); } catch (e) { } }
    }
  };
})();
