/* Checks the app on a connected phone or emulator, without internet: the debug build must start a battle with its models.
   node app/test/android.mjs   (after installing the debug APK) */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { inPage } = createRequire(import.meta.url)('../windows/self-test.js');
const adb = (...a) => execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 1 << 26 });
const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (what, f) => { for (let i = 0; i < 90; i++) { try { const r = await f(); if (r) return r; } catch (e) { } await wait(2000); } throw new Error('took too long: ' + what); };
const SITE = 'https://markusnieuwenhuijsen-cmd.github.io/mesbg-v2/';

adb('shell', 'svc', 'wifi', 'disable'); adb('shell', 'svc', 'data', 'disable');
adb('shell', 'settings', 'put', 'secure', 'font_weight_adjustment', '0');
adb('shell', 'am', 'start', '-n', 'app.wartable/.MainActivity');
let code = 1;
try {
  await until('the page', () => {
    const sock = /@(webview_devtools_remote_\d+)/.exec(adb('shell', 'cat', '/proc/net/unix'));
    if (!sock) return false;
    adb('forward', 'tcp:9333', 'localabstract:' + sock[1]);   // says nothing when the port was forwarded before
    return true;
  });
  const page = await until('the menu', async () => (await (await fetch('http://127.0.0.1:9333/json')).json()).find(p => p.url === SITE));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, no) => { ws.onopen = r; ws.onerror = no; });
  let n = 0;
  // the connection ends when the app or its page is stopped by Android
  let lost; const gone = new Promise((_, no) => { lost = no; }); gone.catch(() => { });
  ws.onclose = () => lost(new Error('the page was gone'));
  const run = code => Promise.race([gone, new Promise(r => { const id = ++n; const on = e => { const m = JSON.parse(e.data); if (m.id === id) { ws.removeEventListener('message', on); r(m.result); } }; ws.addEventListener('message', on); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true } })); })]);
  await until('the scripts', async () => (await run('document.readyState === "complete" && !!window.WTLEARN')).result.value);
  const r = (await run(`(${inPage})()`)).result.value;
  // signing in: the address that the browser sends back must reach the page
  await run('WTACC.finish = u => { window.cameBack = u; }; 0');
  adb('shell', 'am start -a android.intent.action.VIEW -d "wartable://auth/?code=abc"');
  await wait(3000);
  r.back = (await run('window.cameBack || ""')).result.value;
  r.shell = (await run('window.WT_SHELL && WT_SHELL.redirect')).result.value;
  r.screen = (await run('innerWidth + "x" + innerHeight + " " + navigator.userAgent')).result.value;
  // a link to another page of the site leaves the app, and the game stays where it was
  await run(`const a = document.createElement('a'); a.href = 'privacy.html'; a.target = '_blank'; document.body.append(a); a.click(); 0`);
  await wait(3000);
  r.stays = (await run('location.href')).result.value === SITE;
  // Android makes the screen again when the system's letters change: the battle must still be there
  await run('window.sameTable = 1; 0');
  adb('shell', 'settings', 'put', 'secure', 'font_weight_adjustment', '300');
  await wait(4000);
  r.kept = (await run('window.sameTable === 1 && !!ENGINE.G && document.visibilityState')).result.value;
  r.remade = / relaunch.*app\.wartable/.test(adb('logcat', '-d'));
  // and drawn: a picture of one even colour is only a few KB
  const drawn = () => execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }).length;
  r.drawn = [];
  for (let i = 0; i < 10 && !(r.drawn.at(-1) > 50000); i++) { r.drawn.push(drawn()); await wait(2000); }
  r.frames = (await run('new Promise(r => { let n = 0; const f = () => { n++; requestAnimationFrame(f); }; f(); setTimeout(() => r(n), 2000); })')).result.value;
  // the phone's own Back button goes one screen back in the game
  await run('showScreen("scrMenu"); showScreen("scrHow"); 0');
  await wait(1000); adb('shell', 'input', 'keyevent', '4'); await wait(2000);
  r.backButton = (await run('!document.getElementById("scrMenu").hidden && document.visibilityState === "visible"')).result.value;
  console.log(JSON.stringify(r));
  const good = r.backButton && r.drawn.at(-1) > 50000 && r.kept === 'visible' && r.remade && r.stays && r.fonts && r.libs && r.battle && r.model > 1000 && r.back === 'wartable://auth/?code=abc' && r.shell === 'wartable://auth';
  console.log(good ? 'OK' : 'FAILED'); code = good ? 0 : 1;
  ws.close();
} catch (e) { console.log('FAILED: ' + e.message); }
fs.writeFileSync('app/out/android.png', execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 1 << 26 }));
if (code) console.log(adb('logcat', '-d').split('\n').filter(l => !/AppsFilter|ziparchive/.test(l) && /wartable|AndroidRuntime|chromium|lowmemorykiller|lmkd|DEBUG|libc |webview|am_kill|has died/i.test(l)).slice(-150).join('\n'));
process.exit(code);
