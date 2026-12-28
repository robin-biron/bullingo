// Sons, musiques d'ambiance et accent français. Tout est synthétisé, sauf les vrais enregistrements de Wikimedia Commons (licences libres).
window.Son = (() => {
  let ac,
    out,
    mus,
    piste,
    salle,
    timer,
    cur = 0,
    step = 0,
    next = 0,
    on = { fx: true, mus: 1 },
    muted = true;
  const ctx = () => {
    if (!ac) {
      const K = window.AudioContext || window.webkitAudioContext;
      if (!K) return null;
      ac = new K();
      out = ac.createGain();
      out.gain.value = 0.5;
      out.connect(ac.destination);
      mus = ac.createGain();
      mus.gain.value = 0;
      mus.connect(ac.destination);
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  };
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  function note(m, t, d, type, vol, bus, slide) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz(m), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(hz(slide), t + d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + d + 0.03);
  }
  let nz;
  function hit(t, d, vol, f, bus) {
    if (!nz) {
      nz = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
      const a = nz.getChannelData(0);
      for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource(),
      b = ac.createBiquadFilter(),
      g = ac.createGain();
    s.buffer = nz;
    b.type = 'bandpass';
    b.frequency.value = f;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b).connect(g).connect(bus);
    s.start(t);
    s.stop(t + d);
  }
  // chaque effet : [note, départ, durée, timbre, volume, glissé]
  const FX = {
    tap: [[76, 0, 0.06, 'triangle', 0.22]],
    pose: [
      [72, 0, 0.07, 'sine', 0.3],
      [79, 0.03, 0.06, 'sine', 0.18],
    ],
    retire: [[72, 0, 0.08, 'sine', 0.25, 65]],
    page: [
      [67, 0, 0.07, 'triangle', 0.2],
      [74, 0.05, 0.08, 'triangle', 0.2],
    ],
    aide: [
      [79, 0, 0.1, 'sine', 0.22],
      [83, 0.08, 0.14, 'sine', 0.22],
    ],
    bon: [
      [72, 0, 0.12, 'triangle', 0.35],
      [76, 0.08, 0.12, 'triangle', 0.35],
      [79, 0.16, 0.12, 'triangle', 0.35],
      [84, 0.24, 0.28, 'triangle', 0.35],
    ],
    faux: [
      [58, 0, 0.2, 'sawtooth', 0.14, 54],
      [51, 0.16, 0.34, 'sawtooth', 0.14, 45],
    ],
    perdu: [
      [64, 0, 0.22, 'triangle', 0.3],
      [60, 0.2, 0.22, 'triangle', 0.3],
      [57, 0.4, 0.22, 'triangle', 0.3],
      [52, 0.6, 0.6, 'triangle', 0.3],
    ],
    coffre: [
      [60, 0, 0.1, 'square', 0.1],
      [64, 0.1, 0.1, 'square', 0.1],
      [67, 0.2, 0.1, 'square', 0.1],
      [72, 0.3, 0.16, 'square', 0.12],
      [76, 0.46, 0.16, 'triangle', 0.3],
      [79, 0.56, 0.16, 'triangle', 0.3],
      [84, 0.66, 0.5, 'triangle', 0.35],
      [88, 0.74, 0.5, 'sine', 0.2],
    ],
    meuh: [
      [53, 0, 0.22, 'sawtooth', 0.1, 57],
      [57, 0.18, 0.62, 'sawtooth', 0.11, 50],
      [41, 0, 0.8, 'triangle', 0.3, 40],
    ],
    hennit: [
      [81, 0, 0.16, 'sawtooth', 0.07, 86],
      [86, 0.14, 0.12, 'sawtooth', 0.08, 80],
      [83, 0.25, 0.12, 'sawtooth', 0.08, 77],
      [80, 0.36, 0.12, 'sawtooth', 0.07, 74],
      [76, 0.47, 0.3, 'sawtooth', 0.06, 64],
    ],
    cot: [
      [74, 0, 0.07, 'square', 0.07, 69],
      [74, 0.15, 0.07, 'square', 0.07, 69],
      [72, 0.32, 0.1, 'square', 0.08, 84],
      [84, 0.41, 0.22, 'square', 0.07, 71],
    ],
    glou: [
      [64, 0, 0.07, 'triangle', 0.3, 74],
      [70, 0.08, 0.07, 'triangle', 0.3, 60],
      [66, 0.16, 0.07, 'triangle', 0.3, 75],
      [70, 0.24, 0.07, 'triangle', 0.3, 60],
      [65, 0.32, 0.07, 'triangle', 0.3, 73],
      [68, 0.4, 0.16, 'triangle', 0.3, 55],
    ],
    bee: [
      [67, 0, 0.12, 'sawtooth', 0.09, 69],
      [69, 0.1, 0.1, 'sawtooth', 0.09, 66],
      [69, 0.19, 0.1, 'sawtooth', 0.09, 66],
      [69, 0.28, 0.1, 'sawtooth', 0.09, 66],
      [68, 0.37, 0.24, 'sawtooth', 0.08, 62],
    ],
    groin: [
      [43, 0, 0.13, 'sawtooth', 0.16, 48],
      [38, 0.02, 0.12, 'square', 0.07, 42],
      [43, 0.22, 0.16, 'sawtooth', 0.16, 50],
      [38, 0.24, 0.15, 'square', 0.07, 44],
    ],
    piece: [
      [88, 0, 0.06, 'square', 0.09],
      [93, 0.06, 0.22, 'square', 0.09],
    ],
    energie: [[60, 0, 0.3, 'sawtooth', 0.1, 84]],
  };
  function fx(n) {
    if (!on.fx || !ctx()) return;
    const t = ac.currentTime + 0.005;
    for (const [m, d, l, w, v, s] of FX[n] || FX.tap) note(m, t + d, l, w, v, out, s);
    if (n === 'faux') hit(t, 0.12, 0.12, 300, out);
  }
  // musiques originales : mélodie et basse en croches, 0 = silence
  const M = [
    null,
    {
      nom: 'Balade',
      bpm: 88,
      w: 'triangle',
      v: 0.16,
      mel: [
        76, 0, 79, 0, 81, 0, 79, 76, 74, 0, 72, 0, 74, 0, 0, 0, 76, 0, 79, 0, 84, 0, 81, 79, 76, 0, 74, 0, 72, 0, 0, 0, 77, 0, 81, 0, 84, 0,
        81, 77, 76, 0, 79, 0, 76, 0, 0, 0, 74, 0, 77, 0, 76, 0, 74, 71, 72, 0, 0, 0, 67, 0, 0, 0,
      ],
      bas: [48, 55, 60, 55, 45, 52, 57, 52, 48, 55, 60, 55, 45, 52, 57, 52, 41, 48, 53, 48, 48, 55, 60, 55, 43, 50, 55, 50, 48, 55, 60, 55],
      bw: 'sine',
      bv: 0.2,
      dr: 0,
    },
    {
      nom: 'Arcade',
      bpm: 140,
      w: 'square',
      v: 0.06,
      mel: [
        69, 72, 76, 72, 81, 0, 79, 76, 77, 0, 76, 74, 76, 0, 0, 0, 67, 71, 74, 71, 79, 0, 77, 74, 76, 0, 74, 72, 74, 0, 0, 0, 65, 69, 72,
        69, 77, 0, 76, 72, 74, 76, 77, 79, 81, 0, 79, 0, 76, 0, 71, 0, 74, 72, 71, 68, 69, 0, 81, 0, 69, 0, 0, 0,
      ],
      bas: [45, 45, 57, 45, 45, 45, 57, 45, 43, 43, 55, 43, 43, 43, 55, 43, 41, 41, 53, 41, 41, 41, 53, 41, 40, 40, 52, 40, 45, 45, 57, 45],
      bw: 'triangle',
      bv: 0.2,
      dr: 1,
    },
    {
      nom: 'Soleil',
      bpm: 116,
      w: 'sine',
      v: 0.2,
      mel: [
        0, 79, 0, 76, 79, 0, 83, 0, 81, 0, 79, 0, 76, 0, 0, 0, 0, 77, 0, 74, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 0, 0, 0, 76, 0, 72, 76, 0,
        79, 0, 77, 0, 76, 0, 72, 0, 74, 76, 77, 0, 74, 0, 71, 0, 67, 0, 72, 0, 0, 76, 0, 0, 79, 0,
      ],
      bas: [48, 0, 55, 48, 45, 0, 52, 45, 50, 0, 57, 50, 43, 0, 50, 43, 48, 0, 55, 48, 45, 0, 52, 45, 50, 0, 43, 0, 48, 0, 55, 0],
      bw: 'triangle',
      bv: 0.24,
      dr: 2,
    },
    // d'après l'esprit du Miserere mei, Deus d'Allegri (XVIIe siècle, domaine public) : chœur, plain-chant, puis voix soliste
    {
      nom: 'Miserere',
      url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/d/d7/Allegri_-_Miserere_Mei%2C_Deus_-_Ensamble_Esc%C3%A9nico_Vocal_%28audio%29.ogg/Allegri_-_Miserere_Mei%2C_Deus_-_Ensamble_Esc%C3%A9nico_Vocal_%28audio%29.ogg.mp3',
      son: 0.3,
      bpm: 58,
      choeur: [
        [4, [43, 58, 62, 67, 74]],
        [2, [43, 58, 62, 67, 74]],
        [2, [39, 58, 63, 67, 75]],
        [4, [38, 57, 62, 66, 74]],
        [3, [43, 58, 62, 67, 70]],
        [3, [41, 57, 60, 65, 72]],
        [4, [46, 58, 62, 65, 74]],
        [2, [39, 55, 58, 63, 70]],
        [2, [36, 55, 60, 63, 67]],
        [4, [38, 57, 62, 66, 69]],
        [5, [43, 55, 62, 67, 71]],
        [1, [50, 62]],
        [1, [50, 62]],
        [1, [50, 62]],
        [1.5, [51, 63]],
        [1, [50, 62]],
        [1, [48, 60]],
        [2, [50, 62]],
        [1, [46, 58]],
        [1, [48, 60]],
        [1, [46, 58]],
        [1.5, [45, 57]],
        [3.5, [43, 55]],
        [
          4,
          [43, 58, 62, 67],
          [
            [74, 0, 2],
            [79, 2, 2],
          ],
        ],
        [
          4,
          [39, 58, 63, 67],
          [
            [79, 0, 3],
            [82, 3, 1],
          ],
        ],
        [
          5,
          [36, 60, 63, 67],
          [
            [84, 0, 3.5],
            [82, 3.5, 0.75],
            [81, 4.25, 0.75],
          ],
        ],
        [
          4,
          [38, 57, 62, 66],
          [
            [81, 0, 1.5],
            [79, 1.5, 1],
            [78, 2.5, 1.5],
          ],
        ],
        [6, [43, 55, 62, 67], [[79, 0, 5.5]]],
      ],
    },
  ];
  M.push(
    {
      nom: 'Rorate Caeli',
      url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/f/f8/Rorate_Caeli_~_Gregorian_Chant.ogg/Rorate_Caeli_~_Gregorian_Chant.ogg.mp3',
      son: 0.55,
      bpm: 58,
      choeur: M[4].choeur,
    },
    {
      nom: 'Piano',
      url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/5/57/Relaxing-piano-music-351844.wav/Relaxing-piano-music-351844.wav.mp3',
      son: 0.3,
    },
    // Korobeïniki, chanson populaire russe de 1861 (domaine public), l'air rendu célèbre par Tetris. Arrangement de Bullingo.
    {
      nom: 'Air de Tetris',
      bpm: 144,
      w: 'square',
      v: 0.055,
      mel: [
        76, 0, 71, 72, 74, 0, 72, 71, 69, 0, 69, 72, 76, 0, 74, 72, 71, 0, 0, 72, 74, 0, 76, 0, 72, 0, 69, 0, 69, 0, 0, 0, 74, 0, 0, 77, 81,
        0, 79, 77, 76, 0, 0, 72, 76, 0, 74, 72, 71, 0, 71, 72, 74, 0, 76, 0, 72, 0, 69, 0, 69, 0, 0, 0,
      ],
      bas: [40, 52, 40, 52, 45, 57, 45, 57, 40, 52, 44, 52, 45, 57, 45, 47, 38, 50, 38, 50, 36, 48, 36, 48, 40, 52, 44, 52, 45, 57, 45, 45],
      bw: 'triangle',
      bv: 0.22,
      dr: 1,
    },
    {
      nom: 'Trance',
      bpm: 136,
      trance: [
        [57, 60, 64, 69],
        [53, 57, 60, 65],
        [48, 55, 60, 64],
        [55, 59, 62, 67],
        [57, 60, 64, 69],
        [53, 57, 60, 69],
        [50, 57, 62, 65],
        [52, 56, 59, 64],
      ],
    },
    // deux pièces originales, dans l'esprit d'une mandoline sicilienne et d'un vieux manoir
    {
      nom: 'Mandoline',
      bpm: 92,
      w: 'triangle',
      v: 0.2,
      trem: 3,
      mel: [
        69, 0, 0, 0, 74, 76, 77, 0, 0, 0, 76, 74, 73, 0, 0, 0, 76, 0, 69, 0, 0, 0, 0, 0, 70, 0, 0, 0, 74, 0, 79, 0, 0, 0, 77, 76, 77, 0, 76,
        0, 73, 0, 74, 0, 0, 0, 0, 0, 81, 0, 0, 0, 79, 77, 79, 0, 0, 0, 77, 76, 77, 0, 0, 0, 74, 0, 72, 0, 0, 0, 0, 0, 70, 0, 69, 0, 67, 0,
        69, 0, 0, 0, 73, 0, 74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ],
      bas: [
        50, 57, 62, 50, 57, 62, 45, 57, 61, 45, 57, 61, 43, 55, 58, 43, 55, 58, 45, 57, 61, 50, 57, 62, 53, 57, 60, 48, 55, 60, 50, 57, 62,
        53, 57, 60, 43, 55, 58, 45, 57, 61, 50, 57, 62, 50, 57, 0,
      ],
      bw: 'triangle',
      bv: 0.22,
      dr: 0,
    },
    {
      nom: 'Manoir',
      bpm: 108,
      w: 'square',
      v: 0.13,
      sec: 0.5,
      mel: [
        64, 0, 0, 67, 0, 0, 71, 0, 70, 0, 0, 67, 0, 0, 64, 0, 63, 0, 0, 66, 0, 0, 71, 0, 69, 0, 66, 0, 63, 0, 0, 0, 64, 0, 0, 67, 0, 0, 72,
        0, 71, 0, 0, 67, 0, 0, 76, 0, 75, 0, 72, 0, 69, 0, 66, 0, 64, 0, 0, 0, 52, 0, 0, 0,
      ],
      bas: [40, 47, 40, 47, 40, 46, 40, 46, 39, 47, 39, 47, 42, 45, 47, 47, 40, 47, 45, 48, 43, 47, 40, 47, 41, 45, 47, 47, 40, 47, 40, 0],
      bw: 'sawtooth',
      bv: 0.11,
      dr: 2,
    },
  );
  /* vrais enregistrements : téléchargés une fois, gardés sur l'appareil (IndexedDB), chœur synthétisé en secours */
  let el,
    elI = 0,
    fondu,
    dire = () => {},
    famille = () => '';
  const panne = {};
  const base = () =>
    new Promise((ok, ko) => {
      const q = indexedDB.open('bullingo-sons', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('s');
      q.onsuccess = () => ok(q.result);
      q.onerror = ko;
    });
  async function disque(m) {
    let d;
    try {
      d = await base();
      const b = await new Promise((ok, ko) => {
        const q = d.transaction('s').objectStore('s').get(m.url);
        q.onsuccess = () => ok(q.result);
        q.onerror = ko;
      });
      if (b) return b;
    } catch {}
    dire('Chargement de la musique, une seule fois…');
    let b;
    if (m.url.startsWith('fam:')) {
      const f = famille();
      if (!f) throw 0;
      const x = await fetch(f + '/sons/' + m.url.slice(4) + '.json');
      if (!x.ok) throw 0;
      const s = await x.json();
      if (typeof s !== 'string') throw 0;
      b = new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' });
    } else {
      const x = await fetch(m.url);
      if (!x.ok) throw 0;
      b = await x.blob();
    }
    if (b.size < 1e4) throw 0;
    try {
      d.transaction('s', 'readwrite').objectStore('s').put(b, m.url);
    } catch {}
    return b;
  }
  function vers(a, v, fin) {
    clearInterval(fondu);
    fondu = setInterval(() => {
      const n = a.volume + Math.sign(v - a.volume) * 0.03;
      if (Math.abs(v - a.volume) <= 0.03) {
        a.volume = v;
        clearInterval(fondu);
        fin && fin();
      } else a.volume = Math.max(0, Math.min(1, n));
    }, 50);
  }
  function taire(net) {
    if (!el) return;
    const a = el;
    if (net) {
      clearInterval(fondu);
      a.pause();
      a.volume = 0;
    } else vers(a, 0, () => a.pause());
  }
  async function joue(i) {
    try {
      if (!el || elI !== i) {
        taire(true);
        el = null;
        elI = i;
        const b = await disque(M[i]);
        if (elI !== i || el) return;
        el = new Audio(URL.createObjectURL(b));
        el.loop = true;
        el.volume = 0;
      }
      if (cur !== i) return;
      await el.play();
      if (cur !== i) return taire(true);
      vers(el, M[i].son);
    } catch (e) {
      if (elI === i && !el) elI = 0;
      if (cur !== i) return;
      cur = 0;
      if (e?.name !== 'NotAllowedError') {
        panne[i] = Date.now();
        dire('Pas d’Internet : musique de secours en attendant');
        music(true);
      }
    }
  }
  // voix chantée : deux timbres légèrement désaccordés, filtre « ah », léger vibrato, entrée et sortie douces
  function voix(m, t, d, vol, bus) {
    const g = ac.createGain(),
      f = ac.createBiquadFilter(),
      k = ac.createBiquadFilter(),
      v = ac.createOscillator(),
      vg = ac.createGain(),
      fin = t + d + 0.9;
    f.type = 'lowpass';
    f.frequency.value = Math.min(2600, 700 + hz(m) * 1.3);
    k.type = 'peaking';
    k.frequency.value = 850;
    k.Q.value = 1.1;
    k.gain.value = 7;
    v.frequency.value = 4.8;
    vg.gain.value = 7;
    v.connect(vg);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.55, d * 0.45));
    g.gain.setValueAtTime(vol, t + d - 0.05);
    g.gain.linearRampToValueAtTime(0, t + d + 0.8);
    for (const [w, c, a] of [
      ['sawtooth', -6, 0.35],
      ['triangle', 5, 0.8],
    ]) {
      const o = ac.createOscillator(),
        x = ac.createGain();
      o.type = w;
      o.frequency.value = hz(m);
      o.detune.value = c;
      vg.connect(o.detune);
      x.gain.value = a;
      o.connect(x).connect(f);
      o.start(t);
      o.stop(fin);
    }
    f.connect(k).connect(g).connect(bus);
    v.start(t);
    v.stop(fin);
  }
  function eglise() {
    // réverbération longue, calculée une seule fois
    if (salle) return salle;
    const n = (ac.sampleRate * 3) | 0,
      b = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const a = b.getChannelData(c);
      let y = 0;
      for (let i = 0; i < n; i++) {
        y += (Math.random() * 2 - 1 - y) * 0.35;
        a[i] = y * (1 - i / n) ** 2.6;
      }
    }
    return (salle = b);
  }
  function chant(m) {
    const q = 60 / m.bpm;
    if (next < ac.currentTime) next = ac.currentTime + 0.1;
    while (next < ac.currentTime + 0.6) {
      const [d, ac1, solo] = m.choeur[step % m.choeur.length];
      const seul = ac1.length < 3;
      ac1.forEach((n, i) => voix(n, next, d * q, seul ? 0.075 : i === 0 ? 0.06 : 0.04, piste));
      (solo || []).forEach(([n, a, l]) => voix(n, next + a * q, l * q, 0.05, piste));
      next += d * q;
      step++;
    }
  }
  // trance : grosse caisse à chaque temps, basse roulante, arpège filtré qui s'ouvre et se ferme, nappe
  let filtre;
  function trance(m) {
    const q = 15 / m.bpm;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    if (step === 0 || !filtre || filtre.but !== piste) {
      filtre = ac.createBiquadFilter();
      filtre.type = 'lowpass';
      filtre.Q.value = 5;
      filtre.connect(piste);
      filtre.but = piste;
    }
    while (next < ac.currentTime + 0.35) {
      const s = step % 16,
        c = m.trance[(step >> 4) % m.trance.length],
        tour = step % 256;
      filtre.frequency.setValueAtTime(500 + 2300 * (0.5 - 0.5 * Math.cos((tour / 256) * 2 * Math.PI)), next);
      if (s % 4 === 0) note(48, next, 0.16, 'sine', 0.5, piste, 24);
      else note(c[0] - 24, next, q * 0.9, 'sawtooth', 0.07, piste);
      if (s % 4 === 2) hit(next, 0.06, 0.07, 8000, piste);
      if (s % 8 === 4) hit(next, 0.12, 0.1, 1700, piste);
      note(c[[0, 2, 1, 3, 2, 1, 3, 2][step % 8]] + (step % 32 > 23 ? 24 : 12), next, q * 1.6, 'sawtooth', 0.07, filtre);
      if (s === 0)
        for (const n of c) {
          note(n, next + 0.04, q * 15, 'sawtooth', 0.018, filtre);
          note(n + 0.09, next + 0.04, q * 15, 'sawtooth', 0.018, filtre);
        }
      next += q;
      step++;
    }
  }
  function tick() {
    let m = M[cur];
    if (!m || !ac) return;
    if (!m.mel && !m.choeur && !m.trance) m = M[1];
    if (m.choeur) return chant(m);
    if (m.trance) return trance(m);
    const e = 30 / m.bpm;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.35) {
      const n = m.mel[step % m.mel.length],
        b = step % 2 ? 0 : m.bas[(step / 2) % m.bas.length];
      if (n && m.trem) {
        let k = 1;
        while (k < 6 && !m.mel[(step + k) % m.mel.length]) k++;
        for (let i = 0; i < k * m.trem; i++) note(n, next + (i * e) / m.trem, (e / m.trem) * 1.3, m.w, m.v * (i ? 0.62 : 1), piste);
      } else if (n) note(n, next, e * 1.9 * (m.sec || 1), m.w, m.v, piste);
      if (b) note(b, next, e * 1.8, m.bw, m.bv, piste);
      if (m.dr === 1) {
        if (step % 4 === 0) note(40, next, 0.12, 'sine', 0.4, piste, 26);
        if (step % 4 === 2) hit(next, 0.08, 0.09, 1800, piste);
        if (step % 2) hit(next, 0.03, 0.04, 7000, piste);
      }
      if (m.dr === 2) {
        hit(next, 0.04, step % 4 === 0 ? 0.07 : 0.035, 6500, piste);
        if ([0, 3, 6, 10, 12].includes(step % 16)) hit(next, 0.03, 0.1, 2600, piste);
      }
      next += e;
      step++;
    }
  }
  function music(play) {
    // play : vrai quand on se promène dans l'application
    const want = play && on.mus ? on.mus : 0;
    if (want === cur) return;
    if (want && !ctx()) return;
    clearInterval(timer);
    if (ac) {
      mus.gain.cancelScheduledValues(ac.currentTime);
      mus.gain.setTargetAtTime(want ? 0.55 : 0, ac.currentTime, 0.12);
    }
    const vrai = want && M[want].url && !(Date.now() - panne[want] < 60000);
    if (el && !(vrai && elI === want)) taire();
    if (piste) {
      const x = piste;
      piste = null;
      x.gain.setTargetAtTime(0, ac.currentTime, 0.15);
      setTimeout(() => x.disconnect(), 900);
    }
    if (vrai) {
      cur = want;
      joue(want);
      return;
    }
    if (want) {
      piste = ac.createGain();
      piste.connect(mus);
      if (M[want].choeur) {
        const c = ac.createConvolver(),
          w = ac.createGain();
        c.buffer = eglise();
        w.gain.value = 0.9;
        piste.connect(c).connect(w).connect(mus);
      }
      step = 0;
      next = ac.currentTime + 0.15;
      timer = setInterval(tick, 110);
    }
    cur = want;
    if (want) tick();
  }
  // écriture à la française, lue par la voix française : c'est ce qui donne l'accent
  const V = 'aeiouyàéèêôöüåäıœ';
  function accent(t, lang) {
    let s = t.toLowerCase().replace(/’/g, "'");
    const r = (a, b) => {
      s = s.replace(a, b);
    };
    if (lang.startsWith('tr')) {
      s = t.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
      r(/ğ/g, '');
      r(/c/g, 'dj');
      r(/ç/g, 'tch');
      r(/ş/g, 'ch');
      r(/u/g, 'ou');
      r(/ü/g, 'u');
      r(/[ıö]/g, 'eu');
      r(/e(?!u)/g, 'é');
      r(/g(?=[éiu])/g, 'gu');
      r(/([aéioueu])s(?=[aéiou])/g, '$1ss');
      r(/([aéio]|ou)([nm])(?=[^aéiouynm]|$)/g, '$1$2e');
      r(/([bdgkprst])(?=[\s.,?!]|$)/g, '$1e');
    } else if (lang.startsWith('it')) {
      r(/gli(?=[aeou])/g, 'li');
      r(/sc(?=[ei])/g, 'ch');
      r(/cc?i(?=[aou])/g, 'tch');
      r(/gg?i(?=[aou])/g, 'dj');
      r(/cc?(?=[eièé])/g, 'tch');
      r(/gg?(?=[eièé])/g, 'dj');
      r(/([^t]|^)ch/g, '$1k');
      r(/gh/g, 'gu');
      r(/zz?/g, 'dz');
      r(/qu/g, 'kou');
      r(/u/g, 'ou');
      r(/ooou|oou/g, 'ou');
      r(/e/g, 'é');
      r(/([aéio])([nm])(?=[^aéiouynmh])/g, '$1$2e');
    } else if (lang.startsWith('sv')) {
      r(/(sj|skj|stj)/g, 'ch');
      r(/sk(?=[eiyäö])/g, 'ch');
      r(/(tj|kj)/g, 'tch');
      r(/k(?=[eiyäö])/g, 'tch');
      r(/g(?=[eiyäö])/g, 'y');
      r(/rs/g, 'rch');
      r(/j/g, 'y');
      r(/o/g, 'ou');
      r(/å/g, 'o');
      r(/ä/g, 'è');
      r(/ö/g, 'eu');
      r(/([aeiouyè])([nm])(?=[^aeiouynm]|$)/g, '$1$2e');
      r(/([bdgkprst])(?=[\s.,?!]|$)/g, '$1e');
    }
    return s;
  }
  return {
    fx,
    music,
    accent,
    titres: M.map((m) => m?.nom),
    set(o) {
      Object.assign(on, o);
      if ('mus' in o && cur) {
        const c = cur;
        cur = -1;
        music(true);
      }
    },
    unlock: () => ctx(),
    sur(f, g) {
      dire = f;
      famille = g;
    },
    prive: (i) => !!M[i]?.url?.startsWith('fam:'),
    pause() {
      music(false);
      taire(true);
      ac?.suspend?.().catch(() => {});
    },
  };
})();
