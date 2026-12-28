{
  const $ = (s) => document.querySelector(s),
    app = $('#app'),
    LV = ['A1', 'A2', 'B1', 'B2', 'C1'],
    NL = 8,
    NB = 30;
  const PAL = ['#c2264b', '#1f5fae', '#0c7f86', '#b5531b', '#7a2f8f', '#2f7a3d'];
  const LA = { en: 'Anglais', sv: 'Suédois', it: 'Italien', tr: 'Turc', th: 'Thaï', de: 'Allemand' },
    TAG = { en: 'en-GB', sv: 'sv-SE', it: 'it-IT', tr: 'tr-TR', th: 'th-TH', de: 'de-DE' };
  const LVT = { A1: 'Je débute', A2: 'Je connais les bases', B1: 'Je me débrouille', B2: 'Je parle bien', C1: 'Je parle très bien' };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt() + ';');
  const AN = window.Android,
    PC_ = !AN && (location.protocol === 'file:' || !!window.FAMILLE),
    clone = (x) => JSON.parse(JSON.stringify(x));
  const store = {
    get(k) {
      try {
        return JSON.parse(AN ? AN.load(k) : localStorage.getItem('tablee.' + k));
      } catch {
        return null;
      }
    },
    set(k, v) {
      try {
        AN ? AN.save(k, JSON.stringify(v)) : localStorage.setItem('tablee.' + k, JSON.stringify(v));
      } catch {}
    },
  };
  const shuf = (a) => {
    a = [...a];
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const day = (d = 0) => {
    const t = new Date();
    t.setDate(t.getDate() + d);
    return [t.getFullYear(), t.getMonth() + 1, t.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  };
  const week = () => day(-((new Date().getDay() + 6) % 7)),
    pl = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

  /* --- cours : 5 niveaux. Un thème garde toujours son rang, donc la progression : les nouveaux s'ajoutent à la fin. Le test s'ouvre après NB thèmes. --- */
  const CAN = {
    A2: {
      en: ['t’organiser en voyage', 'raconter ce que tu as fait hier', 'prendre rendez-vous et donner un conseil', 'parler de tes projets'],
      it: [
        't’organiser en voyage',
        'raconter ce que tu as fait hier',
        'commander et parler de ce que tu aimes manger',
        'parler de tes projets',
      ],
    },
    B1: {
      en: ['parler de ton parcours', 'parler de tes habitudes et donner un conseil', 'rapporter une information et réagir'],
      it: ['raconter tes souvenirs', 'donner un conseil avec tact', 'donner ton opinion'],
    },
    B2: {
      en: [
        'défendre un avis avec des arguments',
        'échanger au travail',
        'parler de regrets et d’hypothèses',
        'utiliser des tournures naturelles',
      ],
      sv: [
        'défendre un avis avec des arguments',
        'échanger au travail',
        'parler de regrets et d’hypothèses',
        'utiliser les verbes à particule',
      ],
      it: ['échanger au travail', 'parler de regrets et d’hypothèses', 'argumenter et nuancer'],
    },
    C1: { en: ['nuancer et insister avec élégance', 'débattre d’un sujet de société', 'placer des expressions idiomatiques'] },
  };
  const C = [];
  {
    const cols = ['en', 'sv', 'it', 'tr', 'th', 'de'];
    const parse = (txt, l, solo) => {
      const out = [];
      if (!txt) return out;
      let u;
      for (const ln of (txt || '').trim().split('\n')) {
        if (ln[0] === '#') {
          const [t, can] = ln.slice(2).split(' | ');
          u = { t, can, w: null, s: [] };
          out.push(u);
          continue;
        }
        const f = (p) => {
          const c = p.split('=');
          return { a: c[solo ? 1 : 1 + cols.indexOf(l)], b: c[0] };
        };
        if (!u.w)
          u.w = ln.split(';').map((p) => {
            const x = f(p),
              m = x.b.match(/^([^\p{L}]+)(?=\p{L})/u);
            if (m) {
              x.e = m[1].trim();
              x.b = x.b.slice(m[1].length);
            }
            return x;
          });
        else {
          const x = f(ln);
          u.s.push({ a: [x.a], b: [x.b] });
        }
      }
      return out;
    };
    const pose = (k, X, src) => {
      const L = X[k].trim().split('\n');
      return parse(src, 'en')
        .slice(0, L.length)
        .map((u, i) => {
          const [w, ...s] = L[i].split('|'),
            W = w.split(';');
          return { ...u, w: u.w.map((x, j) => ({ ...x, a: W[j] })), s: u.s.map((x, j) => ({ a: [s[j]], b: x.b })) };
        });
    };
    for (const l of cols)
      for (const lv of LV) {
        const id = l + '-' + lv.toLowerCase(),
          o = window.COURS.find((c) => c.id === id),
          can = CAN[lv]?.[l] || CAN[lv]?.[l === 'tr' ? 'it' : 'en'] || [];
        const first = (o?.units || []).map((u, i) => ({
          t: u.t,
          tip: u.tip,
          can: can[i] || 'parler de ce sujet',
          w: u.w.map((x) => {
            const [a, b, e] = x.split('=');
            return { a, b, e };
          }),
          s: u.s.map((x) => {
            const [a, b] = x.split('=');
            return { a: a.split('|'), b: b.split('|') };
          }),
        }));
        const extra = l === 'sv' ? parse(window.T[lv.toLowerCase() + 'sv'], l, true).filter((u) => u.w) : [];
        C.push({
          id,
          l,
          lang: TAG[l],
          name: LA[l],
          from: lv,
          color: PAL[cols.indexOf(l)],
          units: [
            ...[
              ...first,
              ...extra,
              ...(l === 'th'
                ? pose(lv.toLowerCase(), window.TH, window.T[lv.toLowerCase()])
                : l === 'de'
                  ? pose(lv.toLowerCase(), window.DE, window.T[lv.toLowerCase()])
                  : parse(window.T[lv.toLowerCase()], l)),
            ].slice(0, NB),
            ...(l === 'de'
              ? window.DE['p' + lv.toLowerCase()]
                ? pose('p' + lv.toLowerCase(), window.DE, window.P[lv.toLowerCase()])
                : []
              : parse(window.P[lv.toLowerCase()], l)),
          ],
        });
      }
  }
  {
    const u = C.find((c) => c.id === 'de-a1').units[0];
    u.tip =
      'En allemand, tous les noms prennent une majuscule. Apprends-les avec leur article : der (masculin), die (féminin), das (neutre). Le verbe se met en deuxième position.';
  }
  {
    const u = C.find((c) => c.id === 'th-a1').units[0];
    u.tip =
      'En thaï, un homme termine ses phrases polies par « khrapˊ », une femme par « khaˆ ». Les leçons disent « tchanˇ » pour « je » ; un homme dit plutôt « phomˇ ». Sous chaque mot, la prononciation : ˋ ton bas, ˆ descendant, ˊ haut, ˇ montant, rien = ton moyen. Un trait au-dessus d’une voyelle veut dire qu’elle est longue.';
  }
  window.BLOCS = C;
  const course = (id) => C.find((c) => c.id === id) || C[0],
    lg = (id) => String(id).slice(0, 2),
    blocks = (l) => C.filter((c) => c.l === l);
  const KIND = [
    ['Lire', 'lire'],
    ['Écouter', 'ecouter'],
    ['Parler', 'parler'],
    ['Écrire', 'ecrire'],
    ['Lire, étape 2', 'lire'],
    ['Écouter, étape 2', 'ecouter'],
    ['Parler, étape 2', 'parler'],
    ['Écrire, étape 2', 'ecrire'],
  ];
  const SKT = { lire: 'Lire', ecouter: 'Écouter', parler: 'Parler', ecrire: 'Écrire' },
    SKD = {
      lire: 'comprendre des phrases écrites',
      ecouter: 'comprendre à l’oral',
      parler: 'dire les phrases à voix haute',
      ecrire: 'écrire sans modèle',
      tout: 'tout ce que tu as vu dans le thème',
    };

  /* --- progression --- */
  const idx = (b) => blocks(lg(b)).findIndex((c) => c.id === b),
    stIdx = (p, l) => Math.max(0, idx(p.start?.[l] || ''));
  const dn = (b, u, p = me()) => p?.done?.[b]?.[u] || 0;
  const opened = (b, p = me()) => {
    const i = idx(b);
    return i <= stIdx(p, lg(b)) || !!p.pass?.[blocks(lg(b))[i - 1].id];
  };
  const early = (b) => idx(b) < stIdx(me(), lg(b));
  const uOpen = (b, u) => opened(b) && (u === 0 || early(b) || !!me().pass?.[b] || dn(b, u - 1) >= NL);
  const full = (b) => course(b).units.filter((_, u) => dn(b, u) >= NL).length >= NB,
    tot = (b) => course(b).units.length * NL;
  const count = (b, p = me()) => course(b).units.reduce((s, _, u) => s + Math.min(NL, dn(b, u, p)), 0);
  const cur = (l, p = me()) => [...blocks(l)].reverse().find((c) => opened(c.id, p)).id;
  const pos = (b) => {
    const u = course(b).units.findIndex((_, u) => dn(b, u) < NL);
    return u < 0 ? null : [u, dn(b, u)];
  };
  const cran = (l) => me()?.cran?.[l] ?? 40;
  /* pièces : gagnées (g) et dépensées (s), au total et par jour. Le classement compte g moins s. */
  const coins = (p) => Math.max(0, (p.g || 0) - (p.s || 0)),
    net = (p, f) =>
      Math.max(
        0,
        Object.entries(p.log || {}).reduce((t, [d, [g, s]]) => (f(d) ? t + g - s : t), 0),
      );
  const RK = {
    jour: ['Jour', (p) => net(p, (d) => d === day())],
    semaine: ['Semaine', (p) => net(p, (d) => d >= week())],
    mois: ['Mois', (p) => net(p, (d) => d.slice(0, 7) === day().slice(0, 7))],
    tout: ['Toujours', coins],
  };
  function pay(g, s) {
    const p = me(),
      d = day(),
      x = p.log?.[d] || [0, 0];
    p.g = (p.g || 0) + g;
    p.s = (p.s || 0) + s;
    p.log = { ...p.log, [d]: [x[0] + g, x[1] + s] };
    const ks = Object.keys(p.log).sort();
    while (ks.length > 70) delete p.log[ks.shift()];
  }
  const EN = 5,
    PRIX = 20,
    energy = (p = me()) => (p.en?.d === day() ? p.en.n : EN),
    setEn = (n) => {
      me().en = { d: day(), n: Math.max(0, Math.min(EN, n)) };
    };
  const streak = (p) => (p.last >= day(-1) ? p.streak || 0 : 0);
  function touch() {
    const p = me();
    if (p.last !== day()) {
      p.streak = p.last === day(-1) ? (p.streak || 0) + 1 : 1;
      p.last = day();
    }
  }

  /* --- profils : reprise des anciennes versions, nettoyage de ce qui vient de la base --- */
  const IDOK = /^p[a-z0-9]{4,39}$/,
    num = (v) => (Number.isFinite(+v) ? +v : 0);
  function up(p) {
    if (p.del || p.v >= 3) return p;
    let q = { ...p };
    if (!q.langs) {
      const d = {},
        st = {},
        ls = [];
      for (const b of q.tracks || []) {
        const l = lg(b);
        if (!ls.includes(l)) ls.push(l);
        if (!st[l] || idx(b) < idx(st[l])) st[l] = b;
        const n = q.done?.[b] || 0;
        d[b] = {};
        for (let u = 0; u < 4; u++) {
          const k = Math.max(0, Math.min(4, n - u * 4));
          if (k) d[b][u] = k;
        }
      }
      q = { ...q, langs: ls, start: st, done: d };
    }
    const d = {};
    for (const b in q.done || {}) {
      d[b] = {};
      for (const u in q.done[b]) {
        const n = num(q.done[b][u]);
        d[b][u] = Math.min(NL, n >= 4 ? NL : n * 2);
      }
    }
    const k = q.last || q.wk;
    return { ...q, v: 3, done: d, g: num(q.xp), s: 0, log: q.wk && k ? { [k]: [num(q.wxp), 0] } : {} };
  }
  /* leçon en cours, partagée entre appareils : {t: heure, by: appareil, L: leçon ou null si terminée}. La plus récente gagne. */
  const KS = ['pic', 'match', 'read', 'hear', 'gap', 'tr', 'listen', 'type', 'dict', 'speak', 'say'];
  const okL = (l) => {
    try {
      return (
        l?.ver === 3 &&
        Array.isArray(l.q) &&
        l.q.length < 60 &&
        C.some((c) => c.id === l.c) &&
        Number.isInteger(l.i) &&
        !!l.q[l.i] &&
        !/[<>]/.test(JSON.stringify(l)) &&
        l.q.every(
          (x) =>
            KS.includes(x.k) &&
            (x.ref ? !!C.find((c) => c.id === x.ref[0])?.units[x.ref[1]]?.s[x.ref[2]] : x.k === 'pic' ? !!x.w : Array.isArray(x.l)),
        )
      );
    } catch {
      return false;
    }
  };
  const okM = (c) =>
    c && typeof c.mail === 'string' && /^[^\s@<>"]{1,64}@[^\s@<>"]{3,120}$/.test(c.mail) && /^\w{10,64}$/.test(c.uid)
      ? { mail: c.mail, uid: c.uid, t: Math.min(num(c.t), 4e12), ...(c.g ? { g: 1 } : {}) }
      : undefined;
  const okC = (c) =>
    c && typeof c === 'object'
      ? {
          t: Math.min(num(c.t), 4e12),
          by: String(c.by || '')
            .slice(0, 12)
            .replace(/[^\w]/g, ''),
          L: okL(c.L) ? c.L : null,
        }
      : undefined;
  const clean = (p) => {
    if (p.del) return { del: 1, rev: Math.min(num(p.rev), 4e12) };
    for (const k of ['g', 's', 'streak', 'col', 'rev']) p[k] = num(p[k]);
    p.name = String(p.name).slice(0, 24);
    p.langs = [...new Set(Array.isArray(p.langs) ? p.langs : [])].filter((l) => typeof l === 'string' && Object.hasOwn(LA, l));
    p.rev = Math.min(p.rev, 4e12);
    if (!p.langs.length) p.langs = ['en'];
    if (!/^\d{4}-\d\d-\d\d$/.test(p.last || '')) delete p.last;
    const d = {},
      s = {},
      g = {},
      c = {},
      lo = {};
    for (const { id, units } of C) {
      if (p.done?.[id]) {
        d[id] = {};
        units.forEach((_, u) => {
          const n = num(p.done[id][u]);
          if (n > 0) d[id][u] = Math.min(NL, n);
        });
      }
      if (p.pass?.[id]) g[id] = 1;
    }
    for (const l in LA) {
      if (C.some((x) => x.id === p.start?.[l])) s[l] = p.start[l];
      if (p.cran && l in p.cran) c[l] = Math.max(0, Math.min(100, num(p.cran[l])));
    }
    for (const k in p.log || {}) if (/^\d{4}-\d\d-\d\d$/.test(k) && Array.isArray(p.log[k])) lo[k] = [num(p.log[k][0]), num(p.log[k][1])];
    p.miss = (Array.isArray(p.miss) ? p.miss : [])
      .slice(-80)
      .filter((m) => typeof m === 'string' && /^[a-z]{2}-[abc][12]:\d+:\d+$/.test(m));
    if (p.en) p.en = { d: String(p.en.d), n: num(p.en.n) };
    if (p.cours) p.cours = okC(p.cours);
    p.col = Math.abs(p.col | 0) % 6;
    if (p.start && typeof p.start !== 'object') p.start = {};
    const { v, name, langs, col, rev, streak, last, miss, en, cours } = p;
    return {
      v,
      name,
      langs,
      col,
      rev,
      streak,
      last,
      miss,
      en,
      cours,
      compte: okM(p.compte),
      g: Math.min(p.g, 1e9),
      s: Math.min(p.s, 1e9),
      done: d,
      pass: g,
      start: s,
      cran: c,
      log: lo,
    };
  };
  let P = store.get('profiles') || {};
  for (const k in P) P[k] = clean(up(P[k]));
  const CFG = (window.CFG = JSON.parse('@CFG@')),
    SITE = CFG.site || '',
    BASE_ = CFG.base ? CFG.base + '/familles/' : '',
    CONTACT = CFG.contact || 'la personne qui t’a invité',
    WEB = !!window.WEB,
    lienWeb = (s) => {
      const m = /(?:^|#)([a-z0-9]{20,60})\.([\w-]{43})$/.exec(s.trim());
      return m && BASE_ && [BASE_ + m[1], m[2]];
    };
  if (WEB) {
    const m = lienWeb(location.hash);
    if (m && !store.get('fam')) {
      store.set('fam', m[0]);
      store.set('cle', m[1]);
    }
    if (location.hash) history.replaceState(null, '', location.pathname);
    addEventListener('hashchange', () => {
      if (lienWeb(location.hash)) location.reload();
    });
  }
  const APPG = WEB && (/^\?app=(a[a-z0-9]{20,39})$/.exec(location.search) || [])[1];
  let FAM = store.get('fam') ?? window.FAMILLE ?? '',
    netS = FAM ? '…' : '';
  let S = { v: 'who', me: store.get('me') },
    L = null,
    E = null,
    db = null,
    noSound = false,
    noMic = false,
    tts = null,
    delAsk = false;
  const snd = Object.assign({ acc: 'nat', fx: true, mus: 1 }, store.get('sons'));
  Son.set({ fx: snd.fx, mus: snd.mus });
  Son.sur(
    (t) => toast(t),
    () => FAM.replace(/\/$/, ''),
  );
  const alive = () => Object.entries(P).filter(([, p]) => !p.del),
    me = () => (P[S.me]?.del ? undefined : P[S.me]);
  if (me()) S.v = 'path';
  function toast(t) {
    const e = $('#toast');
    e.textContent = t;
    e.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => (e.hidden = true), 3500);
  }

  /* --- sauvegarde : téléphone d'abord, puis base familiale --- */
  function merge(a, b) {
    const [n, o] = (a.rev || 0) >= (b.rev || 0) ? [a, b] : [b, a],
      x = clone(n);
    if (n.del) return x;
    x.done = x.done || {};
    for (const k in o.done || {}) {
      x.done[k] = x.done[k] || {};
      for (const u in o.done[k]) x.done[k][u] = Math.max(x.done[k][u] || 0, o.done[k][u]);
    }
    x.pass = { ...o.pass, ...x.pass };
    if ((o.compte?.t || 0) > (x.compte?.t || 0)) x.compte = o.compte;
    if ((o.cours?.t || 0) > (x.cours?.t || 0)) x.cours = o.cours;
    x.g = Math.max(x.g || 0, o.g || 0);
    x.s = Math.max(x.s || 0, o.s || 0);
    x.log = x.log || {};
    for (const d in o.log || {}) {
      const y = x.log[d] || [0, 0];
      x.log[d] = [Math.max(y[0], o.log[d][0]), Math.max(y[1], o.log[d][1])];
    }
    return x;
  }
  const DEV = store.get('dev') || Math.random().toString(36).slice(2, 10);
  store.set('dev', DEV);
  let curT = 0,
    lastK = '',
    soonT,
    auto1 = true;
  const stepK = () => [L.c, L.u, L.n, L.i, L.h, L.err, JSON.stringify(L.st)].join('|');
  function keep() {
    const k = stepK();
    if (k !== lastK) {
      lastK = k;
      curT = Math.max(Date.now(), curT + 1, (me().cours?.t || 0) + 1);
      me().cours = { t: curT, by: DEV, L: clone(L) };
      clearTimeout(soonT);
      soonT = setTimeout(flush, 600);
    }
    store.set('cours', { me: S.me, t: curT, L });
  }
  function flush() {
    if (!soonT) return;
    clearTimeout(soonT);
    soonT = 0;
    if (me()) save();
  }
  function drop() {
    clearTimeout(soonT);
    soonT = 0;
    lastK = '';
    curT = Math.max(Date.now(), curT + 1, (me().cours?.t || 0) + 1);
    me().cours = { t: curT, by: DEV, L: null };
    store.set('cours', { me: S.me, t: curT, L: null });
  }
  /* la leçon à reprendre : la plus récente entre cet appareil et le profil partagé */
  function pending() {
    const a = store.get('cours'),
      b = me()?.cours,
      x = a?.me === S.me ? { t: a.t || 1, L: a.L } : null,
      y = b && (!x || b.t > x.t) ? b : x;
    return y && okL(y.L) ? y : null;
  }
  function follow() {
    const c = me()?.cours;
    if (!c || c.by === DEV || c.t <= curT) return;
    if (S.v === 'lesson') {
      curT = c.t;
      if (c.L)
        try {
          L = clone(c.L);
          lastK = stepK();
          adapt();
          draw();
          auto();
          toast('On continue depuis ton autre appareil');
        } catch {
          L = null;
          S.v = 'path';
          draw();
        }
      else {
        L = null;
        lastK = '';
        S.v = 'path';
        S.c = null;
        store.set('cours', { me: S.me, t: curT, L: null });
        draw();
        toast('Leçon terminée sur ton autre appareil');
      }
    } else if (auto1 && S.v === 'path' && !S.sh && c.L && A.resume() === 1) toast('On reprend là où tu en étais');
  }
  const okP = (q) =>
    q && typeof q === 'object' && (q.del || (typeof q.name === 'string' && (Array.isArray(q.langs) || Array.isArray(q.tracks))));
  const famUrl = (s) => FAM.replace(/\/$/, '') + '/profils' + s + '.json';
  /* chiffrement de bout en bout : AES-256-GCM, clé familiale présente dans l'application, jamais dans la base.
   Format : v1.base64(iv 12 octets + gzip chiffré + sceau). Le nom du profil est scellé avec : impossible d'échanger deux profils. */
  let KEY = store.get('cle') ?? ((store.get('fam') ?? window.FAMILLE) === window.FAMILLE ? window.CLE : '') ?? '',
    bad_ = false;
  const AAD = (id) => 'bullingo|' + id,
    E8 = new TextEncoder(),
    u8 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
    b64 = (a) => {
      let s = '';
      for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192));
      return btoa(s);
    };
  const wk = () =>
      crypto.subtle.importKey('raw', u8(KEY.replace(/-/g, '+').replace(/_/g, '/') + '='), 'AES-GCM', false, ['encrypt', 'decrypt']),
    pipe = async (a, t) => new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(t)).arrayBuffer());
  const hasKey = () => /^[\w-]{43}$/.test(KEY) && !!(AN ? AN.seal : window.crypto?.subtle);
  async function seal(id, o) {
    const t = JSON.stringify(o);
    if (AN) {
      const x = AN.seal(t, KEY, AAD(id));
      if (!x) throw 0;
      return x;
    }
    const iv = crypto.getRandomValues(new Uint8Array(12)),
      c = new Uint8Array(
        await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv, additionalData: E8.encode(AAD(id)) },
          await wk(),
          await pipe(E8.encode(t), new CompressionStream('gzip')),
        ),
      ),
      a = new Uint8Array(12 + c.length);
    a.set(iv);
    a.set(c, 12);
    return 'v1.' + b64(a);
  }
  async function unseal(id, e) {
    try {
      if (typeof e !== 'string' || e.slice(0, 3) !== 'v1.' || e.length > 200000) return null;
      if (AN) {
        const x = AN.open(e, KEY, AAD(id));
        return x ? JSON.parse(x) : null;
      }
      const a = u8(e.slice(3));
      return JSON.parse(
        new TextDecoder().decode(
          await pipe(
            await crypto.subtle.decrypt(
              { name: 'AES-GCM', iv: a.subarray(0, 12), additionalData: E8.encode(AAD(id)) },
              await wk(),
              a.subarray(12),
            ),
            new DecompressionStream('gzip'),
          ),
        ),
      );
    } catch {
      return null;
    }
  }
  /* lit ce que contient la base ; les anciens profils non chiffrés sont repris puis réécrits chiffrés */
  let file = Promise.resolve();
  const lire = (m, part) =>
    (file = file
      .then(async () => {
        if (!hasKey()) {
          netS = 'cle';
          return;
        }
        const o = {},
          old = [];
        let ko = 0;
        for (const id in m || {}) {
          const d = m[id];
          if (!IDOK.test(id) || !d) continue;
          let q = null;
          if (d.e) q = await unseal(id, d.e);
          else if (typeof d.j === 'string')
            try {
              q = JSON.parse(d.j);
              old.push(id);
            } catch {}
          if (q) o[id] = q;
          else ko++;
        }
        bad_ = ko > 0 && !Object.keys(o).length;
        if (bad_) {
          netS = 'cle';
          return;
        }
        netS = 'ok';
        receive(o, part, m);
        for (const id of old) if (P[id]) push(id);
      })
      .catch(() => {}));
  const httpQ = {};
  let httpN = 0;
  window.__http = (id, st, body) => {
    const f = httpQ[id];
    delete httpQ[id];
    f && f({ ok: st >= 200 && st < 300, json: async () => JSON.parse(body) });
  };
  const req = (u, o = {}) =>
    AN?.http
      ? new Promise((f) => {
          const id = ++httpN;
          httpQ[id] = f;
          AN.http(id, o.method || 'GET', u, o.body || '');
        })
      : fetch(u, o);
  const CPT = CFG.cleApi || '',
    cptUrl = (a) => 'https://identitytoolkit.googleapis.com/v1/accounts:' + a + '?key=' + CPT,
    protege = () => !!FAM && !L;
  async function cpt(a, o) {
    let x, d;
    try {
      x = await (AN?.post
        ? new Promise((f) => {
            const id = ++httpN;
            httpQ[id] = f;
            AN.post(id, cptUrl(a), JSON.stringify(o));
          })
        : fetch(cptUrl(a), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'fr' },
            body: JSON.stringify(o),
          }));
      d = await x.json();
    } catch {
      return { e: 'NET' };
    }
    return x.ok && d ? d : { e: String(d?.error?.message || 'NET').split(/[ :]/)[0] };
  }
  const ERR = {
      NET: 'Pas d’Internet pour le moment. Réessaie dans un instant.',
      WEAK_PASSWORD: 'Choisis un mot de passe d’au moins 6 caractères.',
      INVALID_EMAIL: 'Cette adresse email n’est pas valable.',
      TOO_MANY_ATTEMPTS_TRY_LATER: 'Trop d’essais. Attends quelques minutes.',
      INVALID_LOGIN_CREDENTIALS: 'Ce n’est pas le bon mot de passe.',
      INVALID_PASSWORD: 'Ce n’est pas le bon mot de passe.',
      EMAIL_NOT_FOUND: 'Ce compte n’existe plus.',
      G: 'Google n’a pas confirmé ton compte. Réessaie.',
    },
    dit = (e) => ERR[e] || 'Le service ne répond pas comme prévu. Réessaie plus tard.';
  const gOk = () => !!FAM && !!CPT && (WEB || !!AN?.google),
    alea = () => [...crypto.getRandomValues(new Uint8Array(24))].map((b) => (b % 36).toString(36)).join('');
  const err_ = (t) => {
    const y = $('#er');
    if (y) y.textContent = t;
    else toast(t);
    return 1;
  };
  /* Sur le site : fenêtre officielle Firebase (google.js). Sur Android : la même page dans le navigateur, puis retour avec le jeton Firebase, vérifié ici. */
  async function retourG(s, j) {
    const q = store.get('goo');
    if (!q || q.s !== s || Date.now() - q.t > 9e5) return;
    store.set('goo', null);
    if (!j) return err_('Connexion Google annulée.');
    err_('Vérification…');
    const x = await cpt('lookup', { idToken: j });
    return suiteG(q, x.e ? x : x.users?.[0] || { e: 'G' });
  }
  async function suiteG(q, x) {
    const c = x.e ? null : okM({ mail: String(x.email || '').toLowerCase(), uid: x.localId, t: Date.now(), g: 1 });
    if (!c) return err_(dit(x.e === 'NET' ? 'NET' : 'G'));
    const a = alive().find(([, p]) => p.compte?.uid === c.uid);
    if (q.m === 'mdp') {
      if (!P[q.id]?.compte) return;
      if (a?.[0] !== q.id) return err_('Ce compte Google n’est pas celui de ' + P[q.id].name + '.');
      Son.fx('bon');
      A.entrer(q.id);
      if (!L) draw();
      return;
    }
    if (q.m === 'compte') {
      if (S.me !== q.id || !me()) return;
      if (a && a[0] !== q.id) return err_('Ce compte Google protège déjà le profil de ' + a[1].name + '.');
      me().compte = c;
      save();
      S.v = 'path';
      Son.fx('bon');
      toast('Ton profil est protégé avec Google');
      draw();
      return;
    }
    if (a) {
      Son.fx('bon');
      A.entrer(a[0]);
      if (!L) draw();
      return;
    }
    if (netS !== 'ok') return err_('La famille n’est pas encore chargée. Réessaie dans un instant.');
    S.gg = c;
    A.new();
    toast('Compte Google reconnu. Crée ton profil');
    draw();
  }
  window.__google = () => {
    const v = AN?.googleRetour?.();
    if (v) {
      const i = v.indexOf('|');
      retourG(v.slice(0, i), v.slice(i + 1));
    }
  };
  const GO =
    '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-2.700-.4-4H24v7.500h12c-.2 2-1.600 4.900-4.500 6.900l6.900 5.400c4.200-3.900 6.600-9.500 6.600-15.800z"/><path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-6.900-5.400c-1.900 1.300-4.300 2.200-7.600 2.200-5.800 0-10.700-3.800-12.5-9.100l-7.100 5.500C8 41.100 15.400 46 24 46z"/><path fill="#FBBC05" d="M11.500 28.400c-.4-1.400-.7-2.900-.7-4.400s.3-3 .7-4.400l-7.100-5.500C2.900 17.100 2 20.400 2 24s.9 6.900 2.400 9.900z"/><path fill="#EA4335" d="M24 10.500c4.100 0 6.900 1.800 8.500 3.300l6.200-6.100C34.900 4.200 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.100 5.500c1.800-5.300 6.700-9.100 12.5-9.100z"/></svg>';
  const bG = (t) => (gOk() ? `<button class="b goo" data-a="google">${GO}<span>${t}</span></button>` : '');
  const masque = (m) => m.replace(/^(.)[^@]*/, '$1•••');
  const queue = {};
  async function push(id) {
    if (!db && !FAM) return;
    if (FAM && (!hasKey() || bad_)) {
      netS = 'cle';
      return;
    }
    if (queue[id]) {
      queue[id] = 2;
      return;
    }
    queue[id] = 1;
    try {
      if (FAM) {
        const x = await req(famUrl('/' + id) + '?print=silent', {
          method: 'PUT',
          body: JSON.stringify({ rev: P[id].rev || 1, e: await seal(id, P[id]) }),
        });
        if (!x.ok) throw 0;
        netS = 'ok';
      } else await db.doc('profiles/' + id).set(clone(P[id]));
    } catch {
      netS = netS && 'err';
    }
    const again = queue[id] === 2;
    delete queue[id];
    if (again) push(id);
  }
  function save(id = S.me) {
    P[id].rev = Math.max(Date.now(), (P[id].rev || 0) + 1);
    store.set('profiles', P);
    push(id);
  }
  const calm = () => !L && !S.sh && !['new', 'sav', 'end', 'edit', 'mdp', 'compte'].includes(S.v);
  function receive(all, part, vus = all) {
    const b4 = JSON.stringify(P);
    for (const id in all) {
      let q = all[id];
      if (!IDOK.test(id) || !okP(q)) continue;
      try {
        q = clean(up(clone(q)));
      } catch {
        continue;
      }
      const c = P[id];
      P[id] = c ? merge(c, q) : q;
      if (c && ((c.rev || 0) > (q.rev || 0) || (P[id].compte?.t || 0) > (q.compte?.t || 0))) push(id);
    }
    if (!part) for (const id in P) if (!vus?.[id]) push(id);
    store.set('profiles', P);
    if (!me() && !['new', 'sav', 'mdp'].includes(S.v)) {
      S.v = 'who';
      L = null;
    }
    if (calm() && JSON.stringify(P) !== b4) draw();
    follow();
    auto1 = false;
    const e = $('#net');
    if (e) e.textContent = netTxt();
  }
  async function pull() {
    if (!FAM) return;
    try {
      const x = await req(famUrl(''), { cache: 'no-store' });
      if (!x.ok) throw 0;
      await lire((await x.json()) || {});
    } catch {
      netS = 'err';
    }
    const e = $('#net');
    if (e) e.textContent = netTxt();
  }
  const netTxt = () =>
    !FAM
      ? db
        ? 'Connecté à la base familiale.'
        : 'Enregistré sur cet appareil uniquement.'
      : netS === 'cle'
        ? KEY
          ? 'Ce lien familial ne correspond pas à la base. Demande à ' + CONTACT + ' de te renvoyer le lien complet.'
          : 'Installe la nouvelle version de Bullingo que ' +
            CONTACT +
            ' t’a envoyée : elle contient la clé qui protège la famille. Tes leçons restent sur cet appareil et reviendront toutes seules.'
        : netS === 'ok'
          ? 'Connecté à la famille, échanges chiffrés de bout en bout.'
          : netS === 'err'
            ? 'Pas de connexion à la famille pour l’instant. Tout est gardé sur ce téléphone et partira au prochain essai.'
            : 'Connexion à la famille…';
  addEventListener('online', () => {
    pull();
    unlive();
    live();
  });
  /* direct : Firebase prévient dès qu'un autre appareil enregistre quelque chose */
  let es;
  function live() {
    if (!FAM || es || !window.EventSource || document.hidden) return;
    try {
      es = new EventSource(famUrl(''));
    } catch {
      return;
    }
    const h = (e) => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!m) return;
      const id = m.path.split('/')[1];
      if (!id) lire(m.data || {});
      else if (m.path === '/' + id && m.data?.e) lire({ [id]: m.data }, 1);
      else pull();
    };
    es.addEventListener('put', h);
    es.addEventListener('patch', h);
    es.onerror = () => {
      if (es?.readyState === 2) {
        es = null;
        setTimeout(live, 8000);
      }
    };
  }
  const unlive = () => {
    es?.close();
    es = null;
  };
  async function connect() {
    if (FAM) {
      maj();
      live();
      return pull();
    }
    const k = window.claude;
    if (!k?.use) return;
    k.use('tts')
      .then((t) => {
        tts = t;
      })
      .catch(() => {});
    try {
      db = await k.use('db');
    } catch {}
    if (!db) return;
    db.collection('profiles').onSnapshot(
      (s) => {
        if (s.metadata?.fromCache) return;
        const o = {};
        for (const d of s.docs) o[d.id] = d.data();
        receive(o);
      },
      () => toast('Connexion à la famille interrompue'),
    );
  }
  const pack = () => 'BULLINGO1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ id: S.me, p: me() }))));
  const unpack = (s) => {
    const m = s.match(/(?:TABLEE|BULLINGO)1:([A-Za-z0-9+/=\s]+)/);
    const d = JSON.parse(decodeURIComponent(escape(atob(m[1].replace(/\s/g, '')))));
    if (!okP(d.p) || !IDOK.test(d.id)) throw 0;
    return d;
  };

  /* --- voix, micro, musique --- */
  const nl = (s) => s.replace('_', '-').toLowerCase();
  const voice = (lang) => {
    try {
      const v = speechSynthesis.getVoices();
      const m = v.filter((x) => nl(x.lang).startsWith(lang.slice(0, 2)));
      return (
        m.find((x) => !x.localService && nl(x.lang) === nl(lang)) ||
        m.find((x) => !x.localService) ||
        m.find((x) => nl(x.lang) === nl(lang)) ||
        m[0]
      );
    } catch {}
  };
  try {
    speechSynthesis.getVoices();
  } catch {}
  const canHear = (l) => !noSound && !!(Voix.ok || (AN ? AN.canSpeak(l) : voice(l) || tts)),
    canFr = () => Voix.ok || !!(AN ? AN.canSpeak('fr-FR') : voice('fr-FR'));
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition,
    canSR = () => !noMic && !!(AN ? AN.canListen() : SR);
  let ditN = 0;
  async function say(text, lang, slow) {
    const moi = ++ditN;
    try {
      speechSynthesis.cancel();
    } catch {}
    if (await Voix.dit(raw(text), lang.slice(0, 2), snd.acc === 'fr', slow)) return;
    if (moi !== ditN) return;
    if (snd.acc === 'fr' && canFr()) {
      text = isTh(lang) ? pronFr(text) : Son.accent(text, lang);
      lang = 'fr-FR';
    } else text = raw(text);
    const rate = slow ? 0.55 : 0.95;
    if (AN) {
      AN.speak(text, lang, rate);
      return;
    }
    const v = voice(lang);
    if (v) {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = v;
      u.lang = v.lang;
      u.rate = rate;
      speechSynthesis.speak(u);
      return;
    }
    if (tts)
      try {
        await tts.speak(text, { language: lang, rate: slow ? 0.7 : 1 });
      } catch (e) {
        if (!['stopped', 'viewer_stopped', 'replaced', 'cancelled'].includes(e?.code)) toast('Lecture impossible pour le moment');
      }
    else toast('Aucune voix disponible pour cette langue sur cet appareil');
  }
  let awake = false;
  const mus = () => Son.music(awake && !document.hidden && S.v !== 'lesson');
  window.__pause = () => {
    Son.pause();
    flush();
    unlive();
  };
  window.__resume = () => {
    if (awake) {
      Son.unlock();
      mus();
    }
    auto1 = true;
    live();
    pull();
    maj();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? __pause() : __resume()));

  /* --- comparaison des réponses --- */
  function norm(s, lang = 'fr') {
    s = s.toLocaleLowerCase(lang.slice(0, 2)).replace(/[’‘`]/g, "'");
    if (lang.startsWith('en'))
      s = s
        .replace(/\bcan't\b/g, 'can not')
        .replace(/\bcannot\b/g, 'can not')
        .replace(/\bwon't\b/g, 'will not')
        .replace(/n't\b/g, ' not')
        .replace(/'re\b/g, ' are')
        .replace(/'ve\b/g, ' have')
        .replace(/'ll\b/g, ' will')
        .replace(/\bi'm\b/g, 'i am')
        .replace(/\blet's\b/g, 'let us')
        .replace(/\b(it|he|she|that|there|what|where)'s\b/g, '$1 is');
    return s
      .replace(/[^\p{L}\p{N}\p{M}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  const TH_ = /[\u0e00-\u0e7f]/,
    flat = (s) =>
      TH_.test(s)
        ? s.replace(/[\s\u200b]/g, '')
        : s.replace(/ß/g, 'ss').replace(/ı/g, 'i').replace(/œ/g, 'oe').normalize('NFD').replace(/\p{M}/gu, '');
  function dist(a, b) {
    let p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) {
      const q = [i];
      for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
      p = q;
    }
    return p[b.length];
  }
  function check(ans, list, lang) {
    const a = norm(ans, lang);
    if (!a) return 0;
    let r = 0;
    for (const x of list) {
      const n = norm(x, lang);
      if (a === n) return 2;
      const d = dist(flat(a), flat(n));
      if (d === 0 || (n.length > 9 && d === 1)) r = 1;
    }
    return r;
  }
  const heard = (h, t, lang) => {
    if (lang.startsWith('th')) {
      const a = flat(norm(h)),
        b = flat(norm(t));
      return 1 - dist(a, b) / Math.max(a.length, b.length, 1);
    }
    const a = flat(norm(h, lang)).split(' '),
      b = flat(norm(t, lang)).split(' ');
    return b.filter((w) => a.some((x) => x === w || (w.length > 4 && dist(x, w) <= 1))).length / b.length;
  };

  const cl = (t) => t.replace(/^[«"(]+|[.,!?;:»")]+$/g, '');
  const toks = (s, lang) =>
    s
      .split(/[\s\u200b]+/)
      .map(cl)
      .filter(Boolean)
      .map((t, i) =>
        i === 0 && !/^(I|Maria|York|Anna|Max|Rom[ae]?|Malmö|Lund|Türkçe|Fransızca)$/.test(t) && !/^(İstanbul|Ankara|Fransa|Roma)/.test(t)
          ? t[0].toLocaleLowerCase(lang.slice(0, 2)) + t.slice(1)
          : t,
      );

  /* thaï : les mots sont séparés par un caractère invisible (U+200B) ; on compare lettre à lettre, tons compris */
  const isTh = (l) => String(l).slice(0, 2) === 'th',
    raw = (s) => s.replace(/\u200b/g, ''),
    part = (s) => s.split(/([ \u200b]+)/),
    mots = (s) => s.split(/[ \u200b]+/);
  const pron = (s) =>
    mots(s)
      .map((w) => window.PRON[cl(w)] || '')
      .join(' ')
      .trim();
  const pronFr = (s) =>
    pron(s)
      .replace(/[ˋˆˊˇ]/g, '')
      .normalize('NFD')
      .replace(/\u0304/g, '')
      .normalize('NFC')
      .replace(/([kpt])h/g, '$1')
      .replace(/tj/g, 'tch')
      .replace(/ay\b/g, 'aille')
      .replace(/([aeiouéèê])([nm])\b/g, '$1$2$2e')
      .replace(/([aeiouéèê])t\b/g, '$1tte')
      .replace(/([aeiouéèê])p\b/g, '$1pe')
      .replace(/-/g, ' ');
  const tx = (s, l) => (isTh(l) ? `${esc(s)}<small class="pr">${esc(pron(s))}</small>` : esc(s));

  /* --- exercices (JSON pur : une leçon interrompue se recharge telle quelle) --- */
  const sen = (x) => course(x.ref[0]).units[x.ref[1]].s[x.ref[2]];
  function tiles(c, u, i, k, dir) {
    const s = c.units[u].s[i],
      lang = dir === 'f' ? 'fr' : c.lang,
      src = dir === 'f' ? 'b' : 'a',
      good = toks(s[src][0], lang),
      d = cran(c.l),
      pool = c.units[u].s
        .filter((_, j) => j !== i)
        .flatMap((x) => toks(x[src][0], lang))
        .filter((w) => !good.some((g) => flat(g.toLowerCase()) === flat(w.toLowerCase())));
    const bad = shuf([...new Set(pool)]).slice(0, d < 35 ? 2 : d > 70 ? 5 : 3);
    return { k, dir, ref: [c.id, u, i], bad, tiles: shuf([...good, ...bad]), pick: [] };
  }
  function gap(c, u, i) {
    const s = c.units[u].s[i],
      ts = mots(s.a[0]),
      c2 = (t) => t.replace(/[.,!?;:]/g, '');
    let g = ts.length > 1 ? 1 : 0;
    ts.forEach((t, j) => {
      if (j && c2(t).length > c2(ts[g]).length) g = j;
    });
    const w = c2(ts[g]);
    const o = [
      ...new Set([
        ...c.units[u].s.filter((_, j) => j !== i).flatMap((x) => mots(x.a[0]).slice(1).map(c2)),
        ...c.units[u].w.flatMap((x) => mots(x.a).slice(-1)),
      ]),
    ]
      .filter((x) => x.length > 2 && x.toLowerCase() !== w.toLowerCase())
      .sort((a, b) => Math.abs(a.length - w.length) - Math.abs(b.length - w.length))
      .slice(0, 7);
    return { k: 'gap', ref: [c.id, u, i], g, ans: w, opts: shuf([w, ...shuf(o).slice(0, 2)]) };
  }
  const choice = (k, c, u, i) => {
    const s = c.units[u].s;
    return {
      k,
      ref: [c.id, u, i],
      ans: s[i].b[0],
      opts: shuf([
        s[i].b[0],
        ...shuf(s.filter((_, j) => j !== i))
          .slice(0, 2)
          .map((x) => x.b[0]),
      ]),
    };
  };
  const word = (c, u, i) => {
    const W = c.units[u].w,
      x = W[i];
    return { k: 'pic', lang: c.lang, w: x, ans: x.b, opts: shuf([x, ...shuf(W.filter((y) => y.b !== x.b)).slice(0, 3)]) };
  };
  const pairs = (c, u) => {
    const w = shuf(c.units[u].w).slice(0, 5);
    return { k: 'match', lang: c.lang, l: shuf(w), r: shuf(w), ok: [], sel: null };
  };
  const mk = (k, c, u, i) => {
    if (c.l === 'th') k = { W: 'T', D: 'L' }[k] || k;
    return mk_(k, c, u, i);
  };
  const mk_ = (k, c, u, i) =>
    k === 'F'
      ? tiles(c, u, i, 'tr', 'f')
      : k === 'T'
        ? tiles(c, u, i, 'tr', 't')
        : k === 'L'
          ? tiles(c, u, i, 'listen', 't')
          : k === 'gap'
            ? gap(c, u, i)
            : k === 'read' || k === 'hear'
              ? choice(k, c, u, i)
              : k === 'W'
                ? { k: 'type', ref: [c.id, u, i], v: '' }
                : k === 'D'
                  ? { k: 'dict', ref: [c.id, u, i], v: '' }
                  : { k, ref: [c.id, u, i] };
  const PLANS = [
      'pic pic match read pic F read gap F T hear gap T',
      'read F read gap match F read F gap read F T',
      'hear L hear L match hear L D hear L D read',
      'T gap T F T gap T F T gap T match',
      'speak read speak say speak gap say speak say hear speak say',
      'W gap W T W W gap T W T W',
      'hear D L hear D L hear D L D match hear',
      'say speak say hear say speak say read say speak say',
      'W D W T W D W gap W D W T',
      'hear W say T gap D read W speak L W say T D',
    ].map((s) => s.split(' ')),
    PLAN = [0, 2, 4, 3, 1, 6, 7, 8].map((i) => PLANS[i]);
  const EASY = { W: 'T', D: 'L', say: 'speak' },
    HARD = { T: 'W', L: 'D', speak: 'say', F: 'read' };
  const missed = (l) =>
    shuf((me().miss || []).filter((m) => lg(m) === l))
      .map((m) => {
        const [b, u, i] = m.split(':');
        return [course(b), +u, +i];
      })
      .filter(([c, u, i]) => c.units[u]?.s[i]);
  function lesson(c, u, n) {
    const U = c.units[u],
      ord = shuf(U.s.map((_, i) => i)),
      wo = shuf(U.w.map((_, i) => i)),
      d = cran(c.l);
    let a = 0,
      b = 0;
    const q = PLAN[n].map((k) => {
      if (k === 'pic') return word(c, u, wo[b++ % wo.length]);
      if (k === 'match') return pairs(c, u);
      if (d < 35 && EASY[k]) k = EASY[k];
      if (d > 70 && HARD[k] && Math.random() < 0.45) k = HARD[k];
      return mk(k, c, u, ord[a++ % ord.length]);
    });
    if (n > 0 || u > 0) {
      const o = missed(c.l)
        .filter(([x, v]) => !(x === c && v === u))
        .slice(0, 2);
      while (o.length < 2 && u > 0) o.push([c, (Math.random() * u) | 0, (Math.random() * 6) | 0]);
      q.push(...o.map((m, j) => mk(['T', 'hear'][j], ...m)));
    }
    return q;
  }
  function review(c) {
    const ms = missed(c.l).slice(0, 12),
      all = [];
    for (const b of blocks(c.l))
      b.units.forEach((u, n) => {
        if (dn(b.id, n)) u.s.forEach((_, i) => all.push([b, n, i]));
      });
    if (!all.length) c.units[0].s.forEach((_, i) => all.push([c, 0, i]));
    return [...ms, ...shuf(all.filter((a) => !ms.some((m) => m[0] === a[0] && m[1] === a[1] && m[2] === a[2])))]
      .slice(0, 12)
      .map((m, n) => mk(['T', 'gap', 'hear', 'W', 'speak', 'L'][n % 6], ...m));
  }
  const exam = (c) =>
    shuf(c.units.flatMap((u, n) => (n < NB || dn(c.id, n) ? u.s.map((_, i) => [n, i]) : [])))
      .slice(0, 20)
      .map(([u, i], n) => mk(['read', 'hear', 'W', 'say', 'T', 'D', 'gap', 'L'][n % 8], c, u, i));
  Voix.init(C, WEB ? 'voix2' : CFG.voix || (SITE && SITE + '/voix2'), raw, (t) => toast(t));
  function start(c, u, n) {
    noMic = false;
    if (n >= 0) Voix.prepare(c.id, u);
    const q = n === -2 ? exam(c) : n < 0 ? review(c) : lesson(c, u, n);
    L = { ver: 3, c: c.id, u, n, q, i: 0, h: 5, err: 0, pts: 0, st: null, tot: q.length };
    S.v = 'lesson';
    S.sh = null;
    adapt();
    draw();
    auto();
  }
  function adapt() {
    const x = L.q[L.i];
    if (!x || !x.ref) return;
    if ((x.k === 'speak' || x.k === 'say') && !canSR()) {
      x.k = x.k === 'speak' ? 'dict' : 'type';
      x.v = '';
      delete x.hint;
    }
    if (canHear(course(L.c).lang)) return;
    if (x.k === 'listen') x.k = 'tr';
    if (x.k === 'dict') x.k = 'type';
    if (x.k === 'hear') x.k = 'read';
  }
  const txt = (x) => (x.k === 'pic' ? x.w.a : sen(x).a[0]);
  function auto() {
    const x = L?.q[L.i];
    if (x && ['listen', 'pic', 'hear', 'dict', 'speak'].includes(x.k) && !L.st)
      setTimeout(() => {
        if (L && canHear(course(L.c).lang)) say(txt(x), course(L.c).lang);
      }, 250);
  }

  /* --- aides : de plus en plus précises, sans donner la réponse --- */
  const half = (s) => {
      const w = mots(s);
      return w.slice(0, Math.ceil(w.length / 2)).join(TH_.test(s) ? '' : ' ') + ' …';
    },
    ini = (s) =>
      TH_.test(s)
        ? 'Prononciation : ' + half(pron(s))
        : s
            .split(' ')
            .map((w) => (w.length < 2 ? w : w[0] + '·'.repeat(Math.min(8, cl(w).length - 1))))
            .join(' ');
  function hints(x) {
    if (x.k === 'match') return [];
    const s = x.ref && sen(x),
      to = x.dir === 'f' ? s?.b[0] : s?.a[0];
    if (x.k === 'pic' || x.k === 'gap' || x.k === 'read' || x.k === 'hear') {
      const h = [{ t: 'J’ai barré une mauvaise réponse.', off: 1 }];
      if (x.k === 'hear') h.unshift({ t: 'La phrase écrite : ' + raw(s.a[0]) });
      if (x.k === 'gap') h.unshift({ t: 'Le mot commence par « ' + x.ans[0] + ' » et compte ' + pl(x.ans.length, 'lettre') + '.' });
      if (x.k === 'read')
        h.unshift({
          t:
            'Les mots du thème : ' +
            course(x.ref[0])
              .units[x.ref[1]].w.slice(0, 6)
              .map((w) => raw(w.a) + ' = ' + w.b)
              .join(', ') +
            '.',
        });
      return h;
    }
    if (x.k === 'tr' || x.k === 'listen') {
      const h = [
        { t: 'La phrase commence par « ' + mots(to)[0] + ' » et compte ' + pl(toks(to, 'fr').length, 'mot') + '.' },
        { t: 'J’ai retiré les mots en trop.', cut: 1 },
      ];
      if (x.k === 'listen') h.unshift({ t: 'En français : ' + s.b[0] });
      return h;
    }
    if (x.k === 'dict') return [{ t: 'En français : ' + s.b[0] }, { t: ini(s.a[0]) }, { t: half(s.a[0]) }];
    return x.k === 'speak'
      ? [{ t: 'Écoute d’abord en mode lent, puis répète morceau par morceau.' }]
      : [{ t: ini(s.a[0]) }, { t: half(s.a[0]) }];
  }

  /* --- dessins --- */
  const ic = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const NAV = {
    path: ic('<path d="M4 5h11l4 4-4 4H4zM8 13v8"/>'),
    rev: ic('<path d="M20 12a8 8 0 11-3-6M20 3v5h-5"/>'),
    rank: ic('<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 14v4M8 21h8"/>'),
    edit: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-9 16-9 16 0"/>'),
  };
  const SIGN = {
    lire: '<path d="M50 32c-8-6-18-6-24-4v32c8-2 17-1 24 4 7-5 16-6 24-4V28c-6-2-16-2-24 4zM50 32v32"/>',
    ecouter: '<path d="M29 39h9l14-11v36L38 53h-9zM62 37q7 9 0 18M70 31q12 15 0 30"/>',
    parler: '<path d="M50 24a8 8 0 018 8v12a8 8 0 01-16 0V32a8 8 0 018-8zM33 43a17 17 0 0034 0M50 60v9"/>',
    ecrire: '<path d="M31 64l4-14 27-27 10 10-27 27zM55 30l10 10"/>',
    tout: '<path d="M50 24l7 14 15 2-11 11 3 15-14-7-14 7 3-15-11-11 15-2z"/>',
  };
  const plate = (st, sk, col) => {
    const d = 'M50 5c27 0 46 17 46 40S77 85 50 85c-5 0-10-.6-15-2L17 95l3-19C10 69 4 58 4 45 4 22 23 5 50 5z',
      f = st === 'lock' ? '#f1e9ef' : '#fff';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${d}" transform="translate(3 4)" fill="#0004"/><path d="${d}" fill="${f}" stroke="${st === 'now' ? '#ffc02e' : f}" stroke-width="6" stroke-linejoin="round"/>${st === 'done' ? `<path d="M31 46l13 13 25-28" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` : `<g fill="none" stroke="${st === 'now' ? col : '#9b8798'}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">${SIGN[sk]}</g>`}</svg>`;
  };
  const HAT = {
    en: '<ellipse cx="102" cy="27" rx="46" ry="8" fill="#2a1730"/><path d="M72 26c0-30 60-30 60 0z" fill="#3d2347"/><path d="M72 25q30 9 60 0v-7q-30 8-60 0z" fill="#ffc02e"/>',
    sv: '<path d="M62 32c0-38 80-38 80 0z" fill="#1f5fae"/><path d="M58 24h88v14q-44 10-88 0z" fill="#ffd766"/><path d="M58 34q44 10 88 0v4q-44 10-88 0z" fill="#d8930a"/><circle cx="102" cy="0" r="12" fill="#fff"/>',
    it: '<ellipse cx="102" cy="28" rx="56" ry="9" fill="#e8b85a"/><path d="M74 27V9q28-8 56 0v18z" fill="#f4d083"/><path d="M74 26v-9q28 7 56 0v9q-28 7-56 0z" fill="#1b7a4b"/>',
    tr: '<path d="M102 30V8" stroke="#1b7a4b" stroke-width="6"/><path d="M102 24q18-2 20-16-18 0-20 16" fill="#1b7a4b"/><path d="M86-12l9 8 7-13 7 13 9-8c5 26-4 30-16 30s-21-4-16-30z" fill="#f2712b"/><path d="M95-4l7-13 7 13c2 14-2 20-7 22-5-2-9-8-7-22z" fill="#ffa24d"/>',
    th: '<path d="M40 36Q70 24 102-20q32 44 62 56-62 16-124 0z" fill="#e9bf6b"/><path d="M40 36Q70 24 102-20q-14 40-20 63-24-2-42-7z" fill="#d9a548"/><path d="M58 28q44 12 88 0M76 12q26 8 52 0" fill="none" stroke="#a9762a" stroke-width="3"/>',
    de: '<path d="M34 34Q102 14 170 34Q160 48 102 46Q44 48 34 34z" fill="#3f7a4a"/><path d="M62 32Q64-6 92-8q10 8 20 0 28 2 30 40-40-8-80 0z" fill="#4c8f58"/><path d="M62 24q40-8 80 0v9q-40-8-80 0z" fill="#7a3f22"/><path d="M136 24Q140-14 162-26q6 26-20 52z" fill="#f4efe6"/><path d="M139 24q6-28 20-44" fill="none" stroke="#c2264b" stroke-width="2.5"/>',
  };

  const RGB = [
    ['#dd7d3c', '#b95c23', '#7a3a13'],
    ['#efc983', '#d3a052', '#8a6127'],
    ['#92593a', '#6d3f27', '#432415'],
    ['#575060', '#3b3542', '#1f1a24'],
    ['#c4523c', '#993927', '#5f2015'],
    ['#d8d2d8', '#aea6b0', '#6e6572'],
  ];
  /* tête : mêmes tracés pour la mascotte et pour l'icône. e = ellipse [cx,cy,rx,ry], p = tracé */
  const TETE = (k, sad) => {
    const [a, b, c] = RGB[(k | 0) % 6],
      L = [];
    const p = (f, d) => L.push([f, d]),
      e = (f, x, y, r, s) => L.push([f, `M${x - r} ${y}a${r} ${s} 0 1 0 ${2 * r} 0a${r} ${s} 0 1 0 ${-2 * r} 0z`]);
    // cornes de bébé
    p('#f3e2c0', 'M62 46C44 48 30 38 27 17c-.5-5 5-6 7-2 6 12 17 16 32 15z');
    p('#f3e2c0', 'M142 46c18 2 32-8 35-29 .5-5-5-6-7-2-6 12-17 16-32 15z');
    p('#c9a878', 'M27 17c-.5-5 5-6 7-2 2 4 4 7 7 9l-9 6c-3-4-4-8-5-13z');
    p('#c9a878', 'M177 17c.5-5-5-6-7-2-2 4-4 7-7 9l9 6c3-4 4-8 5-13z');
    // oreilles touffues
    const y = sad ? 14 : 0;
    p(b, `M52 58C34 ${46 + y} 14 ${48 + y} 4 ${62 + y}l9 2-8 9 11 0-5 9 12-3c10 6 24 2 33-9z`);
    p(b, `M152 58c18 ${-12 + y} 38 ${-10 + y} 48 ${4 + y}l-9 2 8 9-11 0 5 9-12-3c-10 6-24 2-33-9z`);
    p('#f2a5a0', `M50 64C38 ${58 + y} 26 ${58 + y} 18 ${66 + y}c10 7 22 7 33 2z`);
    p('#f2a5a0', `M154 64c12 ${-6 + y} 24 ${-6 + y} 32 ${2 + y}-10 7-22 7-33 2z`);
    // visage ébouriffé
    p(
      a,
      'M102 22c34 0 56 20 57 50l7 8-8 4 5 11-10 1 1 12-11-2-4 11-9-5C124 122 114 126 102 126s-22-4-28-14l-9 5-4-11-11 2 1-12-10-1 5-11-8-4 7-8c1-30 23-50 57-50z',
    );
    p(b, 'M159 72l7 8-8 4 5 11-10 1 1 12-11-2-4 11-9-5c-6 10-16 14-28 14 26-10 44-26 44-62 0-14-4-24-9-32 14 9 21 22 22 40z');
    // museau
    e('#f7cdb9', 102, 112, 37, 25);
    p('#eab09c', 'M139 112c0 14-17 25-37 25s-35-10-37-22c8 9 21 14 37 14 17 0 31-6 37-17z');
    e('#8d4a48', 87, 103, 5, 6.5);
    e('#8d4a48', 117, 103, 5, 6.5);
    // yeux
    for (const x of [70, 134]) {
      e('#2b1712', x, 86, 12.5, 14);
      e('#fff', x + (sad ? -3 : 4), sad ? 84 : 81, 4.8, 5.2);
      e('#fff', x - 4, sad ? 93 : 92, 2.4, 2.4);
    }
    e('#f58f7f', 51, 104, 8.5, 5);
    e('#f58f7f', 153, 104, 8.5, 5);
    // bouche
    if (sad) p('#5a2320', 'M88 127c5-8 23-8 28 0l-4 2c-4-5-16-5-20 0z');
    else {
      p('#5a2320', 'M83 114c9 5 29 5 38 0 1 15-8 22-19 22s-20-7-19-22z');
      p('#f58f7f', 'M91 128c5-6 17-6 22 0-3 5-7 8-11 8s-8-3-11-8z');
    }
    // frange : longues mèches souples, moitié gauche puis son miroir
    const mi = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => +(204 - x).toFixed(1) + ' ' + y),
      dy = (d, n) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (m, x, y) => x + ' ' + +(+y + n).toFixed(1));
    const G = 'M104 6C70 0 42 22 34 72Q45 72 51 60Q50 70 54 77Q62 68 65 54Q67 62 73 66Q79 58 81 48Q85 57 92 61Q103 50 106 38Z';
    p(b, dy(G, 5));
    p(b, mi(dy(G, 5)));
    p(a, G);
    p(a, mi(G));
    p(b, 'M100 12Q86 40 92 60Q96 74 105 82Q108 72 112 64Q120 42 108 12Z');
    p(a, 'M101 8Q89 36 95 56Q98 69 105 76Q106 67 109 60Q116 38 107 8Z');
    p(a, 'M84 14Q88 0 101 -6Q99 2 105 4Q112 -6 123 -5Q117 3 120 14Z');
    const R = 'M70 22Q52 36 47 58Q58 40 74 26ZM88 18Q72 36 70 50Q80 36 92 20Z';
    p('#ffffff3d', R);
    p('#ffffff3d', mi(R));
    p('#ffffff3d', 'M102 18Q96 36 100 54Q104 36 106 18Z');
    return L;
  };
  const BULLI = (l, sad, k = 0) => {
    const [a, b, c] = RGB[(k | 0) % 6],
      T = TETE(k, sad)
        .map(([f, d]) => `<path fill="${f}" d="${d}"/>`)
        .join('');
    return `<svg viewBox="0 -22 204 212" aria-hidden="true"><ellipse cx="102" cy="183" rx="56" ry="6" fill="#00000026"/><path d="M146 146q26-4 22-30" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round"/><path d="M160 122l2-20 7 7 8-6 1 14-8 10z" fill="${c}"/><path d="M66 150h20v30H64zM118 150h20l2 30h-22z" fill="${b}"/><path d="M63 173h24v5q0 5-5 5H68q-5 0-5-5zM117 173h24v5q0 5-5 5h-14q-5 0-5-5z" fill="#3a2320"/><path d="M58 122h88q10 26 0 40l-7-5-6 9-8-7-7 9-8-8-8 9-8-9-8 8-7-9-8 7-6-9-7 5q-10-14 0-40z" fill="${a}"/><path d="M146 122q10 26 0 40l-7-5-6 9-8-7-7 9-8-8q24-14 24-38z" fill="${b}"/>${T}${HAT[l] ? `<g transform="${l === 'tr' ? 'translate(10 4) rotate(9 102 20)' : 'translate(0 -9)'}">${HAT[l]}</g>` : ''}</svg>`;
  };

  const CH = [
    ['#9a6233', '#7a4a22', '#c9c3cc'],
    ['#aeb6c4', '#838da0', '#f3f5f9'],
    ['#ffc02e', '#d8930a', '#fff1c2'],
  ];
  const chest = (t, open) => {
    const [a, b, m] = CH[t];
    return `<svg viewBox="0 0 220 190" class="${open ? 'pop' : 'shake'}" aria-hidden="true"><ellipse cx="110" cy="178" rx="90" ry="8" fill="#0002"/>${open ? `<path d="M34 78L52 28q58-22 116 0l18 50z" fill="${b}"/><path d="M52 78l12-40q46-14 92 0l12 40z" fill="#33172f"/><g fill="#ffd84d" stroke="#c98a00" stroke-width="3"><circle cx="70" cy="80" r="15"/><circle cx="96" cy="70" r="17"/><circle cx="126" cy="72" r="16"/><circle cx="152" cy="81" r="15"/><circle cx="111" cy="84" r="16"/></g>` : `<path d="M34 92V70q0-42 42-42h68q42 0 42 42v22z" fill="${a}"/><path d="M34 92V80h152v12z" fill="${b}"/>`}<rect x="30" y="88" width="160" height="84" rx="10" fill="${a}"/><path d="M30 146h160v16q0 10-10 10H40q-10 0-10-10z" fill="${b}"/><path d="M56 88h15v84H56zM149 88h15v84h-15z" fill="${m}"/><rect x="93" y="96" width="34" height="38" rx="7" fill="${m}"/><circle cx="110" cy="111" r="6" fill="#33172f"/><path d="M107 112h6l2 12h-10z" fill="#33172f"/></svg>`;
  };
  const PC =
      '<svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="#fff1c2" stroke="#a86a00" stroke-width="2"/><path d="M8 6h4a2.5 2.5 0 010 5H8zm0 5h5a2.5 2.5 0 010 5H8z" fill="none" stroke="#a86a00" stroke-width="2"/></svg>',
    BO = '<svg width="17" height="23" viewBox="0 0 17 23" aria-hidden="true"><path d="M10 0L0 13h7L5 23l12-14H9z" fill="#7a2f8f"/></svg>';
  const FL =
      '<svg width="19" height="22" viewBox="0 0 20 22" aria-hidden="true"><path d="M10 0c1 5 8 7 8 14a8 8 0 01-16 0c0-4 3-5 4-9 2 1 3 3 3 5 2-3 2-6 1-10" fill="#c2264b"/></svg>',
    HP =
      '<svg width="20" height="18" viewBox="0 0 20 18" aria-hidden="true"><path d="M10 18C-6 7 3-4 10 3c7-7 16 4 0 15" fill="#c2264b"/></svg>',
    NOTE =
      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#33172f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>';
  const SONI =
      '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 15h8l10-9v28l-10-9H5z" fill="#fff"/><path d="M28 13q6 7 0 14M32 8q10 12 0 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    SLOW =
      '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 26a12 11 0 0124 0z" fill="#fff"/><path d="M29 24c1-7 8-7 8-2s-4 5-9 5M10 26v5M25 26v5" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/></svg>',
    MIC =
      '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="14" y="4" width="12" height="20" rx="6" fill="#fff"/><path d="M8 19a12 12 0 0024 0M20 31v6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';
  const av = (p) => `<span class="av">${BULLI('', 0, p.col)}</span>`;
  const btn = (a, t, c = '', v = '', d = '') => `<button type="button" class="b ${c}" data-a="${a}" data-v="${esc(v)}" ${d}>${t}</button>`;

  /* --- écrans --- */
  const tcol = (c, u) => PAL[(PAL.indexOf(c.color) + u) % 6];
  const head = (p) =>
    `<div class="page" style="--c:${S.l ? course(cur(S.l)).color : '#c2264b'}"><div class="top"><div class="w"><button class="m" data-a="go" data-v="edit" aria-label="Mon profil">${BULLI(S.l || p.langs[0], 0, p.col)}<span>Bullingo</span></button><span class="chip" aria-label="Série de ${streak(p)} jours">${FL}${streak(p)}</span><button class="chip" data-a="sheet" data-v="nrj" aria-label="Énergie ${energy(p)} sur ${EN}">${BO}${energy(p)}/${EN}</button><button class="chip" data-a="go" data-v="rank" aria-label="${coins(p)} pièces">${PC}${coins(p)}</button><button class="chip" data-a="sheet" data-v="snd" aria-label="Sons et musique">${NOTE}</button></div></div>`;
  const nav = (v) =>
    `<div class="grow"></div><nav class="nav"><div class="w">${[
      ['path', 'Leçons'],
      ['rev', 'Réviser'],
      ['rank', 'Classement'],
      ['edit', 'Profil'],
    ]
      .map(([k, t]) => `<button data-a="go" data-v="${k}" ${k === v ? 'aria-current="page"' : ''}>${NAV[k]}${t}</button>`)
      .join('')}</div></nav></div>`;
  const prog = (q) =>
    `<ul class="pg">${q.langs
      .map((l) => {
        const b = cur(l, q);
        return `<li><b>${LA[l]} ${course(b).from}</b> ${pl(count(b, q), 'leçon')} sur ${tot(b)}</li>`;
      })
      .join('')}</ul>`;
  function skills(l) {
    const o = { lire: 0, ecouter: 0, parler: 0, ecrire: 0 },
      b = cur(l),
      t = { ...o };
    course(b).units.forEach((_, u) =>
      KIND.forEach(([, k], n) => {
        for (const s in o)
          if (k === s || k === 'tout') {
            t[s]++;
            if (n < dn(b, u)) o[s]++;
          }
      }),
    );
    return Object.keys(o).map((s) => [SKT[s], Math.round((o[s] / t[s]) * 100)]);
  }
  const W = () => S.w;
  const V = {
    mdp() {
      const p = P[S.k];
      return `<div class="page"><div class="top"><div class="w"><button class="x" data-a="who" aria-label="Retour" style="color:inherit">‹</button><h1 style="padding:8px">Profil de ${esc(p.name)}</h1></div></div><div class="w sp" style="width:100%;padding-block:20px;max-width:560px"><div style="width:150px;margin:auto">${BULLI('', 0, p.col)}</div><p>Ce profil est protégé. Écris le mot de passe Bullingo de ${esc(p.name)} pour l’ouvrir ici.</p>${gOk() ? bG('Continuer avec Google') + '<div class="ou">ou</div>' : ''}<input type="password" id="pw" autocomplete="off" placeholder="Mot de passe Bullingo" aria-label="Mot de passe Bullingo" enterkeyhint="go"><p id="er" role="alert" style="color:var(--ko);font-weight:600;margin:0"></p>${btn('ouvrir', 'Ouvrir le profil', 'gr', '', 'id="wn"')}<button class="lk" data-a="oubli">Mot de passe oublié</button></div></div>`;
    },
    compte() {
      const p = me(),
        c = p.compte;
      return `<div class="page"><div class="top"><div class="w"><button class="x" data-a="go" data-v="${c ? 'edit' : 'path'}" aria-label="Retour" style="color:inherit">‹</button><h1 style="padding:8px">${c ? 'Mon mot de passe' : 'Protège ton profil'}</h1></div></div><div class="w sp" style="width:100%;padding-block:20px;max-width:560px">${c ? `<p>Ton profil est protégé avec ${c.g ? 'ton compte Google' : 'l’adresse'} <b>${esc(c.mail)}</b>.</p>${btn('oubli', 'Changer mon mot de passe par email', 'y')}<h2>Changer d’adresse</h2>` : '<p>Le mot de passe sera demandé seulement si quelqu’un veut ouvrir ton profil depuis un autre profil ou un autre appareil. Toi, tu continues à jouer sans rien taper.</p>'}${gOk() ? bG('Continuer avec Google') + '<div class="ou">ou avec un mot de passe</div>' : ''}<label for="ml" class="mut">Ton adresse email, pour retrouver ton mot de passe si tu l’oublies</label><input type="email" id="ml" autocomplete="email" autocapitalize="none" placeholder="prenom@exemple.com"><label for="pw" class="mut">Invente un mot de passe pour Bullingo, au moins 6 caractères. Ne mets pas celui de ta boîte mail ou de Google.</label><input type="password" id="pw" autocomplete="new-password" placeholder="Mot de passe Bullingo"><button type="button" class="lk" data-a="voir">Afficher le mot de passe</button><p id="er" role="alert" style="color:var(--ko);font-weight:600;margin:0"></p>${btn('proteger', 'Enregistrer', 'gr', '', 'id="wn"')}<p class="mut">L’adresse et le mot de passe sont gardés par Google Firebase. La famille ne voit pas ton mot de passe.</p></div></div>`;
    },
    appg() {
      return `<div class="page"><div class="hero"><div class="w"><div class="moo">${BULLI()}</div><h1>Bullingo</h1><p>Connexion Google pour l’application Android.</p></div></div><div class="w sp" style="width:100%;padding-block:20px;max-width:560px"><p>Choisis ton compte Google. Bullingo reçoit seulement ton adresse email, puis te ramène dans l’application.</p><button class="b goo" id="gog" data-a="appG">${GO}<span>Continuer avec Google</span></button><a class="b gr" id="ret" hidden style="text-align:center;text-decoration:none">Revenir dans Bullingo</a><p id="er" role="alert" style="font-weight:600;margin:0"></p></div></div>`;
    },
    porte() {
      return `<div class="page"><div class="hero"><div class="w"><button class="moo" data-a="nop" data-s="meuh" aria-label="Bulli dit meuh">${BULLI()}</button><h1>Bullingo</h1><p>Le jeu de langues à partager en famille.</p></div></div><div class="w sp" style="width:100%;padding-block:20px;max-width:560px"><h2>Il te faut un lien familial</h2><p>Demande-le à ${esc(CONTACT)}, puis ouvre-le ou colle-le ici.</p><input type="text" id="fam" autocomplete="off" placeholder="${SITE}/#…" aria-label="Lien familial"><p id="er" role="alert" style="color:var(--ko);font-weight:600;margin:0"></p>${btn('join', 'Entrer', 'gr')}<p class="mut">Bullingo est un jeu gratuit et privé. Il ne demande jamais de paiement ni de mot de passe d’un autre site.</p></div></div>`;
    },
    who() {
      const l = alive();
      return `<div class="page"><div class="hero"><div class="w"><button class="moo" data-a="nop" data-s="meuh" aria-label="Bulli dit meuh">${BULLI()}</button><h1>Bullingo</h1><p>Apprends une langue en jouant, avec toute la famille.</p></div></div><div class="w sp" style="width:100%;padding-block:20px">${btn('new', l.length ? 'Je suis nouveau : créer mon profil' : 'C’est parti ! Je crée mon profil', 'gr', '', 'style="min-height:66px;font-size:21px"')}${bG('Continuer avec Google')}${l.length ? `<h2 style="margin-top:8px">J’ai déjà un profil</h2><div>${l.map(([id, p]) => `<button class="row" data-a="pick" data-v="${esc(id)}">${av(p)}<b>${esc(p.name)}</b><span class="k">${coins(p)}</span>${PC}</button>`).join('')}</div>` : ''}<button class="lk" data-a="go" data-v="sav">Restaurer une sauvegarde</button></div></div>`;
    },
    new() {
      const w = W(),
        n = w.langs.length + 2,
        l = w.langs[w.step - 2];
      let h = '';
      if (w.step === 0)
        h = `<h1>Comment tu t’appelles ?</h1><input type="text" id="nm" maxlength="24" autocomplete="off" placeholder="Ton prénom" value="${esc(w.name)}"><h2>Choisis ton Bulli</h2><div class="g2" style="grid-template-columns:repeat(3,minmax(0,1fr))">${RGB.map((_, i) => `<button type="button" class="o" data-a="wcol" data-v="${i}" aria-pressed="${w.col === i}" aria-label="Couleur ${i + 1}">${BULLI('', 0, i)}</button>`).join('')}</div>`;
      else if (w.step === 1)
        h = `<h1>Quelle langue veux-tu apprendre ?</h1><p class="mut">Tu peux en choisir plusieurs.</p><div class="g2">${Object.keys(LA)
          .map(
            (k) =>
              `<button type="button" class="o" data-a="wlang" data-v="${k}" aria-pressed="${w.langs.includes(k)}">${BULLI(k, 0, w.col)}<span class="k" style="font-size:20px">${LA[k]}</span></button>`,
          )
          .join('')}</div>`;
      else
        h = `<h1>Et en ${LA[l].toLowerCase()} ?</h1><p class="mut">Choisis la phrase qui te ressemble.</p>${blocks(l)
          .map(
            (b) =>
              `<button type="button" class="o l" data-a="wlev" data-v="${b.id}" aria-pressed="${w.start[l] === b.id}"><span class="k" style="font-size:20px">${LVT[b.from]}</span><small>Niveau ${b.from}</small></button>`,
          )
          .join(
            '',
          )}<label for="sc" class="mut">Tu as un score Duolingo ? Écris-le, Bullingo choisit pour toi.</label><input type="number" inputmode="numeric" min="0" max="160" id="sc" placeholder="Score, par exemple 45">`;
      const ok = w.step === 0 ? w.name.trim() : w.step === 1 ? w.langs.length : w.start[l];
      return `<div class="les"><div class="w lt"><button class="x" data-a="wback" aria-label="Retour">‹</button><div class="dots" style="flex:1">${Array.from({ length: Math.max(3, n) }, (_, i) => `<i class="${i <= w.step ? 'a' : ''}"></i>`).join('')}</div><span style="width:46px"></span></div><div class="mid"><div class="w sp">${h}</div></div><div class="ft"><div class="w">${btn('wnext', w.step >= n - 1 && w.step > 1 ? 'Commencer !' : 'Continuer', 'gr', '', `id="wn" ${ok ? '' : 'disabled'}`)}</div></div></div>`;
    },
    path() {
      const p = me();
      if (!p.langs.includes(S.l)) S.l = p.langs[0];
      if (!S.c || lg(S.c) !== S.l) S.c = cur(S.l);
      const c = course(S.c),
        op = opened(c.id),
        k = pending(),
        d = cran(S.l),
        bs = blocks(S.l),
        nx = bs[idx(c.id) + 1],
        prev = bs[idx(c.id) - 1];
      return (
        head(p) +
        (p.langs.length > 1
          ? `<div class="tabs">${p.langs.map((l) => `<button data-a="track" data-v="${l}" aria-pressed="${l === S.l}">${LA[l]}</button>`).join('')}</div>`
          : '<div style="height:12px"></div>') +
        `<div class="w" style="width:100%"><div class="lv">${bs.map((b) => `<button data-a="lev" data-v="${b.id}" aria-pressed="${b === c}">${b.from}<small>${p.pass?.[b.id] ? 'réussi' : opened(b.id) ? count(b.id) + '/' + tot(b.id) : 'fermé'}</small></button>`).join('')}</div>${k ? btn('resume', 'Reprendre ma leçon', 'y', '', 'style="margin-bottom:12px"') : ''}${FAM && !p.compte ? btn('protege', 'Protéger mon profil', 'g', '', 'style="margin-bottom:12px"') : ''}<p style="padding-bottom:12px">${op ? (p.last === day() ? 'Leçon du jour faite, bravo ! Tu peux continuer.' : 'Ta leçon du jour t’attend.') : 'Réussis le test ' + prev.from + ' pour ouvrir ce niveau.'} <span class="mut">Difficulté ${d < 35 ? 'douce' : d > 70 ? 'forte' : 'normale'}.</span></p></div>${c.units
          .map((u, i) => {
            const g = dn(c.id, i),
              uo = uOpen(c.id, i),
              col = tcol(c, i);
            return `<section style="--c:${col}"><button class="unit" data-a="sheet" data-v="theme,${i}"><div class="w"><div><small>Thème ${i + 1} sur ${c.units.length}, ${g}/${NL}</small><h2>${esc(u.t)}</h2></div><span class="i" aria-hidden="true">?</span></div></button><div class="cloth ${op ? '' : 'k0'}"><div class="w">${KIND.map(
              ([t, sk], n) => {
                const st = n < g ? 'done' : n === g && uo ? 'now' : 'lock';
                return `<button class="pl ${st}" style="margin-left:${[2, 14, 24, 20, 8, 3, 13, 22][n]}%" data-a="sheet" data-v="les,${i},${n}" aria-label="${t}${st === 'done' ? ', terminée' : st === 'lock' ? ', verrouillée' : ''}">${plate(st, sk, col)}<span>${t}</span></button>`;
              },
            ).join('')}</div></div></section>`;
          })
          .join(
            '',
          )}<div class="w sp" style="padding-block:24px 100px;width:100%"><h2>${nx ? 'Test de passage vers ' + nx.from : 'Test final ' + c.from}</h2><p>${p.pass?.[c.id] ? 'Test réussi. Tu peux le refaire quand tu veux.' : full(c.id) ? 'Vingt exercices : lire, écouter, parler, écrire. Quatre erreurs au maximum.' : 'Termine ' + NB + ' thèmes pour ouvrir le test. Les autres restent là pour aller plus loin.'}</p>${btn('exam', 'Passer le test', '', '', op && (full(c.id) || p.pass?.[c.id]) ? '' : 'disabled')}</div><button id="here" data-a="here" hidden >↓ Ma leçon en cours</button>` +
        nav('path')
      );
    },
    rev() {
      const p = me();
      return (
        head(p) +
        `<div class="w sp grow" style="padding-block:20px;width:100%"><h1>Réviser</h1><p>Gratuit, sans perdre d’énergie. On commence par les phrases que tu as ratées.</p>${p.langs
          .map((l) => {
            const n = (p.miss || []).filter((m) => lg(m) === l).length;
            return btn('review', LA[l] + (n ? `, ${pl(n, 'phrase')} à revoir` : ''), '', l, `style="background:${course(cur(l)).color}"`);
          })
          .join('')}</div>` +
        nav('rev')
      );
    },
    rank() {
      const p = me(),
        r = RK[S.r] ? S.r : 'semaine',
        f = RK[r][1],
        l = alive().sort((a, b) => f(b[1]) - f(a[1])),
        m = Math.max(1, ...l.map((x) => f(x[1])));
      return (
        head(p) +
        `<div class="w sp grow" style="padding-block:18px;width:100%"><h1>Classement</h1><div class="lv" style="grid-template-columns:repeat(4,minmax(0,1fr));padding:0">${Object.keys(
          RK,
        )
          .map(
            (k) =>
              `<button data-a="rk" data-v="${k}" aria-pressed="${k === r}" style="font-size:15px;min-height:48px">${RK[k][0]}</button>`,
          )
          .join(
            '',
          )}</div><p class="mut">Les pièces comptent autant à tous les niveaux. Recharger l’énergie en retire.</p><div>${l.map(([id, q], i) => `<div class="row"><span class="big" style="font-size:28px;width:26px">${i + 1}</span>${av(q)}<div style="flex:1"><div style="display:flex;gap:8px;align-items:center"><b style="flex:1;font-size:18px;overflow-wrap:anywhere">${esc(q.name)}${id === S.me ? ' (toi)' : ''}</b><span class="k">${f(q)}</span>${PC}</div><div class="bar"><i style="width:${(f(q) / m) * 100}%"></i></div><span class="mut">Série de ${pl(streak(q), 'jour')}${q.last === day() ? ', a joué aujourd’hui' : ''}</span>${prog(q)}</div></div>`).join('')}</div><p class="mut" id="net">${netTxt()}</p></div>` +
        nav('rank')
      );
    },
    edit() {
      const p = me();
      return (
        head(p) +
        `<div class="w sp grow" style="padding-block:18px;width:100%"><div style="display:flex;align-items:center;gap:14px"><button class="moo" style="width:110px;flex:none" data-a="nop" data-s="meuh" aria-label="Bulli dit meuh">${BULLI(S.l || p.langs[0], 0, p.col)}</button><div style="min-width:0"><h1>${esc(p.name)}</h1><p>${pl(coins(p), 'pièce')}, série de ${pl(streak(p), 'jour')}</p></div></div>${p.langs
          .map(
            (l) =>
              `<div class="sp" style="border-top:2px solid var(--line);padding-top:12px"><h2>${LA[l]}, niveau ${course(cur(l)).from}</h2>${skills(
                l,
              )
                .map(
                  ([t, v]) =>
                    `<div class="sk"><span>${t}</span><div class="bar"><i style="width:${v}%"></i></div><span>${v} %</span></div>`,
                )
                .join('')}</div>`,
          )
          .join(
            '',
          )}${btn('modif', 'Changer mon prénom ou mes langues', 'y')}${FAM ? btn('protege', p.compte ? 'Mon mot de passe' : 'Protéger mon profil', p.compte ? 'g' : 'y') : ''}${btn('sheet', 'Sons et musique', 'g', 'snd')}${btn('go', 'Sauvegarde et famille', 'g', 'sav')}${btn('who', 'Changer de joueur', 'g')}<button class="lk" data-a="del">${delAsk ? 'Confirmer : supprimer ce profil et sa progression' : 'Supprimer ce profil'}</button><p class="mut" style="text-align:center">Bullingo ${VERSION}</p></div>` +
        nav('edit')
      );
    },
    sav() {
      const p = me();
      return `<div class="page"><div class="top"><div class="w"><h1 style="padding:8px">Sauvegarde et famille</h1></div></div><div class="w sp" style="width:100%;padding-block:20px"><p>Chaque réponse est enregistrée aussitôt sur ${AN ? 'ce téléphone' : 'cet appareil'}.</p><p id="net"><b>${netTxt()}</b></p>
${AN || PC_ || WEB ? `<h2>Base familiale</h2>${FAM ? `<p>Ce lien donne accès à toute la progression. Gardez-le en famille.</p>${btn('invite', 'Partager le lien familial')}<button class="lk" data-a="leave">Quitter la base familiale</button>` : `<p>Colle le lien familial reçu.</p><input type="text" id="fam" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="https://…">${btn('join', 'Connecter')}`}` : ''}
${p ? `<h2>Copie de secours</h2><p>Un texte à garder dans tes messages, pour retrouver ${esc(p.name)} sur un autre téléphone.</p>${AN ? btn('export', 'Envoyer ma sauvegarde', 'g') : `<textarea id="out" readonly aria-label="Texte de sauvegarde">${pack()}</textarea>${btn('copy', 'Copier ma sauvegarde', 'g')}`}` : ''}
<h2>Restaurer</h2><textarea id="imp" aria-label="Texte de sauvegarde à restaurer" placeholder="Colle le texte qui commence par BULLINGO1:"></textarea>${btn('import', 'Restaurer', 'g')}<p id="er" role="alert" style="color:var(--ko);font-weight:600"></p>${btn('go', 'Terminé', '', p ? 'edit' : 'who')}</div></div>`;
    },
    end() {
      const nx = E.exam && !E.lost && blocks(lg(E.c))[idx(E.c) + 1],
        p = me(),
        t = E.err || E.aid ? (E.ratio >= 0.7 ? 1 : 0) : 2;
      if (E.lost)
        return `<div class="page"><div class="hero" style="flex:1"><div class="w sp">${BULLI(lg(E.c), 1, p.col)}<h1>${E.exam ? 'Pas encore !' : 'Plus de cœurs !'}</h1><p>${E.exam ? 'Plus de quatre erreurs. Révise tes phrases ratées, puis réessaie.' : `La leçon t’a coûté 1 énergie. Il t’en reste ${energy(p)} sur ${EN}.`}</p>${E.exam ? '' : btn('again', 'Recommencer la leçon')}${btn('review', 'Réviser gratuitement', 'g', lg(E.c))}${btn('go', 'Retour aux leçons', 'g', 'path')}</div></div></div>`;
      return `<div class="page"><div class="hero win" style="flex:1"><div class="w sp"><h1>${E.exam ? (nx ? 'Niveau ' + nx.from + ' ouvert !' : 'Niveau terminé !') : E.err || E.aid ? 'Leçon terminée !' : 'Sans faute !'}</h1>${chest(t, E.open)}${E.open ? `<p class="big" aria-live="polite">+${E.g} pièces</p><p>${['Coffre en bois', 'Coffre en argent', 'Coffre en or : le trésor maximal !'][t]} Série de ${pl(streak(p), 'jour')}.</p>${E.can ? `<p><b>Tu sais maintenant ${esc(E.can)}.</b></p>` : ''}${E.up ? `<p>${E.up}</p>` : ''}${E.next ? btn('next', 'Leçon suivante', 'gr') : ''}${btn('go', 'Retour aux leçons', 'g', 'path')}` : btn('chest', 'Ouvrir mon coffre', '', '', 'style="min-height:66px;font-size:21px"')}</div></div></div>`;
    },
    lesson() {
      return `<div class="lesbg" data-a="quit" data-s="retire" style="--c:${L.n >= 0 ? tcol(course(L.c), L.u) : course(L.c).color}"><div class="fen" data-a="nop">${V.lecon()}</div></div>`;
    },
    lecon() {
      const x = L.q[L.i],
        c = course(L.c),
        col = L.n >= 0 ? tcol(c, L.u) : c.color;
      return `<div class="les" style="--c:${col}"><div class="w lt"><button class="quit" data-a="quit">✕<span>Quitter</span></button><div class="bar"><i style="width:${Math.min(100, (L.i / L.q.length) * 100)}%"></i></div><span class="chip" style="color:var(--ink)" aria-label="${L.n === -2 ? L.err + ' erreurs sur 4' : L.h + ' cœurs'}">${L.n === -2 ? L.err + ' / 4' : HP + L.h}</span></div><div class="mid"><div class="w">${body(x, c)}</div></div>${foot(x)}</div>`;
    },
  };
  const SH = {
    les(u, n) {
      const c = course(S.c),
        U = c.units[u],
        [t, sk] = KIND[n],
        g = dn(c.id, u),
        st = n < g ? 'done' : n === g && uOpen(c.id, u) ? 'now' : 'lock',
        w = U.w.map((x) => `<span>${x.e ? x.e + ' ' : ''}${tx(x.a, c.l)}</span>`).join('');
      return `<h2>${t}</h2><p class="mut">Thème ${u + 1} : ${esc(U.t)}. Leçon ${n + 1} sur ${NL}.</p><p><b>Tu vas t’entraîner à ${SKD[sk]}.</b> À la fin du thème, tu sauras ${esc(U.can)}.</p><div class="wds">${w}</div>${st === 'lock' ? `<p>${opened(c.id) ? 'Termine d’abord les leçons précédentes.' : 'Ce niveau s’ouvre avec le test de passage.'}</p>${btn('here', 'Aller à ma leçon', 'y')}` : `<p style="display:flex;gap:6px;align-items:center">${PC} ${st === 'done' ? 'Jusqu’à 20 pièces pour cette répétition' : 'Jusqu’à 60 pièces sans faute'}</p>${btn('start', st === 'done' ? 'Refaire la leçon' : 'Commencer !', 'gr', u + ',' + n)}`}`;
    },
    theme(u) {
      const c = course(S.c),
        U = c.units[u],
        g = dn(c.id, u);
      return `<h2>${esc(U.t)}</h2><p class="mut">Thème ${u + 1} sur ${c.units.length}, niveau ${c.from}</p><div class="bar"><i style="width:${(g / NL) * 100}%"></i></div><p>${pl(g, 'leçon')} sur ${NL}</p><p><b>Quand tu auras fini, tu sauras ${esc(U.can)}.</b></p>${U.tip ? `<p class="hint" style="margin:0">${esc(U.tip)}</p>` : ''}<p>Par exemple :</p><ul style="margin:0;padding-left:20px">${U.s
        .slice(0, 3)
        .map(
          (s) =>
            `<li><span lang="${c.lang}"><b>${tx(s.a[0], c.l)}</b></span><span class="mut" style="display:block">${esc(s.b[0])}</span></li>`,
        )
        .join(
          '',
        )}</ul><div class="wds">${U.w.map((x) => `<span>${x.e ? x.e + ' ' : ''}${c.l === 'th' ? esc(x.b) + tx(x.a, 'th') : esc(x.a) + ' : ' + esc(x.b)}</span>`).join('')}</div>${btn('close', 'Fermer', 'g')}`;
    },
    snd() {
      return `<h2>Musique d’ambiance</h2><p class="mut">Elle s’arrête pendant les leçons.</p><div class="g2">${['Aucune', ...Son.titres.slice(1)].map((t, i) => (Son.prive(i) && !FAM ? '' : `<button class="o" data-a="smus" data-v="${i}" aria-pressed="${snd.mus === i}">${t}</button>`)).join('')}</div><p class="mut" style="font-size:13px">Miserere mei, Deus (Allegri) : Ensamble Escénico Vocal, CC BY 3.0. Rorate Caeli : Inritter, CC BY-SA 4.0. Piano : Relaxing piano, Clavier Music (Pixabay). Fichiers de Wikimedia Commons, volume adapté ; licences sur creativecommons.org. Chaque morceau se télécharge à la première écoute (2 à 8 Mo). L’air de Tetris est « Korobeïniki », une chanson russe de 1861, jouée ici par Bullingo. Voix de synthèse : Supertonic 3 (Supertone) pour l’anglais, l’allemand et l’accent français, MakHamTTS Paradee (PyThaiNLP) pour le thaï, Piper (NST, Paola, Fahrettin) pour le suédois, l’italien et le turc.</p><h2>Bruitages</h2><div class="g2">${[
        ['1', 'Avec'],
        ['', 'Sans'],
      ]
        .map(([v, t]) => `<button class="o" data-a="sfx" data-v="${v}" aria-pressed="${!!v === snd.fx}">${t}</button>`)
        .join('')}</div><h2>Voix des leçons</h2>${seg()}${btn('close', 'Fermer')}`;
    },
    nrj() {
      const n = energy(),
        c = coins(me());
      return `<h2>Énergie</h2><div style="display:flex;gap:10px;justify-content:center">${Array.from({ length: EN }, (_, i) => `<svg width="38" height="52" viewBox="0 0 17 23" aria-hidden="true"><path d="M10 0L0 13h7L5 23l12-14H9z" fill="${i < n ? '#ffc02e' : '#9b879866'}"/></svg>`).join('')}</div><p>${n ? `Il te reste ${pl(n, 'cran')} sur ${EN}.` : '<b>Tu n’as plus d’énergie pour aujourd’hui.</b>'} Une leçon perdue coûte 1 cran. Tout se recharge demain.</p>${n < EN ? (c >= PRIX ? btn('charge', `Recharger 1 cran pour ${PRIX} pièces`, 'y') : `<p>Il te faut ${PRIX} pièces pour recharger. Une révision gratuite peut t’en rapporter.</p>`) + (c >= PRIX ? `<p class="mut">Tu as ${c} pièces. La recharge les retire aussi du classement.</p>` : '') : ''}${btn('review', 'Réviser gratuitement', 'g', S.l || me().langs[0])}${btn('close', 'Fermer', 'g')}`;
    },
  };
  const seg = () =>
    `<div class="seg" role="group" aria-label="Voix">${[
      ['nat', 'Accent natif'],
      ['fr', 'Accent français'],
    ]
      .map(([k, t]) => `<button data-a="acc" data-v="${k}" aria-pressed="${snd.acc === k}">${t}</button>`)
      .join('')}</div>`;
  const aud = () =>
    `<div class="aud"><button class="b" data-a="play">${SONI}Écouter</button><button class="b" data-a="slow">${SLOW}Lentement</button>${canFr() ? seg() : ''}</div>`;
  function body(x, c) {
    const h = (t) => `<h2>${t}</h2>`,
      H = canHear(c.lang),
      done = L.st,
      dis = done ? 'disabled' : '',
      nm = c.name.toLowerCase(),
      hs = hints(x).slice(0, x.hint || 0),
      box = hs.length ? `<div class="hint" role="status">${hs.map((y) => `<p>${esc(y.t)}</p>`).join('')}</div>` : '';
    const opts = (f, cls = 'o l') =>
      x.opts
        .map(
          (o, i) =>
            `<button class="${cls} ${x.off?.includes(i) ? 'off' : ''}" data-a="opt" data-v="${i}" aria-pressed="${x.sel === i}" ${dis || (x.off?.includes(i) ? 'disabled' : '')}>${f(o)}</button>`,
        )
        .join('');
    if (x.k === 'pic')
      return (
        h(x.w.e ? 'Quelle image correspond ?' : 'Que veut dire ce mot ?') +
        `<p class="q" lang="${c.lang}">${tx(x.w.a, c.l)}</p>${H ? aud() : ''}${box}<div class="${x.w.e ? 'g2' : 'sp'}">${opts((o) => (x.w.e ? `<big aria-hidden="true">${o.e}</big>${done ? esc(o.b) : `<span style="position:absolute;clip-path:inset(50%)">${esc(o.b)}</span>`}` : esc(o.b)), x.w.e ? 'o' : 'o l')}</div>`
      );
    if (x.k === 'match')
      return (
        h('Associe les paires') +
        `<div class="g2" style="margin-top:16px">${x.l
          .map((o, i) =>
            [
              ['a', o],
              ['b', x.r[i]],
            ]
              .map(([s, w]) => {
                const d = x.ok.includes(w.a);
                return `<button class="o ${d ? 'done' : ''} ${x.bad?.includes(s + w.a) ? 'bad' : ''}" data-a="pairp" data-v="${s}|${esc(w.a)}" ${d ? 'disabled' : ''} aria-pressed="${x.sel === s + '|' + w.a}" ${s === 'a' ? `lang="${c.lang}"` : ''}>${s === 'b' && w.e ? esc(w.e) + ' ' : ''}${s === 'a' ? tx(w.a, c.l) : esc(w.b)}</button>`;
              })
              .join(''),
          )
          .join('')}</div>`
      );
    const s = sen(x),
      A = `<p class="q" lang="${c.lang}">${tx(s.a[0], c.l)}</p>`,
      B = `<p class="q">${esc(s.b[0])}</p>`;
    if (x.k === 'read') return h('Que veut dire cette phrase ?') + A + (H ? aud() : '') + box + `<div class="sp">${opts(esc)}</div>`;
    if (x.k === 'hear') return h('Écoute. Qu’as-tu compris ?') + aud() + box + `<div class="sp">${opts(esc)}</div>`;
    if (x.k === 'gap') {
      const t = part(s.a[0]);
      return (
        h('Complète la phrase') +
        `<p class="q" lang="${c.lang}">${t.map((w, i) => (i === 2 * x.g ? esc(w).replace(esc(x.ans), done && done.stage !== 'wrong' ? `<u>${esc(x.ans)}</u>` : ' _____ ') : esc(w))).join('')}</p><p class="mut" style="margin-bottom:14px">${esc(s.b[0])}</p>${box}<div class="sp">${opts((o) => tx(o, c.l))}</div>`
      );
    }
    const inp = `<input type="text" id="ty" lang="${c.lang}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="Ta réponse" value="${esc(x.v)}" ${dis}>`;
    if (x.k === 'type') return h('Écris en ' + nm) + B + inp + box;
    if (x.k === 'dict') return h('Écoute et écris en ' + nm) + aud() + inp + box;
    if (x.k === 'speak' || x.k === 'say') {
      const show = x.k === 'speak' || done,
        j = x.jug;
      return (
        h(x.k === 'speak' ? 'Répète à voix haute' : 'Dis cette phrase en ' + nm) +
        (show && j ? corr(j, c) : show ? A : B) +
        (show ? `<p class="mut">${esc(s.b[0])}</p>` : '') +
        (j ? entendu(x, show) : '') +
        (H && show ? aud() : '') +
        box +
        (done
          ? ''
          : `<button class="mic" data-a="mic" aria-label="Parler">${MIC}</button><p id="mic" class="mut" style="text-align:center" role="status">${j ? 'Touche le micro pour recommencer.' : 'Touche le micro, puis parle.'}</p>`)
      );
    }
    return (
      h(x.k === 'listen' ? 'Écoute et remets les mots en ordre' : x.dir === 'f' ? 'Traduis en français' : 'Traduis en ' + nm) +
      (x.k === 'listen' ? aud() : x.dir === 'f' ? A + (H ? aud() : '') : B) +
      box +
      `<div class="ans">${x.pick.map((t, i) => `<button class="t" data-a="un" data-v="${i}" ${dis}>${x.dir === 'f' ? esc(x.tiles[t]) : tx(x.tiles[t], c.l)}</button>`).join('')}</div><div class="pool">${x.tiles.map((t, i) => `<button class="t ${x.pick.includes(i) ? 'off' : ''}" data-a="tile" data-v="${i}" ${dis}>${x.dir === 'f' ? esc(t) : tx(t, c.l)}</button>`).join('')}</div>`
    );
  }
  const corr = (j, c) =>
    `<p class="q cor" lang="${c.lang}">${j.mots.map((w) => (w.e === 'ok' ? `<span>${tx(w.t, c.l)}</span>` : `<span class="${w.e}"><u>${tx(w.t, c.l)}</u><i>${w.e === 'near' ? 'à soigner' : w.d ? 'autre mot' : 'pas entendu'}</i></span>`)).join(' ')}</p>`;
  const entendu = (x, show) => {
    const j = x.jug;
    return j.v === 2
      ? ''
      : `<div class="ent"><b>J’ai entendu</b><p>${esc(x.got)}</p>${j.v ? '' : show ? (j.plus.length ? `<p class="mut">En trop : ${esc(j.plus.join(', '))}</p>` : '') : `<p class="mut">${((n) => (n ? n + (n > 1 ? ' mots justes' : ' mot juste') : 'Aucun mot juste'))(j.mots.filter((w) => w.e === 'ok').length)} sur ${j.mots.length}.</p>`}</div>`;
  };
  const ready = (x) => (x.k === 'type' || x.k === 'dict' ? !!x.v.trim() : x.opts ? x.sel != null : x.pick ? x.pick.length > 0 : true);
  function foot(x) {
    const s = L.st,
      ex = L.n === -2,
      both = (t) =>
        x.ref
          ? `<p><b lang="${course(L.c).lang}">${tx(sen(x).a[0], lg(L.c))}</b><br>${esc(sen(x).b[0])}</p>`
          : x.w
            ? `<p><b>${tx(x.w.a, lg(L.c))}</b> ${esc(x.w.b)}</p>`
            : '';
    if (s?.stage === 'wrong')
      return `<div class="ft ko"><div class="w" role="status"><h3>${L.h < 1 ? 'Oh non, plus de cœurs !' : 'Pas tout à fait…'}</h3>${L.h < 1 ? both() + btn('cont', 'Continuer', '', '', 'id="cont"') : `${btn('retry', 'Réessayer', '', '', 'id="cont"')}${btn('reveal', 'Voir la réponse', 'g')}<p class="mut">Réessayer rapporte un peu moins de pièces.</p>${x.k === 'speak' || x.k === 'say' ? '<button class="lk" data-a="passe">Le micro m’a mal compris, passer cette phrase</button>' : ''}`}</div></div>`;
    if (s)
      return `<div class="ft ${s.good ? 'ok' : 'ko'}"><div class="w" role="status"><h3>${s.good ? (s.near ? 'Presque parfait !' : ['Très bien !', 'Super !', 'Bravo !', 'Exact !'][L.i % 4]) : s.seen ? 'Voici la réponse' : 'Pas tout à fait'}</h3>${s.note ? `<p>${esc(s.note)}</p>` : ''}${both()}${btn('cont', 'Continuer', s.good ? 'gr' : '', '', 'id="cont"')}${!s.good && !s.seen && x.ref && !x.opts ? (x.k === 'speak' || x.k === 'say' ? '<button class="lk" data-a="passe">Le micro m’a mal compris, passer cette phrase</button>' : '<button class="lk" data-a="right">Ma réponse était juste aussi</button>') : ''}</div></div>`;
    if (x.k === 'match') return '';
    const mic = (x.k === 'speak' || x.k === 'say') && canSR(),
      left = hints(x).length - (x.hint || 0);
    return `<div class="ft"><div class="w">${mic ? (ex ? '' : `<div class="g2">${left > 0 ? btn('hint', 'Aide', 'g') : btn('reveal', 'Voir la réponse', 'g')}${btn('nomic', 'Pas maintenant', 'g')}</div>`) : x.opts ? (ex ? '' : left > 0 ? btn('hint', 'Aide', 'g') : btn('reveal', 'Voir la réponse', 'g')) : `<div class="${ex ? '' : 'two'}">${ex ? '' : left > 0 ? btn('hint', 'Aide', 'g sm') : btn('reveal', 'Réponse', 'g sm')}${btn('check', x.k === 'speak' || x.k === 'say' ? 'Je l’ai dite' : 'Vérifier', 'y', '', `id="chk" ${ready(x) ? '' : 'disabled'}`)}</div>`}${['listen', 'hear', 'dict'].includes(x.k) ? '<button class="lk" data-a="nosound">Je ne peux pas écouter maintenant</button>' : ''}</div></div>`;
  }

  let shown = '';
  function draw() {
    if (APPG) S.v = 'appg';
    else if (WEB && BASE_ && !FAM) S.v = 'porte';
    else if (
      !V[S.v] ||
      S.v === 'porte' ||
      (!me() && !['who', 'new', 'sav', 'mdp'].includes(S.v)) ||
      (S.v === 'lesson' && !L) ||
      (S.v === 'end' && !E) ||
      (S.v === 'new' && !S.w) ||
      (S.v === 'mdp' && !P[S.k]?.compte)
    )
      S.v = me() ? 'path' : 'who';
    const y = scrollY,
      mid = $('.mid')?.scrollTop,
      sy = $('.sheet')?.scrollTop;
    let h = V[S.v]();
    if (S.sh && SH[S.sh[0]])
      h += `<div class="veil" data-a="close"><div class="sheet" role="dialog" aria-modal="true" data-a="nop"><button class="quit ferme" data-a="close">✕<span>Fermer</span></button>${SH[S.sh[0]](...S.sh.slice(1).map(Number))}</div></div>`;
    app.innerHTML = h;
    if (L) keep();
    const key = S.v + (L ? L.i : S.v === 'path' ? S.c : S.v === 'new' ? S.w.step : '');
    if (key !== shown) {
      shown = key;
      scrollTo(0, 0);
      if (S.v === 'path') here(false);
    } else {
      scrollTo(0, y);
      if ($('.mid')) $('.mid').scrollTop = mid;
      if ($('.sheet')) $('.sheet').scrollTop = sy || 0;
    }
    const tb = $('.tabs [aria-pressed=true]');
    if (tb) tb.parentNode.scrollLeft = tb.offsetLeft - tb.parentNode.clientWidth / 2 + tb.offsetWidth / 2;
    if (L?.st) $('#cont')?.focus({ preventScroll: true });
    arrow();
    mus();
    if (WEB && !fond() && !history.state?.b) history.pushState({ b: 1 }, '');
  }
  const nowEl = () => $('.pl.now');
  function here(smooth) {
    if (S.v !== 'path') return;
    const e = nowEl();
    if (e && (smooth || pending() || count(S.c) > 1)) {
      const far = Math.abs(e.getBoundingClientRect().top) > 1600;
      e.scrollIntoView({ block: 'center', behavior: smooth && !far ? 'smooth' : 'auto' });
      if (!smooth || far) requestAnimationFrame(() => e.isConnected && e.scrollIntoView({ block: 'center' }));
    }
  }
  function arrow() {
    const b = $('#here');
    if (!b) return;
    const at = cur(S.l),
      e = nowEl();
    let d = 0;
    if (S.c !== at) d = idx(at) > idx(S.c) ? 1 : -1;
    else if (e) {
      const r = e.getBoundingClientRect();
      d = r.bottom < 60 ? -1 : r.top > innerHeight - 70 ? 1 : 0;
    }
    b.hidden = !d;
    b.textContent = (d < 0 ? '↑' : '↓') + ' Ma leçon en cours';
  }
  addEventListener('scroll', arrow, { passive: true });

  /* --- déroulé d'une leçon --- */
  const ukey = (x) => x.ref && x.ref.join(':');
  function good(o = {}) {
    const x = L.q[L.i],
      p = me(),
      k = ukey(x);
    L.st = { good: 1, ...o };
    if (!x.re) {
      const v = o.low ? 0.5 : Math.max(0.2, (x.try ? 0.5 : 1) - (x.hint || 0) * 0.15);
      L.pts += v;
    }
    if (x.hint) L.aid = 1;
    if (k && !x.try && !x.re && p.miss?.includes(k)) p.miss = p.miss.filter((m) => m !== k);
    Son.fx('bon');
    draw();
  }
  function bad() {
    const x = L.q[L.i],
      p = me(),
      k = ukey(x);
    L.err++;
    x.try = (x.try || 0) + 1;
    if (k) p.miss = [...new Set([...(p.miss || []), k])].slice(-80);
    store.set('profiles', P);
    Son.fx('faux');
    if (L.n === -2) L.st = { good: 0 };
    else {
      L.h--;
      L.st = { good: 0, stage: 'wrong' };
    }
    draw();
  }
  const say2 = (t) => {
    const l = course(L.c).lang;
    if (canHear(l)) say(t, l);
  };
  /* validation automatique : tout de suite si c'est juste, sinon après une pause qui laisse le temps de corriger */
  let autoT;
  const later = (ms) => {
    clearTimeout(autoT);
    if (ms == null) return;
    const l = L,
      i = L.i;
    autoT = setTimeout(() => {
      if (L === l && L.i === i && !L.st) verify();
    }, ms);
  };
  function autoTiles() {
    const x = L.q[L.i],
      s = sen(x),
      f = x.dir === 'f',
      g = f ? 'fr' : course(L.c).lang,
      a = flat(norm(x.pick.map((i) => x.tiles[i]).join(' '), g)),
      all = f ? s.b : s.a;
    later(all.some((y) => flat(norm(y, g)) === a) ? 350 : x.pick.length >= toks(all[0], g).length ? 1800 : null);
  }
  function autoType() {
    const x = L.q[L.i],
      n = x.v.trim() ? check(x.v, sen(x).a, course(L.c).lang) : 0;
    later(n === 2 ? 600 : n === 1 ? 2000 : null);
  }
  function verify() {
    clearTimeout(autoT);
    const x = L.q[L.i],
      c = course(L.c);
    if (!ready(x)) return;
    if (x.opts) {
      const o = x.opts[x.sel],
        ok = (o.b ?? o) === x.ans;
      if (ok && x.k !== 'hear') say2(txt(x));
      return ok ? good() : bad();
    }
    const s = sen(x);
    if (x.k === 'speak' || x.k === 'say') return listen();
    if (x.k === 'type' || x.k === 'dict') {
      const r = check(x.v, s.a, c.lang);
      if (r && x.k === 'type') say2(s.a[0]);
      return r ? good({ near: r === 1, note: r === 1 ? 'Regarde bien l’orthographe :' : '' }) : bad();
    }
    const f = x.dir === 'f',
      g = f ? 'fr' : c.lang,
      a = x.pick.map((i) => x.tiles[i]).join(' '),
      ok = (f ? s.b : s.a).some((y) => flat(norm(y, g)) === flat(norm(a, g)));
    if (ok && !f && x.k !== 'listen') say2(s.a[0]);
    ok ? good() : bad();
  }
  function fresh(x) {
    x = clone(x);
    x.re = 1;
    delete x.try;
    delete x.jug;
    delete x.oral;
    delete x.hint;
    delete x.off;
    x.sel = null;
    x.got = '';
    if (x.pick) {
      x.pick = [];
      x.tiles = shuf(x.tiles);
    }
    if ('v' in x) x.v = '';
    if (x.opts) x.opts = shuf(x.opts);
    return x;
  }
  function shift(b, d) {
    const p = me(),
      l = lg(b);
    p.cran = { ...p.cran, [l]: Math.max(0, Math.min(100, cran(l) + d)) };
  }
  function lose(ex) {
    E = { lost: 1, exam: ex, c: L.c, u: L.u, n: L.n };
    if (!ex && L.n >= 0) {
      setEn(energy() - 1);
      shift(L.c, -12);
    }
    L = null;
    drop();
    save();
    S.v = 'end';
    Son.fx('perdu');
    draw();
  }
  function cont() {
    const x = L.q[L.i],
      s = L.st;
    if (!s) return;
    if (!s.good) {
      if (L.n === -2) {
        if (L.err > 4) return lose(1);
      } else if (L.h < 1 && s.stage === 'wrong') return L.n === -1 ? finish() : lose();
      else if (!x.re) L.q.push(fresh(x));
    }
    L.i++;
    L.st = null;
    if (L.i >= L.q.length) return finish();
    adapt();
    draw();
    auto();
  }
  function finish() {
    const p = me(),
      { c, u, n } = L,
      l = lg(c),
      ratio = Math.min(1, L.pts / L.tot),
      ex = n === -2,
      b4 = cran(l),
      again = n >= 0 && n < dn(c, u),
      pure = !L.err && !L.aid;
    let g = ex ? 100 : Math.round(10 + 40 * ratio) + (pure ? 10 : 0);
    if (n === -1 || again) g = Math.round(g / 3);
    if (n >= 0 && !again) {
      p.done = { ...p.done };
      p.done[c] = { ...p.done[c], [u]: Math.min(NL, n + 1) };
    }
    if (ex) {
      p.pass = { ...p.pass, [c]: 1 };
      S.c = null;
    } else shift(c, pure ? 9 : ratio >= 0.8 ? 3 : ratio < 0.55 ? -10 : -3);
    pay(g, 0);
    touch();
    const z = (v) => (v < 35 ? 0 : v > 70 ? 2 : 1),
      a = z(b4),
      b = z(cran(l));
    let next = null;
    if (n >= 0) {
      if (n + 1 < NL) next = [u, n + 1];
      else if (course(c).units[u + 1]) next = [u + 1, 0];
    }
    E = {
      g,
      ratio,
      err: L.err,
      aid: L.aid ? 1 : 0,
      c,
      exam: ex ? 1 : 0,
      next,
      can: n === NL - 1 && !again ? course(c).units[u].can : '',
      up:
        b > a
          ? 'La difficulté augmente : plus d’écoute et de phrases à écrire.'
          : b < a
            ? 'On ralentit un peu pour t’aider.'
            : n >= 0 && full(c) && !p.pass?.[c]
              ? 'Le test de passage est ouvert ! Tu peux aussi continuer les thèmes.'
              : '',
    };
    L = null;
    drop();
    S.v = 'end';
    save();
    draw();
    pull();
  }
  /*@JUGE@*/
  function listen() {
    const x = L.q[L.i],
      c = course(L.c),
      i = L.i,
      m = (t) => {
        const e = $('#mic');
        if (e) e.textContent = t;
      };
    let r,
      got = false;
    const live = () => L && L.i === i && !L.st,
      none = 'Je n’ai rien entendu. Touche le micro pour réessayer.';
    const ok = (list, net) => {
      if (!live() || !list.length) return;
      got = true;
      const j = juger(list[0], sen(x).a, c.lang, net);
      x.got = list[0];
      x.jug = j;
      if (j.v)
        return good(
          j.v === 1
            ? {
                near: 1,
                note: j.flou ? 'On te comprend, mais ce n’était pas très net. Réécoute et compare.' : 'Un mot à soigner, en orange.',
              }
            : {},
        );
      /* première erreur : on corrige sans retirer de cœur ; ensuite, c'est une faute comme les autres */
      x.oral = (x.oral || 0) + 1;
      if (x.oral === 1) {
        x.try = x.try || 1;
        Son.fx('faux');
        draw();
        if (x.k === 'speak') say2(txt(x));
      } else bad();
    };
    const off = () => {
      if (!live()) return;
      got = true;
      noMic = true;
      adapt();
      draw();
      toast('Micro bloqué ou absent. Autorise-le pour cette page ; en attendant, tu écris la réponse.');
    };
    if (AN) {
      window.__mic = (k, v, n) =>
        k === 'start'
          ? m('Je t’écoute…')
          : k === 'result'
            ? ok(v, n)
            : [9, 12, 13].includes(v)
              ? off()
              : live() && m(v === 1 || v === 2 ? 'Il faut Internet pour reconnaître ta voix. Réessaie.' : none);
      m('Un instant…');
      Voix.stop();
      AN.listen(c.lang);
      return;
    }
    try {
      r = new SR();
      r.lang = c.lang;
      r.maxAlternatives = 4;
      r.interimResults = false;
    } catch {
      return off();
    }
    r.onstart = () => m('Je t’écoute…');
    r.onresult = (e) =>
      ok(
        [...e.results[0]].map((a) => a.transcript),
        e.results[0][0].confidence,
      );
    r.onerror = (e) => {
      if (!live()) return;
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) off();
      else {
        got = true;
        m(none);
      }
    };
    r.onend = () => {
      if (live() && !got) m(none);
    };
    Voix.stop();
    try {
      speechSynthesis.cancel();
    } catch {}
    try {
      r.start();
    } catch {}
  }

  /* --- actions --- */
  const SFX = {
    wcol: 'meuh',
    tile: 'pose',
    un: 'retire',
    opt: '',
    pairp: 'pose',
    go: 'page',
    sheet: 'page',
    start: 'page',
    close: 'retire',
    track: 'page',
    lev: 'page',
    hint: 'aide',
    reveal: 'aide',
    check: '',
    chest: 'coffre',
    charge: 'energie',
    play: '',
    slow: '',
    mic: '',
    nop: '',
    cont: 'page',
    wnext: 'page',
  };
  const setS = () => {
    store.set('sons', snd);
    Son.set({ fx: snd.fx, mus: snd.mus });
  };
  const wiz = (p) => ({
    step: 0,
    name: p?.name || '',
    col: p ? p.col | 0 : alive().length % 6,
    langs: [...(p?.langs || [])],
    start: { ...p?.start },
    score: {},
    id: p ? S.me : null,
  });
  const VERSION = '@VN@',
    maj = () => {
      if (FAM && AN?.update) AN.update(FAM.replace(/\/$/, '') + '/app');
    };
  window.__maj = () => toast('Une mise à jour est prête : elle s’installera à la prochaine ouverture');
  const partage = async (s) => {
    if (AN) return AN.share(s);
    try {
      await navigator.clipboard.writeText(s);
      toast('Copié : colle-le dans un message');
    } catch {
      toast('Copie impossible ici');
    }
  };
  const A = {
    nop() {
      return 1;
    },
    close() {
      S.sh = null;
    },
    pick(v) {
      if (P[v]?.compte && v !== S.me && FAM) {
        S.k = v;
        S.v = 'mdp';
        return;
      }
      return A.entrer(v);
    },
    async ouvrir() {
      const k = S.k,
        p = P[k],
        w = $('#pw').value,
        e = $('#er');
      if (!w) {
        e.textContent = 'Écris le mot de passe.';
        return 1;
      }
      if (A.att) return 1;
      A.att = 1;
      e.textContent = 'Vérification…';
      const x = await cpt('signInWithPassword', { email: p.compte.mail, password: w, returnSecureToken: true });
      A.att = 0;
      if (S.v !== 'mdp' || S.k !== k) return 1;
      if (x.e) {
        $('#er').textContent = dit(x.e);
        Son.fx('faux');
        return 1;
      }
      if (x.localId !== P[k]?.compte?.uid) {
        $('#er').textContent = dit('INVALID_PASSWORD');
        return 1;
      }
      Son.fx('bon');
      return A.entrer(k);
    },
    async oubli() {
      const m = (S.v === 'mdp' ? P[S.k] : me())?.compte?.mail;
      if (!m || A.att) return 1;
      A.att = 1;
      const x = await cpt('sendOobCode', { requestType: 'PASSWORD_RESET', email: m });
      A.att = 0;
      const e = $('#er');
      if (e)
        e.textContent = x.e
          ? dit(x.e)
          : 'Email envoyé à ' +
            masque(m) +
            '. Ouvre-le, choisis un nouveau mot de passe, puis reviens ici. Regarde aussi dans les indésirables.';
      return 1;
    },
    google() {
      const m = ['mdp', 'compte'].includes(S.v) ? S.v : 'who',
        id = m === 'mdp' ? S.k : S.me,
        h = m === 'mdp' ? P[id]?.compte?.mail : me()?.compte?.mail,
        q = { m, id, t: Date.now() };
      if (AN) {
        q.s = 'a' + alea();
        store.set('goo', q);
        AN.google(SITE + '/?app=' + q.s);
        return 1;
      }
      if (!window.GOOGLE) return err_('La connexion Google se charge. Réessaie dans un instant.');
      window
        .GOOGLE(h)
        .then((x) => suiteG(q, x))
        .catch((e) =>
          err_(
            /popup-closed|cancelled/.test(e.code)
              ? 'Connexion Google annulée.'
              : /popup-blocked/.test(e.code)
                ? 'Le navigateur a bloqué la fenêtre Google. Autorise les fenêtres pour ce site.'
                : dit(/network/.test(e.code) ? 'NET' : 'G'),
          ),
        );
      return 1;
    },
    appG() {
      if (!window.GOOGLE) return err_('Un instant, puis réessaie.');
      window
        .GOOGLE()
        .then((x) => {
          const a = $('#ret');
          a.href = 'intent://google#Intent;scheme=bullingo;package=fr.tablee.app;S.s=' + APPG + ';S.j=' + x.jeton + ';end';
          a.hidden = false;
          $('#gog').hidden = true;
          err_('');
          location.href = a.href;
        })
        .catch((e) => err_(/popup-closed|cancelled/.test(e.code) ? 'Connexion Google annulée.' : dit('G')));
      return 1;
    },
    protege() {
      S.sh = null;
      S.v = 'compte';
    },
    voir() {
      const i = $('#pw');
      i.type = i.type === 'password' ? 'text' : 'password';
      return 1;
    },
    async proteger() {
      const id = S.me,
        m = $('#ml').value.trim().toLowerCase(),
        w = $('#pw').value,
        e = (t) => {
          const y = $('#er');
          if (y) y.textContent = t;
          return 1;
        };
      if (!okM({ mail: m, uid: '0123456789' })) return e(dit('INVALID_EMAIL'));
      if (w.length < 6) return e(dit('WEAK_PASSWORD'));
      if (A.att) return 1;
      A.att = 1;
      e('Enregistrement…');
      let x = await cpt('signUp', { email: m, password: w, returnSecureToken: true });
      if (x.e === 'EMAIL_EXISTS') {
        x = await cpt('signInWithPassword', { email: m, password: w, returnSecureToken: true });
        const pris = alive().some(([i, q]) => i !== id && q.compte?.mail === m);
        if (!x.e && pris) x = { e: 'PRIS' };
        if (x.e && x.e !== 'NET') {
          A.att = 0;
          return e(
            pris
              ? 'Cette adresse protège déjà un autre joueur. Il faut une adresse par joueur.'
              : 'Cette adresse est déjà utilisée, avec un autre mot de passe.',
          );
        }
      }
      A.att = 0;
      if (S.me !== id || !me()) return 1;
      if (x.e) return e(dit(x.e));
      me().compte = { mail: m, uid: x.localId, t: Date.now() };
      save(id);
      toast('Ton profil est protégé');
      if (S.v !== 'compte') return 1;
      S.v = 'path';
      Son.fx('bon');
    },
    entrer(v) {
      S.k = null;
      S.me = v;
      store.set('me', v);
      S.c = S.l = null;
      S.v = 'path';
      curT = 0;
      lastK = '';
      auto1 = true;
      pull();
      if (pending()) return A.resume();
    },
    new() {
      S.w = wiz();
      S.v = 'new';
    },
    modif() {
      S.w = wiz(me());
      S.v = 'new';
    },
    who() {
      S.v = 'who';
    },
    wcol(v) {
      W().col = +v;
    },
    wlang(v) {
      const l = W().langs,
        i = l.indexOf(v);
      i < 0 ? l.push(v) : l.splice(i, 1);
    },
    wlev(v) {
      W().start[lg(v)] = v;
      delete W().score[lg(v)];
    },
    wback() {
      if (W().step) W().step--;
      else S.v = W().id ? 'edit' : 'who';
    },
    wnext() {
      const w = W(),
        l = w.langs[w.step - 2],
        v = $('#sc')?.value;
      if (l && v) {
        w.score[l] = +v;
        w.start[l] = blocks(l).find((b) => b.from === (v < 30 ? 'A1' : v < 60 ? 'A2' : v < 100 ? 'B1' : v < 130 ? 'B2' : 'C1')).id;
      }
      if (w.step < w.langs.length + 1) {
        w.step++;
        return;
      }
      const id = w.id || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        o = P[id] || { v: 3, g: 0, s: 0, log: {}, streak: 0, miss: [], pass: {}, cran: {}, done: {} },
        d = clone(o.done || {});
      for (const k of w.langs)
        if (k in w.score) {
          const n = w.score[k],
            R = { A1: [0, 30], A2: [30, 60], B1: [60, 100], B2: [100, 130], C1: [130, 161] }[course(w.start[k]).from],
            b = w.start[k];
          d[b] = d[b] || {};
          const m = Math.min(NB - 1, Math.floor((Math.max(0, n - R[0]) / (R[1] - R[0])) * NB));
          for (let u = 0; u < m; u++) d[b][u] = NL;
        }
      const gg = !w.id && S.gg;
      S.gg = null;
      P[id] = clean({ ...o, compte: gg || o.compte, name: w.name.trim(), col: w.col, langs: w.langs, start: w.start, done: d });
      S.me = id;
      store.set('me', id);
      S.l = w.langs[0];
      S.c = null;
      S.v = FAM && !P[id].compte ? 'compte' : 'path';
      S.w = null;
      save(id);
      Son.fx('bon');
    },
    go(v) {
      if (v === 'path' && S.v === 'path' && !S.sh) return A.here();
      delAsk = false;
      S.sh = null;
      S.v = v;
      E = null;
      if (v === 'rank') pull();
    },
    rk(v) {
      S.r = v;
    },
    track(v) {
      S.l = v;
      S.c = null;
    },
    lev(v) {
      S.c = v;
    },
    sheet(v) {
      S.sh = v.split(',');
      if (S.sh[0] === 'nrj' && !me()) S.sh = null;
    },
    here() {
      S.sh = null;
      const c = cur(S.l);
      if (S.c !== c) {
        S.c = c;
        draw();
      } else if ($('.veil')) draw();
      here(true);
      return 1;
    },
    resume() {
      const k = pending();
      if (k)
        try {
          L = clone(k.L);
          curT = k.t;
          lastK = stepK();
          S.l = lg(L.c);
          S.c = null;
          S.v = 'lesson';
          S.sh = null;
          adapt();
          draw();
          auto();
          return 1;
        } catch {
          L = null;
          drop();
          S.v = 'path';
        }
    },
    exam() {
      start(course(S.c), 0, -2);
      return 1;
    },
    del() {
      if (!delAsk) {
        delAsk = true;
        return;
      }
      const id = S.me;
      delAsk = false;
      P[id] = { del: 1, rev: P[id].rev };
      save(id);
      S.me = null;
      store.set('me', null);
      S.v = 'who';
    },
    join() {
      const lw = lienWeb($('#fam').value);
      let [v, k = ''] = lw || $('#fam').value.trim().split('#');
      v = v.replace(/\.json$/, '').replace(/\/+$/, '');
      if (!/^https:\/\/[\w.-]+\.(firebaseio\.com|firebasedatabase\.app)(\/familles\/[\w-]{20,60})?$/.test(v)) {
        $('#er').textContent = 'Ce lien n’est pas reconnu. Il commence par https:// et finit par le code de la famille.';
        return 1;
      }
      if (v.includes('/familles/') && !/^[\w-]{43}$/.test(k)) {
        if (v === window.FAMILLE && window.CLE) k = window.CLE;
        else {
          $('#er').textContent = 'Il manque la fin du lien, après le signe #. Copie-le en entier.';
          return 1;
        }
      }
      if (!v.includes('/familles/'))
        v += '/familles/' + [...crypto.getRandomValues(new Uint8Array(24))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
      if (!k)
        k = b64(crypto.getRandomValues(new Uint8Array(32)))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace('=', '');
      FAM = v;
      KEY = k;
      bad_ = false;
      netS = '…';
      store.set('fam', v);
      store.set('cle', k);
      live();
      pull();
    },
    leave() {
      unlive();
      FAM = '';
      netS = '';
      store.set('fam', '');
    },
    invite() {
      partage(
        FAM.startsWith(BASE_) && KEY
          ? 'Joue à Bullingo avec la famille. Ouvre ce lien sur un ordinateur ou un téléphone, et garde-le pour toi : ' +
              SITE +
              '/#' +
              FAM.slice(BASE_.length) +
              '.' +
              KEY
          : 'Notre base familiale Bullingo. Dans l’application : Profil, Sauvegarde et famille, puis colle ce lien : ' +
              FAM +
              (KEY ? '#' + KEY : ''),
      );
      return 1;
    },
    export() {
      partage('Ma sauvegarde Bullingo :\n' + pack());
      return 1;
    },
    async copy() {
      try {
        await navigator.clipboard.writeText($('#out').value);
        toast('Sauvegarde copiée');
      } catch {
        $('#out').select();
        toast('Sélectionnée : copie-la');
      }
      return 1;
    },
    import() {
      try {
        const d = unpack($('#imp').value),
          q = clean(up(d.p));
        P[d.id] = P[d.id] ? merge(P[d.id], q) : q;
        S.me = d.id;
        store.set('me', d.id);
        S.c = S.l = null;
        S.v = 'path';
        save(d.id);
        toast('Sauvegarde restaurée');
      } catch {
        $('#er').textContent = 'Ce texte de sauvegarde est incomplet ou illisible.';
        return 1;
      }
    },
    start(v) {
      const [u, n] = v.split(',').map(Number);
      if (!energy()) {
        S.sh = ['nrj'];
        return;
      }
      start(course(S.c), u, n);
      return 1;
    },
    review(v) {
      E = null;
      S.l = v;
      start(course(cur(v)), 0, -1);
      return 1;
    },
    next() {
      const e = E;
      if (!energy()) {
        S.v = 'path';
        S.sh = ['nrj'];
        return;
      }
      E = null;
      S.c = e.c;
      S.l = lg(e.c);
      start(course(e.c), ...e.next);
      return 1;
    },
    again() {
      const e = E;
      if (!energy()) {
        S.sh = ['nrj'];
        return;
      }
      E = null;
      start(course(e.c), e.u, e.n);
      return 1;
    },
    charge() {
      if (coins(me()) < PRIX || energy() >= EN) return;
      pay(0, PRIX);
      setEn(energy() + 1);
      save();
    },
    chest() {
      E.open = 1;
    },
    quit() {
      flush();
      save();
      L = null;
      S.v = 'path';
      S.l = S.l || null;
      toast('Leçon gardée. Touche « Reprendre ma leçon » pour continuer');
    },
    opt(v) {
      L.q[L.i].sel = +v;
      verify();
      return 1;
    },
    tile(v) {
      L.q[L.i].pick.push(+v);
      autoTiles();
    },
    un(v) {
      L.q[L.i].pick.splice(+v, 1);
      autoTiles();
    },
    pairp(v) {
      const x = L.q[L.i],
        i = v.indexOf('|'),
        s = v.slice(0, i),
        w = v.slice(i + 1);
      x.bad = null;
      if (s === 'a') say2(w);
      if (!x.sel || x.sel[0] === s) {
        x.sel = v;
        return;
      }
      const o = x.sel.slice(2);
      if (o === w) {
        x.ok.push(w);
        x.sel = null;
        if (x.ok.length === x.l.length) {
          good();
          return 1;
        }
        Son.fx('piece');
      } else {
        x.bad = [s + w, x.sel[0] + o];
        x.sel = null;
        Son.fx('faux');
      }
    },
    play() {
      say(txt(L.q[L.i]), course(L.c).lang);
      return 1;
    },
    slow() {
      say(txt(L.q[L.i]), course(L.c).lang, true);
      return 1;
    },
    acc(v) {
      snd.acc = v;
      setS();
      if (L) say(txt(L.q[L.i]), course(L.c).lang);
    },
    smus(v) {
      snd.mus = +v;
      awake = true;
      Son.unlock();
      setS();
    },
    sfx(v) {
      snd.fx = !!v;
      setS();
    },
    mic() {
      listen();
      return 1;
    },
    nosound() {
      noSound = true;
      adapt();
      toast('Exercices d’écoute remplacés jusqu’à la prochaine ouverture');
    },
    nomic() {
      noMic = true;
      adapt();
      toast('Tu écris au lieu de parler jusqu’à la fin de cette leçon');
    },
    passe() {
      const x = L.q[L.i];
      if (L.st?.stage === 'wrong' && L.n !== -2) L.h++;
      if (L.n === -2) L.err = Math.max(0, L.err - 1);
      x.re = 1;
      L.st = { good: 0, seen: 1 };
      cont();
      return 1;
    },
    hint() {
      later(null);
      const x = L.q[L.i];
      x.hint = (x.hint || 0) + 1;
      const y = hints(x)[x.hint - 1];
      if (y?.off) {
        const i = x.opts.findIndex((o, j) => (o.b ?? o) !== x.ans && j !== x.sel);
        x.off = [i < 0 ? x.sel : i];
        if (x.off.includes(x.sel)) x.sel = null;
      }
      if (y?.cut) {
        const b = [...x.bad];
        x.tiles = x.tiles.filter((t) => {
          const i = b.indexOf(t);
          if (i < 0) return true;
          b.splice(i, 1);
          return false;
        });
        x.pick = [];
      }
    },
    retry() {
      const x = L.q[L.i];
      L.st = null;
      if (x.opts) x.sel = null;
      if (x.pick) x.pick = [];
      draw();
      $('#ty')?.focus();
      return 1;
    },
    reveal() {
      later(null);
      const x = L.q[L.i];
      L.st = { good: 0, seen: 1 };
      L.aid = 1;
      const k = ukey(x),
        p = me();
      if (k) p.miss = [...new Set([...(p.miss || []), k])].slice(-80);
      if (x.pick) {
        const f = x.dir === 'f',
          t = toks(f ? sen(x).b[0] : sen(x).a[0], f ? 'fr' : course(L.c).lang),
          u = [];
        x.pick = t
          .map((w) => {
            const i = x.tiles.findIndex((y, j) => y === w && !u.includes(j));
            u.push(i);
            return i;
          })
          .filter((i) => i >= 0);
      }
      if ('v' in x) x.v = sen(x).a[0];
      if (x.opts) x.sel = x.opts.findIndex((o) => (o.b ?? o) === x.ans);
      say2(txt(x));
    },
    check() {
      verify();
      return 1;
    },
    cont() {
      cont();
      return 1;
    },
    right() {
      const x = L.q[L.i],
        p = me(),
        k = ukey(x);
      L.err--;
      if (k) p.miss = (p.miss || []).filter((m) => m !== k);
      L.pts++;
      L.st = { good: 1 };
      cont();
      return 1;
    },
  };
  addEventListener(
    'pointerdown',
    () => {
      if (!awake) {
        awake = true;
        Son.unlock();
        mus();
      }
    },
    true,
  );
  app.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    const a = b.dataset.a,
      f = b.dataset.s || (SFX[a] ?? 'tap');
    if (f) Son.fx(f);
    const r = A[a](b.dataset.v);
    if ((r instanceof Promise ? await r : r) !== 1) draw();
  });
  app.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'ty') {
      L.q[L.i].v = t.value;
      $('#chk').disabled = !t.value.trim();
      autoType();
      store.set('cours', { me: S.me, t: curT, L });
    }
    if (t.id === 'nm') {
      W().name = t.value;
      $('#wn').disabled = !t.value.trim();
    }
    if (t.id === 'sc') $('#wn').disabled = !t.value && !W().start[W().langs[W().step - 2]];
  });
  app.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      if (e.target.id === 'pw') {
        e.preventDefault();
        (S.v === 'mdp' ? A.ouvrir() : A.proteger()).then((x) => x !== 1 && draw());
        return;
      }
      if (e.target.id === 'ty' && e.target.value.trim()) {
        e.preventDefault();
        verify();
      }
      if (['nm', 'sc'].includes(e.target.id) && !$('#wn').disabled) {
        e.preventDefault();
        $('#wn').click();
      }
    }
  });
  /* sortir partout de la même façon : touche Échap, bouton Retour du navigateur ou du téléphone */
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (L || S.sh)) window.__back();
  });
  const fond = () => !L && !S.sh && ['path', 'who', 'porte', 'appg'].includes(S.v);
  if (WEB)
    addEventListener('popstate', () => {
      if (!fond()) window.__back();
      if (!fond()) history.pushState({ b: 1 }, '');
    });
  window.__back = () => {
    if (S.sh) {
      S.sh = null;
      draw();
      return 1;
    }
    if (L) {
      A.quit();
      draw();
      return 1;
    }
    if (S.v === 'new') {
      A.wback();
      draw();
      return 1;
    }
    if (['path', 'who'].includes(S.v)) return 0;
    if (S.v === 'mdp') {
      S.v = 'who';
      draw();
      return 1;
    }
    S.v = me() ? 'path' : 'who';
    E = null;
    delAsk = false;
    draw();
    return 1;
  };
  const boot = (d) => {
    if (d?.S?.v) {
      S = { ...S, ...d.S };
      L = d.L || null;
      E = d.E || null;
    }
    draw();
    if (!L && S.v === 'path') {
      if (A.resume() === 1) toast('On reprend là où tu en étais');
    }
    if (AN) {
      awake = true;
      Son.unlock();
      mus();
    }
    connect();
    if (AN) setTimeout(() => window.__google(), 1200);
    setTimeout(() => {
      if ($('.page,.les')) {
        AN?.ok?.();
        window.__bulliOk?.();
      }
    }, 400);
  };
  window.claude?.hot?.snapshot(() => ({ S, L, E }));
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
