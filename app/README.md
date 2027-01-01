# The Windows and Android apps

Both apps are a thin shell around the same game as the website. There is no second copy of the game's code to maintain.

- **Everything comes along.** `tools/prepare.mjs` collects the game, the libraries from jsDelivr and the fonts in `app/out/bundle`, so the app plays without internet. It finds library addresses by itself, as long as they are written in full in `index.html` or `js/`.
- **It updates itself.** At the start the app compares its files with `main` on GitHub, downloads only what changed, checks every file, and switches over at once. So a change on `main` needs no new app. The player can skip it, and without internet the app plays what it has. Code: `windows/updater.js` and the same in Java, `Store.java`.
- **It keeps the website's address.** The page thinks it is on the website, so online play and saved battles work the same. Saved battles of the browser and of the app are separate.
- **Signing in** happens in the player's own browser: the page calls `WT_SHELL.open(url)`, and the address `wartable://auth…` that comes back goes to `WTACC.finish(url)`.

| Folder | What |
|---|---|
| `shell/` | the opening screen, shared |
| `windows/` | Electron; the version number of both apps is in its `package.json` |
| `android/` | one Activity with a WebView, built with Gradle |
| `test/` | the updater against a pretend GitHub, and the check on an emulator |

## A new app is only needed when something in `app/` changes
1. Raise `version` in `windows/package.json` (and run `npm install` there) and merge.
2. On GitHub: Actions, Apps, Run workflow. It builds and tries both apps, then puts them on the Releases page.

The Android app must always be signed with the same key, or phones refuse the update. The key is the repository secret `ANDROID_KEYSTORE` (a PKCS12 file in base64, alias and password `wartable`). It is not in this repository; the project owner has the original.

## Try it locally
```
node app/tools/prepare.mjs        # needs the files committed
cd app/windows && npm ci && npm start
node --test app/test/updater.test.js
```
