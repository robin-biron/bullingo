// Voix natives et accent français, fabriquées pour Keskidi. Un paquet par thème, gardé sur l'appareil après la première écoute.
// Paquet : longueur de l'index sur 4 octets, index JSON {texte:[début,longueur]}, puis les sons à la suite.
window.Voix = (() => {
  const Q = {},
    P = {};
  let base = '',
    net = (s) => s,
    dire = () => {},
    a,
    tour = 0,
    db,
    prevenu = 0;
  const cle = (l, t) => l + '|' + t;
  const ouvre = () =>
    (db ||= new Promise((f, r) => {
      const q = indexedDB.open('bulli-voix', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('v');
      q.onsuccess = () => f(q.result);
      q.onerror = () => r(q.error);
    }));
  const lit = async (k) => {
    try {
      const d = await ouvre();
      return await new Promise((f) => {
        const q = d.transaction('v').objectStore('v').get(k);
        q.onsuccess = () => f(q.result);
        q.onerror = () => f();
      });
    } catch {}
  };
  const garde = async (k, v) => {
    try {
      (await ouvre()).transaction('v', 'readwrite').objectStore('v').put(v, k);
    } catch {}
  };
  // Paquets : <thème>-n (natif), -l (natif lent), -f (accent français).
  const cherche = async (u) => {
    let x = await fetch(u);
    if (!x.ok) x = await fetch(u, { cache: 'reload' });
    if (!x.ok) throw 0;
    const b = await x.arrayBuffer();
    if (b.byteLength < 100) throw 0;
    return b;
  };
  function paquet(n) {
    return (P[n] ||= (async () => {
      let b = await lit(n + '@2');
      if (!b) {
        b = await cherche(base + '/' + n + '.bin');
        garde(n + '@2', b);
      }
      const k = new DataView(b).getUint32(0),
        i = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, k)));
      return { b, i, o: 4 + k };
    })().catch((e) => {
      delete P[n];
      throw e;
    }));
  }
  const nom = (u, fr, lent) => u + (fr ? '-f' : lent ? '-l' : '-n');
  return {
    ok: true,
    init(C, url, raw, toast) {
      base = window.voixAppareil ? '' : url;
      if (window.voixAppareil) this.ok = false;
      net = raw;
      dire = toast;
      for (const c of C)
        c.units.forEach((u, n) => {
          for (const t of [...u.w.map((w) => w.a), ...u.s.map((s) => s.a[0])]) Q[cle(c.l, raw(t))] ??= c.id + '-' + n;
        });
    },
    prepare(id, u) {
      if (base) for (const k of ['-n', '-l', '-f']) paquet(id + '-' + u + k).catch(() => {});
    },
    stop() {
      tour++;
      a?.pause();
    },
    async dit(t, l, fr, lent) {
      const n = ++tour,
        u = Q[cle(l, t)];
      a?.pause();
      if (!u || !base) return false;
      try {
        const p = await paquet(nom(u, fr, lent)),
          x = p.i[t];
        if (!x) return false;
        if (n !== tour) return true;
        if (a?.src) URL.revokeObjectURL(a.src);
        a = new Audio(URL.createObjectURL(new Blob([new Uint8Array(p.b, p.o + x[0], x[1])], { type: 'audio/ogg' })));
        a.preservesPitch = true;
        a.playbackRate = lent && fr ? 0.8 : 1;
        await a.play();
        return true;
      } catch (e) {
        if (e?.name === 'NotAllowedError' || e?.name === 'AbortError') return true;
        if (Date.now() - prevenu > 60000) {
          prevenu = Date.now();
          dire('Pas d’Internet : voix de l’appareil en attendant');
        }
        return false;
      }
    },
  };
})();
