/**
 * TER QML Studio - Logique de Simulation, Coloration Syntaxique & Validation
 * Charte TER (Cyan #2EDDB0 / Magenta #A48BFF)
 */

// --- Modèles de circuits prédéfinis ---
// Chaque préréglage reproduit un notebook : `target` = fonction cible associée, `init` = poids initiaux
// ("small" : 0.1·N(0,1) comme le notebook 12 ; "wide" : 2π·U(0,1) comme le notebook 6) et `batchReplace` =
// tirage des lots avec remise (randint du notebook 6) ou sans remise (choice replace=False du notebook 12).
const CIRCUIT_PRESETS = {
  "1q_sin": {
    code: "W(v,v,v)-S(x)-W(v,v,v)",
    target: 'sinx',
    init: 'small',
    batchReplace: true,
    gamma: 1.0,
    lr: 0.18,
    batchSize: 25,
    steps: 100
  },
  "1q_sin2": {
    code: "W(v,v,v)-S(x)-W(v,v,v)-S(x)-W(v,v,v)",
    target: 'sin2',
    init: 'small',
    batchReplace: true,
    gamma: 1.0,
    lr: 0.18,
    batchSize: 25,
    steps: 150
  },
  "1q_poly": {
    code: "L(v,v,v,x)-L(v,v,v,x)-L(v,v,v,x)-W(v,v,v)",
    gamma: 1.0,
    lr: 0.15,
    batchSize: 25,
    steps: 150
  },
  "1q_deep": {
    code: "L(v,v,v,x)-L(v,v,v,x)-L(v,v,v,x)-L(v,v,v,x)-W(v,v,v)",
    gamma: 1.0,
    lr: 0.08,
    batchSize: 30,
    steps: 150
  },
  // Circuit du notebook « Vers le deep learning » (3 couches L par qubit, un qubit par variable).
  // γ = 1 : les variables normalisées dans [0, 1] restent des angles modérés, ce qui suit mieux une tendance lisse.
  "2q_surface": {
    code: "L(v,v,v,x)-L(v,v,v,x)-L(v,v,v,x)\nL(v,v,v,x)-L(v,v,v,x)-L(v,v,v,x)",
    target: 'california',
    gamma: 1.0,
    lr: 0.10,
    batchSize: 25,
    steps: 200
  },
  "2q_cnot": {
    code: "L(v,v,v,x)-CNOT#1-L(v,v,v,x)-W(v,v,v)\nL(v,v,v,x)-CNOT#2-L(v,v,v,x)-W(v,v,v)",
    gamma: 1.0,
    lr: 0.10,
    batchSize: 25,
    steps: 100
  },
  "custom": {
    code: "W(v,v,v)-S(x)-W(v,v,v)",
    gamma: 1.0,
    lr: 0.10,
    batchSize: 25,
    steps: 50
  }
};

// --- Fonctions cibles prédéfinies (expressions JS avec les fonctions de Math directement accessibles) ---
// `count` : nombre de points d'entraînement uniformes sur [xmin, xmax]. Un préréglage peut aussi fournir `points`
// ({ x: [...] }) : ces x servent alors à l'entraînement et le nuage (x, y) est affiché sous les courbes.
const FUNCTION_PRESETS = [
  { id: 'sinx',  label: 'sin(x)',          expr: 'sin(x)',            xmin: -6,          xmax: 6,          count: 70,  circuit: '1q_sin', encodings: 1 },
  { id: 'cosx',  label: 'cos(x)',          expr: 'cos(x)',            xmin: -2 * Math.PI, xmax: 2 * Math.PI, count: 100, circuit: '1q_sin', encodings: 1 },
  // Amplitude max de sin(x) − sin(2x) = 1,76 : hors de portée d'un qubit (⟨Z⟩ ∈ [−1 ; 1]). On la divise donc par 2.
  // Deux fréquences => deux encodages de x. `circuit` est le circuit recommandé (repéré par ★ dans la liste des circuits) :
  // choisir une fonction ne modifie jamais le code en cours.
  { id: 'sin2',  label: '(sin(x) − sin(2x)) / 2', expr: '(sin(x) - sin(2*x))/2', xmin: -6, xmax: 6, count: 70, circuit: '1q_sin2', encodings: 2 }
];
// Jeu de données à 2 variables (california.js) : un qubit par variable ; `circuit` = circuit recommandé. La cible d'entraînement est la tendance lissée
// (régression polynomiale, comme le notebook « Vers le deep learning ») ; les vrais prix restent affichés en nuage de points.
if (typeof CALIFORNIA_HOUSING !== 'undefined') {
  FUNCTION_PRESETS.push({
    id: 'california',
    label: 'Prix des maisons (Californie)',
    title: "Prix médian d'une maison selon le revenu médian et l'âge des maisons du quartier (California Housing, 300 quartiers)",
    dataset: CALIFORNIA_HOUSING,
    circuit: '2q_surface',
    qubits: 2
  });
}
const TRAIN_POINTS = 100;   // échantillons uniformes pour une fonction sans jeu de données
const SLICE_BAND = 0.12;    // demi-largeur (âge normalisé) des quartiers mis en avant autour de la coupe
const EVAL_POINTS = 100;    // points (répartis sur tout le domaine) pour mesurer loss / précision

// Portes d'intrication à deux fils reconnues par le moteur C++ (marqueur #1 = contrôle, #2 = cible)
const ENTANGLING_GATES = new Set(['CNOT', 'CX', 'CZ', 'SWAP', 'ISWAP']);

// --- Portes composées natives (identiques au notebook 12) et catalogue ---
const BUILTIN_COMPOSITES = {
  G: "RX(v)",
  S: "G(v)",          // encodage des données : redéfinit la porte de phase S, comme dans les notebooks
  W: "RZ(v)-RY(v)-RZ(v)",
  L: "W(v,v,v)-G(x)"
};

const GATE_INFO = {
  I: "Identité : ne fait rien",
  H: "Hadamard : passe de |0⟩ à la superposition |+⟩",
  X: "Pauli X (NOT) : échange |0⟩ et |1⟩",
  Y: "Pauli Y",
  Z: "Pauli Z : inverse la phase de |1⟩",
  T: "Phase π/4",
  RX: "Rotation autour de X (angle v entraînable, ou valeur fixe)",
  RY: "Rotation autour de Y (angle v entraînable, ou valeur fixe)",
  RZ: "Rotation autour de Z (angle v entraînable, ou valeur fixe)",
  CNOT: "NON contrôlé : #1 = contrôle, #2 = cible (deux fils, même colonne)",
  CZ: "Z contrôlé : #1 et #2 sur deux fils, même colonne",
  SWAP: "Échange les états de deux fils : #1 et #2, même colonne",
  ISWAP: "SWAP avec une phase i : #1 et #2 sur deux fils, même colonne"
};

// --- État Global ---
const state = {
  engine: null,       // pont vers le moteur C++ / WebAssembly (QmlEngine, chargé au démarrage)
  target: null,       // { label, expr, xmin, xmax, fn } : fonction cible courante
  dataset: { X: [], y: [], xVals: [] },
  slice: 0.5,         // jeu de données à 2 variables : valeur (normalisée) de la 2e variable pour la coupe affichée
  circuitObj: null,
  historyLoss: [],
  historyAcc: [],
  isTraining: false,
  currentStep: 0,
  config: { init: 'small', batchReplace: false },   // réglages hérités du préréglage (initialisation, tirage des lots)
  customGates: [],    // noms des portes créées par l'utilisateur
  composites: { ...BUILTIN_COMPOSITES }   // définitions courantes (natives redéfinissables + personnalisées)
};

// --- Éléments DOM ---
const dom = {

  circuitPreset: document.getElementById('circuit-preset'),
  circuitCode: document.getElementById('circuit-code'),
  ideGutter: document.getElementById('ide-gutter'),
  ideInner: document.getElementById('ide-inner'),
  idePos: document.getElementById('ide-pos'),
  panelTabs: document.querySelectorAll('.ide-ptab'),
  syntaxHighlightCode: document.getElementById('syntax-highlight-code'),
  liaisonStatusBadge: document.getElementById('liaison-status-badge'),
  circuitErrorAlert: document.getElementById('circuit-error-msg'),
  circuitErrorText: document.getElementById('circuit-error-text'),
  gatesDict: document.getElementById('gates-dict'),

  gateForm: document.getElementById('gate-form'),
  diagramBody: document.getElementById('ide-diagram-body'),
  gatesCatalog: document.getElementById('gates-catalog'),
  customGateName: document.getElementById('custom-gate-name'),
  customGateDef: document.getElementById('custom-gate-def'),
  customGateFeedback: document.getElementById('custom-gate-feedback'),

  tempSlider: document.getElementById('tempSlider'), // Gamma
  lblGamma: document.getElementById('lblGamma'),
  noiseSlider: document.getElementById('noiseSlider'), // Learning rate
  lblLr: document.getElementById('lblLr'),
  inputBatch: document.getElementById('input-batch'),
  inputSteps: document.getElementById('input-steps'),
  inputThreshold: document.getElementById('input-threshold'),
  inputSpeed: document.getElementById('input-speed'),
  btnToggleDiagnostics: document.getElementById('btn-toggle-diagnostics'),
  diagnosticsDrawer: document.getElementById('diagnostics-drawer'),

  chartCard: document.getElementById('chart-card'),
  liveBadge: document.getElementById('live-badge'),
  chartNote: document.getElementById('chart-note'),
  trainProgressBar: document.getElementById('train-progress-bar'),
  btnTarget: document.getElementById('btn-target'),
  targetLabel: document.getElementById('target-label'),
  targetPopover: document.getElementById('target-popover'),
  fnPresets: document.getElementById('fn-presets'),
  fnForm: document.getElementById('fn-form'),
  fnExpr: document.getElementById('fn-expr'),
  fnXmin: document.getElementById('fn-xmin'),
  fnXmax: document.getElementById('fn-xmax'),
  fnError: document.getElementById('fn-error'),

  btnTrain: document.getElementById('btn-train'),
  btnStep: document.getElementById('btn-step'),
  btnReset: document.getElementById('btn-reset'),

  metricStep: document.getElementById('metric-step'),
  metricLoss: document.getElementById('metric-loss'),
  metricAcc: document.getElementById('metric-acc'),
  metricErr: document.getElementById('metric-err'),
  metricTime: document.getElementById('metric-time'),
  metricReal: document.getElementById('metric-real'),
  hudReal: document.getElementById('hud-real'),
  hudSlice: document.getElementById('hud-slice'),
  hudAccLabel: document.getElementById('hud-acc-label'),
  sliceAxes: document.getElementById('slice-axes'),
  sliceSlider: document.getElementById('slice-slider'),
  sliceValue: document.getElementById('slice-value'),
  legendTarget: document.getElementById('legend-target'),
  legendPred: document.getElementById('legend-pred'),
  legendPoints: document.getElementById('legend-points'),

  canvasFunction: document.getElementById('canvas-function'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnZoomReset: document.getElementById('btn-zoom-reset'),
  chartZoomLevel: document.getElementById('chart-zoom-level'),
  canvasLoss: document.getElementById('canvas-loss'),
  canvasBloch: document.getElementById('canvas-bloch'),

  blochP0: document.getElementById('bloch-p0'),
  blochP1: document.getElementById('bloch-p1'),
  blochExpZ: document.getElementById('bloch-expz'),

  infoPanel: document.getElementById('infoPanel'),
  navInfo: document.getElementById('nav-info'),
  infoClose: document.getElementById('infoClose')
};

// ====================================================================
// COLORATION SYNTAXIQUE DES PORTES & VALIDATION DES LIAISONS
// ====================================================================

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Coloration syntaxique temps réel pour un token de porte quantique
 */
function highlightGateToken(token) {
  const trimmed = token.trim();
  if (!trimmed) return token;

  // Extraction : NOM_PORTE + éventuel #ID_INTRICATION + éventuels (PARAMÈTRES)
  const match = trimmed.match(/^([A-Za-z0-9_*]+)(?:#(\d+))?(?:\((.*?)\))?$/);
  if (!match) {
    return `<span class="tok-unknown">${escapeHtml(trimmed)}</span>`;
  }

  const [_, gateName, marker, argsStr] = match;
  let res = "";

  const upper = gateName.toUpperCase();
  let gateClass = "tok-gate-1q";

  if (["RX", "RY", "RZ"].includes(upper)) {
    gateClass = "tok-gate-rot";
  } else if (["L", "W", "G", "S"].includes(upper) || state.customGates.includes(gateName)) {
    gateClass = "tok-gate-comp";
  } else if (ENTANGLING_GATES.has(upper)) {
    gateClass = "tok-gate-ent";
  } else if (!["H", "X", "Y", "Z", "T", "I", "*"].includes(upper)) {
    if (state.engine.gates1Q[gateName] || state.engine.gates1Q[upper]) {
      gateClass = "tok-gate-comp";
    } else {
      gateClass = "tok-unknown";
    }
  }

  res += `<span class="${gateClass}">${escapeHtml(gateName)}</span>`;

  if (marker) {
    res += `<span class="tok-marker">#${escapeHtml(marker)}</span>`;
  }

  if (argsStr !== undefined) {
    res += `<span class="tok-paren">(</span>`;
    const args = argsStr.split(',');
    for (let aIdx = 0; aIdx < args.length; aIdx++) {
      const arg = args[aIdx].trim();
      let argClass = "tok-unknown";
      if (arg === 'v' || arg === 'θ' || arg === 'theta') {
        argClass = "tok-param-var";
      } else if (arg === 'x') {
        argClass = "tok-param-feat";
      } else if (!isNaN(parseFloat(arg))) {
        argClass = "tok-param-num";
      }
      res += `<span class="${argClass}">${escapeHtml(arg)}</span>`;
      if (aIdx < args.length - 1) {
        res += `<span class="tok-comma">,</span>`;
      }
    }
    res += `<span class="tok-paren">)</span>`;
  }

  return res;
}

/**
 * Moteur de coloration syntaxique ligne par ligne
 */
function highlightCircuit(code) {
  if (!code) return "";
  const lines = code.split('\n');
  const highlightedLines = lines.map(line => {
    if (!line.trim()) return line;

    let out = "";
    let i = 0;
    const len = line.length;

    while (i < len) {
      if (/\s/.test(line[i])) {
        out += line[i];
        i++;
        continue;
      }

      // Traitement des connecteurs / liaisons '-'
      if (line[i] === '-') {
        let hyphenCount = 0;
        const startIdx = i;
        while (i < len && line[i] === '-') {
          hyphenCount++;
          i++;
        }

        const isLeading = (startIdx === 0 || !line.substring(0, startIdx).trim());
        const isTrailing = (i === len || !line.substring(i).trim());
        const isDouble = (hyphenCount > 1);

        if (isLeading || isTrailing || isDouble) {
          out += `<span class="tok-liaison-error">${'-'.repeat(hyphenCount)}</span>`;
        } else {
          out += `<span class="tok-liaison">-</span>`;
        }
        continue;
      }

      // Traitement d'une porte jusqu'au prochain '-'
      let tokenEnd = i;
      let inParen = false;
      while (tokenEnd < len) {
        const ch = line[tokenEnd];
        if (ch === '(') inParen = true;
        else if (ch === ')') inParen = false;
        else if (ch === '-' && !inParen) break;
        tokenEnd++;
      }

      const rawToken = line.substring(i, tokenEnd);
      i = tokenEnd;
      out += highlightGateToken(rawToken);
    }

    return out;
  });

  let html = highlightedLines.join('\n');
  if (code.endsWith('\n')) html += '\n ';
  return html;
}

/**
 * Validateur rigoureux de liaisons ("bloque les liaisons")
 */
function validateCircuitLiaisons(code) {
  if (!code || !code.trim()) {
    return {
      isValid: false,
      error: "Le circuit est vide. Insérez au moins une porte quantique."
    };
  }

  const lines = code.split('\n');
  const entanglingMarkers = {};

  for (let r = 0; r < lines.length; r++) {
    const rawLine = lines[r];
    const trimmedLine = rawLine.trim();
    if (!trimmedLine) continue;

    // Erreur 1 : Liaison orpheline au début
    if (trimmedLine.startsWith('-')) {
      return {
        isValid: false,
        error: `Fil ${r + 1} : Liaison orpheline '-' au tout début du fil. Supprimez le tiret initial.`
      };
    }

    // Erreur 2 : Liaison pendante à la fin
    if (trimmedLine.endsWith('-')) {
      return {
        isValid: false,
        error: `Fil ${r + 1} : Liaison pendante '-' en bout de fil. Supprimez le tiret ou ajoutez une porte.`
      };
    }

    // Erreur 3 : Double liaison consécutive
    if (trimmedLine.includes('--')) {
      return {
        isValid: false,
        error: `Fil ${r + 1} : Double liaison '--' détectée sans porte intermédiaire.`
      };
    }

    const tokens = trimmedLine.split('-').map(t => t.trim());
    if (tokens.length === 0) {
      return {
        isValid: false,
        error: `Fil ${r + 1} : Aucun composant connecté sur ce fil.`
      };
    }

    for (const tok of tokens) {
      if (!tok) {
        return {
          isValid: false,
          error: `Fil ${r + 1} : Liaison rompue (séparateur '-' sans composant).`
        };
      }

      if (tok.includes('(') && !tok.includes(')')) {
        return {
          isValid: false,
          error: `Fil ${r + 1} : Parenthèse non fermée pour la porte '${tok})'. Fermez la parenthèse.`
        };
      }

      const match = tok.match(/^([A-Za-z0-9_*]+)(?:#(\d+))?(?:\((.*?)\))?$/);
      if (!match) {
        return {
          isValid: false,
          error: `Fil ${r + 1} : Syntaxe invalide pour la porte '${tok}'.`
        };
      }

      const [_, gateName, marker] = match;
      const upper = gateName.toUpperCase();

      const isKnown = [
        "H", "X", "Y", "Z", "T", "I", "*",
        "RX", "RY", "RZ", "L", "W", "G", "S",
      ].includes(upper) || ENTANGLING_GATES.has(upper) ||
      Boolean(state.engine.gates1Q[gateName]) ||
      state.customGates.includes(gateName);

      if (!isKnown) {
        return {
          isValid: false,
          error: `Fil ${r + 1} : Porte inconnue '${gateName}'. Vérifiez le nom ou enregistrez une porte personnalisée.`
        };
      }

      if (ENTANGLING_GATES.has(upper)) {
        if (!marker) {
          return {
            isValid: false,
            error: `Fil ${r + 1} : La porte intriquante '${gateName}' requiert un identifiant de liaison (ex: CX#1 sur fil 1, CX#2 sur fil 2).`
          };
        }
        const key = `${upper}_${marker}`;
        if (!entanglingMarkers[key]) entanglingMarkers[key] = [];
        entanglingMarkers[key].push(r);
      }
    }
  }

  // Vérification de l'appariement des portes intriquantes
  for (const [key, wireIndices] of Object.entries(entanglingMarkers)) {
    if (wireIndices.length === 1) {
      const parts = key.split('_');
      const baseName = parts[0];
      const id = parseInt(parts[1], 10);
      let companionFound = false;

      if (id === 1 && entanglingMarkers[`${baseName}_2`]) companionFound = true;
      if (id === 2 && entanglingMarkers[`${baseName}_1`]) companionFound = true;

      if (!companionFound) {
        return {
          isValid: false,
          error: `Porte intriquante ${baseName}#${id} orpheline : elle doit être connectée à un second fil (ex: ${baseName}#1 et ${baseName}#2).`
        };
      }
    }
  }

  return { isValid: true, error: null };
}

// ====================================================================
// GESTION DU CIRCUIT, ASCII & MISES À JOUR
// ====================================================================

// --- Dictionnaire des portes : rôle de chaque porte, natives comme ajoutées ---
const GATE_DOC = {
  H:    { syntax: 'H', use: "Hadamard : fait passer |0⟩ à la superposition (|0⟩+|1⟩)/√2. À placer avant des rotations pour partir d'un état équilibré." },
  X:    { syntax: 'X', use: "NOT : échange |0⟩ et |1⟩ (la mesure ⟨Z⟩ change de signe)." },
  Y:    { syntax: 'Y', use: "Pauli Y : échange |0⟩ et |1⟩ en ajoutant une phase." },
  Z:    { syntax: 'Z', use: "Inverse le signe de |1⟩ (phase). Sans effet sur la mesure juste après, mais modifie l'action des portes suivantes." },
  T:    { syntax: 'T', use: "Phase de π/4 : décale la phase de |1⟩ sans changer la mesure directe." },
  I:    { syntax: 'I', use: "Identité : ne fait rien. Sert à aligner les colonnes entre deux fils." },
  RX:   { syntax: 'RX(v)', use: "Rotation d'angle v autour de X. Avec v (poids entraînable) c'est un réglage du modèle ; avec x c'est un encodage de la donnée." },
  RY:   { syntax: 'RY(v)', use: "Rotation d'angle v autour de Y : agit directement sur la probabilité de mesurer |0⟩ ou |1⟩." },
  RZ:   { syntax: 'RZ(v)', use: "Rotation d'angle v autour de Z : ne change que la phase, utile entre deux autres rotations." },
  CNOT: { syntax: 'CNOT#1 · CNOT#2', use: "NON contrôlé : #1 sur le fil de contrôle, #2 sur le fil cible, dans la même colonne. Relie deux qubits (intrication)." },
  CZ:   { syntax: 'CZ#1 · CZ#2', use: "Z contrôlé : #1 et #2 sur deux fils, même colonne. Relie deux qubits sans échanger leurs états." },
  SWAP: { syntax: 'SWAP#1 · SWAP#2', use: "Échange les états de deux fils : #1 et #2, même colonne." },
  ISWAP: { syntax: 'ISWAP#1 · ISWAP#2', use: "SWAP avec une phase i sur les états échangés : #1 et #2 sur deux fils, même colonne." },
  G:    { use: "Rotation RX à un paramètre : la brique d'encodage de la donnée (G(x))." },
  S:    { use: "Porte d'encodage : S(x) fait tourner le qubit d'un angle γ·x. Chaque S(x) permet une harmonique de plus." },
  W:    { use: "Rotation universelle à 3 poids (RZ-RY-RZ) : place le qubit dans n'importe quel état. C'est la partie « apprenante » du circuit." },
  L:    { use: "Couche : W (3 poids) puis encodage de x. Empiler n couches L donne un modèle à n harmoniques (γ, 2γ … nγ)." }
};

// Rôle d'une porte composée ajoutée par l'utilisateur, déduit de sa définition
function describeComposite(def) {
  const sig = compositeSignature(def);
  const nv = sig.filter(k => k === 'v').length, nx = sig.filter(k => k === 'x').length;
  const parts = [];
  if (nv) parts.push(`${nv} poids entraînable${nv > 1 ? 's' : ''}`);
  if (nx) parts.push(`${nx} encodage${nx > 1 ? 's' : ''} de x`);
  const steps = def.split('-').map(t => t.trim().replace(/\(.*$/, '')).filter(Boolean).join(' → ');
  if (!parts.length) return `Porte fixe, sans paramètre : enchaîne ${steps}.`;
  return `Enchaîne ${steps}. Apporte ${parts.join(' et ')}${nx ? ` : jusqu'à ${nx} harmonique${nx > 1 ? 's' : ''} de plus` : ''}.`;
}

// Nombre d'utilisations de chaque porte dans le circuit courant
function gateUsage() {
  const usage = {};
  for (const wire of tokenizeCircuit(dom.circuitCode.value)) {
    for (const n of wire.nodes) {
      if (n.marker > 1) continue;   // une porte d'intrication (#1 + #2) compte une fois
      const key = state.composites[n.name] ? n.name : n.name.toUpperCase();
      usage[key] = (usage[key] || 0) + 1;
    }
  }
  return usage;
}

function renderGatesDictionary() {
  const usage = gateUsage();
  const row = (name, kind, { syntax, def = null, use, badge = '', label = name }) => {
    const insert = name.includes('#') ? name : insertTextFor(name);
    const n = usage[name.split('#')[0]] || 0;
    return `<div class="dict-row k-${kind}">`
         + `<button type="button" class="dict-name" data-insert="${escapeHtml(insert)}" title="Insérer ${escapeHtml(insert)} dans le circuit">${escapeHtml(label)}</button>`
         + `<div class="dict-body"><div class="dict-line"><code>${escapeHtml(syntax)}</code>${def ? `<span class="dict-def">= ${escapeHtml(def)}</span>` : ''}`
         + `${badge ? `<span class="dict-badge">${badge}</span>` : ''}${n ? `<span class="dict-count" title="Utilisations dans le circuit courant">× ${n}</span>` : ''}</div>`
         + `<div class="dict-use">${escapeHtml(use)}</div></div></div>`;
  };
  const group = (title, rows) => rows ? `<div class="dict-group"><div class="dict-group-title">${title}</div>${rows}</div>` : '';

  const sigOf = (name) => {
    const sig = compositeSignature(state.composites[name]);
    return sig.length ? `${name}(${sig.join(',')})` : name;
  };
  const composite = (name) => {
    const custom = state.customGates.includes(name);
    const modified = !custom && state.composites[name] !== BUILTIN_COMPOSITES[name];
    const use = custom ? describeComposite(state.composites[name]) : GATE_DOC[name].use;
    return row(name, 'comp', { syntax: sigOf(name), def: state.composites[name], use, badge: modified ? 'modifiée' : '' });
  };

  const builtin = Object.keys(BUILTIN_COMPOSITES).map(composite).join('');
  const custom = state.customGates.map(composite).join('');
  const rot = ROTATION_GATES.map(n => row(n, 'rot', GATE_DOC[n])).join('');
  const oneQ = ['H', 'X', 'Y', 'Z', 'T', 'I'].map(n => row(n, '1q', GATE_DOC[n])).join('');
  const ent = ['CNOT', 'CZ', 'SWAP', 'ISWAP'].map(n => row(`${n}#1`, 'ent', { ...GATE_DOC[n], label: n })).join('');

  dom.gatesDict.innerHTML =
    group('Vos portes', custom) + group('Portes composées', builtin) + group('Rotations', rot)
    + group('Un qubit', oneQ) + group('Intrication', ent);
}

// ====================================================================
// SCHÉMA DU CIRCUIT EN BLOCS
// ====================================================================

const ONE_QUBIT_GATES = ["H", "X", "Y", "Z", "T", "I", "*"];
const ROTATION_GATES = ["RX", "RY", "RZ"];
const BLOCK = { rowH: 64, boxH: 40, padL: 58, padR: 12, gap: 14, top: 12, minW: 46 };

function gateKind(name, marker) {
  const up = name.toUpperCase();
  if (marker) return ENTANGLING_GATES.has(up) ? 'ent' : 'unk';
  if (ONE_QUBIT_GATES.includes(up)) return '1q';
  if (ROTATION_GATES.includes(up)) return 'rot';
  if (state.engine.gates1Q[name] || state.customGates.includes(name)) return 'comp';
  return 'unk';
}

// Découpe le code en fils et en portes, avec la position de chaque porte dans le texte
function tokenizeCircuit(code) {
  const wires = [];
  let offset = 0;
  for (const line of code.split('\n')) {
    if (line.trim()) {
      const nodes = [];
      let pos = 0;
      for (const part of line.split('-')) {
        const text = part.trim();
        if (text) {
          const start = offset + pos + part.indexOf(text);
          const m = text.match(/^([A-Za-z0-9_*]+)(?:#(\d+))?(?:\((.*)\))?$/);
          const name = m ? m[1] : text;
          const marker = m && m[2] ? parseInt(m[2], 10) : 0;
          nodes.push({
            text, name, marker, start, end: start + text.length,
            args: m && m[3] !== undefined ? m[3].split(',').map(a => a.trim()) : [],
            kind: m ? gateKind(name, marker) : 'unk'
          });
        }
        pos += part.length + 1;
      }
      wires.push({ nodes });
    }
    offset += line.length + 1;
  }
  return wires;
}

function gateTooltip(n) {
  const up = n.name.toUpperCase();
  if (n.kind === 'unk') return `${n.text} : porte inconnue ou non simulée`;
  if (state.composites[n.name]) return `${n.name} = ${state.composites[n.name]}`;
  return `${n.text} : ${GATE_INFO[up] || ''}`;
}

function renderCircuitBlocks() {
  const wires = tokenizeCircuit(dom.circuitCode.value);
  if (!wires.length) {
    dom.diagramBody.innerHTML = '<div class="diagram-empty">Circuit vide : écrivez une porte dans l\'éditeur</div>';
    return;
  }

  const B = BLOCK;
  const ncols = Math.max(...wires.map(w => w.nodes.length));
  const nodeW = (n) => n.kind === 'ent' && n.marker
    ? 34
    : Math.max(B.minW, Math.ceil(Math.max(n.name.length * 8.6, n.args.join(',').length * 6) + 22));
  const colW = Array.from({ length: ncols }, (_, c) => Math.max(0, ...wires.map(w => (w.nodes[c] ? nodeW(w.nodes[c]) : 0))));
  const colX = [];
  let x = B.padL;
  for (let c = 0; c < ncols; c++) { colX.push(x); x += colW[c] + B.gap; }
  const measureX = x;
  const width = measureX + 46 + B.padR;
  const height = B.top * 2 + B.rowH * wires.length;
  const yOf = (r) => B.top + B.rowH * r + B.rowH / 2;
  const cxOf = (c) => colX[c] + colW[c] / 2;

  let svg = '';

  // Fils, étiquettes et blocs de mesure
  wires.forEach((_, r) => {
    const y = yOf(r);
    svg += `<line class="wire" x1="${B.padL - 16}" y1="${y}" x2="${measureX}" y2="${y}"/>`;
    svg += `<text class="qlabel" x="6" y="${y + 4}">|q${r}⟩</text>`;
    svg += `<g class="meas"><title>Mesure de ⟨Z⟩ sur le fil ${r} : la sortie du modèle est la somme sur tous les fils</title>`
        + `<rect x="${measureX}" y="${y - 16}" width="46" height="32" rx="7"/>`
        + `<path d="M ${measureX + 11} ${y + 6} A 12 12 0 0 1 ${measureX + 35} ${y + 6}"/>`
        + `<line x1="${measureX + 23}" y1="${y + 6}" x2="${measureX + 31}" y2="${y - 5}"/></g>`;
  });

  // Liaisons entre portes d'intrication d'une même colonne
  const groups = {};
  wires.forEach((w, r) => w.nodes.forEach((n, c) => {
    if (n.marker) (groups[`${c}|${n.name.toUpperCase()}`] = groups[`${c}|${n.name.toUpperCase()}`] || []).push({ r, c, n });
  }));
  for (const g of Object.values(groups)) {
    if (g.length < 2) continue;
    const rows = g.map(e => e.r);
    svg += `<line class="ent-link" x1="${cxOf(g[0].c)}" x2="${cxOf(g[0].c)}" y1="${yOf(Math.min(...rows))}" y2="${yOf(Math.max(...rows))}"/>`;
  }

  // Portes
  wires.forEach((w, r) => w.nodes.forEach((n, c) => {
    const y = yOf(r), cx = cxOf(c);
    const attrs = `class="blk k-${n.kind}" data-start="${n.start}" data-end="${n.end}"`;
    const tip = `<title>${escapeHtml(gateTooltip(n))}</title>`;

    if (n.kind === 'ent') {
      const up = n.name.toUpperCase();
      const isTarget = (up === 'CNOT' || up === 'CX') && n.marker === 2;
      let sym;
      if (up === 'SWAP' || up === 'ISWAP') {
        sym = `<line class="sym" x1="${cx - 7}" y1="${y - 7}" x2="${cx + 7}" y2="${y + 7}"/><line class="sym" x1="${cx - 7}" y1="${y + 7}" x2="${cx + 7}" y2="${y - 7}"/>`;
      } else if (isTarget) {
        sym = `<circle class="sym tgt" cx="${cx}" cy="${y}" r="10"/><line class="sym" x1="${cx - 10}" y1="${y}" x2="${cx + 10}" y2="${y}"/><line class="sym" x1="${cx}" y1="${y - 10}" x2="${cx}" y2="${y + 10}"/>`;
      } else {
        sym = `<circle class="dot" cx="${cx}" cy="${y}" r="5"/>`;
      }
      svg += `<g ${attrs}>${tip}<rect class="hit" x="${cx - 17}" y="${y - 17}" width="34" height="34" rx="8"/>${sym}`
          + `<text class="bsub" x="${cx + 9}" y="${y + 27}">${escapeHtml(n.name)}#${n.marker}</text></g>`;
      return;
    }

    const w2 = nodeW(n), bx = cx - w2 / 2;
    let label;
    if (n.args.length) {
      const args = n.args.map(a => `<tspan class="${a === 'v' || a === 'θ' ? 'a-v' : a === 'x' ? 'a-x' : 'a-n'}">${escapeHtml(a)}</tspan>`).join('<tspan class="a-c">,</tspan>');
      label = `<text class="bname" x="${cx}" y="${y - 3}">${escapeHtml(n.name)}</text><text class="bargs" x="${cx}" y="${y + 12}">${args}</text>`;
    } else {
      label = `<text class="bname" x="${cx}" y="${y + 5}">${escapeHtml(n.name)}</text>`;
    }
    svg += `<g ${attrs}>${tip}<rect x="${bx}" y="${y - B.boxH / 2}" width="${w2}" height="${B.boxH}" rx="8"/>${label}</g>`;
  }));

  dom.diagramBody.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Schéma du circuit">${svg}</svg>`;
}

// ====================================================================
// CATALOGUE DE PORTES (onglet « Portes »)
// ====================================================================

// Types de paramètres d'une définition, dans l'ordre : ex. « W(v,v,v)-G(x) » -> v, v, v, x
function compositeSignature(def) {
  const kinds = [];
  for (const tok of def.split('-')) {
    const m = tok.match(/\((.*)\)/);
    if (!m) continue;
    for (const a of m[1].split(',').map(s => s.trim())) {
      if (a === 'v' || a === 'θ') kinds.push('v');
      else if (a === 'x') kinds.push('x');
    }
  }
  return kinds;
}

function insertTextFor(name) {
  if (state.composites[name]) {
    const sig = compositeSignature(state.composites[name]);
    return sig.length ? `${name}(${sig.join(',')})` : name;
  }
  return ROTATION_GATES.includes(name) ? `${name}(v)` : name;
}

// Insère une porte au curseur de l'éditeur en ajoutant proprement les tirets de liaison
let editorTouched = false;
function insertGate(text) {
  const ta = dom.circuitCode;
  const val = ta.value;
  const start = editorTouched ? ta.selectionStart : val.replace(/\s+$/, '').length;
  const end = editorTouched ? ta.selectionEnd : start;
  const prev = start > 0 ? val[start - 1] : '';
  const next = end < val.length ? val[end] : '';
  const prefix = prev && !['-', '\n', ' '].includes(prev) ? '-' : '';
  const suffix = next && !['-', '\n', ' '].includes(next) ? '-' : '';

  ta.value = val.slice(0, start) + prefix + text + suffix + val.slice(end);
  const caret = start + prefix.length + text.length;
  ta.focus();
  editorTouched = true;
  ta.setSelectionRange(caret, caret);
  dom.circuitPreset.value = 'custom';
  updateCircuit();
}

function gateChip(name, kind, { def = null, actions = [] } = {}) {
  const title = def ? `${name} = ${def}` : (GATE_INFO[name.split('#')[0]] || name);
  const insert = name.includes('#') ? name : insertTextFor(name);
  const acts = actions.map(a => `<button type="button" class="gate-act" data-act="${a.act}" title="${a.title}">${a.icon}</button>`).join('');
  return `<div class="gate-chip k-${kind}" data-name="${escapeHtml(name)}">`
       + `<button type="button" class="gate-main" data-insert="${escapeHtml(insert)}" title="${escapeHtml(title)}">`
       + `<strong>${escapeHtml(name)}</strong>${def ? `<span class="gate-def">${escapeHtml(def)}</span>` : ''}</button>${acts}</div>`;
}

function renderGatesCatalog() {
  const group = (title, chips) => chips ? `<div class="gate-group"><div class="gate-group-title">${title}</div><div class="gate-chips">${chips}</div></div>` : '';

  const oneQ = ["H", "X", "Y", "Z", "T", "I"].map(n => gateChip(n, '1q')).join('');
  const rot = ROTATION_GATES.map(n => gateChip(n, 'rot')).join('');
  const ent = ["CNOT#1", "CNOT#2", "CZ#1", "CZ#2", "SWAP#1", "SWAP#2", "ISWAP#1", "ISWAP#2"].map(n => gateChip(n, 'ent')).join('');

  const composite = (name) => {
    const custom = state.customGates.includes(name);
    const modified = !custom && state.composites[name] !== BUILTIN_COMPOSITES[name];
    const actions = [{ act: 'edit', icon: '✎', title: 'Personnaliser cette porte' }];
    if (modified) actions.push({ act: 'reset', icon: '↺', title: "Restaurer la définition d'origine" });
    if (custom) actions.push({ act: 'delete', icon: '✕', title: 'Supprimer cette porte' });
    return gateChip(name, 'comp', { def: state.composites[name], actions });
  };
  const builtin = Object.keys(BUILTIN_COMPOSITES).map(composite).join('');
  const custom = state.customGates.map(composite).join('');

  dom.gatesCatalog.innerHTML =
    group('Un qubit', oneQ) + group('Rotations', rot) + group('Composées', builtin)
    + group('Personnalisées', custom) + group('Intrication', ent);
  renderGatesDictionary();
}

// --- Éditeur type IDE : numéros de ligne, taille, position du curseur ---
const EDITOR_LINE_HEIGHT = 22;
const EDITOR_PAD_Y = 12;

function fitEditor() {
  const lines = dom.circuitCode.value.split('\n');
  const n = lines.length;
  dom.circuitCode.style.height = `${n * EDITOR_LINE_HEIGHT + 2 * EDITOR_PAD_Y}px`;

  const maxLen = Math.max(24, ...lines.map(l => l.length));
  dom.ideInner.style.minWidth = `max(100%, calc(${maxLen}ch + 40px))`;

  let gutter = '';
  for (let i = 1; i <= n; i++) gutter += `<div class="ln">${i}</div>`;
  dom.ideGutter.innerHTML = gutter;

  updateCursorPos();
}

function updateCursorPos() {
  const ta = dom.circuitCode;
  const before = ta.value.slice(0, ta.selectionStart);
  const ln = before.split('\n').length;
  const col = ta.selectionStart - before.lastIndexOf('\n');
  dom.idePos.textContent = `Ln ${ln}, Col ${col}`;
  dom.ideGutter.querySelectorAll('.ln').forEach((el, i) => el.classList.toggle('active', i + 1 === ln));

  // Bloc du schéma correspondant à la porte sous le curseur
  const pos = ta.selectionStart;
  dom.diagramBody.querySelectorAll('[data-start]').forEach(g => {
    g.classList.toggle('active', pos >= +g.dataset.start && pos <= +g.dataset.end);
  });
}

function updateTrainButton() {
  const maxSteps = parseInt(dom.inputSteps.value, 10);
  let icon = '▶', text = 'Entraîner';
  if (state.isTraining) { icon = '⏸'; text = 'Pause'; }
  else if (state.currentStep > 0 && state.currentStep < maxSteps) { text = 'Reprendre'; }
  dom.btnTrain.innerHTML = `<span class="btn-icon">${icon}</span> ${text}`;
  dom.chartCard.classList.toggle('is-training', state.isTraining);
  dom.liveBadge.classList.toggle('hidden', !state.isTraining);
}

function updateCircuit() {
  const code = dom.circuitCode.value;

  // 1. Coloration syntaxique temps réel + mise en page de l'éditeur
  dom.syntaxHighlightCode.innerHTML = highlightCircuit(code);
  renderCircuitBlocks();
  renderGatesDictionary();
  fitEditor();

  // 2. Validation stricte des liaisons
  const validation = validateCircuitLiaisons(code);

  if (!validation.isValid) {
    // Liaison rompue : BLOQUER L'ENTRAÎNEMENT ("bloque les liaisons")
    dom.liaisonStatusBadge.className = 'liaison-badge invalid';
    dom.liaisonStatusBadge.innerHTML = `<span class="badge-icon">⚠</span><span class="badge-text">Liaison rompue</span>`;
    dom.circuitErrorAlert.classList.remove('hidden');
    dom.circuitErrorText.textContent = validation.error;

    dom.btnTrain.disabled = true;
    dom.btnStep.disabled = true;
    dom.btnTrain.classList.add('btn-blocked');
    dom.btnStep.classList.add('btn-blocked');
    dom.btnTrain.title = `Entraînement bloqué : ${validation.error}`;
    dom.btnStep.title = `Pas bloqué : ${validation.error}`;

    if (state.isTraining) {
      state.isTraining = false;
      updateTrainButton();
    }

    return;
  }

  // Liaisons valides : DÉBLOQUER L'ENTRAÎNEMENT
  dom.liaisonStatusBadge.className = 'liaison-badge valid';
  dom.liaisonStatusBadge.innerHTML = `<span class="badge-icon">✓</span><span class="badge-text">Liaisons valides</span>`;
  dom.circuitErrorAlert.classList.add('hidden');

  dom.btnTrain.disabled = false;
  dom.btnStep.disabled = false;
  dom.btnTrain.classList.remove('btn-blocked');
  dom.btnStep.classList.remove('btn-blocked');
  dom.btnTrain.title = "";
  dom.btnStep.title = "";

  try {
    state.circuitObj = state.engine.circuitInfo(code);   // nombre de fils / de v / de x, lu par le C++
    state.engine.createModel(code, parseFloat(dom.tempSlider.value));
    resetWeights();
  } catch (err) {
    dom.liaisonStatusBadge.className = 'liaison-badge invalid';
    dom.liaisonStatusBadge.innerHTML = `<span class="badge-icon">⚠</span><span class="badge-text">Erreur</span>`;
    dom.circuitErrorAlert.classList.remove('hidden');
    dom.circuitErrorText.textContent = err.message;
    dom.btnTrain.disabled = true;
    dom.btnStep.disabled = true;
    dom.btnTrain.classList.add('btn-blocked');
    dom.btnStep.classList.add('btn-blocked');
  }
}

function resetWeights() {
  if (!state.circuitObj) return;

  state.isTraining = false;
  chart.trail = [];

  // Poids initiaux tirés par le C++ (Adam repart de zéro) : « wide » = 2π·U(0,1) (notebook 6), sinon 0,1·N(0,1) (notebook 12)
  state.engine.initWeights(state.config.init === 'wide');
  state.historyLoss = [];
  state.historyAcc = [];
  state.currentStep = 0;

  dom.metricStep.textContent = `0 / ${dom.inputSteps.value}`;
  dom.metricLoss.textContent = "--";
  dom.metricAcc.textContent = "--";
  dom.metricErr.textContent = "--";
  dom.metricErr.classList.remove('ok');
  dom.metricReal.textContent = "--";
  dom.metricTime.textContent = "-- ms";
  dom.trainProgressBar.style.width = '0%';

  updateTrainButton();
  updatePredictionsAndRender();
}

// ====================================================================
// COMPILATION DE LA FONCTION JS & DATASET
// ====================================================================

// Compile une expression utilisateur : les fonctions de Math sont accessibles directement (sin, cos, exp, PI...)
function compileTargetExpression(expr) {
  const body = /\breturn\b/.test(expr) ? expr : `return (${expr});`;
  return new Function('x', `with (Math) { ${body} }`);
}

// Valide puis applique une nouvelle fonction cible ; lève une Error lisible en cas de problème
function applyTarget({ label, expr, xmin, xmax, points = null, count = null, dataset = null }) {
  if (!(Number.isFinite(xmin) && Number.isFinite(xmax) && xmax > xmin)) {
    throw new Error("x max doit être strictement supérieur à x min.");
  }
  let fn;
  if (dataset) {
    // Jeu à 2 variables : le graphique montre la tendance en fonction de la 1re variable, la 2e étant fixée par la coupe
    fn = (x) => datasetTrend(dataset, x, state.slice);
    points = { x: dataset.x1, y: dataset.y, z: dataset.x2 };
    state.slice = 0.5;
    dom.sliceSlider.value = String(state.slice);
  } else {
    fn = compileTargetExpression(expr);
    for (let i = 0; i < 5; i++) {
      const x = xmin + (i / 4) * (xmax - xmin);
      const y = fn(x);
      if (typeof y !== 'number' || !Number.isFinite(y)) {
        throw new Error(`Pour x = ${+x.toFixed(4)}, f(x) vaut '${y}' au lieu d'un nombre fini.`);
      }
    }
  }

  state.target = { label, expr, xmin, xmax, fn, points, count, dataset };
  dom.targetLabel.textContent = label;
  updateDatasetUi();
  generateDataset();
  chart.view = null;
  resetWeights();
}

// Tendance lissée d'un jeu de données à 2 variables : polynôme en (a, b) (coefficients fournis avec le jeu)
function datasetTrend(ds, a, b) {
  const { intercept, powers, coef } = ds.poly;
  let s = intercept;
  for (let k = 0; k < coef.length; k++) s += coef[k] * Math.pow(a, powers[k][0]) * Math.pow(b, powers[k][1]);
  return s;
}

// Variables d'entrée du modèle pour un point du graphique (1re variable = abscisse, 2e = coupe)
function featureVector(x) {
  return state.target?.dataset ? [x, state.slice] : [x];
}

// Âge réel correspondant à la coupe, pour l'affichage
function updateSliceLabel() {
  const ds = state.target?.dataset;
  if (!ds) return;
  const f = ds.features[1];
  dom.sliceValue.textContent = `${Math.round(f.min + state.slice * (f.max - f.min))} ${f.unit}`;
}

// Légende, mesures et curseur propres aux jeux de données à 2 variables
function updateDatasetUi() {
  const ds = state.target?.dataset;
  dom.legendTarget.textContent = ds ? 'tendance' : 'f(x)';
  dom.legendPred.textContent = ds ? 'modèle' : '⟨Z(x)⟩';
  dom.hudAccLabel.textContent = ds ? 'Préc. tendance' : 'Précision';
  for (const el of [dom.legendPoints, dom.hudReal, dom.hudSlice]) el.classList.toggle('hidden', !ds);
  dom.chartCard.classList.toggle('has-slice', !!ds);
  if (ds) {
    dom.sliceAxes.textContent = `x : ${ds.features[0].label.toLowerCase()} · y : ${ds.target.label.toLowerCase()} (normalisés de 0 à 1)`;
  }
  updateSliceLabel();
}

function generateDataset() {
  const { xmin, xmax, fn, points, count, dataset } = state.target;

  if (dataset) {
    // Entraînement sur la tendance lissée aux 300 quartiers ; les vrais prix (yTrue) ne servent qu'à mesurer
    const X = dataset.x1.map((a, i) => [a, dataset.x2[i]]);
    const y = X.map(([a, b]) => datasetTrend(dataset, a, b));
    state.dataset = { X, y, yTrue: dataset.y, xVals: dataset.x1, evalIdx: X.map((_, i) => i) };
    return;
  }

  const X = [], y = [], xVals = [];
  const total = count ?? TRAIN_POINTS;

  // Avec un jeu de données fourni par le préréglage, on entraîne sur ses vrais x ;
  // la cible reste la fonction associée. Sinon : échantillonnage uniforme.
  const xs = points
    ? points.x
    : Array.from({ length: total }, (_, i) => xmin + (i / (total - 1)) * (xmax - xmin));

  for (const x of xs) {
    xVals.push(x);
    X.push([x]);
    y.push(fn(x));
  }

  // Jeu d'évaluation fixe, réparti sur tout le domaine (extrémités comprises) : loss / précision
  // décrivent ainsi la courbe entière et non un mini-lot tiré au hasard.
  const n = X.length;
  const m = Math.min(EVAL_POINTS, n);
  const evalIdx = Array.from({ length: m }, (_, i) => Math.round((i / Math.max(1, m - 1)) * (n - 1)));

  state.dataset = { X, y, xVals, evalIdx };
}

// ====================================================================
// ENTRAÎNEMENT (Adam et gradient : exécutés par le moteur C++)
// ====================================================================

// Vecteurs d'entrée à plat (échantillon après échantillon), au format attendu par le moteur C++
function flattenRows(rows) {
  const dim = rows.length ? rows[0].length : 0;
  const flat = new Float64Array(rows.length * dim);
  rows.forEach((row, i) => flat.set(row, i * dim));
  return flat;
}

// Jeu d'entraînement et jeu d'évaluation à plat, calculés une fois par jeu de données
function datasetBuffers() {
  const ds = state.dataset;
  if (!ds.flatX) {
    ds.dim = ds.X[0].length;
    ds.flatX = flattenRows(ds.X);
    ds.flatEval = flattenRows(ds.evalIdx.map(i => ds.X[i]));
  }
  return ds;
}

// Un pas d'Adam exécuté par le moteur C++ sur un mini-lot, puis mesures (perte, précision) sur le jeu d'évaluation
function trainOneStep(silent = false) {
  if (!state.dataset.X.length || !state.circuitObj || !state.circuitObj.numVars) return;

  const t0 = performance.now();
  const lr = parseFloat(dom.noiseSlider.value);
  const gamma = parseFloat(dom.tempSlider.value);
  const batchSize = parseInt(dom.inputBatch.value, 10);
  const threshold = parseFloat(dom.inputThreshold.value);
  const ds = datasetBuffers();

  state.engine.setGamma(gamma);
  // Lots avec remise (randint du notebook 6) ou sans remise (choice replace=False du notebook 12)
  state.engine.setBatchReplacement(state.config.batchReplace);
  state.engine.trainStep(ds.flatX, ds.y, ds.X.length, ds.dim, lr, batchSize);

  const t1 = performance.now();
  const stepTime = (t1 - t0).toFixed(1);

  // Loss (0.5 * MSE, comme le notebook), précision et écart max mesurés sur tout le domaine
  let sumSq = 0, correct = 0, correctReal = 0, maxErr = 0;
  const yTrue = state.dataset.yTrue;
  const evalPreds = state.engine.forward(ds.flatEval, ds.evalIdx.length, ds.dim);
  for (let k = 0; k < ds.evalIdx.length; k++) {
    const idx = ds.evalIdx[k];
    const pred = evalPreds[k];
    const err = Math.abs(state.dataset.y[idx] - pred);
    sumSq += err * err;
    if (err < threshold) correct++;
    if (err > maxErr) maxErr = err;
    if (yTrue && Math.abs(yTrue[idx] - pred) < threshold) correctReal++;
  }
  const currentLoss = 0.5 * (sumSq / state.dataset.evalIdx.length);
  const currentAcc = correct / state.dataset.evalIdx.length;

  state.currentStep++;
  state.historyLoss.push(currentLoss);
  state.historyAcc.push(currentAcc);

  dom.metricStep.textContent = `${state.currentStep} / ${dom.inputSteps.value}`;
  dom.metricLoss.textContent = currentLoss.toFixed(5);
  dom.metricAcc.textContent = `${(currentAcc * 100).toFixed(1)}%`;
  dom.metricErr.textContent = maxErr.toFixed(3);
  dom.metricErr.classList.toggle('ok', maxErr < threshold);
  if (yTrue) dom.metricReal.textContent = `${(correctReal / state.dataset.evalIdx.length * 100).toFixed(1)}%`;
  dom.metricTime.textContent = `${stepTime} ms`;
  dom.trainProgressBar.style.width = `${Math.min(100, (state.currentStep / parseInt(dom.inputSteps.value, 10)) * 100)}%`;

  if (!silent) updatePredictionsAndRender();
}

function updatePredictionsAndRender() {
  if (!state.circuitObj) return;

  scheduleChartRender();
  renderLossChart(state.historyLoss, state.historyAcc);

  state.engine.setGamma(parseFloat(dom.tempSlider.value));
  const firstQubit = state.engine.firstQubit(featureVector(state.target.xmax));
  if (firstQubit) renderBlochSphere(firstQubit);
}

// ====================================================================
// RENDU GRAPHIQUE INTERACTIF (CANVAS CYAN / MAGENTA)
// ====================================================================
// Les courbes ne sont pas figées : à chaque rendu, la fonction cible et le modèle sont
// ré-échantillonnés sur la zone réellement visible (zoom / déplacement), avec une densité
// adaptée à la largeur du graphique. Dézoomer révèle donc la suite de la fonction, zoomer
// affine la courbe. Les rendus sont regroupés par image (requestAnimationFrame).
//
// Effet « fluide » : la courbe du modèle n'est pas posée d'un coup sur sa nouvelle valeur, elle
// y glisse (ressort critique amorti, plus lent vers la droite : une vague parcourt la courbe).
// Même à un pas toutes les 120 ms (Ralenti), le mouvement reste continu à 60 images/s ;
// une traînée lumineuse, calculée sur le temps, souligne le sillage.

const CHART_PAD = { l: 55, r: 25, t: 25, b: 35 };
const GLIDE_OMEGA = 30;        // raideur du ressort (rad/s) : ~150 ms pour rejoindre la cible
const GLIDE_RIPPLE = 0.4;      // part de raideur perdue au bord droit (effet de vague)
const TRAIL_MS = 520;          // durée de vie d'une image fantôme
const TRAIL_EVERY_MS = 30;     // intervalle entre deux images fantômes
const TRAIL_MAX = 18;
const reducedMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

const chart = {
  view: null,           // { x0, x1, y0, y1 } imposé par zoom / déplacement ; null = cadrage automatique
  bounds: null,         // dernière vue dessinée (base des calculs de zoom)
  raf: 0,               // rendu planifié
  trail: [],            // images fantômes { t, y } de la courbe affichée, qui s'estompent
  trailT: 0,
  sample: null,         // dernier échantillonnage (réutilisé tant que le modèle ne change pas)
  dirty: true,          // le modèle, la cible ou la vue ont changé : ré-échantillonner
  disp: null,           // courbe affichée (suit la prédiction avec un ressort) et sa vitesse
  vel: null,
  lastT: 0,
  key: '',              // signature de l'échantillonnage (une vue différente invalide la traînée)
  pointers: new Map(),  // pointeurs actifs (souris / tactile)
  pinchDist: 0,
  cssW: 0, cssH: 0, dpr: 1   // taille affichée du canvas (px CSS) et densité de pixels
};

function scheduleChartRender() {
  chart.dirty = true;
  if (!chart.raf) chart.raf = requestAnimationFrame(renderMainFunctionChart);
}

// Taille du graphique en pixels CSS : le canvas épouse son conteneur (la page tient dans la fenêtre)
function chartSize() {
  const c = dom.canvasFunction;
  return { w: chart.cssW || c.width, h: chart.cssH || c.height };
}

function chartPlotSize() {
  const { w, h } = chartSize();
  return { w: w - CHART_PAD.l - CHART_PAD.r, h: h - CHART_PAD.t - CHART_PAD.b };
}

// Position du pointeur en pixels CSS dans le graphique
function chartPointerPos(e) {
  const r = dom.canvasFunction.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}

// Ajuste la résolution du canvas à la taille affichée (et à la densité de pixels de l'écran)
function resizeChartCanvas() {
  const c = dom.canvasFunction;
  const r = c.parentElement.getBoundingClientRect();
  if (r.width < 10 || r.height < 10) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  chart.cssW = r.width;
  chart.cssH = r.height;
  chart.dpr = dpr;
  c.width = Math.round(r.width * dpr);
  c.height = Math.round(r.height * dpr);
  scheduleChartRender();
}

function chartResetView() {
  chart.view = null;
  scheduleChartRender();
}

// Zoom centré sur (px, py) en pixels canvas. factor < 1 : zoom avant, > 1 : zoom arrière. Sans limite.
// factorY permet un zoom différencié par axe (par défaut, les deux axes suivent factor).
function chartZoomAt(factor, px, py, factorY = factor) {
  const b = chart.view || chart.bounds;
  if (!b) return;
  const plot = chartPlotSize();

  const fx = Math.min(1, Math.max(0, (px - CHART_PAD.l) / plot.w));
  const fy = Math.min(1, Math.max(0, 1 - (py - CHART_PAD.t) / plot.h));
  const spanX = (b.x1 - b.x0) * factor;
  const spanY = (b.y1 - b.y0) * factorY;
  const cx = b.x0 + fx * (b.x1 - b.x0);
  const cy = b.y0 + fy * (b.y1 - b.y0);

  chart.view = {
    x0: cx - fx * spanX,
    x1: cx + (1 - fx) * spanX,
    y0: cy - fy * spanY,
    y1: cy + (1 - fy) * spanY
  };
  scheduleChartRender();
}

function chartZoomCenter(factor) {
  const plot = chartPlotSize();
  chartZoomAt(factor, CHART_PAD.l + plot.w / 2, CHART_PAD.t + plot.h / 2);
}

function chartPanBy(dxPx, dyPx) {
  const b = chart.view || chart.bounds;
  if (!b) return;
  const plot = chartPlotSize();
  const dx = (dxPx / plot.w) * (b.x1 - b.x0);
  const dy = (dyPx / plot.h) * (b.y1 - b.y0);
  chart.view = { x0: b.x0 - dx, x1: b.x1 - dx, y0: b.y0 + dy, y1: b.y1 + dy };
  scheduleChartRender();
}

// Échantillonne la cible et le modèle sur [x0, x1] ; les valeurs non finies deviennent NaN (trou dans la courbe)
function sampleCurves(x0, x1, n) {
  const { fn } = state.target;
  const xs = new Array(n), targets = new Array(n), preds = new Array(n);
  const features = [];

  for (let i = 0; i < n; i++) {
    const x = x0 + (i / (n - 1)) * (x1 - x0);
    xs[i] = x;

    let t = NaN;
    try { t = fn(x); } catch (e) { /* valeur hors domaine : ignorée */ }
    targets[i] = Number.isFinite(t) ? t : NaN;
    features.push(featureVector(x));
  }

  // Une seule passe du moteur C++ pour tous les points de la courbe
  if (state.circuitObj && state.engine.hasModel()) {
    state.engine.setGamma(parseFloat(dom.tempSlider.value));
    const out = state.engine.forward(flattenRows(features), n, features[0].length);
    for (let i = 0; i < n; i++) preds[i] = out[i];
  } else {
    preds.fill(NaN);
  }
  return { xs, targets, preds };
}

function autoYBounds(s) {
  let minY = -1, maxY = 1;
  if (state.target?.dataset) { minY = 0; maxY = 1; }   // prix normalisés dans [0, 1]
  for (const arr of [s.targets, s.preds]) {
    for (const v of arr) {
      if (v < minY) minY = v;
      if (v > maxY) maxY = v;
    }
  }
  const margin = (maxY - minY) * 0.12 || 0.2;
  return { y0: minY - margin, y1: maxY + margin };
}

// Graduations "propres" (1, 2, 5 × 10^k) quel que soit le niveau de zoom
function niceTicks(min, max, target) {
  const span = max - min;
  if (!(span > 0) || !Number.isFinite(span)) return { ticks: [], dec: 0 };
  const raw = span / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / pow;
  const step = (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * pow;

  const ticks = [];
  for (let k = Math.ceil(min / step - 1e-9), i = 0; k * step <= max + step * 1e-9 && i < 60; k++, i++) {
    ticks.push(k * step);
  }
  return { ticks, step, dec: Math.min(20, Math.max(0, -Math.floor(Math.log10(step) + 1e-9))) };
}

function formatTick(v, step, dec) {
  return (Math.abs(v) < step * 1e-9 ? 0 : v).toFixed(dec);
}

function strokeSeries(ctx, xs, ys, toX, toY) {
  ctx.beginPath();
  let pen = false;
  for (let i = 0; i < xs.length; i++) {
    const y = ys[i];
    if (!Number.isFinite(y)) { pen = false; continue; }
    const px = toX(xs[i]);
    const py = Math.max(-1e5, Math.min(1e5, toY(y)));
    if (pen) ctx.lineTo(px, py); else { ctx.moveTo(px, py); pen = true; }
  }
  ctx.stroke();
}

// Remplit la zone entre deux courbes (l'erreur du modèle), par tronçons continus
function fillBetween(ctx, xs, a, b, toX, toY) {
  const n = xs.length;
  const ok = (i) => Number.isFinite(a[i]) && Number.isFinite(b[i]);
  const cy = (v) => Math.max(-1e5, Math.min(1e5, toY(v)));
  let i = 0;
  while (i < n) {
    if (!ok(i)) { i++; continue; }
    let j = i;
    while (j < n && ok(j)) j++;
    if (j - i > 1) {
      ctx.beginPath();
      for (let k = i; k < j; k++) ctx.lineTo(toX(xs[k]), cy(a[k]));
      for (let k = j - 1; k >= i; k--) ctx.lineTo(toX(xs[k]), cy(b[k]));
      ctx.closePath();
      ctx.fill();
    }
    i = j;
  }
}

function renderMainFunctionChart() {
  chart.raf = 0;
  const canvas = dom.canvasFunction;
  if (!canvas || !state.target) return;

  const ctx = canvas.getContext('2d');
  const { w, h } = chartSize();
  ctx.setTransform(chart.dpr || 1, 0, 0, chart.dpr || 1, 0, 0);
  const { l: padL, r: padR, t: padT, b: padB } = CHART_PAD;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const { xmin, xmax } = state.target;

  // 1. Zone visible + échantillonnage adapté à la largeur du graphique
  const x0 = chart.view ? chart.view.x0 : xmin;
  const x1 = chart.view ? chart.view.x1 : xmax;
  const n = Math.max(100, Math.min(600, Math.round(plotW / 3)));
  const key = `${x0}|${x1}|${n}|${state.slice}`;
  if (chart.dirty || !chart.sample || key !== chart.key) {
    chart.sample = sampleCurves(x0, x1, n);
    chart.dirty = false;
  }
  const s = chart.sample;

  // 2. Courbe affichée : elle glisse vers la prédiction (une autre vue ou la préférence
  //    « animations réduites » la posent directement)
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0, (now - (chart.lastT || now)) / 1000));
  chart.lastT = now;
  const snap = key !== chart.key || !chart.disp || chart.disp.length !== n || reducedMotion.matches;
  if (snap) {
    chart.disp = Float64Array.from(s.preds);
    chart.vel = new Float64Array(n);
    chart.trail = [];
    chart.key = key;
  }
  const disp = chart.disp, vel = chart.vel;
  let maxErr = 0, maxVel = 0;
  if (!snap) {
    for (let i = 0; i < n; i++) {
      const target = s.preds[i];
      if (!Number.isFinite(target) || !Number.isFinite(disp[i])) { disp[i] = target; vel[i] = 0; continue; }
      // ressort critique amorti, résolu exactement : stable quel que soit dt
      const w = GLIDE_OMEGA * (1 - GLIDE_RIPPLE * (i / (n - 1)));
      const e0 = disp[i] - target, v0 = vel[i];
      const c = v0 + w * e0;
      const decay = Math.exp(-w * dt);
      const e = (e0 + c * dt) * decay;
      vel[i] = (v0 - w * c * dt) * decay;
      disp[i] = target + e;
      const ae = Math.abs(e), av = Math.abs(vel[i]);
      if (ae > maxErr) maxErr = ae;
      if (av > maxVel) maxVel = av;
    }
  }
  const b = chart.view || { x0, x1, ...autoYBounds({ targets: s.targets, preds: disp }) };
  chart.bounds = b;

  // Mouvement en pixels : sous 0,05 px d'écart la courbe est posée, l'animation s'arrête
  const pxPerY = plotH / ((b.y1 - b.y0) || 1);
  const moving = maxErr * pxPerY > 0.05 || maxVel * pxPerY > 0.5;
  if (!moving && !snap) {
    for (let i = 0; i < n; i++) { disp[i] = s.preds[i]; vel[i] = 0; }
  }
  const energy = Math.min(1, maxVel * pxPerY / 500);   // 0 : immobile, 1 : plein mouvement

  // 3. Traînée : images fantômes de la courbe affichée, tant qu'elle bouge
  while (chart.trail.length && now - chart.trail[0].t > TRAIL_MS) chart.trail.shift();
  if (moving && !reducedMotion.matches && now - chart.trailT >= TRAIL_EVERY_MS) {
    chart.trail.push({ t: now, y: Float64Array.from(disp) });
    if (chart.trail.length > TRAIL_MAX) chart.trail.shift();
    chart.trailT = now;
  }

  const toX = (x) => padL + ((x - b.x0) / (b.x1 - b.x0 || 1)) * plotW;
  const toY = (y) => padT + (1 - (y - b.y0) / (b.y1 - b.y0 || 1)) * plotH;

  // Fond
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080A12';
  ctx.fillRect(0, 0, w, h);

  // 3. Grille et graduations
  const xt = niceTicks(b.x0, b.x1, 6);
  const yt = niceTicks(b.y0, b.y1, 5);

  ctx.lineWidth = 1;
  ctx.font = '10px "Fira Code", monospace';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
  ctx.fillStyle = '#64748b';

  ctx.textAlign = 'right';
  for (const v of yt.ticks) {
    const yPx = Math.round(toY(v)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, yPx);
    ctx.lineTo(w - padR, yPx);
    ctx.stroke();
    ctx.fillText(formatTick(v, yt.step, yt.dec), padL - 8, yPx + 3);
  }
  ctx.textAlign = 'center';
  for (const v of xt.ticks) {
    const xPx = Math.round(toX(v)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(xPx, padT);
    ctx.lineTo(xPx, h - padB);
    ctx.stroke();
    ctx.fillText(formatTick(v, xt.step, xt.dec), xPx, h - padB + 18);
  }

  // 4. Tracés rognés à la zone de dessin
  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT, plotW, plotH);
  ctx.clip();

  // Domaine d'entraînement (visible seulement quand la vue déborde)
  if (x0 < xmin || x1 > xmax) {
    const bx0 = toX(xmin), bx1 = toX(xmax);
    ctx.fillStyle = 'rgba(46, 221, 176, 0.045)';
    ctx.fillRect(bx0, padT, bx1 - bx0, plotH);
    ctx.strokeStyle = 'rgba(46, 221, 176, 0.35)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(bx0, padT); ctx.lineTo(bx0, padT + plotH);
    ctx.moveTo(bx1, padT); ctx.lineTo(bx1, padT + plotH);
    ctx.stroke();
    ctx.setLineDash([]);
    if (bx1 - bx0 > 150) {
      ctx.fillStyle = 'rgba(46, 221, 176, 0.55)';
      ctx.textAlign = 'left';
      ctx.fillText("domaine d'entraînement", Math.max(bx0, padL) + 8, padT + 14);
    }
  }

  // Axe zéro
  if (b.y0 <= 0 && b.y1 >= 0) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padL, toY(0));
    ctx.lineTo(w - padR, toY(0));
    ctx.stroke();
  }

  // Données originales (nuage de points, comme la figure du notebook)
  // (jeu à 2 variables : les quartiers dont l'âge est proche de la coupe ressortent, les autres restent en filigrane)
  if (state.target.points) {
    const { x: px, y: py, z: pz } = state.target.points;
    for (let i = 0; i < px.length; i++) {
      const cx = toX(px[i]);
      if (cx < padL - 3 || cx > w - padR + 3) continue;
      const near = !pz || Math.abs(pz[i] - state.slice) <= SLICE_BAND;
      ctx.fillStyle = near ? 'rgba(226, 232, 240, 0.55)' : 'rgba(226, 232, 240, 0.14)';
      ctx.beginPath();
      ctx.arc(cx, toY(py[i]), near ? 2.6 : 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Erreur entre la cible et le modèle (l'aire s'illumine quand la courbe bouge)
  ctx.fillStyle = `rgba(164, 139, 255, ${(0.10 + 0.08 * energy).toFixed(3)})`;
  fillBetween(ctx, s.xs, s.targets, disp, toX, toY);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Sillage : les images fantômes s'estompent avec l'âge
  if (chart.trail.length) {
    ctx.lineWidth = 2.5;
    for (const g of chart.trail) {
      const life = 1 - (now - g.t) / TRAIL_MS;
      if (life <= 0) continue;
      ctx.strokeStyle = `rgba(255, 90, 255, ${(0.28 * life * life).toFixed(3)})`;
      strokeSeries(ctx, s.xs, g.y, toX, toY);
    }
  }

  // Fonction cible (cyan)
  ctx.strokeStyle = '#2EDDB0';
  ctx.lineWidth = 3.5;
  strokeSeries(ctx, s.xs, s.targets, toX, toY);

  // Prédiction quantique (magenta) : halo large, puis trait lumineux
  ctx.strokeStyle = `rgba(164, 139, 255, ${(0.22 + 0.12 * energy).toFixed(3)})`;
  ctx.lineWidth = 8 + 4 * energy;
  strokeSeries(ctx, s.xs, disp, toX, toY);
  ctx.save();
  ctx.shadowColor = 'rgba(164, 139, 255, 0.95)';
  ctx.shadowBlur = 10 + 12 * energy;
  ctx.strokeStyle = '#A48BFF';
  ctx.lineWidth = 3;
  strokeSeries(ctx, s.xs, disp, toX, toY);
  ctx.restore();

  ctx.restore();

  // 5. Indicateur de zoom (relatif au domaine d'entraînement)
  const zoom = (xmax - xmin) / ((x1 - x0) || 1);
  dom.chartZoomLevel.textContent = '×' + (zoom >= 100 || zoom < 0.01 ? zoom.toExponential(1) : zoom >= 10 ? zoom.toFixed(0) : zoom.toPrecision(2));

  // 6. Tant que la courbe glisse ou que le sillage s'efface, on enchaîne les images
  if ((moving || chart.trail.length) && !chart.raf) chart.raf = requestAnimationFrame(renderMainFunctionChart);
}

// --- Interactions zoom / déplacement (molette, glisser, pincement, double-clic) ---

function initChartInteractions() {
  const canvas = dom.canvasFunction;

  resizeChartCanvas();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resizeChartCanvas).observe(canvas.parentElement);
  else window.addEventListener('resize', resizeChartCanvas);

  // Molette : zoom centré sur le curseur
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    // Maj + molette : axe X seul ; Alt + molette : axe Y seul (Maj peut déplacer le delta sur deltaX)
    const delta = e.deltaY || e.deltaX;
    const factor = Math.exp(Math.max(-300, Math.min(300, delta * unit)) * 0.0015);
    const p = chartPointerPos(e);
    chartZoomAt(e.altKey ? 1 : factor, p.x, p.y, e.shiftKey ? 1 : factor);
  }, { passive: false });

  // Glisser : déplacement ; deux doigts : pincement
  canvas.addEventListener('pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    chart.pointers.set(e.pointerId, chartPointerPos(e));
    if (chart.pointers.size === 2) {
      const [a, b] = [...chart.pointers.values()];
      chart.pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
    canvas.classList.add('dragging');
  });

  canvas.addEventListener('pointermove', (e) => {
    const prev = chart.pointers.get(e.pointerId);
    if (!prev) return;
    const cur = chartPointerPos(e);
    chart.pointers.set(e.pointerId, cur);

    if (chart.pointers.size === 1) {
      chartPanBy(cur.x - prev.x, cur.y - prev.y);
    } else if (chart.pointers.size === 2) {
      const [a, b] = [...chart.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (chart.pinchDist > 0 && dist > 0) {
        chartZoomAt(chart.pinchDist / dist, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      chart.pinchDist = dist;
    }
  });

  const endPointer = (e) => {
    chart.pointers.delete(e.pointerId);
    chart.pinchDist = 0;
    if (!chart.pointers.size) canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);

  canvas.addEventListener('dblclick', chartResetView);

  dom.btnZoomIn.addEventListener('click', () => chartZoomCenter(1 / 1.5));
  dom.btnZoomOut.addEventListener('click', () => chartZoomCenter(1.5));
  dom.btnZoomReset.addEventListener('click', chartResetView);
}

function renderLossChart(lossHist, accHist) {
  const canvas = dom.canvasLoss;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080A12';
  ctx.fillRect(0, 0, w, h);

  if (!lossHist.length) return;

  const pad = 10;
  const plotW = w - 2 * pad;
  const plotH = h - 2 * pad;
  const maxLoss = Math.max(0.2, ...lossHist);

  // Perte (Cyan)
  ctx.strokeStyle = '#2EDDB0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < lossHist.length; i++) {
    const px = pad + (i / Math.max(1, lossHist.length - 1)) * plotW;
    const py = pad + (1 - lossHist[i] / maxLoss) * plotH;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Précision (Magenta)
  ctx.strokeStyle = '#A48BFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < accHist.length; i++) {
    const px = pad + (i / Math.max(1, accHist.length - 1)) * plotW;
    const py = pad + (1 - accHist[i]) * plotH;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function renderBlochSphere(qubit) {
  const canvas = dom.canvasBloch;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.38;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(46, 221, 176, 0.4)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, 2 * Math.PI);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 0.35, 0, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(46, 221, 176, 0.2)';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx, cy - r - 4); ctx.lineTo(cx, cy + r + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - r - 4, cy); ctx.lineTo(cx + r + 4, cy); ctx.stroke();

  const c0_mag = Math.sqrt(qubit[0].re * qubit[0].re + qubit[0].im * qubit[0].im);
  const theta = 2 * Math.acos(Math.min(1.0, c0_mag));
  const phi = Math.atan2(qubit[1].im, qubit[1].re);

  const bx = Math.sin(theta) * Math.cos(phi);
  const by = Math.sin(theta) * Math.sin(phi);
  const bz = Math.cos(theta);

  const px = cx + (bx - by * 0.5) * r;
  const py = cy - (bz - by * 0.2) * r;

  ctx.strokeStyle = '#A48BFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();

  ctx.fillStyle = '#A48BFF';
  ctx.beginPath();
  ctx.arc(px, py, 4, 0, 2 * Math.PI);
  ctx.fill();

  if (dom.blochP0) dom.blochP0.textContent = `${(c0_mag * c0_mag * 100).toFixed(0)}%`;
  if (dom.blochP1) dom.blochP1.textContent = `${((1 - c0_mag * c0_mag) * 100).toFixed(0)}%`;
  if (dom.blochExpZ) dom.blochExpZ.textContent = `${bz >= 0 ? '+' : ''}${bz.toFixed(2)}`;
}

// ====================================================================
// BOUCLE D'ENTRAÎNEMENT & CONTRÔLEURS
// ====================================================================

const nextFrame = () => new Promise(resolve => requestAnimationFrame(() => resolve()));

// Entraînement animé : le modèle est redessiné sur la courbe à chaque image.
//  - Fluide : un pas par image (60 fps)      - Turbo : autant de pas que possible en ~14 ms par image
//  - Ralenti : un pas toutes les 120 ms, pour suivre l'évolution pas à pas
async function startTrainingLoop() {
  if (state.isTraining) {
    state.isTraining = false;
    updateTrainButton();
    return;
  }

  // Vérifier les liaisons avant de démarrer
  const validation = validateCircuitLiaisons(dom.circuitCode.value);
  if (!validation.isValid) {
    updateCircuit();
    return;
  }

  const maxSteps = parseInt(dom.inputSteps.value, 10);
  if (state.currentStep >= maxSteps) resetWeights();   // entraînement terminé : on repart de zéro

  state.isTraining = true;
  updateTrainButton();

  const mode = dom.inputSpeed.value;

  while (state.isTraining && state.currentStep < maxSteps) {
    if (mode === 'max') {
      const t0 = performance.now();
      do {
        trainOneStep(true);
      } while (state.isTraining && state.currentStep < maxSteps && performance.now() - t0 < 14);
    } else {
      trainOneStep(true);
    }

    updatePredictionsAndRender();
    if (mode === 'slow') await new Promise(r => setTimeout(r, 120));
    else await nextFrame();
  }

  state.isTraining = false;
  updateTrainButton();
  updatePredictionsAndRender();   // image finale, sans traînée
}

// ====================================================================
// SÉLECTEUR DE FONCTION CIBLE
// ====================================================================

function presetPreviewSvg(preset) {
  if (preset.dataset) {   // nuage de points autour d'une tendance croissante
    const dots = [[4, 15], [8, 12], [11, 14], [15, 9], [19, 11], [23, 6], [27, 8], [31, 3], [35, 5], [13, 6], [25, 12], [33, 9]]
      .map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="1.3" fill="currentColor" opacity="0.5"/>`).join('');
    return `<svg viewBox="0 0 40 18" width="40" height="18" aria-hidden="true">${dots}<polyline points="2,16 12,12 22,8 38,2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
  const fn = compileTargetExpression(preset.expr);
  const x0 = preset.xmin ?? 0, x1 = preset.xmax ?? 1;
  const pts = [];
  for (let i = 0; i <= 24; i++) pts.push(fn(x0 + (i / 24) * (x1 - x0)));
  const lo = Math.min(...pts), hi = Math.max(...pts);
  const path = pts.map((y, i) => `${(i / 24 * 40).toFixed(1)},${(17 - ((y - lo) / ((hi - lo) || 1)) * 16).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 40 18" width="40" height="18" aria-hidden="true"><polyline points="${path}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

function setActivePreset(id) {
  dom.fnPresets.querySelectorAll('.fn-preset').forEach(b => b.classList.toggle('active', b.dataset.id === id));
}

function showTargetError(message) {
  dom.fnError.textContent = message;
  dom.fnError.classList.toggle('hidden', !message);
}

function setTargetPopover(open) {
  dom.targetPopover.classList.toggle('hidden', !open);
  dom.btnTarget.setAttribute('aria-expanded', String(open));
  if (open) showTargetError('');
}

function buildTargetPresets() {
  for (const p of FUNCTION_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fn-preset';
    btn.dataset.id = p.id;
    btn.title = p.title ?? `f(x) = ${p.expr}`;
    btn.innerHTML = `${presetPreviewSvg(p)}<span>${escapeHtml(p.label)}</span>`;
    btn.addEventListener('click', () => selectPreset(p));
    dom.fnPresets.appendChild(btn);
  }
}

// Repère (★ recommandé) le circuit conseillé pour la cible courante dans la liste des circuits ; ne change rien d'autre
function markRecommendedCircuit(key) {
  for (const opt of Array.from(dom.circuitPreset.options ?? [])) {
    if (opt.dataset.base === undefined) opt.dataset.base = opt.textContent;
    // ★ en tête : reste visible même quand le texte du menu fermé est tronqué
    opt.textContent = key && opt.value === key ? `★ ${opt.dataset.base} (recommandé)` : opt.dataset.base;
  }
}
// Nom affiché d'un circuit dans la liste (sans le repère ★)
function circuitName(key) {
  const opt = Array.from(dom.circuitPreset.options ?? []).find(o => o.value === key);
  return opt ? (opt.dataset.base ?? opt.textContent) : key;
}

function selectPreset(p, { keepCircuit = false } = {}) {
  try {
    applyTarget({ label: p.label, expr: p.expr, xmin: p.xmin ?? 0, xmax: p.xmax ?? 1, points: p.points ?? null, count: p.count ?? null, dataset: p.dataset ?? null });
  } catch (err) {
    showTargetError(err.message);
    return;
  }
  // Le circuit en cours n'est jamais remplacé : on repère seulement le circuit recommandé dans la liste
  markRecommendedCircuit(p.circuit ?? null);
  dom.chartNote.classList.add('hidden');   // note d'une sélection précédente
  if (!keepCircuit && p.circuit) {
    const rec = circuitName(p.circuit);
    if (p.encodings && (state.circuitObj?.numFeatures ?? 0) < p.encodings) {
      showChartNote(`Cette cible demande au moins ${p.encodings} encodages de x : circuit recommandé « ${rec} » (★ dans la liste, le circuit actuel est conservé).`);
    } else if (p.qubits && (state.circuitObj?.numQubits ?? 0) < p.qubits) {
      showChartNote(`Cette cible a ${p.qubits} variables, donc ${p.qubits} qubits : circuit recommandé « ${rec} » (★ dans la liste, le circuit actuel est conservé).`);
    }
  }
  if (!p.dataset) {
    dom.fnExpr.value = p.expr;
    dom.fnXmin.value = +(p.xmin ?? 0).toFixed(4);
    dom.fnXmax.value = +(p.xmax ?? 1).toFixed(4);
  }
  setActivePreset(p.id);
  setTargetPopover(false);
}

// ====================================================================
// GESTIONNAIRES D'ÉVÉNEMENTS & INITIALISATION
// ====================================================================

// Écoute de l'éditeur de circuit (Coloration et blocage de liaisons temps réel)
dom.circuitCode.addEventListener('input', () => {
  dom.circuitPreset.value = "custom";
  updateCircuit();
});
['keyup', 'click', 'focus'].forEach(evt => dom.circuitCode.addEventListener(evt, () => { editorTouched = true; updateCursorPos(); }));
document.addEventListener('selectionchange', () => {
  if (document.activeElement === dom.circuitCode) updateCursorPos();
});
// Ctrl/Cmd + Entrée : lancer / mettre en pause l'entraînement depuis l'éditeur
dom.circuitCode.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    startTrainingLoop();
  }
});

// Presets de circuits
// Message bref affiché sur le graphique
let chartNoteTimer = 0;
function showChartNote(message) {
  dom.chartNote.textContent = message;
  dom.chartNote.classList.remove('hidden');
  clearTimeout(chartNoteTimer);
  chartNoteTimer = setTimeout(() => dom.chartNote.classList.add('hidden'), 6000);
}

// Applique un préréglage complet : circuit, hyperparamètres, réglages d'initialisation, fonction cible associée
function applyCircuitPreset(key) {
  const p = CIRCUIT_PRESETS[key];
  if (!p) return;

  dom.circuitPreset.value = key;
  dom.circuitCode.value = p.code;
  dom.tempSlider.value = p.gamma;
  dom.lblGamma.textContent = p.gamma.toFixed(1);
  dom.noiseSlider.value = p.lr;
  dom.lblLr.textContent = p.lr.toFixed(2);
  dom.inputBatch.value = p.batchSize;
  dom.inputSteps.value = p.steps;
  state.config = { init: p.init ?? 'small', batchReplace: !!p.batchReplace };

  // Préréglage éventuellement lié à une fonction cible
  const target = p.target && FUNCTION_PRESETS.find(f => f.id === p.target);
  if (target) selectPreset(target, { keepCircuit: true });
  updateCircuit();
}

dom.circuitPreset.addEventListener('change', (e) => applyCircuitPreset(e.target.value));

// Coupe d'un jeu à 2 variables : déplacer le curseur change la valeur fixée de la 2e variable
dom.sliceSlider.addEventListener('input', () => {
  state.slice = parseFloat(dom.sliceSlider.value);
  updateSliceLabel();
  updatePredictionsAndRender();
});

// État par défaut (au chargement et à la réinitialisation) : sinus avec W-S(x)-W, modèle non entraîné
const DEFAULT_SETUP = { circuit: '1q_sin', speed: 'slow', threshold: '0.10' };

// Réinitialisation complète : circuit, fonction cible, hyperparamètres, vitesse, zoom et poids repartent de l'état par défaut
function resetToDefault() {
  state.isTraining = false;
  dom.inputSpeed.value = DEFAULT_SETUP.speed;
  syncSpeedSegments();
  dom.inputThreshold.value = DEFAULT_SETUP.threshold;
  chart.view = null;
  applyCircuitPreset(DEFAULT_SETUP.circuit);   // ré-applique le préréglage puis tire de nouveaux poids (non entraînés)
}

// Boutons − / + des champs numériques du volet Diagnostic (respectent step, min et max de l'input)
document.querySelectorAll('.stepper button').forEach(btn => {
  btn.addEventListener('click', () => {
    const input = btn.parentElement.querySelector('input');
    const step = parseFloat(input.step) || 1;
    const decimals = (input.step.split('.')[1] || '').length;
    const min = input.min !== '' ? parseFloat(input.min) : -Infinity;
    const max = input.max !== '' ? parseFloat(input.max) : Infinity;
    const next = Math.round((parseFloat(input.value) || 0) / step) * step + parseInt(btn.dataset.dir, 10) * step;
    input.value = Math.min(max, Math.max(min, next)).toFixed(decimals);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
});

// Vitesse d'animation : boutons segmentés synchronisés avec la liste cachée (dom.inputSpeed)
function syncSpeedSegments() {
  document.querySelectorAll('#speed-seg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.speed === dom.inputSpeed.value));
}
document.querySelectorAll('#speed-seg .seg-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    dom.inputSpeed.value = btn.dataset.speed;
    syncSpeedSegments();
  });
});

// Tiroir Diagnostics
dom.btnToggleDiagnostics.addEventListener('click', () => {
  dom.diagnosticsDrawer.classList.toggle('hidden');
});

// Tiroir Portes Personnalisées
// Onglets du panneau inférieur (portes / texte)
dom.panelTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    dom.panelTabs.forEach(t => {
      t.classList.toggle('active', t === tab);
      document.getElementById(`panel-${t.dataset.panel}`).classList.toggle('hidden', t !== tab);
    });
  });
});

function showGateFeedback(kind, message) {
  dom.customGateFeedback.className = `ide-out ${kind}`;
  dom.customGateFeedback.textContent = `${kind === 'ok' ? '✓' : '✗'} ${message}`;
}

// La définition `def` utilise-t-elle (directement ou via d'autres portes) la porte `target` ?
function definitionUses(def, target, seen = new Set()) {
  for (const tok of def.split('-')) {
    const g = tok.trim().replace(/\(.*$/, '').replace(/#.*$/, '');
    if (!g) continue;
    if (g === target) return true;
    if (state.composites[g] && !seen.has(g)) {
      seen.add(g);
      if (definitionUses(state.composites[g], target, seen)) return true;
    }
  }
  return false;
}

// Enregistre ou redéfinit une porte composée : « porte NOM = DÉFINITION » + Entrée
function saveCustomGate() {
  const name = dom.customGateName.value.trim().toUpperCase();
  const def = dom.customGateDef.value.trim();

  if (!name || !def) {
    showGateFeedback('err', "Indiquez un nom et une définition, ex : porte U = RZ(v)-RX(v)-RZ(v)");
    return;
  }

  try {
    if (!/^[A-Z][A-Z0-9_]*$/.test(name)) {
      throw new Error("Nom invalide : lettres, chiffres et _ uniquement, en commençant par une lettre.");
    }
    const isNative = name in BUILTIN_COMPOSITES;
    const isCustom = state.customGates.includes(name);
    if (state.engine.gates1Q[name] && !isNative && !isCustom) {
      throw new Error(`Le nom '${name}' est déjà utilisé par une porte de base.`);
    }
    const check = validateCircuitLiaisons(def);
    if (!check.isValid || def.includes('\n')) {
      throw new Error(check.isValid ? "La définition doit tenir sur une seule ligne." : check.error.replace(/^Fil \d+ : /, ''));
    }
    if (definitionUses(def, name)) {
      throw new Error(`La porte '${name}' ne peut pas s'utiliser elle-même (définition récursive).`);
    }

    state.engine.addComposite(name, def);
    state.composites[name] = def;
    if (!isNative && !isCustom) state.customGates.push(name);

    if (isNative) {   // redéfinition d'une porte native : pas de message (efface l'invite « Modifiez la définition… »)
      dom.customGateFeedback.textContent = '';
      dom.customGateFeedback.classList.add('hidden');
    } else {
      showGateFeedback('ok', `Porte '${name}' enregistrée, utilisable dans le circuit.`);
    }
    dom.customGateName.value = '';
    dom.customGateDef.value = '';
    dom.customGateName.focus();
    renderGatesCatalog();
    updateCircuit();
  } catch (err) {
    showGateFeedback('err', err.message);
  }
}

// Actions du catalogue : insérer, personnaliser, restaurer, supprimer
// Dictionnaire : cliquer le nom d'une porte l'insère dans le circuit
dom.gatesDict.addEventListener('click', (e) => {
  const btn = e.target.closest('.dict-name');
  if (btn) insertGate(btn.dataset.insert);
});

dom.gatesCatalog.addEventListener('click', (e) => {
  const main = e.target.closest('.gate-main');
  if (main) {
    insertGate(main.dataset.insert);
    return;
  }

  const btn = e.target.closest('.gate-act');
  if (!btn) return;
  const name = btn.closest('.gate-chip').dataset.name;

  if (btn.dataset.act === 'edit') {
    dom.customGateName.value = name;
    dom.customGateDef.value = state.composites[name];
    dom.customGateDef.focus();
    showGateFeedback('ok', `Modifiez la définition de '${name}' puis validez avec Entrée.`);
  } else if (btn.dataset.act === 'reset') {
    state.engine.addComposite(name, BUILTIN_COMPOSITES[name]);
    state.composites[name] = BUILTIN_COMPOSITES[name];
    showGateFeedback('ok', `Porte '${name}' restaurée : ${BUILTIN_COMPOSITES[name]}`);
    renderGatesCatalog();
    updateCircuit();
  } else if (btn.dataset.act === 'delete') {
    const user = Object.keys(state.composites).find(n => n !== name && definitionUses(state.composites[n], name));
    if (user) {
      showGateFeedback('err', `Impossible de supprimer '${name}' : utilisée par la porte '${user}'.`);
      return;
    }
    delete state.composites[name];
    state.customGates = state.customGates.filter(n => n !== name);
    state.engine.resetGates(state.composites);   // le C++ n'a pas de suppression unitaire : on redéclare les portes restantes
    showGateFeedback('ok', `Porte '${name}' supprimée.`);
    renderGatesCatalog();
    updateCircuit();
  }
});

// Clic sur un bloc du schéma : sélectionne la porte correspondante dans le code
dom.diagramBody.addEventListener('click', (e) => {
  const g = e.target.closest('[data-start]');
  if (!g) return;
  editorTouched = true;
  dom.circuitCode.focus();
  dom.circuitCode.setSelectionRange(+g.dataset.start, +g.dataset.end);
  updateCursorPos();
});

dom.gateForm.addEventListener('submit', (e) => {
  e.preventDefault();
  saveCustomGate();
});
dom.customGateName.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    dom.customGateDef.focus();
  }
});

// Sliders Gamma & Learning Rate
dom.tempSlider.addEventListener('input', (e) => {
  dom.lblGamma.textContent = parseFloat(e.target.value).toFixed(1);
  updatePredictionsAndRender();
});

dom.noiseSlider.addEventListener('input', (e) => {
  dom.lblLr.textContent = parseFloat(e.target.value).toFixed(2);
});

// Actions d'entraînement
dom.btnTrain.addEventListener('click', startTrainingLoop);
dom.btnStep.addEventListener('click', () => {
  if (!state.isTraining) {
    trainOneStep();
    updateTrainButton();
  }
});
dom.btnReset.addEventListener('click', resetToDefault);

// Sélecteur de fonction cible
dom.btnTarget.addEventListener('click', () => {
  setTargetPopover(dom.targetPopover.classList.contains('hidden'));
});
document.addEventListener('mousedown', (e) => {
  if (!dom.targetPopover.classList.contains('hidden') && !e.target.closest('.fn-picker')) setTargetPopover(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setTargetPopover(false);
});
dom.fnForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const expr = dom.fnExpr.value.trim();
  if (!expr) {
    showTargetError("Saisissez une formule, ex : sin(2*PI*x)");
    return;
  }
  try {
    applyTarget({
      label: `f(x) = ${expr.length > 22 ? expr.slice(0, 21) + '…' : expr}`,
      expr,
      xmin: parseFloat(dom.fnXmin.value),
      xmax: parseFloat(dom.fnXmax.value)
    });
    setActivePreset(null);
    markRecommendedCircuit(null);
    showTargetError('');
    setTargetPopover(false);
  } catch (err) {
    showTargetError(err.message);
  }
});

// Modal d'information
dom.navInfo.addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('enginePanel')?.classList.remove('visible');
  dom.infoPanel.classList.add('visible');
  dom.infoPanel.setAttribute('aria-hidden', 'false');
});

dom.infoClose.addEventListener('click', () => {
  dom.infoPanel.classList.remove('visible');
  dom.infoPanel.setAttribute('aria-hidden', 'true');
});

// Initialisation au chargement de la page : l'interface démarre quand le moteur C++ (WebAssembly) est prêt
window.addEventListener('DOMContentLoaded', async () => {
  dom.lblGamma.textContent = parseFloat(dom.tempSlider.value).toFixed(1);
  dom.lblLr.textContent = parseFloat(dom.noiseSlider.value).toFixed(2);

  try {
    state.engine = await QmlEngine.load();
    state.engine.resetGates(state.composites);
  } catch (err) {
    console.error(err);
    dom.btnTrain.disabled = true;
    dom.btnStep.disabled = true;
    dom.liaisonStatusBadge.className = 'liaison-badge invalid';
    dom.liaisonStatusBadge.innerHTML = '<span class="badge-icon">⚠</span><span class="badge-text">Moteur indisponible</span>';
    dom.circuitErrorAlert.classList.remove('hidden');
    dom.circuitErrorText.textContent = "Le moteur C++ (WebAssembly) n'a pas pu être chargé. Ouvrez la page depuis un serveur web (GitHub Pages, ou python3 -m http.server) et non depuis un fichier local.";
    return;
  }

  initChartInteractions();
  buildTargetPresets();
  renderGatesCatalog();
  resetToDefault();
});
