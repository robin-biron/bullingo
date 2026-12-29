package fr.tablee.app;

import java.io.File;
import java.io.IOException;
import java.nio.file.*;
import java.util.*;

/** Mises à jour à distance : seules les vraies, complètes et plus récentes sont installées. */
public class UpdaterTest {
  static void vrai(boolean ok, String quoi) { System.out.println((ok ? "  ok   " : "  RATÉ ") + quoi); if (!ok) System.exit(1); }

  static Updater.Net net(final Map<String, String> m) {
    return new Updater.Net() { @Override public String get(String u) throws IOException { String r = m.get(u.substring(u.lastIndexOf('/') + 1)); if (r == null) throw new IOException("absent"); return r; } };
  }

  static Map<String, String> paquet(String json) {
    Map<String, String> m = new HashMap<>();
    m.put("v.json", json.replaceAll("(?s).*\"v\": (\\d+).*", "$1"));
    for (String k : new String[]{"s", "z"}) m.put(k + ".json", json.replaceAll("(?s).*(\"" + k + "\"): (\"[^\"]*\").*", "$2"));
    return m;
  }

  static File neuf() throws IOException { return Files.createTempDirectory("maj").toFile(); }

  public static void main(String[] a) throws Exception {
    String cle = new String(Files.readAllBytes(Paths.get(a[1])));
    Map<String, String> bon = paquet(new String(Files.readAllBytes(Paths.get(a[0]))));
    int v = Integer.parseInt(bon.get("v.json"));
    File d = neuf();
    vrai(Updater.fetch(net(bon), "x", v - 1, 0, cle, d) == v && new File(d, "v" + v + "/index.html").length() > 50000, "mise à jour signée installée");
    vrai(Updater.fetch(net(bon), "x", v, 0, cle, neuf()) == 0, "même version : rien à faire");
    vrai(Updater.fetch(net(bon), "x", v + 5, 0, cle, neuf()) == 0, "version plus ancienne refusée");
    vrai(Updater.fetch(net(bon), "x", v - 1, v, cle, neuf()) == 0, "version qui avait échoué : pas réinstallée");
    Map<String, String> x = new HashMap<>(bon); String z = x.get("z.json"); x.put("z.json", z.substring(0, 900) + (z.charAt(900) == 'A' ? 'B' : 'A') + z.substring(901));
    d = neuf(); vrai(Updater.fetch(net(x), "x", v - 1, 0, cle, d) == 0 && d.list().length == 0, "paquet modifié refusé");
    x = new HashMap<>(bon); x.put("v.json", "" + (v + 1)); vrai(Updater.fetch(net(x), "x", v - 1, 0, cle, neuf()) == 0, "numéro falsifié refusé");
    x = new HashMap<>(bon); x.remove("z.json"); d = neuf();
    try { vrai(Updater.fetch(net(x), "x", v - 1, 0, cle, d) == 0, "x"); } catch (IOException e) { vrai(d.list().length == 0, "téléchargement interrompu : rien d'installé"); }
  }
}
