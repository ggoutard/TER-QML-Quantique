// Qubo, l'assistant du cours : sa mascotte (SVG animé) et son chat.
// Sur qubo/index.html : recherche BM25 dans assets/qubo-index.json + génération locale en WebGPU
// par notre modèle ternaire 0,9B chirurgical (zéro serveur, zéro API) avec repli BM25 instantané si WebGPU absent.
(() => {
  "use strict";
  const SCRIPT = document.currentScript, RACINE = new URL("..", SCRIPT.src).href;

  // ——— Mascotte : rond vert, deux yeux, sourire violet, deux anneaux qui tournent autour ———
  const ANNEAUX = [
    { classe: "qubo__anneau--a", rx: 92, ry: 22, couleur: "url(#quboRingA)", epais: 4.2, duree: 3.2 },
    { classe: "qubo__anneau--b", rx: 84, ry: 29, couleur: "url(#quboRingB)", epais: 3.8, duree: 4.4 }
  ];
  const CX = 100, CY = 110;
  const arriere = (a) => `M${CX - a.rx} ${CY} A${a.rx} ${a.ry} 0 0 1 ${CX + a.rx} ${CY}`;
  const avant = (a) => `M${CX + a.rx} ${CY} A${a.rx} ${a.ry} 0 0 1 ${CX - a.rx} ${CY}`;
  const bille = (chemin, dur, debut) => `<circle class="qubo__bille" r="4.6" fill="#FFFFFF" stroke="#2EDDB0" stroke-width="1.8" opacity="0">
      <animateMotion dur="${dur}s" repeatCount="indefinite" path="${chemin}" keyPoints="${debut ? "0;1;1" : "0;0;1"}" keyTimes="0;0.5;1" calcMode="linear"/>
      <animate attributeName="opacity" dur="${dur}s" repeatCount="indefinite" values="${debut ? "1;0" : "0;1"}" keyTimes="0;0.5;1" calcMode="discrete"/></circle>`;
  const moitie = (a, cote) => `<g class="qubo__pulse"><g class="qubo__anneau ${a.classe}"><path class="qubo__arc${cote === "arriere" ? " qubo__arc--arriere" : ""}" d="${cote === "arriere" ? arriere(a) : avant(a)}" stroke="${a.couleur}" stroke-width="${a.epais}"/>${bille(cote === "arriere" ? arriere(a) : avant(a), a.duree, cote === "arriere")}</g></g>`;
  let quboUid = 0;
  window.QuboSVG = (etiquette = "Qubo, l'assistant du cours") => {
    const u = "qubo" + (++quboUid);
    const anneaux = ANNEAUX.map((a, i) => ({ ...a, couleur: `url(#${u}Ring${i === 0 ? "A" : "B"})` }));
    return `<svg class="qubo" viewBox="0 0 200 200" role="img"${etiquette ? ` aria-label="${etiquette}"` : ' aria-hidden="true"'}>
    <defs>
      <radialGradient id="${u}Glow" cx="50%" cy="48%" r="52%">
        <stop offset="0%" stop-color="#2EDDB0" stop-opacity="0.62"/>
        <stop offset="55%" stop-color="#A48BFF" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#5B2EE0" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="${u}Body" cx="36%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#7AF7D4"/>
        <stop offset="48%" stop-color="#2EDDB0"/>
        <stop offset="100%" stop-color="#149E7C"/>
      </radialGradient>
      <linearGradient id="${u}RingA" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#7B5BF2"/>
        <stop offset="50%" stop-color="#C2B2FF"/>
        <stop offset="100%" stop-color="#2EDDB0"/>
      </linearGradient>
      <linearGradient id="${u}RingB" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#5B2EE0"/>
        <stop offset="50%" stop-color="#A48BFF"/>
        <stop offset="100%" stop-color="#5B2EE0"/>
      </linearGradient>
    </defs>
    <circle class="qubo__aura" cx="100" cy="96" r="82" fill="url(#${u}Glow)"/>
    ${anneaux.map((a) => moitie(a, "arriere")).join("")}
    <g class="qubo__corps">
      <circle class="qubo__bulle" cx="100" cy="94" r="46" fill="url(#${u}Body)" stroke="rgba(255,255,255,0.28)" stroke-width="1.2"/>
      <ellipse cx="82" cy="74" rx="13" ry="6.5" fill="#FFFFFF" opacity="0.34" transform="rotate(-32 82 74)"/>
      <g class="qubo__yeux">
        <ellipse cx="85" cy="89" rx="5.2" ry="7.8" fill="#0B1224"/><ellipse cx="115" cy="89" rx="5.2" ry="7.8" fill="#0B1224"/>
        <circle cx="86.8" cy="85.8" r="2" fill="#FFFFFF"/><circle cx="116.8" cy="85.8" r="2" fill="#FFFFFF"/>
        <circle cx="83.6" cy="91.5" r="0.9" fill="#FFFFFF" opacity="0.7"/><circle cx="113.6" cy="91.5" r="0.9" fill="#FFFFFF" opacity="0.7"/>
      </g>
      <g class="qubo__yeux-joie" aria-hidden="true"><path d="M77.5 91 Q85 81.5 92.5 91"/><path d="M107.5 91 Q115 81.5 122.5 91"/></g>
      <g class="qubo__joues" aria-hidden="true"><ellipse cx="74" cy="100" rx="6" ry="3.2" fill="#FFFFFF" opacity="0.38"/><ellipse cx="126" cy="100" rx="6" ry="3.2" fill="#FFFFFF" opacity="0.38"/></g>
      <path class="qubo__bouche" d="M88 104.5 Q100 113.5 112 104.5" fill="none" stroke="#0B1224" stroke-width="2.6" stroke-linecap="round"/>
      <path class="qubo__bouche-joie" d="M84 103 Q100 118.5 116 103" fill="none" stroke="#0B1224" stroke-width="2.8" stroke-linecap="round"/>
      <ellipse class="qubo__bouche-interro" cx="101.5" cy="108.5" rx="4.4" ry="3.6" fill="none" stroke="#0B1224" stroke-width="2.4"/>
      <g class="qubo__sourcils"><path d="M78 78.5 Q85 77 92 78.5"/><path d="M108 75.5 Q115.5 68.5 123 73.5"/></g>
      <g class="qubo__interro" aria-hidden="true">
        <text x="147" y="57" fill="#A48BFF" font-family="Archivo, sans-serif" font-weight="800" font-size="22">?</text>
      </g>
    </g>
    <g class="qubo__eclats" aria-hidden="true">
      <path class="qubo__eclat qubo__eclat--1" d="M46 48 L48.5 54.5 L55 57 L48.5 59.5 L46 66 L43.5 59.5 L37 57 L43.5 54.5 Z" fill="#FFFFFF"/>
      <path class="qubo__eclat qubo__eclat--2" d="M155 46 L157 51.5 L162.5 53.5 L157 55.5 L155 61 L153 55.5 L147.5 53.5 L153 51.5 Z" fill="#2EDDB0"/>
      <path class="qubo__eclat qubo__eclat--3" d="M159 133 L160.8 137.5 L165.3 139.3 L160.8 141.1 L159 145.6 L157.2 141.1 L152.7 139.3 L157.2 137.5 Z" fill="#A48BFF"/>
    </g>
    ${anneaux.map((a) => moitie(a, "avant")).join("")}
  </svg>`;
  };
  document.querySelectorAll("[data-qubo]").forEach((el) => { el.innerHTML = window.QuboSVG(); });

  // ——— Recherche BM25 ———
  const MOTS_OUTILS = new Set(("le la les l un une des de du d et ou est sont a au aux en dans sur pour par avec que qui " +
    "quoi quel quelle quels quelles ce cette ces se sa son ses leur leurs il elle on nous vous ils elles ne pas plus " +
    "comme mais donc car si y t s n c j qu lors fait faire etre avoir comment pourquoi est-ce " +
    "toi moi te me tu je ton ta tes mon ma mes selon peux peut pourrais pourrait donner donne dis dit explique expliquer " +
    "veut dire quand alors bien tres tout tous chose truc forme sous expression").split(" "));
  const GRECS = { "α": " alpha ", "β": " beta ", "γ": " gamma ", "θ": " theta ", "φ": " phi ", "ψ": " psi ", "π": " pi ", "σ": " sigma ", "λ": " lambda ", "½": " 1/2 " };
  const jetonsBruts = (t) => t.replace(/[αβγθφψπσλ½]/g, (c) => GRECS[c])
    .replace(/\b(?:pas|non|plutot que)\s+(?:la\s+porte\s+)?[A-Za-z0-9_-]+/gi, " ")
    .replace(/(^|[^A-Za-z])([XYZHSTIWGL])(?![A-Za-z])/g, "$1 porte$2 ")
    .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !MOTS_OUTILS.has(w));
  const stem = (w) => (w.length > 4 && !/^porte[a-z]$/.test(w) ? w.replace(/(s|x)$/, "") : w);
  const jetons = (t) => jetonsBruts(t).map(stem);

  // Distance de Damerau-Levenshtein (gère insertions, suppressions, substitutions et inversions de lettres adjacentes)
  function damerau(a, b, maxD = 2) {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > maxD) return maxD + 1;
    const dp = Array.from({ length: la + 1 }, () => new Uint8Array(lb + 1));
    for (let i = 0; i <= la; i++) dp[i][0] = i;
    for (let j = 0; j <= lb; j++) dp[0][j] = j;
    for (let i = 1; i <= la; i++) {
      let rowMin = maxD + 1;
      for (let j = 1; j <= lb; j++) {
        const c = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + c);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          v = Math.min(v, dp[i - 2][j - 2] + 1);
        }
        dp[i][j] = v;
        if (v < rowMin) rowMin = v;
      }
      if (rowMin > maxD) return maxD + 1;
    }
    return dp[la][lb];
  }

  class BM25 {
    constructor(p, k1 = 1.2, b = 0.75) {
      this.p = p; this.k1 = k1; this.b = b;
      this.secJetons = p.map((x) => [...new Set(jetons(x.section || ""))]);
      this.tf = p.map((x) => { const m = new Map(); for (const w of jetons(`${x.section} ${x.section} ${x.section} ${x.titre} ${x.texte}`)) m.set(w, (m.get(w) || 0) + 1); return m; });
      this.len = this.tf.map((m) => [...m.values()].reduce((a, c) => a + c, 0));
      this.moy = this.len.reduce((a, c) => a + c, 0) / this.len.length;
      this.df = new Map(); for (const m of this.tf) for (const w of m.keys()) this.df.set(w, (this.df.get(w) || 0) + 1);
      // Ne pas laisser une coquille d'identifiant Python (ex. fourrier) bloquer la correction orthographique vers le cours
      this.dfCours = new Map();
      this.tf.forEach((m, i) => { if (p[i].kind !== "doc") for (const w of m.keys()) this.dfCours.set(w, (this.dfCours.get(w) || 0) + 1); });
      this.vocab = [...this.df.keys()].filter((w) => w.length >= 4);
    }
    idf(w) { const N = this.p.length, d = this.df.get(w) || 0; return Math.log(1 + (N - d + 0.5) / (d + 0.5)); }
    corrigerJeton(brut, prefereDoc = false) {
      const st = stem(brut);
      if (prefereDoc ? this.df.has(st) : this.dfCours.has(st)) return st;
      if (brut.length < 4) return st;
      const maxD = brut.length >= 5 ? 2 : 1;
      let best = st, bestD = maxD + 1, bestScore = -1;
      for (const cand of this.vocab) {
        if (!prefereDoc && !this.dfCours.has(cand)) continue;
        const d = Math.min(damerau(brut, cand, maxD), damerau(st, cand, maxD));
        if (d > maxD) continue;
        if (d === 2 && cand[0] !== brut[0]) continue;
        const pref = (cand[0] === brut[0] ? 2 : 0) + (cand.slice(0, 2) === brut.slice(0, 2) ? 3 : 0);
        const dom = DOMAINE.has(cand) ? 5 : 0;
        const sc = dom + pref + Math.min(this.df.get(cand) || 0, 20) * 0.05;
        if (d < bestD || (d === bestD && sc > bestScore)) {
          best = cand; bestD = d; bestScore = sc;
        }
      }
      return best;
    }
    jetonsCorriges(q) {
      const pd = DOC_INTENT_RE.test(q);
      return [...new Set(jetonsBruts(q).map((w) => this.corrigerJeton(w, pd)))];
    }
    chercher(q, k = 4) {
      const qs = this.jetonsCorriges(q);
      const qSet = new Set(qs);
      const veutDoc = DOC_INTENT_RE.test(q);
      // Termes métier/sujet de la question (hors mots génériques "python", "code", "appliquer", "porte"…)
      const MOTS_INTENT_DOC = new Set(["python", "code", "coder", "fonction", "methode", "classe", "doc", "documentation", "bibliotheque", "api", "importer", "import", "signature", "parametre", "exemple", "executable", "appliquer", "utiliser", "porte", "portes", "stp", "peux", "comment", "montre", "donne", "ecris"]);
      const sujetQ = qs.filter((w) => !MOTS_INTENT_DOC.has(w) && w.length >= 2);
      const all = this.tf.map((m, i) => {
        let s = 0;
        for (const w of qs) { const f = m.get(w); if (f) s += this.idf(w) * f * (this.k1 + 1) / (f + this.k1 * (1 - this.b + this.b * this.len[i] / this.moy)); }
        const sec = this.secJetons[i];
        const estDoc = this.p[i].kind === "doc";
        const aCode = !!this.p[i].code;
        if (s > 0 && sec.length > 0 && (!estDoc || veutDoc) && sec.every((w) => qSet.has(w))) {
          const spec = sec.reduce((acc, w) => acc + this.idf(w), 0);
          s += 3.5 + spec * 1.4;
        }
        // Sur une fiche doc (ex. "quantum_door.Hadamard" ou "quantum_door.Pauli_X"), reconnaître le nom court après le point
        if (s > 0 && estDoc && veutDoc) {
          const nomCourt = (this.p[i].section || "").split(".").pop().replace(/^Classe\s+/i, "");
          const courtJetons = jetonsBruts(nomCourt).filter((w) => w !== "get" && w !== "door" && w !== "torch");
          const estPauliLettre = /^pauli_([xyz])$/i.exec(nomCourt);
          if (courtJetons.length > 0 && courtJetons.every((w) => qSet.has(w))) {
            const specC = courtJetons.reduce((acc, w) => acc + this.idf(w), 0);
            s += 6.0 + specC * 1.8;
          } else if (estPauliLettre && qSet.has("porte" + estPauliLettre[1].toLowerCase())) {
            s += 7.5;
          }
          // Bonus si la fiche doc contient un exemple Python exécutable
          if (aCode) s += 3.5;
        }
        if (s > 0) {
          if (veutDoc && estDoc) s += 4.5;
          else if (veutDoc && aCode) s += 2.0;
          else if (!veutDoc && !estDoc) s += 3.5;
        }
        const matchSujet = sujetQ.length === 0 || sujetQ.some((w) => m.has(w));
        return { score: s, _matchSujet: matchSujet, _p: this.p[i], ...this.p[i] };
      }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
      // Routage strict :
      // - hors intention code/doc → privilégier les passages de cours
      // - intention code/doc → privilégier les fiches doc (ou passages cours avec code) qui portent sur le sujet demandé
      let filt = all;
      if (!veutDoc && all.some((x) => x.kind !== "doc")) {
        filt = all.filter((x) => x.kind !== "doc");
      } else if (veutDoc) {
        const docsSujet = all.filter((x) => (x.kind === "doc" || x.code) && x._matchSujet);
        if (docsSujet.length) filt = docsSujet;
      }
      return filt.slice(0, k);
    }
  }

  const lisible = (t) => t.replace(/\$\$?/g, "").replace(/\\(lvert|vert)/g, "|").replace(/\\rangle/g, "⟩").replace(/\\langle/g, "⟨")
    .replace(/\\(alpha|beta|gamma|theta|phi|psi|pi|sigma|lambda)/g, (_, g) => ({ alpha: "α", beta: "β", gamma: "γ", theta: "θ", phi: "φ", psi: "ψ", pi: "π", sigma: "σ", lambda: "λ" })[g])
    .replace(/\\times/g, "×").replace(/\\(,|;|!|quad|qquad| )/g, " ").replace(/\\[a-zA-Z]+/g, "").replace(/[{}]/g, "").replace(/\s+/g, " ").trim();
  const nomSection = (r) => { const l = lisible(r.section || ""); return l.length >= 3 ? l : r.titre; };
  const libelleSource = (r) => (r.kind === "doc" ? `Doc · ${r.titre} · ${nomSection(r)}` : `Étape ${r.ch} · ${nomSection(r)}`);
  const traceOutil = (r) => {
    if (!r) return "";
    const ico = r.kind === "doc" ? "Outil doc Python" : "Outil recherche cours";
    const cible = r.kind === "doc" ? `${r.titre} → ${nomSection(r)}` : `Étape ${r.ch} → ${nomSection(r)}`;
    return `<p class="qubo-msg__outil"><span>${ico}</span> · ${esc(cible)}</p>`;
  };
  const DOC_INTENT_RE = /\b(python|code|fonction|m[ée]thode|classe|doc(?:umentation)?|biblioth[èe]que|api|import(?:er)?|signature|param[èe]tre|quantum_door|quantum_circuit|quantum_entangling|quantum_model|quantum_encoding|quantum_fourier|add_door|apply_circuit|replace_values|clear_gates|pauli_[xyz])\b/i;

  const DOMAINE = new Set(jetons("qubit qubits porte portes cnot ccnot toffoli hadamard pauli swap cswap circuit circuits encodage données modèle modele " +
    "fourier série coefficient coefficients ansatz intrication intriqué superposition mesure amplitude amplitudes probabilité bloch sphère " +
    "rotation rotations phase gamma hamiltonien optimiseur adam gradient apprentissage entraînement expressivité fréquence fréquences " +
    "notebook notebooks article quantique quantiques numpy torch pytorch diabetes pca régression approximation fonction état états " +
    "porteX porteY porteZ porteH porteS porteT python code méthode classe documentation bibliothèque source quantum_door quantum_circuit " +
    "quantum_entangling_gate quantum_model quantum_encoding add_door apply_circuit replace_values clear_gates pauli_x pauli_y pauli_z"));

  const SALUT_RE = /^\s*(salut|bonjour|bonsoir|coucou|hello|hey|yo|ça va|ca va|merci|qui es[- ]tu|tu es qui|aide|help)\b/i;
  const RELANCE_RE = /\b(sa|son|ses|elle|il|celle|celui|ça|ca|matrice|formule|équation|equation|exemple|détail|detail|plus|pareil|même)\b/i;

  let index = null, chargement = null;
  function charger() {
    if (!chargement) chargement = fetch(new URL("qubo-index.json", SCRIPT.src), { cache: "no-cache" }).then((r) => r.json()).then((p) => (index = new BM25(p)));
    return chargement;
  }

  function salutation(q) {
    if (!SALUT_RE.test(q) || q.length > 48) return null;
    if (/merci/i.test(q)) return "Avec plaisir ! Si tu as une autre question sur le cours TER-QML, je suis là.";
    if (/qui es|tu es qui/i.test(q)) return "Je suis **Qubo**, l'assistant du cours TER-QML. Je combine une recherche dans les 12 étapes du cours avec un modèle de langage ternaire (K2-0.9B chirurgical, 387 Mo) qui tourne directement dans ton navigateur en WebGPU, sans aucun serveur.";
    return "Salut ! Pose-moi une question sur le cours TER-QML (portes X, Hadamard, CNOT, encodage, série de Fourier, ansatz…) : je m'appuie directement sur les passages du cours pour te répondre.";
  }

  const PRONOM_DEBUT_RE = /^\s*(?:(?:et|mais|alors|donc)\s+)?(?:est-ce\s+qu['’]?)?(?:elle|il|elles|ils|ça|ca|celle|celui|sa|son|ses|lequel|laquelle)\b|^\s*(?:est|peut|sert|agit|fonctionne)-(?:il|elle)\b/i;

  // Fusionne tous les morceaux d'une même section (ch + section) en supprimant le chevauchement de découpage
  function texteSectionComplete(ch, section) {
    const parts = index.p.filter((p) => p.ch === ch && p.section === section);
    if (!parts.length) return "";
    let out = parts[0].texte;
    for (let i = 1; i < parts.length; i++) {
      const nxt = parts[i].texte;
      let chev = 0;
      const maxC = Math.min(240, out.length, nxt.length);
      for (let k = maxC; k >= 24; k--) {
        if (out.endsWith(nxt.slice(0, k))) { chev = k; break; }
      }
      out += (chev ? nxt.slice(chev) : "\n" + nxt);
    }
    return out;
  }

  function passagesPour(q, contextePrecedent = "", derniereSection = null) {
    const motsQ = index.jetonsCorriges(q);
    const aUnSujet = motsQ.some((w) => DOMAINE.has(w));
    const estRelance = !!contextePrecedent && (PRONOM_DEBUT_RE.test(q) || (!aUnSujet && RELANCE_RE.test(q)));
    const requete = estRelance ? `${contextePrecedent} ${q}` : q;
    const res = index.chercher(requete, 8).filter((r) => r.score > 0);
    // Sur une relance pronominale ("il est utilisé pour...", "sa matrice..."), on ancre en priorité la section précédente
    if (estRelance && derniereSection) {
      const deja = res.findIndex((r) => r.ch === derniereSection.ch && r.section === derniereSection.section);
      if (deja > 0) {
        const [item] = res.splice(deja, 1);
        res.unshift(item);
      } else if (deja === -1) {
        const p0 = index.p.find((p) => p.ch === derniereSection.ch && p.section === derniereSection.section);
        if (p0) res.unshift({ score: (res[0]?.score || 2) + 0.1, _p: p0, ...p0 });
      }
    }
    const mots = index.jetonsCorriges(requete), N = index.p.length;
    const poids = (w) => (index.df.has(w) ? index.idf(w) : Math.log(1 + N));
    const total = mots.reduce((a, w) => a + poids(w), 0);
    const couvert = res.length ? mots.filter((w) => index.tf[index.p.indexOf(res[0]._p)]?.has(w)).reduce((a, w) => a + poids(w), 0) : 0;
    const duCours = mots.some((w) => DOMAINE.has(w));
    const pertinent = res.length > 0 && (estRelance && !!derniereSection || (res[0].score >= 0.8 && total > 0 && (couvert / total >= 0.45 || duCours)));
    const vus = new Set();
    const sources = pertinent ? res.filter((r) => r.score > res[0].score * 0.45 && !vus.has(r.lien) && vus.add(r.lien)).slice(0, 3) : [];
    return { res, sources, pertinent, requete, relance: estRelance };
  }

  function repondreBM25(q, contextePrecedent = "") {
    const { res, sources, pertinent } = passagesPour(q, contextePrecedent);
    if (!pertinent) {
      return { texte: "Je ne trouve pas de passage du cours qui réponde à ça. Essaie avec d'autres mots : le nom d'une porte, d'une notion ou d'un chapitre (CNOT, encodage, série de Fourier, ansatz…).", sources: [] };
    }
    const qs = new Set(jetons(q));
    const META = /(voyons|exemple d|de la manière suivante|en python|ci-dessous|ci-dessus|suivant :|on retrouve bien|implémentation|consultez|in \[)/i;
    const DEF = /\b(est|sont|permet|applique|correspond|représente|signifie|vaut|agit|transforme|donne|reste|bascule|définit)\b/i;
    const note = (p) => jetons(p).reduce((s, w) => s + (qs.has(w) ? index.idf(w) : 0), 0) + (DEF.test(p) ? 1.5 : 0) - (META.test(p) ? 4 : 0) - (/:\s*$/.test(p) ? 1.5 : 0);
    let meilleur = null;
    res.slice(0, 3).forEach((r, rang) => {
      const phrases = lisible(r.texte).split(/(?<=[.!?])\s+/).filter((p) => p.length > 30 && !/&|matrix|\\\\/.test(p) && /[a-zA-Zé]{4}/.test(p) && (p.match(/[a-zA-Zéèàù]/g) || []).length > p.length * 0.6);
      phrases.forEach((ph, k) => { const n = note(ph) + r.score * 0.3 - rang * 2; if (!meilleur || n > meilleur.n) meilleur = { n, r, phrases, k }; });
    });
    const best = meilleur ? meilleur.r : res[0];
    let extrait = meilleur ? meilleur.phrases.slice(meilleur.k, meilleur.k + 2).join(" ") : "";
    if (extrait.length > 420) extrait = extrait.slice(0, 400).replace(/\s\S*$/, "") + "…";
    sources.sort((a, b) => (a.lien === best.lien ? -1 : b.lien === best.lien ? 1 : 0));
    return { texte: extrait || lisible(best.texte).slice(0, 300) + "…", etape: best.ch, section: nomSection(best), sources };
  }

  // Rendu sûr Markdown léger + blocs de code (avec bouton Éditeur) + préservation des blocs LaTeX ($...$, $$...$$, \(...\), \[...\]) pour MathJax
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escAttr = (t) => esc(t).replace(/"/g, "&quot;");
  const MATH_RE = /\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$[^$\n]+?\$/g;

  function nettoyerMath(m) {
    // Normalise les caractères Unicode des notebooks (∣, ⟨, ⟩) et échappe < > pour éviter toute balise HTML cassée
    return esc(m.replace(/∣/g, "|").replace(/⟨/g, "\\langle ").replace(/⟩/g, "\\rangle "));
  }

  // Noms de la bibliothèque du cours mis en valeur en menthe par coloration.js
  if (typeof window !== "undefined") {
    window.TERNoms = window.TERNoms || new Set();
    ["source", "quantum_door", "quantum_circuit", "quantum_entangling_gate", "quantum_model", "quantum_encoding", "quatum_fourrier_serie", "quantum", "AdamOptimizer"].forEach((n) => window.TERNoms.add(n));
  }

  function blocCodeHtml(lang, code, enCours = false) {
    const propre = code.replace(/^\n+|\n+$/g, "");
    const estPy = !lang || /^(py|python)$/i.test(lang);
    const btn = !enCours && estPy
      ? `<button type="button" class="qubo-code__btn" data-qubo-editeur="${escAttr(propre + "\n")}">▶ Tester dans l'Éditeur</button>`
      : "";
    const cls = enCours ? "qubo-code qubo-code--cours tex2jax_ignore" : "qubo-code tex2jax_ignore";
    const cur = enCours ? '<span class="qubo-curseur" aria-hidden="true"></span>' : "";
    const rendu = estPy && typeof window !== "undefined" && typeof window.TERColorer === "function"
      ? window.TERColorer(propre)
      : esc(propre);
    return `<div class="${cls}"><div class="qubo-code__tete"><span>${esc(lang || "python")}</span>${btn}</div><pre><code>${rendu}${cur}</code></pre></div>`;
  }

  function rendreReponse(brut, enCours = false) {
    const codes = [];
    let blocOuvert = false;
    let s = (brut || "").replace(/```([a-zA-Z0-9_-]*)[ \t]*\n([\s\S]*?)```/g, (_, lang, code) => {
      const id = codes.push(blocCodeHtml(lang, code, false)) - 1;
      return `\n@@CODE${id}@@\n`;
    });
    // Pendant le streaming, rendre immédiatement un bloc ``` ouvert avant sa fermeture
    if (enCours) {
      s = s.replace(/```([a-zA-Z0-9_-]*)(?:\n([\s\S]*))?$/, (_, lang, code) => {
        blocOuvert = true;
        const id = codes.push(blocCodeHtml(lang, code || "", true)) - 1;
        return `\n@@CODE${id}@@\n`;
      });
    }
    const maths = [];
    s = s.replace(MATH_RE, (m) => {
      const id = maths.push(nettoyerMath(m)) - 1;
      return `@@MATH${id}@@`;
    });
    const inlineFmt = (t) => esc(t)
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/\*([^*\n]+)\*/g, "<em>$1</em>");
    const lignes = s.split("\n");
    const blocs = [];
    let para = [], listeTag = null, items = [];
    const viderPara = () => {
      if (para.length) { blocs.push(`<p>${para.join("<br>")}</p>`); para = []; }
    };
    const viderListe = () => {
      if (listeTag && items.length) { blocs.push(`<${listeTag}>${items.map((x) => `<li>${x}</li>`).join("")}</${listeTag}>`); }
      listeTag = null; items = [];
    };
    for (const raw of lignes) {
      const l = raw.trim();
      if (!l) { viderPara(); continue; }
      const mCode = /^@@CODE(\d+)@@$/.exec(l);
      if (mCode) {
        viderPara(); viderListe();
        blocs.push(codes[Number(mCode[1])]);
        continue;
      }
      const mTitre = /^(#{1,4})\s+(.+)$/.exec(l);
      if (mTitre) {
        viderPara(); viderListe();
        const tag = mTitre[1].length <= 2 ? "h3" : "h4";
        blocs.push(`<${tag}>${inlineFmt(mTitre[2])}</${tag}>`);
        continue;
      }
      const mUl = /^[-*•]\s+(.+)$/.exec(l);
      const mOl = /^\d+[.)]\s+(.+)$/.exec(l);
      if (mUl || mOl) {
        viderPara();
        const tag = mOl ? "ol" : "ul";
        if (listeTag && listeTag !== tag) viderListe();
        listeTag = tag;
        items.push(inlineFmt((mUl || mOl)[1]));
      } else {
        viderListe();
        para.push(inlineFmt(l));
      }
    }
    viderPara();
    viderListe();
    let html = blocs.join("") || `<p>${inlineFmt(s)}</p>`;
    if (enCours && !blocOuvert) {
      const cur = '<span class="qubo-curseur" aria-hidden="true"></span>';
      if (/<\/(p|li|h3|h4)>$/.test(html)) html = html.replace(/<\/(p|li|h3|h4)>$/, cur + "</$1>");
      else html += cur;
    }
    html = html.replace(/@@MATH(\d+)@@/g, (_, i) => maths[Number(i)]);
    html = html.replace(/@@CODE(\d+)@@/g, (_, i) => codes[Number(i)]);
    return html;
  }

  async function typesetMath(el) {
    if (!el) return;
    try {
      if (window.MathJax?.startup?.promise) await window.MathJax.startup.promise;
      if (window.MathJax?.typesetClear) window.MathJax.typesetClear([el]);
      if (window.MathJax?.typesetPromise) await window.MathJax.typesetPromise([el]);
    } catch {}
  }

  function codeDeSection(best) {
    if (!best || !index) return "";
    if (best.code) return best.code;
    const autre = index.p.find((p) => p.ch === best.ch && p.section === best.section && p.code);
    return autre ? autre.code : "";
  }

  function ouvrirDansEditeur(code) {
    try { localStorage.setItem("terqml-editeur-arrivee", code); } catch {}
    window.open(new URL("editeur/index.html", RACINE).href, "_blank");
  }

  function nettoyerPassage(complet) {
    return (complet || "")
      .replace(/(?:On retrouve bien notre porte[^\n]*?)?(?:Maintenant,?\s*voyons|Pour illustrer cette formule|Nous la programmons|On la définit en python|Exemple d'éxecution|Dans notre simulateur on va)[\s\S]*$/i, "")
      .trim() || (complet || "").trim();
  }

  function blocCitation(best, complet, q) {
    if (!best || !complet) return "";
    const propre = best.kind === "doc" ? complet.trim() : nettoyerPassage(complet);
    const qs = new Set(jetons(q || ""));
    const phrases = propre.split(/(?<=[.!?])\s+(?=[A-ZÉÈÀÂÊÎÔÛÇ$|])/).map((s) => s.trim()).filter((s) => s.length > 18);
    let extrait = propre;
    if (phrases.length > 2) {
      let bestI = 0, bestS = -1;
      phrases.forEach((ph, i) => {
        const sc = jetons(ph).reduce((acc, w) => acc + (qs.has(w) ? 2 : 0), 0) + (i === 0 ? 1.2 : 0);
        if (sc > bestS) { bestS = sc; bestI = i; }
      });
      extrait = phrases.slice(bestI, bestI + 2).join(" ");
    }
    if (extrait.length > 340) extrait = extrait.slice(0, 320).replace(/\s\S*$/, "") + "…";
    const lien = new URL(best.lien, RACINE).href;
    const plusLong = propre.length > extrait.length + 40;
    const codeEx = codeDeSection(best);
    const lblLien = best.kind === "doc" ? "Ouvrir la doc →" : "Ouvrir l'étape →";
    const btnEd = codeEx
      ? `<button type="button" class="qubo-code__btn" data-qubo-editeur="${escAttr(codeEx)}">▶ Tester dans l'Éditeur</button>`
      : "";
    return `<blockquote class="qubo-msg__cite">` +
      `<div class="qubo-msg__cite-tete"><span>Extrait cité · ${esc(libelleSource(best))}</span>` +
      `<span class="qubo-msg__cite-actions">${btnEd}<a href="${lien}">${lblLien}</a></span></div>` +
      `<p class="qubo-msg__cite-txt">« ${rendreInline(extrait)} »</p>` +
      (plusLong ? `<details><summary>Lire tout le passage utilisé ▾</summary><div class="qubo-msg__cite-tout">${rendreReponse(propre)}</div></details>` : "") +
      `</blockquote>`;
  }

  function rendreInline(brut) {
    const maths = [];
    let s = brut.replace(MATH_RE, (m) => {
      // Dans l'extrait en citation inline, garde les formules courtes en inline si $$ sans matrice
      const inline = m.startsWith("$$") && !/\\begin\{/.test(m) ? `$${m.slice(2, -2).trim()}$` : m;
      const id = maths.push(nettoyerMath(inline)) - 1;
      return `@@MATH${id}@@`;
    });
    s = esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    return s.replace(/@@MATH(\d+)@@/g, (_, i) => maths[Number(i)]);
  }

  const SYS_RAG = "Tu es un assistant qui répond à partir des documents fournis. Utilise uniquement les informations du document. Si la réponse n'y figure pas, dis clairement que le document ne le précise pas.";

  // ——— Page de chat (qubo/index.html) ———
  const page = document.querySelector("[data-qubo-chat]");
  if (page) {
    const accueilEl = page.querySelector("[data-qc-accueil]");
    const chargeEl = page.querySelector("[data-qc-charge]");
    const appEl = page.querySelector("[data-qc-app]");
    const errEl = page.querySelector("[data-qc-err]");
    const btnLancer = page.querySelector("[data-qc-lancer]");
    const btnsBM25 = page.querySelectorAll("[data-qc-bm25]");
    const etapeEl = page.querySelector("[data-qc-etape]");
    const detailEl = page.querySelector("[data-qc-detail]");
    const barreEl = page.querySelector("[data-qc-barre]");
    const pctEl = page.querySelector("[data-qc-pct]");
    const gpuEl = page.querySelector("[data-qc-gpu]");
    const chargeMasc = page.querySelector(".qc-charge__mascotte");
    const noteEl = page.querySelector("[data-qc-note]");

    const fil = page.querySelector(".qc__fil"), champ = page.querySelector(".qc__saisie input"), form = page.querySelector(".qc__saisie");
    const btnEnv = form.querySelector("button");
    const scene = page.querySelector(".qc__mascotte"), etatEl = page.querySelector(".qc__etat"), idees = page.querySelector(".qc__idees");
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const VITESSE = { "": [3.2, 4.4], reflechit: [1.3, 1.7], ecrit: [0.55, 0.72] };

    const vitesseAnneaux = (cible, h) => {
      if (!cible) return;
      const [da, db] = VITESSE[h] || VITESSE[""];
      cible.querySelectorAll(".qubo__anneau--a animateMotion, .qubo__anneau--a animate").forEach((el) => el.setAttribute("dur", da + "s"));
      cible.querySelectorAll(".qubo__anneau--b animateMotion, .qubo__anneau--b animate").forEach((el) => el.setAttribute("dur", db + "s"));
    };
    const humeur = (h, texte) => {
      scene.classList.remove("qubo--reflechit", "qubo--ecrit");
      if (h) scene.classList.add("qubo--" + h);
      etatEl.textContent = texte;
      vitesseAnneaux(scene, h);
    };
    const attendre = (ms) => new Promise((r) => setTimeout(r, reduit ? 0 : ms));
    let rafScroll = 0;
    const presDuBas = () => (fil.scrollHeight - fil.scrollTop - fil.clientHeight) < 110;
    function suivreBas(forcer = false) {
      if (!forcer && !presDuBas()) return;
      if (rafScroll) return;
      rafScroll = requestAnimationFrame(() => {
        rafScroll = 0;
        fil.scrollTop = fil.scrollHeight;
      });
    }
    function bulle(qui, html) {
      const d = document.createElement("div");
      d.className = "qubo-msg qubo-msg--" + qui;
      d.innerHTML = html;
      fil.append(d);
      suivreBas(true);
      return d;
    }

    let llmMod = null, llmPret = false, modeLLM = false, ctrl = null, chatOuvert = false;
    const q0 = new URLSearchParams(location.search).get("q");

    function ouvrirChat(avecLLM) {
      if (chatOuvert) return;
      chatOuvert = true;
      modeLLM = avecLLM;
      if (accueilEl) accueilEl.hidden = true;
      if (chargeEl) chargeEl.hidden = true;
      if (appEl) appEl.hidden = false;
      if (noteEl) {
        noteEl.textContent = avecLLM
          ? "Modèle local en mémoire · peut commettre des erreurs, vérifie avec les étapes citées."
          : "Recherche directe dans les 12 étapes du cours.";
      }
      bulle("qubo", avecLLM
        ? "<p>Salut, je suis <strong>Qubo</strong> ! Je tourne maintenant localement dans ton navigateur. Pose-moi une question sur le cours TER-QML.</p>"
        : "<p>Salut, je suis <strong>Qubo</strong> ! Pose-moi une question sur le cours : je retrouve le passage qui y répond et je t'emmène à la bonne étape.</p>");
      champ.focus();
      if (q0) poser(q0);
    }

    async function demarrerChargement() {
      if (!navigator.gpu) {
        if (errEl) {
          errEl.textContent = "WebGPU n'est pas disponible dans ce navigateur. Utilise Chrome ou Edge récent, ou passe en recherche rapide.";
          errEl.hidden = false;
        }
        return;
      }
      if (errEl) errEl.hidden = true;
      if (accueilEl) accueilEl.hidden = true;
      if (chargeEl) chargeEl.hidden = false;
      vitesseAnneaux(chargeMasc, "reflechit");

      try {
        llmMod = await import(new URL("qubo-llm.js?v=202612011425", SCRIPT.src).href);
        await llmMod.chargerModele({
          onProgress: (p) => {
            if (chatOuvert) return;
            const frac = typeof p.fraction === "number" ? Math.max(0.03, Math.min(1, p.fraction)) : null;
            if (p.etape === "download") {
              etapeEl.textContent = "Chargement du modèle…";
              detailEl.textContent = p.texte;
            } else if (p.etape === "upload") {
              etapeEl.textContent = "Envoi vers ta carte graphique…";
              detailEl.textContent = p.texte;
            } else if (p.etape === "compile" || p.etape === "tune") {
              etapeEl.textContent = "Réveil de Qubo…";
              detailEl.textContent = p.texte;
              chargeMasc?.classList.remove("qubo--reflechit");
              chargeMasc?.classList.add("qubo--ecrit");
              vitesseAnneaux(chargeMasc, "ecrit");
            } else if (p.etape === "ready") {
              etapeEl.textContent = "Qubo est prêt !";
              detailEl.textContent = "Ouverture de la conversation…";
              chargeMasc?.classList.remove("qubo--reflechit");
              chargeMasc?.classList.add("qubo--ecrit");
              vitesseAnneaux(chargeMasc, "ecrit");
            } else {
              detailEl.textContent = p.texte;
            }
            if (frac !== null) {
              const pct = Math.round(frac * 100);
              barreEl.style.width = pct + "%";
              pctEl.textContent = pct + " %";
            }
            const g = llmMod.getEtat().gpu;
            if (g && gpuEl) gpuEl.textContent = g;
          },
        });
        llmPret = true;
        if (!chatOuvert) {
          barreEl.style.width = "100%";
          pctEl.textContent = "100 %";
          await attendre(450);
          ouvrirChat(true);
        }
      } catch (err) {
        console.warn("[Qubo] Échec chargement WebGPU :", err);
        llmPret = false;
        if (!chatOuvert) {
          if (chargeEl) chargeEl.hidden = true;
          if (accueilEl) accueilEl.hidden = false;
          if (errEl) {
            errEl.textContent = "Impossible de démarrer le modèle WebGPU : " + (err?.message || String(err));
            errEl.hidden = false;
          }
        }
      }
    }

    btnLancer?.addEventListener("click", demarrerChargement);
    btnsBM25.forEach((b) => b.addEventListener("click", () => ouvrirChat(false)));

    let occupe = false, dernierSujet = "", derniereSection = null;

    async function poser(q) {
      q = q.trim(); if (!q || occupe) return;
      occupe = true;
      ctrl = new AbortController();
      btnEnv.textContent = "Stop";
      bulle("moi", esc(q)); champ.value = ""; idees.hidden = true;

      const salut = salutation(q);
      if (salut) {
        humeur("ecrit", "Qubo te répond…");
        bulle("qubo", rendreReponse(salut));
        await attendre(550);
        humeur("", "");
        occupe = false; ctrl = null; btnEnv.textContent = "Envoyer"; champ.focus();
        return;
      }

      humeur("reflechit", llmPret && modeLLM ? "Qubo réfléchit…" : "Qubo cherche dans le cours…");
      const d = bulle("qubo", '<span class="qubo-msg__points"><i></i><i></i><i></i></span>');
      await charger();

      const recherche = passagesPour(q, dernierSujet, derniereSection);
      const motsCourants = [...new Set(jetons(q))];
      if (!recherche.relance && motsCourants.some((w) => DOMAINE.has(w))) {
        dernierSujet = q;
      }
      if (recherche.pertinent && recherche.res.length) {
        derniereSection = { ch: recherche.res[0].ch, section: recherche.res[0].section, lien: recherche.res[0].lien };
      }

      // ——— Chemin 1 : Élève ternaire 2B 100 % WebGPU dans le navigateur ———
      if (llmPret && modeLLM && llmMod) {
        const best = recherche.pertinent ? recherche.res[0] : null;
        // Reconstitue la section complète du meilleur passage (évite les découpages en milieu de phrase)
        let docs = "";
        if (recherche.res.length) {
          const p0 = recherche.res[0];
          const brut = texteSectionComplete(p0.ch, p0.section);
          const veutCode = DOC_INTENT_RE.test(q);
          const complet = p0.kind === "doc" ? brut : nettoyerPassage(brut);
          const codeEx = codeDeSection(p0);
          docs = `[${libelleSource(p0)}]\n${complet}` + (codeEx && (p0.kind === "doc" || veutCode) ? `\n\nExemple Python :\n\`\`\`python\n${codeEx.trim()}\n\`\`\`` : "");
          docs = docs.slice(0, 2400);
        }
        const qPourModele = recherche.relance && derniereSection
          ? `(Sujet : ${nomSection(derniereSection)}) ${q}`
          : q;
        const userPrompt = docs
          ? `Document :\n${docs}\n\nQuestion : ${qPourModele}`
          : `Document :\nAucun passage pertinent n'a été trouvé dans le cours TER-QML pour cette question.\n\nQuestion : ${qPourModele}`;
        const entete = best ? traceOutil(best) : "";
        let premier = true, rafMd = 0, dernierCumul = "", mathEnCours = false, dernierMathT = 0, nbMathsRendus = 0;
        const peindreFlux = () => {
          rafMd = 0;
          const coller = presDuBas();
          d.innerHTML = entete + rendreReponse(dernierCumul, true);
          if (coller) suivreBas(true);
          const nMaths = (dernierCumul.match(MATH_RE) || []).length;
          const t = performance.now();
          if (nMaths > 0 && !mathEnCours && (nMaths > nbMathsRendus || t - dernierMathT > 420)) {
            mathEnCours = true;
            nbMathsRendus = nMaths;
            dernierMathT = t;
            typesetMath(d).finally(() => { mathEnCours = false; });
          }
        };
        try {
          const { texte, stats } = await llmMod.generer([
            { role: "system", content: SYS_RAG },
            { role: "user", content: userPrompt },
          ], {
            maxTokens: 240,
            signal: ctrl.signal,
            onToken: (cumul) => {
              if (premier) {
                premier = false;
                humeur("ecrit", "Qubo écrit…");
              }
              dernierCumul = cumul;
              if (!rafMd) rafMd = requestAnimationFrame(peindreFlux);
            },
          });
          if (rafMd) { cancelAnimationFrame(rafMd); rafMd = 0; }
          const collerFin = presDuBas();
          const estRefus = /ne précise pas|ne mentionne pas|ne contient pas|ne figure pas|aucune information/i.test(texte || "");
          d.innerHTML = entete + rendreReponse(texte || "Le document ne précise pas cette information.", false);
          if (best && !estRefus && docs) {
            const complet = texteSectionComplete(best.ch, best.section);
            d.insertAdjacentHTML("beforeend", blocCitation(best, complet, q));
          }
          const autresSources = recherche.sources.filter((x) => !best || x.lien !== best.lien);
          if (autresSources.length && !estRefus) {
            d.insertAdjacentHTML("beforeend", `<ul class="qubo-msg__sources">${autresSources.map((x) => `<li><a href="${new URL(x.lien, RACINE).href}">${esc(libelleSource(x))} →</a></li>`).join("")}</ul>`);
          }
          if (stats?.tokPerSec) {
            d.insertAdjacentHTML("beforeend", `<p class="qubo-msg__meta">${stats.tokPerSec.toFixed(1)} tok/s · local</p>`);
          }
          await typesetMath(d);
          if (collerFin) suivreBas(true);
        } catch (err) {
          if (rafMd) { cancelAnimationFrame(rafMd); rafMd = 0; }
          if (ctrl?.signal?.aborted) {
            if (dernierCumul) d.innerHTML = entete + rendreReponse(dernierCumul, false);
            d.insertAdjacentHTML("beforeend", '<p class="qubo-msg__meta">Génération interrompue.</p>');
            await typesetMath(d);
          } else {
            console.error("[Qubo WebGPU] Erreur génération :", err);
            const r = repondreBM25(q, dernierSujet);
            d.innerHTML = (r.sources?.[0] ? traceOutil(r.sources[0]) : "") + rendreReponse(r.texte) +
              '<p class="qubo-msg__meta">Repli recherche directe.</p>';
            await typesetMath(d);
          }
          suivreBas();
        }
        humeur("", "");
        occupe = false; ctrl = null; btnEnv.textContent = "Envoyer"; champ.focus();
        return;
      }

      // ——— Chemin 2 : Repli BM25 instantané avec aperçu Markdown dynamique ———
      await attendre(350);
      const r = repondreBM25(q, dernierSujet);
      humeur("ecrit", "Qubo écrit…");
      const bestBM0 = r.sources?.[0] || null;
      const enteteBM = bestBM0 ? traceOutil(bestBM0) : "";
      const mots = r.texte.split(/(\s+)/);
      let cumulBM = "";
      for (let k = 0; k < mots.length; k++) {
        if (ctrl?.signal?.aborted) break;
        const coller = presDuBas();
        cumulBM += mots[k];
        if (/\S/.test(mots[k]) || k === mots.length - 1) {
          d.innerHTML = enteteBM + rendreReponse(cumulBM, true);
          if (coller) suivreBas(true);
          await attendre(16 + Math.random() * 20);
        }
      }
      d.innerHTML = enteteBM + rendreReponse(cumulBM || r.texte, false);
      if (r.sources.length) {
        const bestBM = r.sources[0];
        const completBM = texteSectionComplete(bestBM.ch, bestBM.section);
        d.insertAdjacentHTML("beforeend", blocCitation(bestBM, completBM, q));
        const autresBM = r.sources.slice(1);
        if (autresBM.length) {
          d.insertAdjacentHTML("beforeend", `<ul class="qubo-msg__sources">${autresBM.map((x) => `<li><a href="${new URL(x.lien, RACINE).href}">${esc(libelleSource(x))} →</a></li>`).join("")}</ul>`);
        }
      }
      await typesetMath(d);
      suivreBas();
      humeur("", "");
      occupe = false; ctrl = null; btnEnv.textContent = "Envoyer"; champ.focus();
    }

    fil.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-qubo-editeur]");
      if (!btn) return;
      const code = btn.getAttribute("data-qubo-editeur");
      if (code) ouvrirDansEditeur(code);
    });

    ["Que fait la porte X et quelle est sa matrice ?", "Comment utiliser quantum_circuit.add_door en Python ?", "Pourquoi γ vaut ½ ?", "Combien de qubits a le dernier ordinateur IBM ?"].forEach((t) => {
      const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.addEventListener("click", () => poser(t)); idees.append(b);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (occupe && ctrl) { ctrl.abort(); return; }
      poser(champ.value);
    });
    charger();
    window.QuboChat = { poser, ouvrirChat, demarrerChargement };
  }

  window.Qubo = { repondre: async (q) => { await charger(); return repondreBM25(q); } };
})();
