/* --- oral : la phrase entendue est comparée mot par mot à la phrase attendue --- */
const PAREIL = {
  en: 'to two too|there their they|for four|i eye|a uh|gray grey|ok okay|until till|favourite favorite|colour color|programme program|neighbour neighbor',
  de: 'das dass|seid seit|ist is|ein n|eine ne|habe hab|gehe geh|nichts nix',
  sv: 'och å o|det de|de dem dom|är e|jag ja|mig mej|dig dej|sig sej|någon nån|något nåt|några nåra|sedan sen|sådan sån|att å',
  it: 'e è|ho o|ha a|hai ai|hanno anno|ed e|ad a',
  tr: 'bir bi|değil diil',
};
const CHIF = {
  en: 'zero one two three four five six seven eight nine ten eleven twelve',
  de: 'null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf',
  sv: 'noll ett två tre fyra fem sex sju åtta nio tio elva tolv',
  it: 'zero uno due tre quattro cinque sei sette otto nove dieci undici dodici',
  tr: 'sıfır bir iki üç dört beş altı yedi sekiz dokuz on onbir oniki',
};
const EUH = /^(euh|heu|uh|um|hmm?|äh|ähm|öh|eh)$/;
/* 1 : même son ; .5 : presque ; 0 : autre mot */
function memeMot(d, t, l) {
  if (d === t) return 1;
  if (
    HOMO[l]?.[t]?.split(' ').includes(d) ||
    PAREIL[l]?.split('|').some((g) => {
      g = g.split(' ');
      return g.includes(d) && g.includes(t);
    })
  )
    return 1;
  if (l === 'en' && ((d === 'd' && (t === 'would' || t === 'had')) || (t === 'd' && (d === 'would' || d === 'had')))) return 1;
  if (/^\d+$/.test(d)) {
    const n = (CHIF[l] || '').split(' ');
    return +d < n.length
      ? +(n[+d] === t || (+d === 1 && ['a', 'ein', 'eine', 'einen', 'en', 'un', 'una'].includes(t)))
      : /\d/.test(t)
        ? 0
        : 0.9;
  }
  const a = flat(d),
    b = flat(t);
  if (a === b) return l === 'en' ? 1 : 0.5;
  const m = Math.max(a.length, b.length),
    k = dist(a, b);
  return (m >= 4 && 1 - k / m >= 0.7) || (Math.min(a.length, b.length) >= 3 && k <= 2 && (a.startsWith(b) || b.startsWith(a))) ? 0.5 : 0;
}
function aligne(D, T, l) {
  const n = D.length,
    m = T.length,
    C = [],
    col = (a, b) => flat(a.join('')) === flat(b.join(''));
  for (let i = 0; i <= n; i++) {
    C[i] = [];
    for (let j = 0; j <= m; j++) {
      if (!i && !j) {
        C[i][j] = [0];
        continue;
      }
      let b = [1e9];
      const v = (c, ...r) => {
        if (c < b[0]) b = [c, ...r];
      };
      if (i && j) {
        const s = memeMot(D[i - 1], T[j - 1], l);
        v(C[i - 1][j - 1][0] + (s === 1 ? 0 : s === 0.9 ? 0.05 : s ? 0.6 : 1.5), 1, 1, s === 0.9 ? 1 : s);
      }
      if (i > 1 && j && col(D.slice(i - 2, i), [T[j - 1]])) v(C[i - 2][j - 1][0] + 0.01, 2, 1, 1);
      if (i && j > 1 && col([D[i - 1]], T.slice(j - 2, j))) v(C[i - 1][j - 2][0] + 0.01, 1, 2, 1);
      if (i) v(C[i - 1][j][0] + 1, 1, 0, 0);
      if (j) v(C[i][j - 1][0] + 1, 0, 1, 0);
      C[i][j] = b;
    }
  }
  const o = [];
  for (let i = n, j = m; i || j; ) {
    const [, a, b, s] = C[i][j];
    o.unshift({ d: D.slice(i - a, i).join(' '), t: [j - b, j], s });
    i -= a;
    j -= b;
  }
  return o;
}
/* mots affichés : [{t, e:'ok'|'near'|'ko', d: entendu}], plus : mots dits en trop */
function jugeUn(dit, att, lang) {
  const l = lang.slice(0, 2),
    A = mots(att).map(cl).filter(Boolean),
    M = A.map((t) => ({ t, e: 'ok', d: '' })),
    plus = [];
  if (l === 'th') {
    const D = [...flat(norm(raw(dit))).replace(/ /g, '')],
      T = [],
      W = [];
    A.forEach((w, i) => {
      for (const c of flat(norm(raw(w))).replace(/ /g, '')) {
        T.push(c);
        W.push(i);
      }
    });
    const n = D.length,
      m = T.length,
      C = [...Array(n + 1)].map((_, i) => [...Array(m + 1)].map((_, j) => (i ? (j ? 0 : i) : j)));
    for (let i = 1; i <= n; i++)
      for (let j = 1; j <= m; j++)
        C[i][j] = Math.min(C[i - 1][j] + 1, C[i][j - 1] + 1, C[i - 1][j - 1] + (D[i - 1] === T[j - 1] ? 0 : 1.5));
    const ok = A.map(() => 0),
      tot = A.map((_, i) => W.filter((x) => x === i).length);
    let e = 0;
    for (let i = n, j = m; i || j; ) {
      if (i && j && C[i][j] === C[i - 1][j - 1] + (D[i - 1] === T[j - 1] ? 0 : 1.5)) {
        if (D[i - 1] === T[j - 1]) ok[W[j - 1]]++;
        i--;
        j--;
      } else if (i && C[i][j] === C[i - 1][j] + 1) {
        i--;
        e++;
      } else j--;
    }
    M.forEach((x, i) => {
      const r = tot[i] ? ok[i] / tot[i] : 1;
      x.e = r > 0.99 ? 'ok' : r >= 0.6 ? 'near' : 'ko';
    });
    if (e > 2) plus.push('…');
  } else {
    const T = [],
      W = [];
    A.forEach((w, i) => {
      for (const x of norm(w, lang).split(' ').filter(Boolean)) {
        T.push(x);
        W.push(i);
      }
    });
    const c = norm(att, lang).split(' ').filter(Boolean);
    if (c.length !== T.length || c.some((x, i) => x !== T[i])) {
      /* contraction à cheval sur deux mots : on garde le découpage par mot */
    }
    for (const o of aligne(
      norm(dit, lang)
        .split(' ')
        .filter((x) => x && (!EUH.test(x) || T.includes(x))),
      T,
      l,
    )) {
      if (o.t[0] === o.t[1]) {
        if (o.d) plus.push(o.d);
        continue;
      }
      for (let k = o.t[0]; k < o.t[1]; k++) {
        const x = M[W[k]],
          e = o.s === 1 ? 'ok' : o.s ? 'near' : 'ko';
        if (e === 'ko' || (e === 'near' && x.e === 'ok')) x.e = e;
        if (e !== 'ok' && o.d) x.d = x.d ? x.d + ' ' + o.d : o.d;
      }
    }
  }
  const ko = M.filter((x) => x.e === 'ko').length,
    near = M.filter((x) => x.e === 'near').length,
    n = M.length;
  return {
    mots: M,
    plus,
    note: 1 - (ko + near * 0.5 + plus.length * 0.7) / n,
    v: !ko && !near && !plus.length ? 2 : !ko && !plus.length && near === 1 && n >= 3 ? 1 : 0,
  };
}
/* seule la première proposition du micro compte : les suivantes sont des suppositions */
const juger = (dit, phrases, lang, net) => {
  dit = dit.normalize('NFC').replace(/i\u0307/g, 'i');
  const r = phrases.map((p) => jugeUn(dit, p, lang)).sort((a, b) => b.v - a.v || b.note - a.note)[0];
  if (r.v === 2 && net > 0 && net < 0.45) {
    r.v = 1;
    r.flou = 1;
  }
  return r;
};
