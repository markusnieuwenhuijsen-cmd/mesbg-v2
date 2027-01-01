/* War Table – the armies a player has saved under a name. They are kept in this browser, and with the account when the player is signed in
   (js/account.js). An army is { id, name, key, side, wbs, at }; a deleted one leaves { id, at, gone: 1 }, so that another device does not bring it back. */
window.WTARMIES = (() => {
  const LS = 'wartable-armies', MAX = 200;
  const read = () => { try { const a = JSON.parse(localStorage.getItem(LS)); return Array.isArray(a) ? a.filter(x => x && x.id) : []; } catch (e) { return []; } };
  const write = a => { try { localStorage.setItem(LS, JSON.stringify(a)); } catch (e) { return false; } if (window.WTACC) WTACC.soon(1000); return true; };
  /* only what belongs to the list, always written the same way, so that two lists can be compared */
  const plain = wbs => wbs.map(w => ({ hero: w.hero, opts: [...w.opts || []], f: (w.f || []).map(f => ({ uid: f.uid, opt: f.opt || '', n: f.n })) }));
  const all = () => read().filter(a => !a.gone && Array.isArray(a.wbs));
  const freeName = (name, side, id) => { const used = new Set(all().filter(a => a.side === side && a.id !== id).map(a => a.name)); let n = name, i = 2; while (used.has(n)) n = `${name} (${i++})`; return n; };
  return {
    all, plain, get: id => all().find(a => a.id === id) || null,
    /* saves over the army with this id, or as a new one; gives the saved army, or null when there is no room */
    save({ id, name, key, side, wbs }) {
      const list = read(), i = id ? list.findIndex(a => a.id === id && !a.gone) : -1;
      if (i < 0 && all().length >= MAX) return null;
      const old = list[i], a = { id: old ? id : Date.now().toString(36) + Math.random().toString(36).slice(2, 8), name: freeName(name, side, id), key, side, wbs: plain(wbs), at: Math.max(Date.now(), old ? old.at + 1 : 0) };
      if (old) list[i] = a; else list.push(a);
      return write(list) ? a : null;
    },
    drop(id) { return write(read().map(a => a.id === id ? { id, at: Math.max(Date.now(), a.at + 1), gone: 1 } : a)); },
    /* two devices: every army of both, and of an army that is on both the one that was saved (or deleted) last */
    join(a, b) {
      const out = [...a || []];
      for (const x of b || []) { const i = out.findIndex(y => y.id === x.id); if (i < 0) out.push(x); else if (x.at > out[i].at) out[i] = x; }
      return out;
    },
    /* another player signs in on this device: leaves out what is safe in the account of the first one */
    without(list, safe) { const s = new Set(safe); return (list || []).filter(a => !s.has(a.id + ':' + a.at)); },
    marks: list => (list || []).map(a => a.id + ':' + a.at)
  };
})();
