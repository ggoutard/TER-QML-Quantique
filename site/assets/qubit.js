// Labo du qubit : simulateur exact à 2 qubits (4 amplitudes complexes, indice = 2·q0 + q1).
// Le visiteur active H, Ry(θ) et CNOT dans l'ordre du circuit, puis mesure q0.
// La sphère montre le vecteur de Bloch de q0 (matrice densité réduite) : intriqué, il rentre dans la sphère.
(() => {
  "use strict";
  const canvas = document.getElementById("bloch");
  if (!canvas) return;
  const c = (re, im = 0) => ({ re, im });
  const mul = (a, b) => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
  const add = (a, b) => c(a.re + b.re, a.im + b.im);
  const conj = (a) => c(a.re, -a.im);
  const n2 = (a) => a.re * a.re + a.im * a.im;
  const H = [[c(Math.SQRT1_2), c(Math.SQRT1_2)], [c(Math.SQRT1_2), c(-Math.SQRT1_2)]];
  const Ry = (t) => [[c(Math.cos(t / 2)), c(-Math.sin(t / 2))], [c(Math.sin(t / 2)), c(Math.cos(t / 2))]];
  function surQ0(e, U) {
    const s = e.slice();
    for (const [i, j] of [[0, 2], [1, 3]]) {
      s[i] = add(mul(U[0][0], e[i]), mul(U[0][1], e[j]));
      s[j] = add(mul(U[1][0], e[i]), mul(U[1][1], e[j]));
    }
    return s;
  }
  function bloch(e) {
    const r00 = n2(e[0]) + n2(e[1]);
    const r01 = add(mul(e[0], conj(e[2])), mul(e[1], conj(e[3])));
    return { x: 2 * r01.re, y: -2 * r01.im, z: 2 * r00 - 1, p0: r00 };
  }

  const actif = { H: false, Ry: false, CNOT: false };
  const boutons = document.querySelectorAll(".porte[data-porte]");
  const curseur = document.getElementById("theta");
  const sortieTheta = document.getElementById("thetaVal");
  const $ = (id) => document.getElementById(id);
  let theta = Number(curseur.value) * Math.PI / 180;
  let cible = { x: 0, y: 0, z: 1, p0: 1 };
  let vu = { x: 0, y: 0, z: 1 };
  const compte = [0, 0];

  function etat() {
    let e = [c(1), c(0), c(0), c(0)];
    if (actif.H) e = surQ0(e, H);
    if (actif.Ry) e = surQ0(e, Ry(theta));
    if (actif.CNOT) e = [e[0], e[1], e[3], e[2]];
    return e;
  }
  const pct = (v) => (Math.round(v * 1000) / 10).toString().replace(".", ",") + " %";
  function maj() {
    cible = bloch(etat());
    $("p0").textContent = pct(cible.p0);
    $("p1").textContent = pct(1 - cible.p0);
    $("b0").style.width = cible.p0 * 100 + "%";
    $("b1").style.width = (1 - cible.p0) * 100 + "%";
    const L = Math.hypot(cible.x, cible.y, cible.z);
    const circuit = ["|0⟩"].concat(actif.H ? ["H"] : [], actif.Ry ? [`Ry(${curseur.value}°)`] : [], actif.CNOT ? ["CNOT"] : []).join(" → ");
    $("info").textContent = `Circuit : ${circuit}. Longueur de la flèche : ${L.toFixed(2).replace(".", ",")}` +
      (L < 0.995 ? ", le qubit est intriqué : il n'a plus d'état propre à lui seul." : ", état pur.");
    canvas.setAttribute("aria-label", `Sphère de Bloch : P(0) ${pct(cible.p0)}, P(1) ${pct(1 - cible.p0)}`);
    if (reduit) { vu = { ...cible }; dessiner(); }
  }
  boutons.forEach((b) => b.addEventListener("click", () => {
    const p = b.dataset.porte;
    actif[p] = !actif[p];
    b.setAttribute("aria-pressed", String(actif[p]));
    maj();
  }));
  $("raz").addEventListener("click", () => {
    Object.keys(actif).forEach((k) => { actif[k] = false; });
    boutons.forEach((b) => b.setAttribute("aria-pressed", "false"));
    compte[0] = compte[1] = 0;
    $("res").textContent = "Pas encore mesuré.";
    maj();
  });
  curseur.addEventListener("input", () => {
    sortieTheta.textContent = curseur.value + "°";
    theta = Number(curseur.value) * Math.PI / 180;
    maj();
  });
  const tirer = () => (Math.random() < cible.p0 ? 0 : 1);
  function mesurer(n) {
    let r = 0;
    for (let i = 0; i < n; i++) { r = tirer(); compte[r]++; }
    const t = compte[0] + compte[1];
    $("res").textContent = n === 1
      ? `Résultat : ${r}. Total : ${compte[0]} × 0 et ${compte[1]} × 1 sur ${t}.`
      : `Total : ${compte[0]} × 0 et ${compte[1]} × 1 sur ${t} (attendu : ${pct(cible.p0)} de 0).`;
  }
  $("m1").addEventListener("click", () => mesurer(1));
  $("m100").addEventListener("click", () => mesurer(100));

  // ——— Dessin ———
  const ctx = canvas.getContext("2d");
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let W = 0;
  function taille() {
    const r = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    W = r.width;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(W * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  const couleur = (nom) => getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  const proj = (x, y, z, R, cx, cy) => [cx + R * (y - 0.45 * x), cy - R * (z - 0.26 * x)];
  function dessiner() {
    const cx = W / 2, cy = W / 2, R = W * 0.38;
    const trait = couleur("--line2"), accent = couleur("--zero"), discret = couleur("--muted");
    ctx.clearRect(0, 0, W, W);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = trait;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    for (let k = 0; k <= 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      const [px, py] = proj(Math.cos(a), Math.sin(a), 0, R, cx, cy);
      if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R); ctx.stroke();
    ctx.fillStyle = discret;
    ctx.font = "15px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText("|0⟩", cx, cy - R - 12);
    ctx.fillText("|1⟩", cx, cy + R + 24);
    const [tx, ty] = proj(vu.x, vu.y, vu.z, R, cx, cy);
    const [fx, fy] = proj(vu.x, vu.y, 0, R, cx, cy);
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(fx, fy); ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(tx, ty, 8, 0, Math.PI * 2); ctx.fill();
  }
  function boucle() {
    vu.x += (cible.x - vu.x) * 0.12; vu.y += (cible.y - vu.y) * 0.12; vu.z += (cible.z - vu.z) * 0.12;
    dessiner();
    requestAnimationFrame(boucle);
  }
  window.addEventListener("resize", () => { taille(); dessiner(); });
  document.addEventListener("themechange", dessiner);
  taille();
  maj();
  if (reduit) dessiner(); else requestAnimationFrame(boucle);
})();
