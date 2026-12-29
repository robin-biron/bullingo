package fr.tablee.app;

import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.security.spec.X509EncodedKeySpec;
import java.util.Base64;
import java.util.zip.GZIPInputStream;

/**
 * Mises à jour à distance. La base contient v (numéro), z (paquet compressé, base64) et s (signature de "v|z").
 * Un paquet mal signé, plus ancien ou incomplet est ignoré. Aucune dépendance à Android : testable sur ordinateur.
 */
class Updater {
  interface Net { String get(String url) throws IOException; }

  static final Net HTTP = new Net() {
    @Override public String get(String url) throws IOException {
      HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
      try {
        c.setConnectTimeout(10000); c.setReadTimeout(30000); c.setUseCaches(false);
        if (c.getResponseCode() != 200) throw new IOException("HTTP " + c.getResponseCode());
        InputStream in = c.getInputStream(); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
        while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 8000000) throw new IOException("trop gros"); }
        return o.toString("UTF-8");
      } finally { c.disconnect(); }
    }
  };

  private static String text(String json) {
    String t = json.trim();
    if (t.length() < 2 || t.charAt(0) != '"') return "";
    return t.substring(1, t.length() - 1).replace("\\", "");
  }

  static boolean signed(String cle, int v, String z, String s) {
    try {
      PublicKey k = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.getDecoder().decode(cle.trim())));
      Signature g = Signature.getInstance("SHA256withRSA");
      g.initVerify(k); g.update((v + "|" + z).getBytes(StandardCharsets.UTF_8));
      return g.verify(Base64.getDecoder().decode(s));
    } catch (Exception e) { return false; }
  }

  /** Télécharge une version plus récente que cur et différente de bad. Renvoie son numéro, ou 0 s'il n'y a rien à faire. */
  static int fetch(Net net, String base, int cur, int bad, String cle, File root) throws IOException {
    int v;
    try { v = Integer.parseInt(net.get(base + "/v.json").trim()); } catch (NumberFormatException e) { return 0; }
    if (v <= cur || v == bad) return 0;
    File dir = new File(root, "v" + v);
    if (new File(dir, "complet").exists()) return v;
    String z = text(net.get(base + "/z.json")), s = text(net.get(base + "/s.json"));
    if (z.isEmpty() || !signed(cle, v, z, s)) return 0;
    File tmp = new File(root, "tmp" + v);
    wipe(tmp); wipe(dir);
    if (!tmp.mkdirs()) throw new IOException("dossier");
    unpack(Base64.getDecoder().decode(z), tmp);
    if (!new File(tmp, "index.html").exists()) { wipe(tmp); return 0; }
    new FileOutputStream(new File(tmp, "complet")).close();
    if (!tmp.renameTo(dir)) throw new IOException("installation");
    return v;
  }

  /** Paquet : pour chaque fichier, une ligne "nom TAB taille" puis son contenu. */
  static void unpack(byte[] gz, File dir) throws IOException {
    DataInputStream in = new DataInputStream(new GZIPInputStream(new ByteArrayInputStream(gz)));
    while (true) {
      ByteArrayOutputStream h = new ByteArrayOutputStream(); int c;
      while ((c = in.read()) >= 0 && c != '\n') h.write(c);
      if (c < 0) return;
      String[] p = h.toString("UTF-8").split("\t");
      if (!p[0].matches("[A-Za-z0-9_-]+\\.(html|js|css)") || p[0].equals("config.js")) throw new IOException("nom");
      byte[] b = new byte[Integer.parseInt(p[1])]; in.readFully(b);
      FileOutputStream o = new FileOutputStream(new File(dir, p[0])); o.write(b); o.close();
    }
  }

  static void wipe(File f) { File[] l = f.listFiles(); if (l != null) for (File x : l) wipe(x); f.delete(); }
}
