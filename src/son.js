// Sons, musiques d'ambiance et accent français. Tout est synthétisé : aucun enregistrement.
window.Son = (() => {
  let ac,
    out,
    mus,
    piste,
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
    // emplacements 4 à 7 : anciennes musiques retirées. Ne pas décaler les suivantes, les réglages des joueurs gardent le numéro.
    null,
    null,
    null,
    null,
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
    // airs du domaine public, arrangements de Keskidi
    // Offenbach, 1858
    {
      nom: 'French cancan',
      bpm: 150,
      w: 'square',
      v: 0.06,
      bw: 'triangle',
      bv: 0.22,
      dr: 1,
      mel: [
        72, 0, 0, 0, 74, 77, 76, 74, 79, 0, 79, 0, 79, 81, 76, 77, 74, 0, 74, 0, 74, 77, 76, 74, 72, 84, 83, 81, 79, 77, 76, 74, 72, 0, 0,
        0, 74, 77, 76, 74, 79, 0, 79, 0, 79, 81, 76, 77, 74, 0, 74, 0, 74, 77, 76, 74, 72, 0, 79, 0, 74, 0, 76, 0,
      ],
      bas: [48, 55, 47, 55, 48, 55, 48, 55, 43, 50, 43, 50, 48, 55, 43, 50, 48, 55, 47, 55, 48, 55, 48, 55, 43, 50, 43, 50, 48, 55, 43, 43],
    },
    // Beethoven, 1810
    {
      nom: 'Lettre à Élise',
      bpm: 128,
      w: 'triangle',
      v: 0.17,
      bw: 'sine',
      bv: 0.2,
      dr: 0,
      mel: [
        76, 75, 76, 71, 74, 72, 69, 0, 0, 60, 64, 69, 71, 0, 0, 64, 68, 71, 72, 0, 0, 64, 76, 75, 76, 75, 76, 71, 74, 72, 69, 0, 0, 60, 64,
        69, 71, 0, 0, 64, 72, 71, 69, 0, 0, 0, 76, 75, 76, 75, 76, 71, 74, 72, 69, 0, 0, 60, 64, 69, 71, 0, 0, 64, 68, 71, 72, 0, 0, 64, 76,
        75, 76, 75, 76, 71, 74, 72, 69, 0, 0, 60, 64, 69, 71, 0, 0, 64, 72, 71, 69, 0, 0, 71, 72, 74, 76, 0, 0, 67, 77, 76, 74, 0, 0, 65,
        76, 74, 72, 0, 0, 64, 74, 72, 71, 0, 0, 64, 76, 0, 0, 64, 76, 0, 0, 75, 76, 0, 0, 75, 76, 75,
      ],
      bas: [
        0, 0, 0, 45, 52, 57, 40, 52, 56, 45, 52, 57, 0, 0, 0, 45, 52, 57, 40, 52, 56, 45, 52, 57, 0, 0, 0, 45, 52, 57, 40, 52, 56, 45, 52,
        57, 0, 0, 0, 45, 52, 57, 40, 52, 56, 45, 52, 57, 48, 55, 60, 43, 55, 59, 45, 52, 57, 40, 52, 0, 0, 0, 0, 0, 0, 0,
      ],
    },
    // Air anglais du XVIᵉ siècle
    {
      nom: 'Greensleeves',
      bpm: 190,
      w: 'triangle',
      v: 0.16,
      bw: 'triangle',
      bv: 0.17,
      dr: 0,
      mel: [
        72, 0, 0, 0, 74, 0, 76, 0, 0, 77, 76, 0, 74, 0, 0, 0, 71, 0, 67, 0, 0, 69, 71, 0, 72, 0, 0, 0, 69, 0, 69, 0, 0, 68, 69, 0, 71, 0, 0,
        0, 68, 0, 64, 0, 0, 0, 69, 0, 72, 0, 0, 0, 74, 0, 76, 0, 0, 77, 76, 0, 74, 0, 0, 0, 71, 0, 67, 0, 0, 69, 71, 0, 72, 0, 0, 71, 69, 0,
        68, 0, 0, 66, 68, 0, 69, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 79, 0, 0, 0, 0, 0, 79, 0, 0, 78, 76, 0, 74, 0, 0, 0, 71, 0, 67, 0, 0, 69,
        71, 0, 72, 0, 0, 0, 69, 0, 69, 0, 0, 68, 69, 0, 71, 0, 0, 0, 68, 0, 64, 0, 0, 0, 0, 0, 79, 0, 0, 0, 0, 0, 79, 0, 0, 78, 76, 0, 74,
        0, 0, 0, 71, 0, 67, 0, 0, 69, 71, 0, 72, 0, 0, 71, 69, 0, 68, 0, 0, 66, 68, 0, 69, 0, 0, 0, 0, 0, 0, 0, 0, 0, 69, 0,
      ],
      bas: [
        45, 52, 57, 48, 55, 60, 43, 50, 55, 43, 50, 55, 45, 52, 57, 41, 48, 53, 40, 47, 52, 40, 47, 52, 45, 52, 57, 48, 55, 60, 43, 50, 55,
        43, 50, 55, 45, 52, 57, 40, 47, 52, 45, 52, 57, 45, 52, 57, 48, 55, 60, 48, 55, 60, 43, 50, 55, 43, 50, 55, 45, 52, 57, 41, 48, 53,
        40, 47, 52, 40, 47, 52, 48, 55, 60, 48, 55, 60, 43, 50, 55, 43, 50, 55, 45, 52, 57, 40, 47, 52, 45, 52, 57, 45, 52, 0,
      ],
    },
    // Grieg, 1875
    {
      nom: 'Le roi de la montagne',
      bpm: 126,
      w: 'square',
      v: 0.07,
      sec: 0.6,
      bw: 'triangle',
      bv: 0.24,
      dr: 2,
      mel: [
        59, 61, 62, 64, 66, 62, 66, 0, 65, 61, 65, 0, 64, 60, 64, 0, 59, 61, 62, 64, 66, 62, 66, 71, 69, 66, 62, 66, 69, 0, 0, 0, 59, 61,
        62, 64, 66, 62, 66, 0, 65, 61, 65, 0, 64, 60, 64, 0, 59, 61, 62, 64, 66, 62, 66, 71, 69, 66, 62, 66, 69, 0, 0, 0, 66, 68, 70, 71,
        73, 70, 73, 0, 74, 70, 74, 0, 73, 70, 73, 0, 66, 68, 70, 71, 73, 70, 73, 0, 74, 70, 74, 0, 73, 0, 0, 0, 66, 68, 70, 71, 73, 70, 73,
        0, 74, 70, 74, 0, 73, 70, 73, 0, 66, 68, 70, 71, 73, 70, 73, 0, 74, 70, 74, 0, 73, 0, 0, 0,
      ],
      bas: [
        47, 54, 47, 54, 49, 54, 48, 55, 47, 54, 47, 54, 50, 57, 50, 57, 47, 54, 47, 54, 49, 54, 48, 55, 47, 54, 47, 54, 50, 57, 50, 57, 42,
        49, 42, 49, 46, 53, 42, 49, 42, 49, 42, 49, 46, 53, 42, 42, 42, 49, 42, 49, 46, 53, 42, 49, 42, 49, 42, 49, 46, 53, 42, 42,
      ],
    },
    // Mozart, vers 1783
    {
      nom: 'Marche turque',
      bpm: 230,
      w: 'square',
      v: 0.055,
      sec: 0.8,
      bw: 'triangle',
      bv: 0.2,
      dr: 0,
      mel: [
        71, 69, 68, 69, 72, 0, 0, 0, 74, 72, 71, 72, 76, 0, 0, 0, 77, 76, 75, 76, 83, 81, 80, 81, 83, 81, 80, 81, 84, 0, 0, 0, 81, 0, 84, 0,
        83, 0, 81, 0, 79, 0, 81, 0, 83, 0, 81, 0, 79, 0, 81, 0, 83, 0, 81, 0, 79, 0, 78, 0, 76, 0, 0, 0,
      ],
      bas: [0, 0, 45, 52, 52, 52, 45, 52, 52, 52, 45, 52, 45, 52, 45, 52, 52, 52, 40, 52, 52, 52, 40, 52, 52, 52, 40, 52, 47, 47, 40, 0],
    },
    // morceaux rythmés, joués par groove()
    // Morceau original
    {
      nom: 'Néon',
      bpm: 124,
      pompe: 1,
      creux: 1,
      k: 'x...x...x...x...',
      s: '....x.......x...',
      h: '..o...o...o...o.',
      b: '..0...0...0...00',
      a: 'x.....x.....x...',
      al: 4,
      acc: [
        [45, 48, 52],
        [41, 45, 48],
        [48, 52, 55],
        [43, 47, 50],
      ],
      w: 'square',
      v: 0.045,
      duo: 1,
      mel: [
        76, 0, 0, 76, 0, 0, 74, 0, 72, 0, 74, 0, 76, 0, 0, 0, 72, 0, 0, 72, 0, 0, 69, 0, 72, 0, 0, 0, 74, 0, 0, 0, 76, 0, 0, 76, 0, 0, 79,
        0, 76, 0, 74, 0, 72, 0, 0, 0, 74, 0, 0, 71, 0, 0, 74, 0, 79, 0, 0, 0, 0, 0, 0, 0,
      ],
    },
    // D’après Grieg, 1875
    {
      nom: 'Le roi de la montagne, électro',
      bpm: 128,
      k: 'x...x...x...x...',
      s: '....x.......x...',
      h: '..o...o...o...o.',
      b: '0.8.0.8.0.8.0.8.',
      bl: 1.2,
      acc: [
        [47, 50, 54],
        [47, 50, 54],
        [47, 50, 54],
        [50, 54, 57],
        [47, 50, 54],
        [47, 50, 54],
        [47, 50, 54],
        [50, 54, 57],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
        [42, 46, 49],
      ],
      w: 'square',
      v: 0.055,
      lmax: 2,
      mel: [
        59, 0, 61, 0, 62, 0, 64, 0, 66, 0, 62, 0, 66, 0, 0, 0, 65, 0, 61, 0, 65, 0, 0, 0, 64, 0, 60, 0, 64, 0, 0, 0, 59, 0, 61, 0, 62, 0,
        64, 0, 66, 0, 62, 0, 66, 0, 71, 0, 69, 0, 66, 0, 62, 0, 66, 0, 69, 0, 0, 0, 0, 0, 0, 0, 59, 0, 61, 0, 62, 0, 64, 0, 66, 0, 62, 0,
        66, 0, 0, 0, 65, 0, 61, 0, 65, 0, 0, 0, 64, 0, 60, 0, 64, 0, 0, 0, 59, 0, 61, 0, 62, 0, 64, 0, 66, 0, 62, 0, 66, 0, 71, 0, 69, 0,
        66, 0, 62, 0, 66, 0, 69, 0, 0, 0, 0, 0, 0, 0, 66, 0, 68, 0, 70, 0, 71, 0, 73, 0, 70, 0, 73, 0, 0, 0, 74, 0, 70, 0, 74, 0, 0, 0, 73,
        0, 70, 0, 73, 0, 0, 0, 66, 0, 68, 0, 70, 0, 71, 0, 73, 0, 70, 0, 73, 0, 0, 0, 74, 0, 70, 0, 74, 0, 0, 0, 73, 0, 0, 0, 0, 0, 0, 0,
        66, 0, 68, 0, 70, 0, 71, 0, 73, 0, 70, 0, 73, 0, 0, 0, 74, 0, 70, 0, 74, 0, 0, 0, 73, 0, 70, 0, 73, 0, 0, 0, 66, 0, 68, 0, 70, 0,
        71, 0, 73, 0, 70, 0, 73, 0, 0, 0, 74, 0, 70, 0, 74, 0, 0, 0, 73, 0, 0, 0, 0, 0, 0, 0,
      ],
    },
    // Morceau original
    {
      nom: 'Fusée',
      bpm: 172,
      k: 'x.........x.....',
      s: '....x.......x...',
      h: 'x.x.x.xxx.x.x.x.',
      b: '0.....0...8.0...',
      bl: 3,
      a: 'x...............',
      al: 15,
      av: 0.02,
      acc: [
        [45, 48, 52],
        [45, 48, 52],
        [41, 45, 48],
        [43, 47, 50],
      ],
      w: 'triangle',
      v: 0.13,
      echo: 0.4,
      mel: [
        81, 0, 0, 0, 0, 0, 79, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0, 0, 0, 72, 0, 74, 0, 76, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 0, 0, 0, 84, 0, 0,
        0, 81, 0, 0, 0, 0, 0, 79, 0, 0, 0, 74, 0, 0, 0, 76, 0, 0, 0, 0, 0, 0, 0,
      ],
    },
    // Morceau original
    {
      nom: 'Garage',
      bpm: 128,
      sat: 1,
      k: 'x.....x.x.x.....',
      s: '....x.......x...',
      h: 'x.x.x.x.x.x.x.x.',
      b: '0.0.0.0.0.0.0.0.',
      bw: 'triangle',
      bv: 0.2,
      g: 'o..x..o...x.o...',
      acc: [[52], [52], [55], [57], [52], [52], [48], [50]],
      w: 'sawtooth',
      v: 0.1,
      mel: [
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 76, 0, 0, 0, 79, 0, 76, 0, 74, 0, 71, 0, 74, 0, 0, 0, 76, 0, 0, 0, 79,
        0, 81, 0, 83, 0, 0, 0, 0, 0, 0, 0, 84, 0, 0, 0, 83, 0, 79, 0, 76, 0, 0, 0, 79, 0, 0, 0, 81, 0, 0, 0, 78, 0, 74, 0, 78, 0, 0, 0, 0,
        0, 0, 0,
      ],
    },
    // Morceau original
    {
      nom: 'Tonnerre',
      bpm: 158,
      sat: 1,
      gv: 0.12,
      k: 'x.xxx.xxx.xxx.xx',
      s: '....x.......x...',
      h: 'x...x...x...x...',
      b: '0.000.000.000.00',
      bw: 'triangle',
      bv: 0.2,
      bl: 1.1,
      g: 'x.xxx.xxx.xxx.xx',
      acc: [[50], [50], [46], [48], [50], [50], [46], [45]],
      w: 'sawtooth',
      v: 0.12,
      duo: 1,
      mel: [
        74, 0, 0, 0, 77, 0, 0, 0, 81, 0, 0, 0, 79, 0, 77, 0, 76, 0, 0, 0, 77, 0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 70, 0, 0, 0, 74, 0, 0, 0,
        77, 0, 0, 0, 76, 0, 74, 0, 76, 0, 0, 0, 72, 0, 0, 0, 79, 0, 0, 0, 0, 0, 0, 0, 81, 0, 0, 0, 77, 0, 0, 0, 74, 0, 0, 0, 77, 0, 79, 0,
        81, 0, 0, 0, 82, 0, 0, 0, 81, 0, 0, 0, 0, 0, 0, 0, 82, 0, 0, 0, 81, 0, 0, 0, 77, 0, 0, 0, 74, 0, 0, 0, 73, 0, 0, 0, 76, 0, 0, 0, 81,
        0, 0, 0, 0, 0, 0, 0,
      ],
    },
    // D’après Offenbach, 1858
    {
      nom: 'French cancan, punk',
      bpm: 176,
      pas: 8,
      sat: 1,
      gv: 0.11,
      k: 'x..x..x.',
      s: '....x...',
      h: 'x.x.x.x.',
      b: '0.0.0.0.',
      bw: 'triangle',
      bv: 0.2,
      bl: 1.6,
      g: 'x.x.x.x.',
      acc: [[48], [55], [48], [48], [55], [55], [48], [55], [48], [55], [48], [48], [55], [55], [48], [55]],
      w: 'square',
      v: 0.13,
      lmax: 3,
      mel: [
        72, 0, 0, 0, 0, 0, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 79, 0, 0, 0, 79, 0, 0, 0, 79, 0, 81, 0, 76, 0, 77, 0, 74, 0, 0, 0, 74, 0, 0, 0,
        74, 0, 77, 0, 76, 0, 74, 0, 72, 0, 84, 0, 83, 0, 81, 0, 79, 0, 77, 0, 76, 0, 74, 0, 72, 0, 0, 0, 0, 0, 0, 0, 74, 0, 77, 0, 76, 0,
        74, 0, 79, 0, 0, 0, 79, 0, 0, 0, 79, 0, 81, 0, 76, 0, 77, 0, 74, 0, 0, 0, 74, 0, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 72, 0, 0, 0, 79,
        0, 0, 0, 74, 0, 0, 0, 76, 0, 0, 0,
      ],
    },
  ];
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
  // morceaux rythmés : batterie, basse, accords, guitare saturée et mélodie, en doubles croches
  let gr;
  function tenu(m, t, d, type, vol, bus, ecart = 0) {
    const o = ac.createOscillator(),
      g = ac.createGain();
    o.type = type;
    o.frequency.value = hz(m);
    o.detune.value = ecart;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setValueAtTime(vol, t + Math.max(0.01, d - 0.03));
    g.gain.linearRampToValueAtTime(0, t + d + 0.02);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + d + 0.04);
  }
  function groove(m) {
    const q = 15 / m.bpm;
    if (next < ac.currentTime) next = ac.currentTime + 0.05;
    if (!gr || gr.but !== piste) {
      const pompe = ac.createGain(),
        f = ac.createBiquadFilter(),
        pre = ac.createGain(),
        ws = ac.createWaveShaper(),
        c = ac.createBiquadFilter(),
        ap = ac.createGain();
      f.type = 'lowpass';
      f.frequency.value = 2600;
      f.Q.value = 2;
      f.connect(pompe).connect(piste);
      pre.gain.value = 5;
      ws.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * 3));
      ws.oversample = '2x';
      c.type = 'lowpass';
      c.frequency.value = 3400;
      ap.gain.value = m.gv || 0.13;
      pre.connect(ws).connect(c).connect(ap).connect(piste);
      const ampli = () => {
        const a = ac.createGain(),
          w = ac.createWaveShaper(),
          l = ac.createBiquadFilter(),
          v = ac.createGain();
        a.gain.value = 4;
        w.curve = ws.curve;
        w.oversample = '2x';
        l.type = 'lowpass';
        l.frequency.value = 4200;
        v.gain.value = 0.1;
        a.connect(w).connect(l).connect(v);
        v.connect(piste);
        v.connect(re);
        return a;
      };
      const echo = ac.createDelay(1),
        re = ac.createGain(),
        chant = ac.createGain();
      echo.delayTime.value = q * 3;
      re.gain.value = m.echo ?? 0.28;
      chant.connect(piste);
      chant.connect(re).connect(echo).connect(piste);
      gr = { but: piste, pompe, f, pre, chant, solo: m.sat && ampli() };
    }
    const X = (p, s) => (p ? p[s % p.length] : '.');
    while (next < ac.currentTime + 0.35) {
      const s = step,
        t = next,
        pas = m.pas || 16,
        c = m.acc[((s / pas) | 0) % m.acc.length],
        mes = ((s / 16) | 0) % 16,
        creux = m.creux && mes >= 8 && mes < 12;
      if (!creux && X(m.k, s) === 'x') {
        note(50, t, 0.17, 'sine', 0.5, piste, 24);
        if (m.pompe) {
          const g = gr.pompe.gain;
          g.setValueAtTime(0.25, t);
          g.linearRampToValueAtTime(1, t + q * 3);
        }
      }
      if (!creux && X(m.s, s) === 'x') {
        hit(t, 0.14, 0.32, 1700, piste);
        note(55, t, 0.08, 'triangle', 0.16, piste, 43);
      }
      if (creux && mes === 11) hit(t, 0.06, 0.05 + (s % 16) * 0.012, 1700, piste);
      if (X(m.h, s) !== '.') hit(t, X(m.h, s) === 'o' ? 0.12 : 0.035, 0.09, 8500, piste);
      const b = X(m.b, s);
      if (b !== '.' && !creux)
        note(c[0] - 12 + { 0: 0, 3: c[1] - c[0], 5: 7, 8: 12 }[b], t, q * (m.bl || 1.6), m.bw || 'sawtooth', m.bv || 0.13, piste);
      if (X(m.a, s) === 'x')
        for (const n of c) for (const e of [-7, 7]) tenu(n + 12, t, q * (m.al || 1.5), 'sawtooth', m.av || 0.028, gr.f, e);
      const g = X(m.g, s);
      if (g !== '.') {
        let l = 1;
        while (g === 'o' && l < 8 && X(m.g, s + l) === '.') l++;
        for (const n of [0, 7, 12])
          tenu(c[0] - 12 + n + (c[0] < 52 ? 12 : 0), t, q * (g === 'o' ? l * 0.97 : 0.55), 'sawtooth', 0.1, gr.pre);
      }
      const n = m.mel[s % m.mel.length];
      if (n) {
        let l = 1;
        while (l < 12 && !m.mel[(s + l) % m.mel.length]) l++;
        const d = q * Math.min(l, m.lmax || 12) * 0.92;
        tenu(n, t, d, m.w, m.v, m.sat ? gr.solo : gr.chant);
        if (m.duo) tenu(n, t, d, m.w, m.v, m.sat ? gr.solo : gr.chant, 9);
      }
      next += q;
      step++;
    }
  }
  function tick() {
    const m = M[cur];
    if (!m || !ac) return;
    if (m.trance) return trance(m);
    if (m.acc) return groove(m);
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
    if (piste) {
      const x = piste;
      piste = null;
      x.gain.setTargetAtTime(0, ac.currentTime, 0.15);
      setTimeout(() => x.disconnect(), 900);
    }
    if (want) {
      piste = ac.createGain();
      piste.connect(mus);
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
      if (on.mus && !M[on.mus]) on.mus = 1; // musique retirée : on joue la première
      if ('mus' in o && cur) {
        const c = cur;
        cur = -1;
        music(true);
      }
    },
    unlock: () => ctx(),
    pause() {
      music(false);
      ac?.suspend?.().catch(() => {});
    },
  };
})();
