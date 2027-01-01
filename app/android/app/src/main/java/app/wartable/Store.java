package app.wartable;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/* Which version of the game the app plays, and how it gets the newest one. The same as app/windows/updater.js, which explains it. */
public class Store {
  /** Opens a file that came with the app. */
  public interface Bundle { InputStream open(String path) throws IOException; }

  static final String REPO = "markusnieuwenhuijsen-cmd/mesbg-v2";
  static final Pattern OURS = Pattern.compile("^(index\\.html$|css/|js/|img/|models/).*");   // the same rule is in prepare.mjs and updater.js
  static final Pattern SHA = Pattern.compile("[0-9a-f]{40}");

  private final Bundle bundle;
  private final File home, blobs;
  private final String api, raw;
  private final Map<String, String> own;
  private final Instant ownAt;
  private volatile Map<String, String> now;
  private Instant nowAt;
  private boolean stopped;
  private volatile boolean done;
  private volatile int total;
  private final AtomicInteger got = new AtomicInteger();

  public Store(Bundle bundle, File home, String api, String raw) throws Exception {
    this.bundle = bundle; this.home = home; this.api = api; this.raw = raw;
    blobs = new File(home, "blobs");
    Files.createDirectories(blobs.toPath());
    JSONObject list = new JSONObject(text(bundle.open("files.json")));
    own = map(list.getJSONObject("files")); ownAt = Instant.parse(list.getString("at"));
    now = own; nowAt = ownAt;
    try {
      JSONObject kept = new JSONObject(text(new FileInputStream(new File(home, "current.json"))));
      Map<String, String> files = map(kept.getJSONObject("files"));
      Instant at = Instant.parse(kept.getString("at"));
      boolean whole = at.isAfter(ownAt);
      for (Map.Entry<String, String> f : files.entrySet()) whole = whole && has(f.getKey(), f.getValue());
      if (whole) { now = files; nowAt = at; }
    } catch (Exception e) { /* nothing downloaded yet */ }
  }

  private static Map<String, String> map(JSONObject o) throws Exception {
    Map<String, String> m = new HashMap<>();
    for (Iterator<String> i = o.keys(); i.hasNext(); ) { String k = i.next(); m.put(k, o.getString(k)); }
    return m;
  }
  private boolean has(String path, String sha) { return sha.equals(own.get(path)) || new File(blobs, sha).exists(); }

  /** The file for a path of the game, or null when the game has no such file. */
  public InputStream open(String path) throws IOException {
    String sha = now.get(path);
    if (sha == null) return null;
    return sha.equals(own.get(path)) ? bundle.open("game/" + path) : new FileInputStream(new File(blobs, sha));
  }

  public String status() { return "{\"done\":" + done + ",\"got\":" + got.get() + ",\"total\":" + total + "}"; }

  /** Play the version that is here. Once this returns, the game's files no longer change under the page. */
  public synchronized void skip() { stopped = true; done = true; }
  private synchronized boolean stopped() { return stopped; }

  public void update() {
    try {
      JSONObject head = new JSONObject(text(get(api + "/repos/" + REPO + "/commits/main", 6000)));
      String commit = head.getString("sha");
      JSONObject c = head.getJSONObject("commit");
      Instant at = Instant.parse(c.getJSONObject("committer").getString("date"));
      if (!SHA.matcher(commit).matches() || !at.isAfter(nowAt)) return;
      JSONObject tree = new JSONObject(text(get(api + "/repos/" + REPO + "/git/trees/" + c.getJSONObject("tree").getString("sha") + "?recursive=1", 15000)));
      if (tree.optBoolean("truncated")) return;
      JSONArray all = tree.getJSONArray("tree");
      Map<String, String> files = new HashMap<>();
      for (int i = 0; i < all.length(); i++) {
        JSONObject f = all.getJSONObject(i);
        if ("blob".equals(f.getString("type")) && OURS.matcher(f.getString("path")).matches() && SHA.matcher(f.getString("sha")).matches()) files.put(f.getString("path"), f.getString("sha"));
      }
      if (!files.containsKey("index.html")) return;

      List<Callable<Void>> todo = new ArrayList<>();
      for (Map.Entry<String, String> f : files.entrySet()) if (!has(f.getKey(), f.getValue())) todo.add(() -> { fetch(commit, f.getKey(), f.getValue()); return null; });
      total = todo.size();
      ExecutorService four = Executors.newFixedThreadPool(4);
      try { for (Future<Void> f : four.invokeAll(todo)) f.get(); } finally { four.shutdownNow(); }

      synchronized (this) {
        if (stopped) return;
        JSONObject next = new JSONObject();
        next.put("at", at.toString()); next.put("files", new JSONObject(files));
        write(new File(home, "current.json"), next.toString().getBytes(StandardCharsets.UTF_8));
        now = files; nowAt = at;
      }
      Set<String> keep = new HashSet<>(files.values());
      File[] old = blobs.listFiles();
      if (old != null) for (File b : old) if (!keep.contains(b.getName())) b.delete();
    } catch (Exception e) {
      System.out.println("War Table, no update: " + e);
    } finally { done = true; }
  }

  private void fetch(String commit, String path, String sha) throws Exception {
    if (stopped()) throw new IOException("stopped");
    StringBuilder url = new StringBuilder(raw + "/" + REPO + "/" + commit);
    for (String part : path.split("/")) url.append('/').append(java.net.URLEncoder.encode(part, "UTF-8").replace("+", "%20"));
    byte[] data = bytes(get(url.toString(), 30000));
    MessageDigest d = MessageDigest.getInstance("SHA-1");
    d.update(("blob " + data.length + "\0").getBytes(StandardCharsets.UTF_8));
    StringBuilder hex = new StringBuilder();
    for (byte b : d.digest(data)) hex.append(String.format("%02x", b));
    if (!hex.toString().equals(sha)) throw new IOException("damaged: " + path);
    write(new File(blobs, sha), data);
    got.incrementAndGet();
  }

  private InputStream get(String url, int ms) throws IOException {
    HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
    c.setConnectTimeout(ms); c.setReadTimeout(ms); c.setUseCaches(false);
    c.setRequestProperty("User-Agent", "WarTable");
    if (c.getResponseCode() != 200) throw new IOException(c.getResponseCode() + " for " + url);
    return c.getInputStream();
  }
  // never leaves half a file under its real name; two paths with the same content may be written at the same time
  private static void write(File to, byte[] data) throws IOException {
    File part = File.createTempFile("part", null, to.getParentFile());
    try (FileOutputStream o = new FileOutputStream(part)) { o.write(data); }
    Files.move(part.toPath(), to.toPath(), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
  }
  static byte[] bytes(InputStream in) throws IOException {
    try (InputStream i = in) {
      ByteArrayOutputStream o = new ByteArrayOutputStream();
      byte[] b = new byte[65536];
      for (int n; (n = i.read(b)) > 0; ) o.write(b, 0, n);
      return o.toByteArray();
    }
  }
  static String text(InputStream in) throws IOException { return new String(bytes(in), StandardCharsets.UTF_8); }
}
