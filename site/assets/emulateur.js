// « Tester le simulateur » : un code NumPy fixe (Ry puis CNOT) et un vrai simulateur à 2 qubits (vecteur d'état de 4 amplitudes) calcule les probabilités et tire 200 mesures.
// Convention : indice = 2·q0 + q1 (q0 est le bit de poids fort), comme np.kron(porte_q0, porte_q1).
(() => {
  "use strict";
  const S = Math.SQRT1_2;
  const MAT = {
    H: [[S, S], [S, -S]], X: [[0, 1], [1, 0]],
    RY: (t) => [[Math.cos(t / 2), -Math.sin(t / 2)], [Math.sin(t / 2), Math.cos(t / 2)]]
  };
  const CIRCUITS = [
    { nom: "Intrication (état de Bell)", ops: [{ g: "H", q: 0 }, { g: "CNOT" }] },
    { nom: "Rotation puis intrication", ops: [{ g: "RY", q: 0, t: Math.PI / 3, txt: "np.pi / 3", lab: "Ry" }, { g: "CNOT" }] },
    { nom: "Deux qubits, un état de Bell décalé", ops: [{ g: "H", q: 0 }, { g: "X", q: 1 }, { g: "CNOT" }] }
  ];

  // ——— Le vrai simulateur ———
  function appliquer(ops) {
    let e = [1, 0, 0, 0];
    for (const o of ops) {
      if (o.g === "CNOT") { e = [e[0], e[1], e[3], e[2]]; continue; }          // contrôle q0, cible q1
      const M = o.g === "RY" ? MAT.RY(o.t) : MAT[o.g], bit = o.q === 0 ? 2 : 1, s = e.slice();
      for (let i = 0; i < 4; i++) {
        if (i & bit) continue;
        const j = i | bit;
        s[i] = M[0][0] * e[i] + M[0][1] * e[j];
        s[j] = M[1][0] * e[i] + M[1][1] * e[j];
      }
      e = s;
    }
    return e;
  }

  // ——— Le code, ligne par ligne, avec l'opération qu'elle applique ———
  function codeDe(c) {
    const a = (t, op = -1) => ({ t, op }), L = [];
    const aGate = (g) => c.ops.some((o) => o.g === g);
    L.push(a("import numpy as np"), a(""), a("I = np.eye(2)"));
    if (aGate("H")) L.push(a("H = np.array([[1, 1], [1, -1]]) / np.sqrt(2)"));
    if (aGate("X")) L.push(a("X = np.array([[0, 1], [1, 0]])"));
    if (aGate("RY")) L.push(a("def RY(t): return np.array([[np.cos(t/2), -np.sin(t/2)],"), a("                      [np.sin(t/2),  np.cos(t/2)]])"));
    if (aGate("CNOT")) L.push(a("CNOT = np.array([[1,0,0,0],[0,1,0,0],[0,0,0,1],[0,0,1,0]])"));
    L.push(a(""), a("etat = np.array([1, 0, 0, 0])" + " ".repeat(8) + "# |00⟩"));
    c.ops.forEach((o, k) => {
      let code, com;
      if (o.g === "CNOT") { code = "etat = CNOT @ etat"; com = "# CNOT : q0 contrôle q1"; }
      else {
        const m = o.g === "RY" ? `RY(${o.txt})` : o.g, kr = o.q === 0 ? `np.kron(${m}, I)` : `np.kron(I, ${m})`;
        code = `etat = ${kr} @ etat`; com = `# porte ${o.g === "RY" ? "Ry" : o.g} sur le qubit ${o.q}`;
      }
      L.push(a((code + "  ").padEnd(34) + com, k));
    });
    L.push(a(""), a("print(np.abs(etat) ** 2)" + " ".repeat(10) + "# probabilités de mesure"));
    return L;
  }

  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function colorer(texte) {
    return texte.split("\n").map((l) => {
      const i = l.indexOf("#"), code = i < 0 ? l : l.slice(0, i), com = i < 0 ? "" : l.slice(i);
      return esc(code).replace(/\b(import|as|def|return)\b/g, '<span class="m">$1</span>')
        .replace(/\b(\d+\.?\d*)\b/g, '<span class="n">$1</span>') + (com ? `<span class="c">${esc(com)}</span>` : "");
    }).join("\n");
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { appliquer, CIRCUITS, codeDe }; return; }

  // ——— Interface ———
  const $ = (id) => document.getElementById(id);
  const C = CIRCUITS[1];                                   // Ry(π/3) sur q0, puis CNOT : exact 75 % / 25 %
  const texte = codeDe(C).map((l) => l.t).join("\n");
  document.querySelectorAll(".js-code").forEach((p) => { p.innerHTML = colorer(texte); });
  if ($("emu-sr")) $("emu-sr").textContent = texte;

  // ——— Aperçu interactif du Studio QML (section 05) ———
  const carte = document.querySelector("[data-sim-demo]");
  const cv = $("sim-canvas");
  if (carte && cv) {
    const ctx = cv.getContext("2d");
    const epEl = carte.querySelector("[data-sim-epoque]");
    const mseEl = carte.querySelector("[data-sim-mse]");
    const freqEl = carte.querySelector("[data-sim-freq]");
    const pulses = carte.querySelectorAll(".sim-pulse");
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const CIBLES = {
      onde: {
        freq: "4 fréquences",
        f: (x) => 0.72 * Math.sin(x) + 0.36 * Math.cos(2 * x),
        // harmoniques cibles (a1,b1, a2,b2, a3,b3)
        c: [0.0, 0.72, 0.36, 0.0, 0.0, 0.0],
      },
      sin: {
        freq: "2 fréquences",
        f: (x) => 0.85 * Math.sin(2 * x),
        c: [0.0, 0.0, 0.0, 0.85, 0.0, 0.0],
      },
      carre: {
        freq: "5 fréquences",
        f: (x) => (Math.sin(x) >= 0 ? 0.78 : -0.78),
        c: [0.0, 0.99, 0.0, 0.0, 0.0, 0.33],
      },
    };

    let mode = "onde", tStart = performance.now();
    // Poids initiaux pseudo-aléatoires du circuit avant apprentissage
    const INIT = [0.42, -0.35, -0.28, 0.38, 0.22, -0.25];
    const DUREE = 4600; // convergence en 4,6 s puis respiration douce

    function evalModele(x, prog, cible) {
      const e = 1 - Math.pow(1 - prog, 3.2);
      const w = cible.c.map((v, i) => INIT[i] * (1 - e) + v * e);
      return w[0] * Math.cos(x) + w[1] * Math.sin(x)
        + w[2] * Math.cos(2 * x) + w[3] * Math.sin(2 * x)
        + w[4] * Math.cos(3 * x) + w[5] * Math.sin(3 * x);
    }

    function redim() {
      const r = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!r.width || !r.height) return;
      cv.width = Math.round(r.width * dpr);
      cv.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    redim();
    window.addEventListener("resize", redim, { passive: true });

    carte.querySelectorAll("[data-cible]").forEach((b) => {
      b.addEventListener("click", () => {
        carte.querySelectorAll("[data-cible]").forEach((x) => x.classList.remove("actif"));
        b.classList.add("actif");
        mode = b.dataset.cible;
        if (freqEl) freqEl.textContent = CIBLES[mode].freq;
        tStart = performance.now();
      });
    });
    carte.querySelector("[data-rejouer]")?.addEventListener("click", () => { tStart = performance.now(); });

    function dessiner(now) {
      const W = cv.clientWidth, H = cv.clientHeight;
      if (W > 0 && H > 0) {
        const cible = CIBLES[mode];
        const elapsed = reduit ? DUREE : (now - tStart);
        const cycle = elapsed % (DUREE + 2600);
        const prog = Math.min(1, cycle / DUREE);
        const ep = Math.round(prog * 100);

        // Animer les impulsions sur les fils du circuit
        const px = 56 + ((now * 0.14) % 382);
        pulses.forEach((p, idx) => p.setAttribute("cx", String(56 + (((px - 56) + idx * 140) % 382))));

        ctx.clearRect(0, 0, W, H);
        // Grille fine
        ctx.strokeStyle = "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        for (let i = 1; i < 4; i++) {
          const y = (H / 4) * i;
          ctx.beginPath(); ctx.moveTo(14, y); ctx.lineTo(W - 14, y); ctx.stroke();
        }
        ctx.strokeStyle = "rgba(164,139,255,0.16)";
        ctx.beginPath(); ctx.moveTo(14, H / 2); ctx.lineTo(W - 14, H / 2); ctx.stroke();

        const N = 140, padX = 18, ampY = H * 0.36;
        let mse = 0;

        // Courbe cible (pointillés violets)
        ctx.save();
        ctx.strokeStyle = "rgba(164,139,255,0.72)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        for (let i = 0; i <= N; i++) {
          const u = i / N, x = -Math.PI + u * 2 * Math.PI;
          const sx = padX + u * (W - 2 * padX);
          const sy = H / 2 - cible.f(x) * ampY;
          i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();

        // Aire lumineuse + courbe du circuit quantique (menthe)
        const pts = [];
        for (let i = 0; i <= N; i++) {
          const u = i / N, x = -Math.PI + u * 2 * Math.PI;
          const yt = cible.f(x);
          const yp = evalModele(x, prog, cible);
          mse += (yp - yt) * (yp - yt);
          pts.push([padX + u * (W - 2 * padX), H / 2 - yp * ampY]);
        }
        mse /= (N + 1);

        const grad = ctx.createLinearGradient(0, 20, 0, H);
        grad.addColorStop(0, "rgba(46,221,176,0.22)");
        grad.addColorStop(1, "rgba(46,221,176,0)");
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.lineTo(pts[pts.length - 1][0], H - 10);
        ctx.lineTo(pts[0][0], H - 10);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        ctx.save();
        ctx.shadowColor = "rgba(46,221,176,0.65)";
        ctx.shadowBlur = 12;
        ctx.strokeStyle = "#2EDDB0";
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.beginPath();
        pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.stroke();
        ctx.restore();

        // Point de mesure qui glisse sur la courbe
        const k = Math.floor(((now * 0.05) % N));
        const [mx, my] = pts[k];
        ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF"; ctx.fill();
        ctx.beginPath(); ctx.arc(mx, my, 9, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(46,221,176,0.55)"; ctx.lineWidth = 1.6; ctx.stroke();

        if (epEl) epEl.textContent = `${String(ep).padStart(3, "0")} / 100`;
        if (mseEl) mseEl.textContent = mse.toFixed(4);
      }
      if (!reduit) requestAnimationFrame(dessiner);
    }
    requestAnimationFrame(dessiner);
  }

  if (!$("emu-test")) return;

  const pad = (v) => { const t = Number(v.toFixed(4)); return Number.isInteger(t) ? t + "." : String(t); };
  $("emu-test").addEventListener("click", () => {
    const e = appliquer(C.ops), p = e.map((a) => a * a);
    const ch = p.map(pad), w = Math.max(...ch.map((s) => s.length));
    $("emu-sortie").innerHTML = `<span class="emu__chev">▶ Sortie</span>[${ch.map((s) => s.padEnd(w)).join(" ")}]`;
    const N = 200, cpt = [0, 0, 0, 0];
    for (let i = 0; i < N; i++) { let r = Math.random(), j = 0; while (j < 3 && r >= p[j]) { r -= p[j]; j++; } cpt[j]++; }
    const lib = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
    $("emu-res").innerHTML = `<span class="emu__titre">${N} mesures</span>` + p.map((pp, i) => {
      const m = (100 * cpt[i]) / N;
      return `<div class="emu__ligne"><span>${lib[i]}</span><span class="emu__piste"><span style="width:${m}%"></span></span>` +
        `<span class="emu__val">${Math.round(m)} % <i>(exact ${Math.round(pp * 100)} %)</i></span></div>`;
    }).join("");
  });
})();
