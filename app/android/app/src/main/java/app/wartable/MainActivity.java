package app.wartable;

import android.app.Activity;
import android.content.Intent;
import android.content.MutableContextWrapper;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONObject;

/* War Table for Android: one full-screen page with the same game as the website.
   The page keeps the website's address, so online play, invite links and saved battles work as they do there, but the
   files come from the phone. Addresses that the app does not carry go to the internet as usual. */
public class MainActivity extends Activity {
  static final String HOST = "markusnieuwenhuijsen-cmd.github.io", ROOT = "/mesbg-v2/", SITE = "https://" + HOST + ROOT;
  /* Signing in happens in the player's own browser (Google refuses a window inside an app). The page asks for it through
     WT_SHELL.open, and the browser comes back with a wartable://auth address, which goes to the page. */
  static final String BACK = "wartable://auth";
  static final String SHELL = "<script>window.WT_SHELL={redirect:'" + BACK + "',open:u=>{location.href=u}}</script>";

  private static Store store;      // lives as long as the app: the screen can be made again while a battle is on
  private static JSONObject vendor;
  private WebView web;
  private boolean ready;
  private String back;
  private long lastBack;

  @Override protected void onCreate(Bundle saved) {
    super.onCreate(saved);
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (store == null) try {
      vendor = new JSONObject(Store.text(getAssets().open("vendor.json")));
      android.content.res.AssetManager own = getApplicationContext().getAssets();
      store = new Store(own::open, new File(getFilesDir(), "game"), "https://api.github.com", "https://raw.githubusercontent.com");
      new Thread(store::update).start();
    } catch (Exception e) { throw new IllegalStateException("The game's files are missing", e); }
    /* Android makes the screen again when, for example, the system's colours or letters change, and just after installing.
       The page then moves to the new screen as it is: a battle goes on, also one that is played online. */
    Object[] kept = (Object[]) getLastNonConfigurationInstance();
    if (kept != null) { web = (WebView) kept[0]; ready = (boolean) kept[1]; back = (String) kept[2]; ((MutableContextWrapper) web.getContext()).setBaseContext(this); show(); }
    else openPage();
    signedIn(getIntent());
  }

  private void openPage() {
    ready = false;
    web = new WebView(new MutableContextWrapper(this));
    web.setBackgroundColor(0xFF141517);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setTextZoom(100);
    show();
    web.loadUrl(SITE + "__start");
  }
  /** Puts the page on this screen and lets it talk to this screen. */
  private void show() {
    setContentView(web);
    web.setWebChromeClient(new WebChromeClient());   // shows the page's own questions (prompt)
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return answer(r.getUrl()); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        // only the game itself opens here; another page, of our own site too (privacy.html), opens in the browser
        if (HOST.equals(r.getUrl().getHost()) && ROOT.equals(r.getUrl().getPath())) return false;
        if ("https".equals(r.getUrl().getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { say("No browser found"); }
        return true;
      }
      @Override public void onPageFinished(WebView v, String url) { ready = url.split("[?#]")[0].equals(SITE); tellPage(); }
      // Android may stop the page when memory is short. The battle is saved: Continue brings it back.
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { v.destroy(); if (v == web) openPage(); return true; }
    });
  }
  @Override public Object onRetainNonConfigurationInstance() { ((ViewGroup) web.getParent()).removeView(web); return new Object[] { web, ready, back }; }

  /** The app's own answer to a request of the page, or null to let it go to the internet. */
  private WebResourceResponse answer(Uri uri) {
    try {
      JSONObject own = vendor.optJSONObject(uri.toString());
      if (own != null) return give(getAssets().open(own.getString("file")), own.getString("type"));
      String path = uri.getPath();
      if (!HOST.equals(uri.getHost()) || path == null || !path.startsWith(ROOT)) return null;
      path = path.substring(ROOT.length());
      if (path.isEmpty()) path = "index.html";
      switch (path) {
        case "__start": return give(getAssets().open("start.html"), "text/html");
        case "__status": return give(stream(store.status()), "application/json");
        case "__skip": store.skip(); return give(stream("ok"), "text/plain");
      }
      InputStream file = store.open(path);
      if (file == null) return null;
      if (path.equals("index.html")) return give(stream(Store.text(file).replaceFirst("<head>", "<head>" + SHELL)), "text/html");
      return give(file, type(path));
    } catch (Exception e) {
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), stream(""));
    }
  }
  private static InputStream stream(String s) { return new ByteArrayInputStream(s.getBytes(StandardCharsets.UTF_8)); }
  private static WebResourceResponse give(InputStream data, String type) {
    Map<String, String> h = new HashMap<>();
    h.put("Access-Control-Allow-Origin", "*"); h.put("Cache-Control", "no-store");
    boolean text = type.startsWith("text/") || type.equals("application/json");
    return new WebResourceResponse(type, text ? "utf-8" : null, 200, "OK", h, data);
  }
  private static String type(String path) {
    switch (path.substring(path.lastIndexOf('.') + 1)) {
      case "html": return "text/html";
      case "js": return "text/javascript";
      case "css": return "text/css";
      case "png": return "image/png";
      case "jpg": return "image/jpeg";
      case "webp": return "image/webp";
      case "svg": return "image/svg+xml";
      case "json": return "application/json";
      case "glb": return "model/gltf-binary";
      default: return "application/octet-stream";
    }
  }

  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); signedIn(i); }
  private void signedIn(Intent i) {
    String url = i == null ? null : i.getDataString();
    if (url != null && url.startsWith(BACK)) { back = url; i.setData(null); tellPage(); }
  }
  private void tellPage() {
    if (back == null || !ready) return;
    web.evaluateJavascript("window.WTACC && WTACC.finish(" + JSONObject.quote(back) + "); 0", null);
    back = null;
  }

  @Override public void onWindowFocusChanged(boolean has) {
    super.onWindowFocusChanged(has);
    if (has) getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
  }
  /** One screen back in the game; on the main menu the second press leaves. */
  @Override public void onBackPressed() {
    if (!ready) { leave(); return; }
    web.evaluateJavascript("!!(window.WTBACK && WTBACK.press())", went -> { if (!"true".equals(went)) leave(); });
  }
  private void leave() {
    if (SystemClock.elapsedRealtime() - lastBack < 2500) { moveTaskToBack(true); return; }
    lastBack = SystemClock.elapsedRealtime(); say("Press back again to leave");
  }
  private void say(String s) { Toast.makeText(this, s, Toast.LENGTH_SHORT).show(); }
  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { if (!isChangingConfigurations()) web.destroy(); super.onDestroy(); }
}
