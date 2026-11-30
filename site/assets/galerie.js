// Galerie : deux micro-animations en 3D (canvas 2D, projection orthographique, aucune bibliothèque).
//  - « ordinateur » : des particules (qubits) qui rebondissent, se heurtent et s'intriquent ; la température varie toute seule, sans commande ni affichage.
//  - « qubit » : une seule grande sphère qui tourne, avec la flèche d'un état en superposition qui précesse.
(() => {
  "use strict";
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MENTHE = "46, 221, 176", BLANC = "255, 255, 255";

  const rot = (v, k, a) => {                          // rotation de v autour de l'axe unitaire k (Rodrigues)
    const c = Math.cos(a), s = Math.sin(a);
    const d = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    const x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
    return [v[0] * c + x[0] * s + k[0] * d * (1 - c), v[1] * c + x[1] * s + k[1] * d * (1 - c), v[2] * c + x[2] * s + k[2] * d * (1 - c)];
  };
  const unit = (v) => { const n = Math.hypot(...v); return v.map((x) => x / n); };
  const VUE = 0.55;                                     // inclinaison fixe de la caméra

  // Point 3D du repère de la sphère → écran, avec sa profondeur
  const projeter = (p, cx, cy, r) => {
    const q = rot(p, [1, 0, 0], VUE);
    return { x: cx + r * q[0], y: cy - r * q[2], z: q[1] };
  };

  function cercle(ctx, base, axe, ang, cx, cy, r, rgb, epais) {
    const avant = new Path2D(), arriere = new Path2D();
    let prec = null;
    for (let i = 0; i <= 72; i++) {
      const t = (i / 72) * Math.PI * 2;
      const p = rot(base(t), axe, ang);
      const s = projeter(p, cx, cy, r);
      const cible = s.z >= 0 ? avant : arriere;
      if (prec && prec.cible === cible) cible.lineTo(s.x, s.y); else cible.moveTo(s.x, s.y);
      prec = { cible };
    }
    ctx.lineWidth = epais;
    ctx.strokeStyle = `rgba(${rgb}, 0.18)`; ctx.stroke(arriere);
    ctx.strokeStyle = `rgba(${rgb}, 0.7)`; ctx.stroke(avant);
  }

  function fleche(ctx, v, cx, cy, r, epais) {
    const s = projeter(v, cx, cy, r);
    ctx.strokeStyle = `rgba(${MENTHE}, ${s.z >= -0.2 ? 1 : 0.55})`;
    ctx.lineWidth = epais; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(s.x, s.y); ctx.stroke();
    ctx.fillStyle = `rgb(${MENTHE})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, Math.max(2.5, epais * 1.5), 0, Math.PI * 2); ctx.fill();
  }

  function sphere(ctx, cx, cy, r, axe, ang, theta, phi, epais) {
    ctx.strokeStyle = `rgba(${BLANC}, 0.35)`; ctx.lineWidth = epais;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();       // contour de la sphère
    cercle(ctx, (t) => [Math.cos(t), Math.sin(t), 0], axe, ang, cx, cy, r, BLANC, epais);   // équateur
    cercle(ctx, (t) => [Math.cos(t), 0, Math.sin(t)], axe, ang, cx, cy, r, BLANC, epais);   // méridien
    cercle(ctx, (t) => [0, Math.cos(t), Math.sin(t)], axe, ang, cx, cy, r, BLANC, epais);   // méridien
    const v = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    fleche(ctx, rot(v, axe, ang), cx, cy, r, epais * 1.6);
  }

  function installer(canvas, dessiner) {
    const ctx = canvas.getContext("2d");
    let W = 0, H = 0, visible = true, t0 = performance.now(), dernier = t0;
    const taille = () => {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const image = (t, dt) => { ctx.clearRect(0, 0, W, H); dessiner(ctx, W, H, t, dt); };
    const boucle = (now) => {
      const dt = Math.min(0.05, (now - dernier) / 1000); dernier = now;
      if (visible) image((now - t0) / 1000, dt);
      requestAnimationFrame(boucle);
    };
    window.addEventListener("resize", () => { taille(); image((performance.now() - t0) / 1000, 0); });
    taille(); image(0.8, 0);
    if (reduit) return;
    if ("IntersectionObserver" in window) new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(canvas);
    requestAnimationFrame(boucle);
  }

  // ——— Gauche : des qubits qui se déplacent, se heurtent et s'intriquent (comme la simulation d'origine) ———
  // Couleur = probabilité : violet pour |0⟩, vert pour |1⟩. Vitesse moyenne ∝ √T. Chaque collision peut créer un lien d'intrication.
  const ordi = document.getElementById("micro-ordi");
  if (ordi) {
    const N = 14, T0 = 50, VIE = 4;
    let ps = [], liens = [], dim = "";
    let graine = 7;
    const alea = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
    const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
    const VIOLET = [164, 139, 255], VERT = [46, 221, 176];
    const init = (W, H) => {
      const R = Math.max(7, Math.min(W, H) * 0.045), v0 = W * 0.16;
      ps = []; liens = [];
      for (let essai = 0; ps.length < N && essai < 4000; essai++) {
        const x = R + alea() * (W - 2 * R), y = R + alea() * (H - 2 * R);
        if (ps.some((q) => Math.hypot(q.x - x, q.y - y) < 2.4 * R)) continue;   // départ sans chevauchement
        const a = alea() * Math.PI * 2, v = v0 * (0.6 + 0.8 * alea());
        ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, th: alea() * Math.PI, w: (alea() < 0.5 ? -1 : 1) * (0.5 + alea()), R });
      }
      dim = W + "x" + H;
    };
    installer(ordi, (ctx, W, H, t, dt) => {
      if (dim !== W + "x" + H) init(W, H);
      const R = ps[0].R;
      // — dynamique : déplacement, rebonds sur les parois, collisions élastiques —
      for (const p of ps) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.th += p.w * dt;
        if (p.x < R) { p.x = R; p.vx = Math.abs(p.vx); } else if (p.x > W - R) { p.x = W - R; p.vx = -Math.abs(p.vx); }
        if (p.y < R) { p.y = R; p.vy = Math.abs(p.vy); } else if (p.y > H - R) { p.y = H - R; p.vy = -Math.abs(p.vy); }
      }
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
        const a = ps[i], b = ps[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d >= 2 * R || d === 0) continue;
        const nx = dx / d, ny = dy / d, rec = (2 * R - d) / 2;
        a.x -= nx * rec; a.y -= ny * rec; b.x += nx * rec; b.y += ny * rec;      // on les écarte : jamais de recouvrement
        const dvn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (dvn <= 0) continue;                                                   // ils s'éloignent déjà
        a.vx -= dvn * nx; a.vy -= dvn * ny; b.vx += dvn * nx; b.vy += dvn * ny;  // échange des composantes normales
        if (!liens.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)) && alea() < 0.75) {
          liens.push({ a, b, vie: VIE });
          b.th = Math.PI - a.th; b.w = -a.w;                                      // paire corrélée : états complémentaires
        }
      }
      // — température : la vitesse moyenne tend vers v0·√(T/T0) (accélération ou décélération douce) —
      const T = reduit ? 50 : 105 + 95 * Math.sin(t * 0.3) * Math.cos(t * 0.11 + 1);   // oscille seule entre ≈ 10 et 200 K
      const cible = W * 0.16 * Math.sqrt(T / T0);
      const moy = ps.reduce((s, p) => s + Math.hypot(p.vx, p.vy), 0) / ps.length;
      if (dt > 0) {
        const k = moy > 1 ? 1 + Math.min(1, 3 * dt) * (cible / moy - 1) : 1;
        for (const p of ps) { p.vx *= k; p.vy *= k; }
        if (moy <= 1 && cible > 1) for (const p of ps) { const a = alea() * Math.PI * 2; p.vx = Math.cos(a) * cible * 0.5; p.vy = Math.sin(a) * cible * 0.5; }
      }
      liens = liens.filter((l) => (l.vie -= dt) > 0);
      // — dessin —
      for (const l of liens) {
        ctx.strokeStyle = `rgba(${BLANC}, ${Math.min(1, l.vie / 1.2) * 0.75})`; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke();
      }
      for (const p of ps) {
        const p1 = Math.sin(p.th / 2) ** 2, [r, g, b] = mix(VIOLET, VERT, p1);
        const gr = ctx.createRadialGradient(p.x - R * 0.35, p.y - R * 0.35, R * 0.1, p.x, p.y, R);
        gr.addColorStop(0, `rgb(${Math.min(255, r + 70)}, ${Math.min(255, g + 70)}, ${Math.min(255, b + 70)})`);
        gr.addColorStop(1, `rgb(${r}, ${g}, ${b})`);
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.7)`; ctx.shadowBlur = R * 0.9;
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    });
  }

  // ——— Droite : l'intérieur d'un qubit, en superposition ———
  const qubit = document.getElementById("micro-qubit");
  if (qubit) {
    installer(qubit, (ctx, W, H, t) => {
      const cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.38, epais = Math.max(1.2, r / 55);
      const axe = [0, 0, 1];
      sphere(ctx, cx, cy, r, axe, t * 0.45, Math.PI / 3, t * 1.4, epais);
      ctx.fillStyle = `rgba(${BLANC}, 0.85)`;
      ctx.font = `${Math.max(11, r / 8)}px 'JetBrains Mono', monospace`; ctx.textAlign = "center";
      ctx.fillText("|0⟩", cx, cy - r - 8);
      ctx.fillText("|1⟩", cx, cy + r + Math.max(11, r / 8) + 4);
    });
  }
})();
