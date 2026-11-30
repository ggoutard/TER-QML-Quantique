// Ouverture plein écran : une vue à la fois, qui change toutes les 7 s (de droite à gauche),
// et trois scènes animées en fond : particules qui s'intriquent, sphère de Bloch, série de Fourier.
(() => {
  "use strict";
  const vitrine = document.querySelector(".vitrine");
  if (!vitrine) return;
  const vues = [...vitrine.querySelectorAll(".vue")], points = [...vitrine.querySelectorAll(".vitrine__pt")];
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches, DUREE = 4800;
  vitrine.style.setProperty("--duree", DUREE / 1000 + "s");
  let i = 0, minuteur = null, pause = false, reste = DUREE, depart = 0;

  function aller(k) {
    if (k === i) return;
    vues.forEach((v) => v.classList.remove("sortie"));
    vues[i].classList.remove("active"); vues[i].classList.add("sortie");
    i = (k + vues.length) % vues.length;
    vues[i].classList.add("active");
    points.forEach((p, j) => { p.removeAttribute("aria-current"); if (j === i) { void p.offsetWidth; p.setAttribute("aria-current", "true"); } });
    lancer(DUREE);
    jouerCode();
  }
  // Vue « code » : les lignes apparaissent une à une, puis disparaissent
  let codeTimers = [];
  function jouerCode() {
    codeTimers.forEach(clearTimeout); codeTimers = [];
    const pre = vues[i].querySelector(".vue__fond--code pre"); if (!pre) return;
    if (!pre.querySelector(".l")) {
      // seulement les 4 lignes qui font le circuit : état initial, Ry, CNOT, mesure
      const garder = pre.innerHTML.split("\n").filter((l) => /^(etat|print)/.test(l.replace(/<[^>]+>/g, ""))).slice(-4);
      pre.innerHTML = garder.map((l) => `<span class="l">${l.replace(/<span class="c">.*?<\/span>/g, "").replace(/\s+$/, "")}</span>`).join("");
    }
    const lignes = [...pre.querySelectorAll(".l")];
    const ide = vues[i].querySelector(".vitrine-ide");
    const sugg = ide?.querySelector(".vitrine-ide__sugg");
    const compil = ide?.querySelector(".vitrine-ide__compil");
    const etatC = ide?.querySelector(".vitrine-ide__etat");
    const res = ide?.querySelector(".vitrine-ide__result");
    pre.classList.remove("efface"); lignes.forEach((l) => l.classList.remove("on"));
    sugg?.classList.remove("on");
    compil?.classList.remove("on", "pret");
    if (etatC) etatC.textContent = "⚡ Compilation C++ → WASM…";
    res?.classList.remove("on");
    if (reduit) {
      lignes.forEach((l) => l.classList.add("on"));
      sugg?.classList.add("on");
      compil?.classList.add("on", "pret");
      if (etatC) etatC.textContent = "✓ C++ WASM compilé · 0.14 ms";
      res?.classList.add("on");
      return;
    }
    lignes.forEach((l, k) => codeTimers.push(setTimeout(() => l.classList.add("on"), 120 + k * 120)));
    if (sugg) codeTimers.push(setTimeout(() => sugg.classList.add("on"), 620));
    if (compil) codeTimers.push(setTimeout(() => compil.classList.add("on"), 920));
    if (compil) codeTimers.push(setTimeout(() => { compil.classList.add("pret"); if (etatC) etatC.textContent = "✓ C++ WASM compilé · 0.14 ms"; }, 1480));
    if (res) codeTimers.push(setTimeout(() => res.classList.add("on"), 1580));
    codeTimers.push(setTimeout(() => {
      pre.classList.add("efface"); sugg?.classList.remove("on"); compil?.classList.remove("on", "pret"); res?.classList.remove("on");
    }, DUREE - 480));
  }
  function lancer(t) { clearTimeout(minuteur); reste = t; depart = performance.now(); if (!reduit && !pause) minuteur = setTimeout(() => aller(i + 1), t); }
  function arreter() { if (pause) return; pause = true; vitrine.classList.add("pause"); clearTimeout(minuteur); reste -= performance.now() - depart; }
  function reprendre() { if (!pause) return; pause = false; vitrine.classList.remove("pause"); lancer(Math.max(400, reste)); }
  points.forEach((p, j) => p.addEventListener("click", () => aller(j)));
  const ouverture = vitrine.closest(".ouverture") || vitrine;
  ouverture.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") arreter(); });
  ouverture.addEventListener("pointerleave", reprendre);
  ouverture.addEventListener("focusin", arreter); ouverture.addEventListener("focusout", reprendre);
  let x0 = null;
  vitrine.parentElement.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  vitrine.parentElement.addEventListener("touchend", (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) aller(i + (dx < 0 ? 1 : -1)); x0 = null; });
  document.addEventListener("visibilitychange", () => (document.hidden ? arreter() : reprendre()));
  lancer(DUREE);
  document.addEventListener("DOMContentLoaded", jouerCode);

  // ——— Scènes ———
  const VIOLET = [164, 139, 255], MENTHE = [46, 221, 176];
  const mix = (a, b, k) => `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(",")})`;
  function preparer(c) {
    const ctx = c.getContext("2d"); const s = { ctx, W: 0, H: 0 };
    s.taille = () => { const r = c.getBoundingClientRect(), d = Math.min(1.5, window.devicePixelRatio || 1); s.W = r.width; s.H = r.height; c.width = Math.round(s.W * d); c.height = Math.round(s.H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    s.taille(); window.addEventListener("resize", s.taille);
    return s;
  }
  const fond = (s, a, b) => { const g = s.ctx.createRadialGradient(s.W * 0.72, s.H * 0.42, 0, s.W * 0.72, s.H * 0.42, Math.max(s.W, s.H) * 0.75); g.addColorStop(0, a); g.addColorStop(1, b); s.ctx.fillStyle = g; s.ctx.fillRect(0, 0, s.W, s.H); };

  function ordi(s) {
    let P = [], liens = [];
    const init = () => {
      const n = Math.round(Math.min(46, Math.max(18, (s.W * s.H) / 28000))); P = [];
      for (let k = 0; k < n; k++) { const a = Math.random() * 6.283; P.push({ x: Math.random() * s.W, y: Math.random() * s.H, vx: Math.cos(a), vy: Math.sin(a), r: 7 + Math.random() * 9, th: Math.random() * Math.PI }); }
    };
    return (t, dt) => {
      if (!P.length || s.W !== s.w0) { s.w0 = s.W; init(); }
      const v = s.W * 0.07 * (1.2 + Math.sin(t * 0.35));
      fond(s, "#22145E", "#0B1224");
      P.forEach((p) => { p.x += p.vx * v * dt; p.y += p.vy * v * dt; if (p.x < p.r || p.x > s.W - p.r) { p.vx *= -1; p.x = Math.min(s.W - p.r, Math.max(p.r, p.x)); } if (p.y < p.r || p.y > s.H - p.r) { p.vy *= -1; p.y = Math.min(s.H - p.r, Math.max(p.r, p.y)); } });
      for (let a = 0; a < P.length; a++) for (let b = a + 1; b < P.length; b++) {
        const p = P[a], q = P[b], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), m = p.r + q.r;
        if (d < m && d > 0) {
          const nx = dx / d, ny = dy / d, rel = (p.vx - q.vx) * nx + (p.vy - q.vy) * ny;
          if (rel > 0) { p.vx -= rel * nx; p.vy -= rel * ny; q.vx += rel * nx; q.vy += rel * ny; liens.push({ p, q, vie: 3 }); q.th = Math.PI - p.th; }
          const o = (m - d) / 2; p.x -= nx * o; p.y -= ny * o; q.x += nx * o; q.y += ny * o;
        }
      }
      const { ctx } = s;
      liens = liens.filter((l) => (l.vie -= dt) > 0);
      liens.forEach((l) => { ctx.strokeStyle = `rgba(255,255,255,${Math.min(0.7, l.vie / 3)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(l.p.x, l.p.y); ctx.lineTo(l.q.x, l.q.y); ctx.stroke(); });
      P.forEach((p) => {
        const col = mix(VIOLET, MENTHE, Math.sin(p.th / 2) ** 2);
        ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      });
    };
  }

  function bloch(s) {
    return (t) => {
      const { ctx, W, H } = s, large = W > 760;
      // centre de l'espace libre : moitié droite, entre le haut et le titre « TER QML »
      const cx = large ? W * 0.75 : W * 0.5, cy = large ? H * 0.36 : H * 0.62, R = large ? Math.min(W * 0.19, H * 0.27) : Math.min(W * 0.3, H * 0.165), inc = 0.42, a = t * 0.25;
      ctx.fillStyle = "#0B1224"; ctx.fillRect(0, 0, W, H);
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 2.6); halo.addColorStop(0, "rgba(46,60,150,0.55)"); halo.addColorStop(1, "rgba(11,18,36,0)");
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
      const P = (x, y, z) => { const xr = x * Math.cos(a) - y * Math.sin(a), yr = x * Math.sin(a) + y * Math.cos(a); return [cx + R * yr, cy - R * (z * Math.cos(inc) - xr * Math.sin(inc)), xr]; };
      const trace = (f, n, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let k = 0; k <= n; k++) { const [x, y] = f(k / n * 6.283); k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); };
      ctx.fillStyle = "rgba(91,46,224,0.12)"; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill();
      for (let m = 0; m < 6; m++) { const ph = (m / 6) * Math.PI; trace((u) => P(Math.sin(u) * Math.cos(ph), Math.sin(u) * Math.sin(ph), Math.cos(u)), 80, "rgba(164,139,255,0.28)", 1.2); }
      [-0.5, 0, 0.5].forEach((z) => trace((u) => P(Math.sqrt(1 - z * z) * Math.cos(u), Math.sqrt(1 - z * z) * Math.sin(u), z), 80, z ? "rgba(164,139,255,0.22)" : "rgba(46,221,176,0.45)", z ? 1 : 1.6));
      ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.stroke();
      const th = 1.05 + 0.25 * Math.sin(t * 0.7), ph = t * 1.3;
      const [tx, ty] = P(Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th));
      ctx.strokeStyle = "#2EDDB0"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.shadowColor = "#2EDDB0"; ctx.shadowBlur = 30;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke(); ctx.fillStyle = "#2EDDB0"; ctx.beginPath(); ctx.arc(tx, ty, 11, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
    };
  }

  function fourier(s) {
    const coef = [[1, 0.9, 0], [2, 0.5, 1.3], [3, 0.32, 2.1], [4, 0.2, 0.4]];
    return (t) => {
      fond(s, "#2A1680", "#0B1224");
      const { ctx, W, H } = s, large = W > 760, y0 = large ? H * 0.6 : H * 0.66, A = large ? H * 0.06 : H * 0.045;
      for (let L = 1; L <= 4; L++) {
        ctx.strokeStyle = L === 4 ? "#2EDDB0" : `rgba(164,139,255,${0.18 + L * 0.12})`; ctx.lineWidth = L === 4 ? 4 : 1.6;
        if (L === 4) { ctx.shadowColor = "#2EDDB0"; ctx.shadowBlur = 24; }
        ctx.beginPath();
        for (let px = 0; px <= W; px += 4) { const x = (px / W) * 4 * Math.PI + t * 0.6; let y = 0; coef.slice(0, L).forEach(([n, a, f]) => { y += a * Math.sin(n * x + f + t * 0.3 * n); }); const py = y0 - y * A; px ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
        ctx.stroke(); ctx.shadowBlur = 0;
      }
      if (large) {
        const bw = Math.min(46, W * 0.04), bx = W - bw * 7 - 40, by = H * 0.3;
        coef.forEach(([n, a], k) => { const hh = a * H * 0.16 * (0.85 + 0.15 * Math.sin(t * 2 + k)); ctx.fillStyle = k === 3 ? "#2EDDB0" : "#A48BFF"; ctx.fillRect(bx + k * bw * 1.6, by - hh, bw, hh); });
      }
    };
  }

  function qubo(s) {
    const JETONS = ["|ψ⟩", "CNOT", "H", "Ry(θ)", "Fourier", "|00⟩", "Ansatz", "QML", "−1 / 0 / +1", "Bloch"];
    const noeuds = Array.from({ length: 18 }, (_, k) => ({
      a: (k / 18) * 6.283, d: 1.55 + (k % 3) * 0.42, v: 0.14 + (k % 4) * 0.05, ph: k * 1.1, tr: (k % 3) - 1
    }));
    const flux = JETONS.map((txt, k) => ({ txt, ph: k / JETONS.length, ang: -1.35 + ((k * 0.618) % 1) * 1.6 }));
    const orbite = (ctx, cx, cy, rx, ry, ang, col, w, tBille, derriere) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = "round";
      ctx.globalAlpha = derriere ? 0.45 : 0.95;
      ctx.shadowColor = col; ctx.shadowBlur = derriere ? 6 : 18;
      ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, derriere ? Math.PI : 0, derriere ? Math.PI * 2 : Math.PI); ctx.stroke();
      const th = (tBille % 1) * Math.PI * 2, estDerriere = Math.sin(th) < 0;
      if (estDerriere === derriere) {
        const bx = Math.cos(th) * rx, by = Math.sin(th) * ry;
        ctx.fillStyle = "#FFFFFF"; ctx.strokeStyle = "#2EDDB0"; ctx.lineWidth = 2.5;
        ctx.shadowColor = "#2EDDB0"; ctx.shadowBlur = 16; ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(bx, by, 6.5, 0, 6.283); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    };
    return (t) => {
      const { ctx, W, H } = s, large = W > 760;
      const cx = large ? W * 0.75 : W * 0.5, cy = large ? H * 0.37 : H * 0.62;
      const R = large ? Math.min(W * 0.085, H * 0.125) : Math.min(W * 0.12, H * 0.078);
      ctx.fillStyle = "#0B1224"; ctx.fillRect(0, 0, W, H);
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
      const halo = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 3.4);
      halo.addColorStop(0, `rgba(46,221,176,${0.28 + pulse * 0.18})`);
      halo.addColorStop(0.45, `rgba(91,46,224,${0.32 + pulse * 0.14})`);
      halo.addColorStop(1, "rgba(11,18,36,0)");
      ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);

      // Réseau neuronal / ternaire autour de Qubo
      const pts = noeuds.map((n) => {
        const a = n.a + t * n.v * (n.tr === 0 ? -0.6 : 1), rr = R * n.d * (1 + 0.08 * Math.sin(t * 1.4 + n.ph));
        return { x: cx + Math.cos(a) * rr * 1.25, y: cy + Math.sin(a) * rr * 0.85, n };
      });
      ctx.lineWidth = 1.1;
      for (let a = 0; a < pts.length; a++) {
        const p = pts[a], q = pts[(a + 1) % pts.length], q2 = pts[(a + 5) % pts.length];
        ctx.strokeStyle = `rgba(164,139,255,${0.12 + 0.12 * Math.sin(t * 2 + a)})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        ctx.strokeStyle = `rgba(46,221,176,${0.08 + 0.14 * (0.5 + 0.5 * Math.sin(t * 3 - a * 0.5))})`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(cx, cy); ctx.stroke();
        if (a % 2 === 0) { ctx.strokeStyle = "rgba(164,139,255,0.09)"; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q2.x, q2.y); ctx.stroke(); }
        // Impulsion lumineuse qui voyage vers Qubo
        const u = (t * 0.55 + a * 0.17) % 1;
        ctx.fillStyle = a % 2 ? "#2EDDB0" : "#A48BFF";
        ctx.beginPath(); ctx.arc(p.x + (cx - p.x) * u, p.y + (cy - p.y) * u, 2.3, 0, 6.283); ctx.fill();
        ctx.fillStyle = p.n.tr > 0 ? "#2EDDB0" : p.n.tr < 0 ? "#A48BFF" : "rgba(255,255,255,0.55)";
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, 6.283); ctx.fill();
      }

      // Anneaux qui s'interchangent rapidement en opposition de phase
      const ech = 0.5 - 0.5 * Math.cos(t * 3.4);
      const angA = -0.38 + 0.78 * ech, angB = 0.4 - 0.78 * ech;
      const fy = Math.sin(t * 3.2) * 4;
      const rxA = R * 1.88, ryA = R * (0.44 + 0.14 * ech), rxB = R * 1.72, ryB = R * (0.62 - 0.16 * ech);
      orbite(ctx, cx, cy + R * 0.24, rxA, ryA, angA, "#A48BFF", 5.5, t * 0.95, true);
      orbite(ctx, cx, cy + R * 0.24, rxB, ryB, angB, "#5B2EE0", 5, t * 0.78 + 0.35, true);

      // Corps lumineux de Qubo (taille constante, sourire content)
      ctx.save(); ctx.translate(cx, cy + fy);
      ctx.shadowColor = "#2EDDB0"; ctx.shadowBlur = 24 + pulse * 14;
      ctx.fillStyle = "#2EDDB0"; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "rgba(255,255,255,0.36)"; ctx.save(); ctx.translate(-R * 0.4, -R * 0.44); ctx.rotate(-0.56);
      ctx.beginPath(); ctx.ellipse(0, 0, R * 0.28, R * 0.15, 0, 0, 6.283); ctx.fill(); ctx.restore();
      // Yeux rieurs ^ ^ et grand sourire
      ctx.strokeStyle = "#0B1224"; ctx.lineWidth = Math.max(2.6, R * 0.068); ctx.lineCap = "round"; ctx.lineJoin = "round";
      [-1, 1].forEach((dir) => {
        const ex = dir * R * 0.32, ey = -R * 0.06;
        ctx.beginPath(); ctx.moveTo(ex - R * 0.16, ey); ctx.quadraticCurveTo(ex, ey - R * 0.22, ex + R * 0.16, ey); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(-R * 0.34, R * 0.2); ctx.quadraticCurveTo(0, R * 0.54, R * 0.34, R * 0.2); ctx.stroke();
      ctx.restore();

      orbite(ctx, cx, cy + R * 0.24, rxA, ryA, angA, "#A48BFF", 5.5, t * 0.95, false);
      orbite(ctx, cx, cy + R * 0.24, rxB, ryB, angB, "#5B2EE0", 5, t * 0.78 + 0.35, false);

      // Flux lumineux de tokens générés autour de Qubo
      ctx.font = `600 ${Math.max(11, Math.round(R * 0.22))}px "JetBrains Mono", monospace`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      flux.forEach((f, k) => {
        const u = (t * 0.24 + f.ph) % 1;
        const alpha = Math.sin(u * Math.PI) * 0.92;
        if (alpha < 0.04) return;
        const dist = R * (1.35 + u * 1.45), ang = f.ang + Math.sin(t + k) * 0.12;
        const tx = cx + Math.cos(ang) * dist * 1.15, ty = cy + Math.sin(ang) * dist - u * R * 0.55;
        const tw = ctx.measureText(f.txt).width + 18, th = Math.max(22, R * 0.42);
        ctx.save(); ctx.globalAlpha = alpha;
        ctx.fillStyle = k % 2 ? "rgba(91,46,224,0.55)" : "rgba(8,10,18,0.72)";
        ctx.strokeStyle = k % 2 ? "rgba(164,139,255,0.85)" : "rgba(46,221,176,0.85)";
        ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.roundRect(tx - tw / 2, ty - th / 2, tw, th, th / 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = k % 2 ? "#FFFFFF" : "#2EDDB0";
        ctx.fillText(f.txt, tx, ty + 0.5);
        ctx.restore();
      });
    };
  }

  const SCENES = { ordi, bloch, fourier, qubo };
  const actives = [...vitrine.querySelectorAll("canvas[data-scene]")].map((c) => ({ c, vue: c.closest(".vue"), f: SCENES[c.dataset.scene](preparer(c)) }));
  let t = 0, dernier = performance.now();
  function boucle(now) {
    const dt = Math.min(0.05, (now - dernier) / 1000); dernier = now; t += dt;
    const visible = vitrine.getBoundingClientRect().bottom > 0;
    if (visible) actives.forEach((a) => { if (a.vue.classList.contains("active") || a.vue.classList.contains("sortie")) a.f(t, dt); });
    requestAnimationFrame(boucle);
  }
  if (reduit) actives.forEach((a) => a.f(1, 0)); else requestAnimationFrame(boucle);
})();
