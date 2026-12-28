package fr.tablee.app;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import java.util.Base64;
import java.util.zip.*;
import javax.crypto.Cipher;
import javax.crypto.spec.*;

/**
 * Chiffrement des profils avant qu'ils quittent le téléphone : AES-256-GCM, clé familiale connue des seuls appareils de la famille.
 * Même format que la version ordinateur : "v1." + base64(iv 12 octets | gzip chiffré et scellé). Testable sans Android.
 */
class Coffre {
  private static final int MAX = 4000000;

  private static Cipher aes(int mode, String key, byte[] iv, String lie) throws Exception {
    byte[] k = Base64.getUrlDecoder().decode(key);
    if (k.length != 32) throw new IllegalArgumentException("clé");
    Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
    c.init(mode, new SecretKeySpec(k, "AES"), new GCMParameterSpec(128, iv));
    c.updateAAD(lie.getBytes(StandardCharsets.UTF_8));
    return c;
  }

  static String seal(String text, String key, String lie) throws Exception {
    ByteArrayOutputStream z = new ByteArrayOutputStream();
    GZIPOutputStream g = new GZIPOutputStream(z); g.write(text.getBytes(StandardCharsets.UTF_8)); g.close();
    byte[] iv = new byte[12]; new SecureRandom().nextBytes(iv);
    byte[] c = aes(Cipher.ENCRYPT_MODE, key, iv, lie).doFinal(z.toByteArray()), a = Arrays.copyOf(iv, 12 + c.length);
    System.arraycopy(c, 0, a, 12, c.length);
    return "v1." + Base64.getEncoder().encodeToString(a);
  }

  static String open(String e, String key, String lie) throws Exception {
    if (!e.startsWith("v1.") || e.length() > 200000) throw new IOException("format");
    byte[] a = Base64.getDecoder().decode(e.substring(3));
    byte[] z = aes(Cipher.DECRYPT_MODE, key, Arrays.copyOf(a, 12), lie).doFinal(a, 12, a.length - 12);
    InputStream in = new GZIPInputStream(new ByteArrayInputStream(z)); ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
    while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > MAX) throw new IOException("trop gros"); }
    return new String(o.toByteArray(), StandardCharsets.UTF_8);
  }
}
