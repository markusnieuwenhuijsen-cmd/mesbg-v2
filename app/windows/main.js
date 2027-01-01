/* War Table for Windows: one window with the same game as the website.
   The page keeps the website's address, so online play, invite links and saved battles work as they do there, but the
   files come from this computer. Addresses that the app does not carry go to the internet as usual. */
const { app, BrowserWindow, protocol, net, shell, session, Menu } = require('electron');
const fs = require('fs');
const path = require('path');
const { Store } = require('./updater');

const SITE = 'https://markusnieuwenhuijsen-cmd.github.io/mesbg-v2/';
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', json: 'application/json', glb: 'model/gltf-binary' };
/* Signing in happens in the player's own browser (Google refuses a window inside an app). The page asks for it through
   WT_SHELL.open, and the browser comes back with a wartable://auth address, which goes to the page. */
const BACK = 'wartable://auth';
const SHELL = `<script>window.WT_SHELL={redirect:'${BACK}',open:u=>{location.href=u}}</script>`;
const TEST = process.argv.includes('--self-test');

app.commandLine.appendSwitch('force_high_performance_gpu');
if (TEST) app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'wartable-test-')));
if (!TEST && !app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(start);

let win, back = process.argv.find(a => a.startsWith(BACK)), ready = false;
function signedIn(url) {
  if (url) back = url;
  if (!back || !ready) return;
  win.webContents.executeJavaScript(`window.WTACC && WTACC.finish(${JSON.stringify(back)}); 0`).catch(() => { });
  back = null;
}
function start() {
  const bundle = app.isPackaged ? path.join(process.resourcesPath, 'bundle') : path.join(__dirname, '../out/bundle');
  const vendor = JSON.parse(fs.readFileSync(path.join(bundle, 'vendor.json'), 'utf8'));
  const online = (url, o) => net.fetch(url, { ...o, bypassCustomProtocolHandlers: true });
  const store = new Store(bundle, path.join(app.getPath('userData'), 'game'), online);
  const give = async (file, type) => new Response(await fs.promises.readFile(file), { headers: { 'content-type': type, 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });

  protocol.handle('https', req => {
    const own = vendor[req.url];
    if (own) return give(path.join(bundle, own.file), own.type);
    const url = new URL(req.url), at = url.origin + url.pathname;
    if (at.startsWith(SITE)) {
      const p = decodeURIComponent(at.slice(SITE.length)) || 'index.html';
      if (p === '__start') return give(path.join(bundle, 'start.html'), TYPES.html);
      if (p === '__status') return Response.json(store.status);
      if (p === '__skip') { store.skip(); return new Response('ok'); }
      const file = store.file(p);
      if (file && p === 'index.html') return new Response(fs.readFileSync(file, 'utf8').replace('<head>', '<head>' + SHELL), { headers: { 'content-type': TYPES.html, 'cache-control': 'no-store' } });
      if (file) return give(file, TYPES[p.split('.').pop()] || 'application/octet-stream');
    }
    if (TEST) return new Response('', { status: 404 });   // the check plays offline and is not counted
    return online(req);
  });
  session.defaultSession.setPermissionRequestHandler((w, what, ok) => ok(['clipboard-sanitized-write', 'fullscreen'].includes(what)));

  Menu.setApplicationMenu(null);
  win = new BrowserWindow({
    width: 1400, height: 900, minWidth: 360, minHeight: 480, show: false, backgroundColor: '#141517', title: 'War Table',
    icon: app.isPackaged ? undefined : path.join(__dirname, '../icon.png'),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false }
  });
  if (!TEST) { win.maximize(); win.show(); }
  // only the game itself opens in this window; another page, of our own site too (privacy.html), opens in the browser
  const away = url => { if (/^https:\/\//.test(url)) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({ url }) => { away(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (url.split(/[?#]/)[0] !== SITE) { e.preventDefault(); away(url); } });
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown') return;
    if (k.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (k.key === 'F5') { win.reload(); e.preventDefault(); }
  });
  win.webContents.on('render-process-gone', () => { if (!TEST) win.loadURL(SITE); });   // the battle is saved: Continue brings it back

  win.webContents.on('did-finish-load', () => { ready = win.webContents.getURL().split(/[?#]/)[0] === SITE; signedIn(); });
  if (!TEST) app.setAsDefaultProtocolClient('wartable');

  if (TEST) { store.status.done = true; require('./self-test')(win, app, SITE); }
  else store.update();
  win.loadURL(SITE + '__start');
}
app.on('second-instance', (e, argv) => { if (win) { signedIn(argv.find(a => a.startsWith(BACK))); if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
