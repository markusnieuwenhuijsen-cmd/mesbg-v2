/* `War Table.exe --self-test`: opens the app without internet, starts a battle and looks whether the models came along.
   Ends with code 0 when all is well. The workflow runs it on the built app. */
module.exports = (win, app, SITE) => {
  const errors = [];
  const end = (code, say) => { console.log(say, ...errors); app.exit(code); };
  setTimeout(() => end(1, 'FAILED: took too long'), 240000);
  win.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message); });
  win.webContents.on('did-finish-load', async () => {
    if (win.webContents.getURL() !== SITE) return;   // still the opening screen
    try {
      const r = await win.webContents.executeJavaScript(`(${inPage})()`, true);
      console.log(JSON.stringify(r));
      const good = r.fonts && r.model > 1000 && r.battle && r.libs && !r.node;
      end(good ? 0 : 1, good ? 'OK' : 'FAILED');
    } catch (e) { end(1, 'FAILED: ' + e.message); }
  });
};
/* runs inside the page; the Android check (app/test/android.mjs) uses it too */
async function inPage() {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await document.fonts.ready;
  const fonts = [...document.fonts].some(f => f.family.includes('Cinzel') && f.status === 'loaded');
  const lib = src => new Promise(r => { const s = document.createElement('script'); s.src = src; s.onload = () => r(true); s.onerror = () => r(false); document.head.append(s); });
  const libs = await lib('https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js') && !!window.Peer;
  let model = 0, battle = false;
  document.getElementById('mLearn').click();
  document.querySelector('[data-lesson]').click();
  for (let i = 0; i < 400 && !(battle && model); i++) {
    await wait(300);
    battle = !!(window.ENGINE.G && window.ENGINE.G.models.length);
    const e = performance.getEntriesByType('resource').find(x => x.name.includes('/models/') && x.responseEnd);
    if (e && !model) model = (await (await fetch(e.name)).arrayBuffer()).byteLength;
  }
  return { fonts, libs, battle, model, node: typeof require !== 'undefined' };
}
module.exports.inPage = inPage;
