package fr.tablee.app;

import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.speech.*;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.*;
import java.io.*;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Coquille Android de Tablée : l'application web est dans assets/, ce fichier lui donne voix, micro, stockage et réseau. */
public class MainActivity extends Activity {
  private WebView web;
  private TextToSpeech tts;
  private volatile boolean ttsReady;
  private SpeechRecognizer rec;
  private String micLang;
  private final ExecutorService net = Executors.newFixedThreadPool(2);

  private String google;
  private void retour(Intent i) {
    if (i == null || i.getData() == null || !"bullingo".equals(i.getData().getScheme())) return;
    String s = i.getStringExtra("s"), j = i.getStringExtra("j");
    if (s == null || !s.matches("[a-z0-9]{10,40}") || (j != null && !j.matches("[A-Za-z0-9._-]{0,6000}"))) return;
    synchronized (this) { google = s + "|" + (j == null ? "" : j); }
    js("window.__google&&__google()");
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); retour(i); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
      @Override public void onInit(int s) { ttsReady = s == TextToSpeech.SUCCESS; }
    });
    web = new WebView(this);
    web.setBackgroundColor(Color.parseColor("#ffc02e"));
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setTextZoom(100);
    s.setAllowFileAccess(true);
    s.setAllowFileAccessFromFileURLs(false);
    s.setAllowUniversalAccessFromFileURLs(false);
    s.setAllowContentAccess(false);
    s.setGeolocationEnabled(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    s.setMediaPlaybackRequiresUserGesture(false);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        String u = r.getUrl().toString();
        return !u.startsWith("file:///android_asset/") && !u.startsWith("file://" + root() + "/");
      }
    });
    web.addJavascriptInterface(new Bridge(), "Android");
    setContentView(web);
    open();
    if (b == null) retour(getIntent());
  }

  /* --- mises à jour à distance : voir Updater.java --- */
  private volatile int shown;
  private int base;
  private volatile boolean ready;
  private SharedPreferences sp() { return getSharedPreferences("tablee", MODE_PRIVATE); }
  private SharedPreferences maj() { return getSharedPreferences("maj", MODE_PRIVATE); }
  private String root() { return new File(getFilesDir(), "maj").getAbsolutePath(); }
  private int installed() {
    if (base == 0) try { base = getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { base = 1; }
    return base;
  }

  /** Ouvre la version téléchargée si elle est plus récente et saine, sinon celle de l'APK. */
  private void open() {
    int v = maj().getInt("v", 0);
    if (v != 0 && maj().getInt("essai", 0) == v) { // la dernière ouverture n'a jamais abouti : on l'écarte
      maj().edit().putInt("mauvaise", v).putInt("v", 0).putInt("essai", 0).commit();
      v = 0;
    }
    final File dir = new File(root(), "v" + v);
    ready = false;
    if (v > installed() && new File(dir, "complet").exists()) {
      if (maj().getInt("copie", 0) != v) { // copie de la progression avant toute nouvelle version
        SharedPreferences.Editor e = sp().edit();
        e.putString("profiles_avant", sp().getString("profiles", null)).commit();
        maj().edit().putInt("copie", v).commit();
      }
      maj().edit().putInt("essai", v).commit();
      shown = v;
      web.loadUrl("file://" + dir.getAbsolutePath() + "/index.html");
      final int me = v;
      web.postDelayed(new Runnable() { @Override public void run() { if (web != null && shown == me && !ready) open(); } }, 12000);
    } else {
      shown = installed();
      web.loadUrl("file:///android_asset/index.html");
    }
  }

  private void copyAsset(String name, File to) throws IOException {
    InputStream in = getAssets().open(name);
    to.getParentFile().mkdirs();
    FileOutputStream o = new FileOutputStream(to);
    byte[] b = new byte[16384]; int n;
    while ((n = in.read(b)) > 0) o.write(b, 0, n);
    o.close(); in.close();
  }

  private void check(String url) {
    try {
      String h = String.valueOf(Uri.parse(url).getHost());
      if (!url.startsWith("https://") || !(h.endsWith(".firebaseio.com") || h.endsWith(".firebasedatabase.app"))) return;
      File r = new File(root());
      r.mkdirs();
      int got = maj().getInt("v", 0);
      if (!new File(new File(r, "v" + got), "complet").exists()) got = 0; // réglage restauré sur un nouveau téléphone, sans les fichiers
      int cur = Math.max(shown, Math.max(installed(), got));
      int v = Updater.fetch(Updater.HTTP, url, cur, maj().getInt("mauvaise", 0), read(getAssets().open("cle.txt")), r);
      if (v == 0) return;
      File d = new File(r, "v" + v);
      copyAsset("config.js", new File(d, "config.js"));
      copyAsset("fonts.css", new File(d, "fonts.css"));
      for (String f : getAssets().list("fonts")) copyAsset("fonts/" + f, new File(d, "fonts/" + f));
      maj().edit().putInt("v", v).commit();
      File[] l = r.listFiles();
      if (l != null) for (File x : l) if (!x.getName().equals("v" + v) && !x.getName().equals("v" + shown)) Updater.wipe(x);
      js("window.__maj&&__maj(" + v + ")");
    } catch (Exception e) { /* pas de réseau : on réessaiera à la prochaine ouverture */ }
  }

  private final Map<String, Voice> voices = new HashMap<String, Voice>();
  /** Meilleure voix installée pour la langue : même pays d'abord, puis la meilleure qualité. */
  private Voice best(Locale l) {
    String k = l.toLanguageTag();
    if (voices.containsKey(k)) return voices.get(k);
    Voice b = null; int top = -1;
    try {
      for (Voice v : tts.getVoices()) {
        if (!v.getLocale().getISO3Language().equals(l.getISO3Language()) || v.isNetworkConnectionRequired()) continue;
        if (v.getFeatures() != null && v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
        int n = v.getQuality() + (l.getCountry().equals(v.getLocale().getCountry()) ? 1000 : 0);
        try { if (l.getISO3Country().equals(v.getLocale().getISO3Country())) n += 1000; } catch (Exception e) { }
        if (n > top) { top = n; b = v; }
      }
    } catch (Exception e) { return null; }
    voices.put(k, b);
    return b;
  }

  private void js(final String code) {
    runOnUiThread(new Runnable() { @Override public void run() { if (web != null) web.evaluateJavascript(code, null); } });
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("window.__back?window.__back():0", new ValueCallback<String>() {
      @Override public void onReceiveValue(String v) { if (!"1".equals(v)) finish(); }
    });
  }

  @Override protected void onPause() {
    super.onPause();
    js("window.__pause&&__pause()");
    if (ttsReady) tts.stop();
    if (rec != null) rec.cancel();
  }

  @Override protected void onResume() {
    super.onResume();
    if (shown != 0 && ready && maj().getInt("v", 0) > shown) open(); // nouvelle version prête : on l'ouvre au retour dans l'application
    else js("window.__resume&&__resume()");
  }

  @Override protected void onDestroy() {
    if (rec != null) rec.destroy();
    if (tts != null) tts.shutdown();
    net.shutdown();
    if (web != null) { web.destroy(); web = null; }
    super.onDestroy();
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) startMic(); else js("window.__mic&&__mic('error',9)");
  }

  private void startMic() {
    if (rec != null) rec.destroy();
    rec = SpeechRecognizer.createSpeechRecognizer(this);
    rec.setRecognitionListener(new RecognitionListener() {
      @Override public void onReadyForSpeech(Bundle x) { js("window.__mic&&__mic('start')"); }
      @Override public void onResults(Bundle x) {
        ArrayList<String> l = x.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (l == null || l.isEmpty()) js("window.__mic&&__mic('error',7)");
        else {
          float[] c = x.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
          float n = c != null && c.length > 0 && c[0] > 0 && c[0] <= 1 ? c[0] : 0;
          js("window.__mic&&__mic('result'," + new JSONArray(l) + "," + n + ")");
        }
      }
      @Override public void onError(int e) { js("window.__mic&&__mic('error'," + e + ")"); }
      @Override public void onBeginningOfSpeech() {}
      @Override public void onRmsChanged(float v) {}
      @Override public void onBufferReceived(byte[] b) {}
      @Override public void onEndOfSpeech() {}
      @Override public void onPartialResults(Bundle b) {}
      @Override public void onEvent(int t, Bundle b) {}
    });
    Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, micLang);
    i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, micLang);
    i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 4);
    i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
    rec.startListening(i);
  }

  private static String read(InputStream in) throws IOException {
    if (in == null) return "null";
    ByteArrayOutputStream o = new ByteArrayOutputStream();
    byte[] b = new byte[8192]; int n;
    while ((n = in.read(b)) > 0) { o.write(b, 0, n); if (o.size() > 8000000) throw new IOException("trop gros"); }
    in.close();
    return o.toString("UTF-8");
  }

  private class Bridge {
    /** Appelé par la page quand elle s'est affichée correctement. */
    @JavascriptInterface public void ok() { ready = true; maj().edit().putInt("essai", 0).commit(); }
    @JavascriptInterface public void update(final String url) { net.execute(new Runnable() { @Override public void run() { check(url); } }); }
    @JavascriptInterface public String load(String k) { return sp().getString(k, null); }
    /** commit() : l'écriture est terminée quand la réponse suivante s'affiche. */
    @JavascriptInterface public void save(String k, String v) { sp().edit().putString(k, v).commit(); }

    /** Chiffre ou déchiffre un profil : voir Vault.java. null si la clé ou le contenu ne convient pas. */
    @JavascriptInterface public String seal(String text, String key, String lie) { try { return Vault.seal(text, key, lie); } catch (Exception e) { return null; } }
    @JavascriptInterface public String open(String e, String key, String lie) { try { return Vault.open(e, key, lie); } catch (Exception x) { return null; } }

    @JavascriptInterface public boolean canSpeak(String lang) {
      try { return ttsReady && tts.isLanguageAvailable(Locale.forLanguageTag(lang)) >= TextToSpeech.LANG_AVAILABLE; } catch (Exception e) { return false; }
    }
    @JavascriptInterface public void speak(String text, String lang, float rate) {
      if (!ttsReady) return;
      Locale l = Locale.forLanguageTag(lang);
      Voice v = best(l);
      if (v == null || tts.setVoice(v) != TextToSpeech.SUCCESS) tts.setLanguage(l);
      tts.setSpeechRate(rate);
      tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "t");
    }
    @JavascriptInterface public boolean canListen() { return SpeechRecognizer.isRecognitionAvailable(MainActivity.this); }
    @JavascriptInterface public void listen(final String lang) {
      runOnUiThread(new Runnable() { @Override public void run() {
        micLang = lang;
        if (ttsReady) tts.stop();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) startMic();
        else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 1);
      }});
    }
    @JavascriptInterface public void share(final String text) {
      runOnUiThread(new Runnable() { @Override public void run() {
        Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
        startActivity(Intent.createChooser(i, null));
      }});
    }
    /** Connexion Google : la page de connexion s'ouvre dans le navigateur du téléphone, jamais ici. */
    @JavascriptInterface public void google(final String url) {
      if ("@SITE@".isEmpty() || !url.startsWith("@SITE@/?app=")) return;
      runOnUiThread(new Runnable() { @Override public void run() {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception e) { js("window.toast&&toast('Aucun navigateur trouvé')"); }
      }});
    }
    /** Réponse de Google, remise une seule fois : "état|jeton", ou null. */
    @JavascriptInterface public String googleRetour() { synchronized (MainActivity.this) { String g = google; google = null; return g; } }
    /** Mot de passe d'un joueur : uniquement le service de comptes de Firebase, en HTTPS. */
    @JavascriptInterface public void post(final int id, final String url, final String body) {
      net.execute(new Runnable() { @Override public void run() {
        int st = 0; String out = "null"; HttpURLConnection c = null;
        try {
          String h = String.valueOf(Uri.parse(url).getHost());
          if (!url.startsWith("https://") || !(h.equals("identitytoolkit.googleapis.com") || h.equals("securetoken.googleapis.com"))) throw new IOException("hôte");
          c = (HttpURLConnection) new URL(url).openConnection();
          c.setConnectTimeout(10000); c.setReadTimeout(15000); c.setUseCaches(false); c.setInstanceFollowRedirects(false);
          c.setRequestMethod("POST"); c.setDoOutput(true);
          c.setRequestProperty("Content-Type", "application/json; charset=utf-8"); c.setRequestProperty("X-Firebase-Locale", "fr");
          OutputStream o = c.getOutputStream(); o.write(body.getBytes("UTF-8")); o.close();
          st = c.getResponseCode();
          out = read(st < 400 ? c.getInputStream() : c.getErrorStream());
        } catch (Exception e) { st = 0; } finally { if (c != null) c.disconnect(); }
        js("window.__http&&__http(" + id + "," + st + "," + JSONObject.quote(out) + ")");
      }});
    }
    /** Réseau : uniquement la base familiale Firebase, en HTTPS. */
    @JavascriptInterface public void http(final int id, final String method, final String url, final String body) {
      net.execute(new Runnable() { @Override public void run() {
        int st = 0; String out = "null"; HttpURLConnection c = null;
        try {
          String h = String.valueOf(Uri.parse(url).getHost());
          if (!url.startsWith("https://") || !(h.endsWith(".firebaseio.com") || h.endsWith(".firebasedatabase.app"))) throw new IOException("hôte");
          c = (HttpURLConnection) new URL(url).openConnection();
          c.setConnectTimeout(10000); c.setReadTimeout(15000); c.setUseCaches(false);
          c.setRequestMethod("PUT".equals(method) ? "PUT" : "GET");
          if ("PUT".equals(method)) {
            c.setDoOutput(true);
            c.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            OutputStream o = c.getOutputStream(); o.write(body.getBytes("UTF-8")); o.close();
          }
          st = c.getResponseCode();
          out = read(st < 400 ? c.getInputStream() : c.getErrorStream());
        } catch (Exception e) { st = 0; } finally { if (c != null) c.disconnect(); }
        js("window.__http&&__http(" + id + "," + st + "," + JSONObject.quote(out) + ")");
      }});
    }
  }
}
