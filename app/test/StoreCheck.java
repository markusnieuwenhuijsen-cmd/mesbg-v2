import app.wartable.Store;
import java.io.*;
import java.nio.file.*;
import org.json.JSONObject;

/* For updater.test.js: lets Store.java look for an update once and prints what it then holds. */
public class StoreCheck {
  public static void main(String[] a) throws Exception {
    Store s = new Store(p -> Files.newInputStream(Paths.get(a[0], p)), new File(a[1]), a[2], a[2]);
    s.update();
    JSONObject o = new JSONObject();
    for (String p : new String[] { "index.html", "js/a.js", "js/new file.js", "models/x.glb", "tests/t.js" }) {
      InputStream f = s.open(p);
      o.put(p, f == null ? JSONObject.NULL : new String(f.readAllBytes(), "UTF-8"));
    }
    System.out.println(o);
  }
}
