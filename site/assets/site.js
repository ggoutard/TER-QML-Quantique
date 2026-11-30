// Commun à toutes les pages : bascule jour / nuit, barre de lecture, apparitions, compteurs,
// et les ondes décoratives du bandeau violet.
(() => {
  "use strict";
  const racine = document.documentElement;
  const NS = "http://www.w3.org/2000/svg";

  // ——— Jour / nuit ———
  const bascule = document.getElementById("bascule");
  const estSombre = () => (racine.dataset.theme ? racine.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches);
  const libelle = () => bascule && bascule.setAttribute("aria-label",
    estSombre() ? "Passer au thème jour" : "Passer au thème nuit");
  if (bascule) {
    libelle();
    bascule.addEventListener("click", () => {
      racine.dataset.theme = estSombre() ? "light" : "dark";
      try { localStorage.setItem("terqml-theme", racine.dataset.theme); } catch (e) { /* rien */ }
      libelle();
      document.dispatchEvent(new Event("themechange"));
    });
  }

  // ——— Barre de lecture ———
  const barre = document.querySelector(".lecture span");
  if (barre) {
    const suivre = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      barre.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
    };
    window.addEventListener("scroll", suivre, { passive: true });
    suivre();
  }

  // ——— Courbes lisses ———
  // Bandeau violet : trois ondes sinusoïdales décalées, de plus en plus marquées.
  const el = (nom, attrs) => {
    const e = document.createElementNS(NS, nom);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const trace = (f, haut, amp, n = 600) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const x = i / n; pts.push(`${(x * 1200).toFixed(1)},${(haut - f(x) * amp).toFixed(1)}`); }
    return "M" + pts.join(" L");
  };

  const onde = document.querySelector(".bandeau__onde");
  if (onde) {
    const svg = el("svg", { viewBox: "0 0 1200 170", preserveAspectRatio: "none", "aria-hidden": "true" });
    [[0.0, 26, "rgba(255,255,255,0.28)", 1.5, 0], [0.9, 40, "rgba(255,255,255,0.5)", 1.5, 0.3], [1.8, 56, "#2EDDB0", 2.5, 0.6]]
      .forEach(([phase, amp, couleur, w, retard]) => {
        const f = (x) => Math.sin(2 * Math.PI * 1.5 * x + phase) * (0.6 + 0.4 * Math.sin(Math.PI * x));
        const p = el("path", { d: trace(f, 85, amp), fill: "none", stroke: couleur, "stroke-width": w, "vector-effect": "non-scaling-stroke", "stroke-linecap": "round" });
        p.style.animationDelay = retard + "s";
        svg.append(p);
      });
    onde.append(svg);
  }

  // ——— Compteurs ———
  const compter = (e) => {
    const fin = Number(e.dataset.count), suffixe = e.dataset.suffix || "";
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit) { e.textContent = fin.toLocaleString("fr-FR") + suffixe; return; }
    const t0 = performance.now(), duree = 1400;
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree), v = Math.round(fin * (1 - Math.pow(1 - k, 3)));
      e.textContent = v.toLocaleString("fr-FR") + suffixe;
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  };

  // ——— Apparitions ———
  const cibles = document.querySelectorAll("[data-reveal], [data-count]");
  if ("IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((en) => {
        if (!en.isIntersecting) return;
        if (en.target.hasAttribute("data-reveal")) en.target.classList.add("vu");
        if (en.target.hasAttribute("data-count")) compter(en.target);
        obs.unobserve(en.target);
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    cibles.forEach((c) => obs.observe(c));
  } else {
    cibles.forEach((c) => { c.classList.add("vu"); if (c.dataset.count) compter(c); });
  }
})();
