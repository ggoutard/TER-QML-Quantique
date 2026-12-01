// Chapitres du cours : boutons des cellules (copier, déplier) et les quatre labos intégrés au texte.
(() => {
  "use strict";
  // ——— Cellules ———
  document.querySelectorAll(".cellule").forEach((c) => {
    const code = c.querySelector("pre code"), copier = c.querySelector(".cellule__copier"), plus = c.querySelector(".cellule__plus");
    if (copier) copier.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(code.textContent); copier.textContent = "Copié"; }
      catch (e) { copier.textContent = "Sélectionne le code"; }
      setTimeout(() => { copier.textContent = "Copier"; }, 1600);
    });
    if (plus) plus.addEventListener("click", () => {
      const pre = c.querySelector("pre"), ouvert = pre.classList.toggle("replie") === false;
      plus.setAttribute("aria-expanded", String(ouvert));
      plus.textContent = ouvert ? "Replier le code" : "Afficher tout le code";
    });
  });

  // ——— Cellules exécutables (Python dans le navigateur, via assets/python.js) ———
  const PY = window.TERPython, COLORER = window.TERColorer;
  const cellulesPy = [...document.querySelectorAll(".cellule")].filter((c) => /python/.test(c.querySelector(".cellule__barre")?.textContent || ""));
  const racine = new URL("..", document.currentScript ? document.currentScript.src : location.href).href; // dossier du site
  function sortieDe(c) {
    let s = c.querySelector(".sortie--direct");
    if (!s) {
      s = document.createElement("div"); s.className = "sortie sortie--direct"; s.setAttribute("aria-live", "polite");
      s.innerHTML = '<span class="sortie__k">Sortie · exécutée dans ton navigateur</span>';
            c.append(s); // la sortie d'origine du notebook reste affichée au-dessus
    }
    [...s.children].slice(1).forEach((e) => e.remove());
    return {
      el: s,
      texte(t) { let pre = s.lastElementChild; if (!pre || pre.tagName !== "PRE" || pre.classList.contains("erreur")) { pre = document.createElement("pre"); s.append(pre); } pre.textContent += t; },
      image(b64) { const f = document.createElement("figure"); f.innerHTML = `<img alt="Graphique produit par la cellule" src="data:image/png;base64,${b64}">`; s.append(f); },
      erreur(t) { const pre = document.createElement("pre"); pre.className = "erreur"; pre.textContent = t; s.append(pre); },
      info(t) { const p = document.createElement("p"); p.className = "sortie__info"; p.textContent = t; s.append(p); return p; }
    };
  }
  async function executerCellule(c) {
    const code = c.querySelector("pre code"), btn = c.querySelector(".cellule__run");
    const out = sortieDe(c);
    btn.disabled = true; btn.textContent = "… en cours";
    const info = !PY.pret() ? out.info("Premier lancement : chargement de Python, NumPy et de la bibliothèque du cours (une seule fois, environ 15 Mo)…") : null;
    const suivre = (t) => { if (info) info.textContent = t === "prêt" ? "Python est prêt." : t; };
    PY.surEtat(suivre);
    const ok = await PY.executer(code.textContent, out).catch((e) => { out.erreur(String(e.message || e)); return false; });
    if (info) info.remove();
    if (out.el.children.length === 1) out.info(ok ? "Exécutée, sans sortie." : "");
    btn.disabled = false; btn.textContent = "▶ Exécuter";
    c.classList.toggle("cellule--ok", ok); c.classList.toggle("cellule--ko", !ok);
    return ok;
  }
  if (PY && cellulesPy.length) {
    cellulesPy.forEach((c, k) => {
      const barre = c.querySelector(".cellule__barre"), pre = c.querySelector("pre"), code = pre.querySelector("code");
      const run = document.createElement("button"); run.type = "button"; run.className = "cellule__run"; run.textContent = "▶ Exécuter";
      const ed = document.createElement("button"); ed.type = "button"; ed.className = "cellule__copier"; ed.textContent = "Éditeur ↗"; ed.title = "Ouvrir ce code dans l'éditeur";
      barre.insertBefore(run, barre.querySelector(".cellule__copier")); barre.append(ed);
      code.contentEditable = "plaintext-only"; if (code.contentEditable !== "plaintext-only") code.contentEditable = "true";
      code.spellcheck = false; code.setAttribute("autocapitalize", "off"); code.setAttribute("aria-label", `Code de la cellule ${k + 1}, modifiable`);
      code.addEventListener("focus", () => { pre.classList.remove("replie"); const plus = c.querySelector(".cellule__plus"); if (plus) plus.hidden = true; });
      code.addEventListener("blur", () => { if (COLORER) code.innerHTML = COLORER(code.textContent); });
      code.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.shiftKey || e.ctrlKey || e.metaKey)) { e.preventDefault(); executerCellule(c); }
        if (e.key === "Tab") { e.preventDefault(); document.execCommand("insertText", false, "    "); }
      });
      run.addEventListener("click", () => executerCellule(c));
      ed.addEventListener("click", () => {
        try { localStorage.setItem("terqml-editeur-arrivee", code.textContent); } catch (e) { /* rien */ }
        window.open(racine + "editeur/index.html#cellule", "terqml-editeur");
      });
    });
    // bandeau en tête du chapitre
    const premier = cellulesPy[0], bandeau = document.createElement("div");
    bandeau.className = "noyau";
    bandeau.innerHTML = '<p><strong>Le code de ce chapitre s\'exécute dans ton navigateur.</strong> Modifie une cellule puis lance-la (▶ ou Maj + Entrée). Comme dans Jupyter, chaque cellule voit les variables des précédentes : exécute-les dans l\'ordre.</p>' +
      '<div class="noyau__actions"><button type="button" class="btn btn--violet" data-tout>Tout exécuter</button><span class="noyau__etat" aria-live="polite">Python non chargé</span></div>';
    premier.parentElement.insertBefore(bandeau, premier.closest(".nb > *") === premier ? premier : premier);
    const etatEl = bandeau.querySelector(".noyau__etat");
    PY.surEtat((t) => { etatEl.textContent = t === "prêt" ? "Python prêt" : t; etatEl.classList.toggle("pret", t === "prêt"); });
    bandeau.querySelector("[data-tout]").addEventListener("click", async (e) => {
      e.target.disabled = true;
      for (const c of cellulesPy) await executerCellule(c);
      e.target.disabled = false;
    });
  }

  // ——— Outils ———
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = (re, im = 0) => ({ re, im });
  const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const add = (a, b) => C(a.re + b.re, a.im + b.im);
  const n2 = (a) => a.re * a.re + a.im * a.im;
  const expi = (t) => C(Math.cos(t), Math.sin(t));
  const appl = (M, v) => [add(mul(M[0][0], v[0]), mul(M[0][1], v[1])), add(mul(M[1][0], v[0]), mul(M[1][1], v[1]))];
  const prod = (A, B) => [0, 1].map((i) => [0, 1].map((j) => add(mul(A[i][0], B[0][j]), mul(A[i][1], B[1][j]))));
  const S2 = Math.SQRT1_2;
  const RX = (t) => [[C(Math.cos(t / 2)), C(0, -Math.sin(t / 2))], [C(0, -Math.sin(t / 2)), C(Math.cos(t / 2))]];
  const RY = (t) => [[C(Math.cos(t / 2)), C(-Math.sin(t / 2))], [C(Math.sin(t / 2)), C(Math.cos(t / 2))]];
  const RZ = (t) => [[expi(-t / 2), C(0)], [C(0), expi(t / 2)]];
  const PORTES = {
    X: [[C(0), C(1)], [C(1), C(0)]], Y: [[C(0), C(0, -1)], [C(0, 1), C(0)]], Z: [[C(1), C(0)], [C(0), C(-1)]],
    H: [[C(S2), C(S2)], [C(S2), C(-S2)]], S: [[C(1), C(0)], [C(0), C(0, 1)]], T: [[C(1), C(0)], [C(0), expi(Math.PI / 4)]]
  };
  const blochDe = (v) => { const r = mul(C(v[0].re, -v[0].im), v[1]); return { x: 2 * r.re, y: 2 * r.im, z: n2(v[0]) - n2(v[1]) }; };
  const pct = (p) => (Math.round(p * 1000) / 10).toString().replace(".", ",") + " %";
  const cx = (a) => {
    const r = Math.abs(a.re) < 5e-4 ? 0 : a.re, i = Math.abs(a.im) < 5e-4 ? 0 : a.im, f = (x) => x.toFixed(3).replace(".", ",");
    if (!i) return f(r); if (!r) return f(i) + "i"; return `${f(r)} ${i < 0 ? "−" : "+"} ${f(Math.abs(i))}i`;
  };
  function toile(canvas) {
    const ctx = canvas.getContext("2d"); let W = 0, H = 0;
    const taille = () => { const r = canvas.getBoundingClientRect(), d = window.devicePixelRatio || 1; W = r.width; H = r.height; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    taille();
    return { ctx, taille, get W() { return W; }, get H() { return H; } };
  }

  // ——— Sphère de Bloch (labos « bloch » et « portes ») ———
  function sphere(t, v) {
    const { ctx, W, H } = t, c0 = W / 2, c1 = H / 2, R = Math.min(W, H) * 0.36;
    const P = (x, y, z) => [c0 + R * (y - 0.42 * x), c1 - R * (z - 0.24 * x)];
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1.4; ctx.strokeStyle = "#3A4266";
    ctx.beginPath(); ctx.arc(c0, c1, R, 0, 2 * Math.PI); ctx.stroke();
    ctx.setLineDash([4, 5]); ctx.beginPath();
    for (let k = 0; k <= 72; k++) { const a = (k / 72) * 2 * Math.PI, [px, py] = P(Math.cos(a), Math.sin(a), 0); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke(); ctx.setLineDash([]);
    [[[0, 0, -1], [0, 0, 1], "z"], [[-1, 0, 0], [1, 0, 0], "x"], [[0, -1, 0], [0, 1, 0], "y"]].forEach(([a, b, nom]) => {
      const [x1, y1] = P(...a), [x2, y2] = P(...b); ctx.strokeStyle = "#2A3150"; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      if (nom !== "z") { ctx.fillStyle = "#6B7499"; ctx.font = "13px 'JetBrains Mono', monospace"; ctx.fillText(nom, x2 + 4, y2 + 4); }
    });
    ctx.fillStyle = "#9AA3C7"; ctx.font = "15px 'JetBrains Mono', monospace"; ctx.textAlign = "center";
    ctx.fillText("|0⟩", c0, c1 - R - 12); ctx.fillText("|1⟩", c0, c1 + R + 24); ctx.textAlign = "start";
    const [tx, ty] = P(v.x, v.y, v.z), [fx, fy] = P(v.x, v.y, 0);
    ctx.strokeStyle = "rgba(46,221,176,0.45)"; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(fx, fy); ctx.lineTo(c0, c1); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = "#2EDDB0"; ctx.lineWidth = 3.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(c0, c1); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = "#2EDDB0"; ctx.beginPath(); ctx.arc(tx, ty, 7.5, 0, 2 * Math.PI); ctx.fill();
  }
  function animerSphere(el, t) {
    let vu = { x: 0, y: 0, z: 1 }, cible = { ...vu }, actif = false;
    const pas = () => {
      vu = { x: vu.x + (cible.x - vu.x) * 0.16, y: vu.y + (cible.y - vu.y) * 0.16, z: vu.z + (cible.z - vu.z) * 0.16 };
      const L = Math.hypot(vu.x, vu.y, vu.z) || 1; sphere(t, { x: vu.x / L, y: vu.y / L, z: vu.z / L });
      if (Math.hypot(cible.x - vu.x, cible.y - vu.y, cible.z - vu.z) > 1e-3) requestAnimationFrame(pas); else { actif = false; sphere(t, cible); }
    };
    window.addEventListener("resize", () => { t.taille(); sphere(t, cible); });
    return (v) => { cible = v; if (reduit) { vu = { ...v }; sphere(t, v); return; } if (!actif) { actif = true; requestAnimationFrame(pas); } };
  }
  function lecture(el, v, extra = "") {
    el.innerHTML = `<div>α<b>${cx(v[0])}</b></div><div>β<b>${cx(v[1])}</b></div><div>P(0)<b>${pct(n2(v[0]))}</b></div><div>P(1)<b>${pct(n2(v[1]))}</b></div>` + extra;
  }

  function laboBloch(el) {
    const t = toile(el.querySelector("canvas")), voir = animerSphere(el, t);
    const it = el.querySelector("[data-t]"), ip = el.querySelector("[data-p]");
    const maj = () => {
      const th = it.value * Math.PI / 180, ph = ip.value * Math.PI / 180;
      el.querySelector("[data-to]").textContent = it.value + "°"; el.querySelector("[data-po]").textContent = ip.value + "°";
      const v = [C(Math.cos(th / 2)), mul(expi(ph), C(Math.sin(th / 2)))];
      lecture(el.querySelector("[data-lecture]"), v); voir(blochDe(v));
    };
    it.addEventListener("input", maj); ip.addEventListener("input", maj); maj();
  }

  function laboPortes(el) {
    const t = toile(el.querySelector("canvas")), voir = animerSphere(el, t), ia = el.querySelector("[data-a]");
    let v = [C(1), C(0)], suite = [];
    const maj = () => {
      const chemin = ["|0⟩"].concat(suite.slice(-6)).join(" → ");
      lecture(el.querySelector("[data-lecture]"), v, `<div style="grid-column:1/-1">Circuit<b style="font-size:13px">${suite.length > 6 ? "… → " : ""}${chemin}</b></div>`);
      voir(blochDe(v));
    };
    ia.addEventListener("input", () => { el.querySelector("[data-ao]").textContent = ia.value + "°"; });
    el.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => {
      const g = b.dataset.g, a = ia.value * Math.PI / 180;
      const M = g === "RX" ? RX(a) : g === "RY" ? RY(a) : g === "RZ" ? RZ(a) : PORTES[g];
      v = appl(M, v); suite.push(g.length === 2 ? `${g}(${ia.value}°)` : g); maj();
    }));
    el.querySelector("[data-raz]").addEventListener("click", () => { v = [C(1), C(0)]; suite = []; maj(); });
    maj();
  }

  // ——— Série de Fourier quantique : W0 · [RX(x) · Wl] répété L fois, mesure de Z ———
  function laboFourier(el) {
    const t = toile(el.querySelector("canvas")), il = el.querySelector("[data-l]"), N = 256, KMAX = 8;
    let graine = 7;
    const alea = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
    let W = [];
    const tirer = () => { W = Array.from({ length: 7 }, () => prod(RZ(alea() * 6.283), prod(RY(alea() * 6.283), RZ(alea() * 6.283)))); };
    const f = (x, L) => { let v = appl(W[0], [C(1), C(0)]); for (let l = 1; l <= L; l++) v = appl(W[l], appl(RX(x), v)); return n2(v[0]) - n2(v[1]); };
    function dessiner() {
      const L = Number(il.value); el.querySelector("[data-lo]").textContent = L;
      const ys = Array.from({ length: N }, (_, j) => f((2 * Math.PI * j) / N, L));
      const spec = Array.from({ length: KMAX + 1 }, (_, k) => { let re = 0, im = 0; ys.forEach((y, j) => { const a = (2 * Math.PI * k * j) / N; re += y * Math.cos(a); im -= y * Math.sin(a); }); return Math.hypot(re, im) / N * (k ? 2 : 1); });
      const { ctx, W: w, H: h } = t; ctx.clearRect(0, 0, w, h);
      const gx = 16, gw = w * 0.62, gy = 22, gh = h - 54, sx = gx + gw + 26, sw = w - sx - 14;
      ctx.strokeStyle = "#2A3150"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(gx, gy + gh / 2); ctx.lineTo(gx + gw, gy + gh / 2); ctx.stroke();
      ctx.fillStyle = "#6B7499"; ctx.font = "12px 'JetBrains Mono', monospace";
      ctx.fillText("+1", gx, gy - 6); ctx.fillText("−1", gx, gy + gh + 16); ctx.fillText("x de 0 à 2π", gx + gw - 86, gy + gh + 16);
      ctx.strokeStyle = "#2EDDB0"; ctx.lineWidth = 2.6; ctx.lineJoin = "round"; ctx.beginPath();
      ys.forEach((y, j) => { const px = gx + (j / (N - 1)) * gw, py = gy + gh / 2 - (y * gh) / 2; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.stroke();
      const bw = sw / (KMAX + 1), mx = Math.max(...spec, 1e-9);
      spec.forEach((s, k) => { const hh = (s / mx) * gh; ctx.fillStyle = k <= L ? "#A48BFF" : "#2A3150"; ctx.fillRect(sx + k * bw + 2, gy + gh - Math.max(hh, 1.5), bw - 4, Math.max(hh, 1.5)); });
      const lx = sx + (L + 1) * bw; ctx.strokeStyle = "#F0B45B"; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(lx, gy - 4); ctx.lineTo(lx, gy + gh); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#6B7499"; ctx.fillText("fréquence", sx, gy + gh + 16); ctx.fillText("0", sx + bw / 2 - 4, gy + gh + 30 > h ? gy + gh + 2 : gy + gh + 30);
      const kmax = spec.reduce((m, s, k) => (s > 1e-6 ? k : m), 0);
      el.querySelector("[data-lecture]").textContent = `Avec L = ${L} couche${L > 1 ? "s" : ""} d'encodage, la plus haute fréquence présente est ${kmax}. Les fréquences au-delà de ${L} (à droite du trait orange) restent à zéro.`;
    }
    il.addEventListener("input", dessiner);
    el.querySelector("[data-tirer]").addEventListener("click", () => { tirer(); dessiner(); });
    window.addEventListener("resize", () => { t.taille(); dessiner(); });
    tirer(); dessiner();
  }

  // ——— CNOT : q0 contrôle, q1 cible, indice = 2·q0 + q1 ———
  function laboCnot(el) {
    let c = "1", q = "0";
    const etat1 = (s) => (s === "0" ? [1, 0] : s === "1" ? [0, 1] : [S2, S2]);
    const lib = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
    const barres = (titre, v) => `<span class="labo__k">${titre}</span>` + v.map((a, i) => `<div class="labo__barre"><span>${lib[i]}</span><span><i style="width:${a * a * 100}%"></i></span><span>${Math.round(a * a * 100)} %</span></div>`).join("");
    const maj = () => {
      const a = etat1(c), b = etat1(q), e = [a[0] * b[0], a[0] * b[1], a[1] * b[0], a[1] * b[1]], s = [e[0], e[1], e[3], e[2]];
      el.querySelector("[data-entree]").innerHTML = barres("Entrée", e);
      el.querySelector("[data-lecture]").innerHTML = barres("Sortie après CNOT", s);
      const nq = q === "0" ? "1" : "0";
      el.querySelector("[data-note]").textContent = c === "+"
        ? `Sortie : (|0${q}⟩ + |1${nq}⟩)/√2. C'est un état intriqué : mesurer q0 donne 0 ou 1 au hasard, et fixe aussitôt q1.`
        : c === "1" ? `Le contrôle vaut 1 : la cible bascule, |1${q}⟩ devient |1${nq}⟩. Le contrôle reste à 1.` : `Le contrôle vaut 0 : rien ne change, |0${q}⟩ reste |0${q}⟩.`;
      el.querySelectorAll("[data-c]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.c === c)));
      el.querySelectorAll("[data-q]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.q === q)));
    };
    el.querySelectorAll("[data-c]").forEach((x) => x.addEventListener("click", () => { c = x.dataset.c; maj(); }));
    el.querySelectorAll("[data-q]").forEach((x) => x.addEventListener("click", () => { q = x.dataset.q; maj(); }));
    maj();
  }

  const LABOS = { bloch: laboBloch, portes: laboPortes, fourier: laboFourier, cnot: laboCnot };
  document.querySelectorAll("[data-labo]").forEach((el) => { try { LABOS[el.dataset.labo](el); } catch (e) { console.error(e); } });
})();
