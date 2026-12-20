/* Anonymous usage counts for the public site: how often the War Table is opened and played, and which armies,
   scenarios and modes people choose. Only numbers go out: no names, no rosters, nothing stored about a person.
   The counts live at a free counting service (Abacus); they are only sent from the public GitHub site. */
(() => {
  const NS = 'wartable-mesbg-v2', API = 'https://abacus.jasoncameron.dev';
  const LIVE = /(^|\.)github\.io$/.test(location.hostname);
  const OPT = 'wartable-count-me';
  const ignored = () => { try { return localStorage.getItem(OPT) === 'no'; } catch (e) { return false; } };
  const clean = k => String(k).toLowerCase().replace(/[^a-z0-9_.-]/g, '-').slice(0, 64);
  const hit = key => { if (!LIVE || ignored()) return; try { fetch(`${API}/hit/${NS}/${clean(key)}`, { mode: 'cors', keepalive: true }).catch(() => { }); } catch (e) { } };
  const once = (flag, key) => { try { if (localStorage.getItem(flag)) return; localStorage.setItem(flag, '1'); } catch (e) { return; } hit(key); };
  const month = (d = new Date()) => d.toISOString().slice(0, 7);
  if (LIVE && !ignored()) { hit('opens'); once('wartable-u-device', 'devices'); once('wartable-u-' + month(), 'active-' + month()); }
  const LEN = [[15, 'len-15'], [30, 'len-30'], [60, 'len-60'], [120, 'len-120'], [Infinity, 'len-more']];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  window.WTUSE = {
    live: LIVE,
    get ignored() { return ignored(); },
    setIgnored(v) { try { localStorage.setItem(OPT, v ? 'no' : 'yes'); } catch (e) { } },
    /* a battle begins: mode, scenario, points band, and the armies that people (not the NPC) lead */
    start(mode, scen, armies) { hit('battle-start'); hit('mode-' + mode); hit('scen-' + scen); for (const a of armies) hit('army-' + a); },
    end(mins) { hit('battle-end'); hit(LEN.find(([m]) => mins < m)[1]); },
    months(n = 6) { const out = [], d = new Date(); d.setUTCDate(1); for (let i = 0; i < n; i++) { out.push(month(d)); d.setUTCMonth(d.getUTCMonth() - 1); } return out; },
    /* read many counters, gently: the service allows 30 requests in 10 seconds */
    async read(keys) {
      const cacheKey = 'wartable-u-cache';
      try { const c = JSON.parse(sessionStorage.getItem(cacheKey)); if (c && Date.now() - c.at < 5 * 60000 && keys.every(k => clean(k) in c.v)) return c.v; } catch (e) { }
      const v = {}; let ok = 0;
      for (let i = 0; i < keys.length; i += 9) {
        if (i) await wait(3600);
        await Promise.all(keys.slice(i, i + 9).map(async k => {
          const key = clean(k);
          try { const r = await fetch(`${API}/get/${NS}/${key}`, { mode: 'cors' }); if (r.status === 404) { v[key] = 0; ok++; return; } const j = await r.json(); v[key] = +j.value || 0; ok++; } catch (e) { v[key] = null; }
        }));
      }
      if (!ok) throw new Error('unreachable');
      try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), v })); } catch (e) { }
      return v;
    }
  };
})();
