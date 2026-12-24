// Online join: when PeerJS cannot set up the line to the host, the guest must get a message
// and not wait on "Looking for game" for ever. PeerJS reports such a failure only as an
// error on the connection (no close), so the fake below does the same.
const { test, expect, openApp } = require('./helpers');

const FAKE_PEER = mode => {
  window.Peer = class {
    constructor() { this.h = {}; setTimeout(() => this.emit('open'), 0); }
    on(e, f) { (this.h[e] = this.h[e] || []).push(f); }
    emit(e, ...a) { (this.h[e] || []).forEach(f => f(...a)); }
    connect() {
      const c = {
        open: false, h: {},
        on(e, f) { (this.h[e] = this.h[e] || []).push(f); },
        emit(e, ...a) { (this.h[e] || []).forEach(f => f(...a)); },
        send() { }, close() { }
      };
      if (window.__FAKE_MODE === 'negotiation') setTimeout(() => c.emit('error', { type: 'negotiation-failed' }), 10);
      return c;
    }
    destroy() { }
    reconnect() { }
  };
  window.__FAKE_MODE = mode;
};

async function joinWith(page, mode) {
  await page.addInitScript(FAKE_PEER, mode);
  await openApp(page);
  await page.evaluate(() => window.showScreen('scrOnline'));
  await page.locator('#onCode').fill('ABCDE');
  await page.locator('#onJoin').click();
}

test('online: a guest whose line cannot be set up is told so, not left waiting', async ({ page }) => {
  await joinWith(page, 'negotiation');
  await expect(page.locator('#onBody')).toContainText('Could not set up a connection', { timeout: 5000 });
  await expect(page.locator('#onBody')).not.toContainText('Looking for game');
});

test('online: a guest whose host never answers gets a message after a while', async ({ page }) => {
  test.setTimeout(90000);
  await joinWith(page, 'silent');
  await expect(page.locator('#onBody')).toContainText('Looking for game');
  await expect(page.locator('#onBody')).toContainText('Could not set up a connection', { timeout: 70000 });
});

// A stand-in for the public MQTT broker: every page of the test shares one BroadcastChannel.
const FAKE_MQTT = () => {
  const bc = new BroadcastChannel('wartable-fake-mqtt');
  window.mqtt = {
    connect() {
      const h = {}, subs = new Set();
      const client = {
        connected: false,
        on(e, f) { (h[e] = h[e] || []).push(f); },
        subscribe(t, o, cb) { subs.add(t); if (cb) cb(null); return client; },
        publish(t, p) { bc.postMessage({ t, p: new TextEncoder().encode(p) }); },
        end() { }
      };
      bc.addEventListener('message', e => { if (subs.has(e.data.t)) (h.message || []).forEach(f => f(e.data.t, e.data.p)); });
      setTimeout(() => { client.connected = true; (h.connect || []).forEach(f => f()); }, 0);
      return client;
    }
  };
};

test('online: when the direct line fails, the two screens meet through the relay', async ({ page, context }) => {
  test.setTimeout(90000);
  await page.addInitScript(FAKE_PEER, 'host');
  await page.addInitScript(FAKE_MQTT);
  await openApp(page);
  await page.evaluate(() => window.showScreen('scrOnline'));
  await page.locator('#onHost').click();
  const code = (await page.locator('.bigcode').innerText()).replace(/\s/g, '');

  const guest = await context.newPage();
  await guest.addInitScript(FAKE_PEER, 'negotiation');
  await guest.addInitScript(FAKE_MQTT);
  await openApp(guest);
  await guest.evaluate(() => window.showScreen('scrOnline'));
  await guest.locator('#onCode').fill(code);
  await guest.locator('#onJoin').click();

  await expect(guest.locator('#onBody')).toContainText('Connected · game ' + code, { timeout: 20000 });
  await expect(page.locator('#onBody')).toContainText('Connected · game ' + code, { timeout: 20000 });
});
