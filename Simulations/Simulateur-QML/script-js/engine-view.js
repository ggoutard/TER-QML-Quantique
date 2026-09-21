// Page « Voir le moteur » : diagramme des modules C++ et lecteur de code.
// Les données viennent de engine-sources.js, généré par tools/embed_sources.py (make web-sources).
(function () {
  'use strict';

  // --- Descriptions rédigées à la main (les commentaires du code sont en anglais) ---
  const MODULE_INFO = {
    quantum_types: {
      category: 'base',
      role: "Types de base : état d'un qubit, matrices de portes 2×2 / 4×4 / 8×8 et produits de Kronecker."
    },
    quantum_doors: {
      category: 'gates',
      role: 'Portes à un qubit : Pauli X / Y / Z, Hadamard, S, T et rotations RX / RY / RZ.'
    },
    quantum_entangling_gate: {
      category: 'gates',
      role: 'Portes à deux ou trois qubits : CNOT, CZ, SWAP, ISWAP, CCNOT, CSWAP, GHZ.'
    },
    quantum_encoding: {
      category: 'gates',
      role: "Briques d'encodage des données : G (encodage de x), rotations R / W et empilement de couches U."
    },
    quantum_circuit: {
      category: 'circuit',
      role: 'Circuits écrits en texte : analyse, registre de portes (dont les portes composées), simulation et dessin ASCII.'
    },
    optimizer: {
      category: 'learning',
      role: 'Optimiseur Adam, avec un gradient calculé par différences finies.'
    },
    quantum_model: {
      category: 'learning',
      role: 'Modèle variationnel : la sortie est la somme des ⟨Z⟩ des fils ; pertes, précision, entraînement par mini-lots.'
    },
    functions: {
      category: 'tools',
      role: 'Fonctions cibles de référence pour tester le modèle : sinus, sommes de Fourier, polynôme.'
    },
    wasm_api: {
      category: 'interface',
      role: 'Interface C (extern "C") pour WebAssembly : créer un modèle, l\'entraîner, prédire, dessiner un circuit.'
    }
  };

  const CATEGORIES = {
    base:      { label: 'Fondations',       color: '#00d8ff' },
    gates:     { label: 'Portes',           color: '#f59e0b' },
    tools:     { label: 'Outils',           color: '#94a3b8' },
    circuit:   { label: 'Circuit',          color: '#ff00ff' },
    learning:  { label: 'Apprentissage',    color: '#34d399' },
    interface: { label: 'Interface WebAssembly', color: '#a78bfa' }
  };

  // Modules du dépôt non présentés dans cette page
  const HIDDEN_MODULES = new Set(['quantum_utils']);

  const OUTLINE_ICONS = { class: 'C', struct: 'S', 'enum class': 'E', function: 'ƒ' };

  // --- Éléments ---
  const panel = document.getElementById('enginePanel');
  const navLink = document.getElementById('nav-engine');
  if (!panel || !navLink) return;

  const el = {
    close: document.getElementById('engineClose'),
    diagram: document.getElementById('engine-diagram'),
    legend: document.getElementById('engine-legend'),
    detail: document.getElementById('engine-detail'),
    tabs: document.getElementById('engine-tabs'),
    path: document.getElementById('engine-path'),
    code: document.getElementById('engine-code'),
    body: document.getElementById('engine-body')
  };

  let modules = [];
  let selected = null;       // module affiché
  let currentFile = null;    // fichier affiché dans le lecteur
  let built = false;
  const highlightCache = new Map();

  // ====================================================================
  // Données : regroupement des fichiers en modules (en-tête + source) et dépendances
  // ====================================================================

  function buildModules() {
    const byStem = new Map();
    for (const file of ENGINE_SOURCES.files.filter(f => !HIDDEN_MODULES.has(f.stem))) {
      if (!byStem.has(file.stem)) byStem.set(file.stem, { stem: file.stem, files: [], deps: new Set() });
      byStem.get(file.stem).files.push(file);
    }
    for (const mod of byStem.values()) {
      mod.files.sort((a, b) => (a.kind === 'header' ? -1 : 1) - (b.kind === 'header' ? -1 : 1));
      for (const file of mod.files) {
        for (const dep of file.includes) if (dep !== mod.stem && byStem.has(dep)) mod.deps.add(dep);
      }
      mod.info = MODULE_INFO[mod.stem] || { category: 'tools', role: '' };
    }
    const list = [...byStem.values()];

    // Réduction transitive : on ne garde pas A → C si A → B → … → C existe déjà
    const reaches = (from, target, seen = new Set()) => {
      for (const next of byStem.get(from).deps) {
        if (next === target) return true;
        if (!seen.has(next)) { seen.add(next); if (reaches(next, target, seen)) return true; }
      }
      return false;
    };
    for (const mod of list) {
      mod.directDeps = [...mod.deps].filter(dep => ![...mod.deps].some(other => other !== dep && reaches(other, dep)));
      mod.usedBy = [];
    }
    for (const mod of list) for (const dep of mod.deps) byStem.get(dep).usedBy.push(mod.stem);

    // Couche = 1 + plus grande couche des dépendances
    const layerOf = new Map();
    const layer = (stem) => {
      if (!layerOf.has(stem)) {
        const deps = [...byStem.get(stem).deps];
        layerOf.set(stem, deps.length ? 1 + Math.max(...deps.map(layer)) : 0);
      }
      return layerOf.get(stem);
    };
    list.forEach(mod => { mod.layer = layer(mod.stem); });
    return list;
  }

  // ====================================================================
  // Diagramme (SVG)
  // ====================================================================

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const BOX = { w: 172, h: 40, gapX: 16, pitchY: 80, pad: 16, width: 700, lane: 20, laneGap: 9, corner: 6 };
  const CHANNEL = BOX.pitchY - BOX.h;   // hauteur libre entre deux rangées de boîtes

  function svg(tag, attrs = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // --- Mise en page : rangées par couche, ordre des boîtes choisi pour minimiser les croisements ---

  function segmentsCross(a, b) {
    const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
    return side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0;
  }

  function permutations(list) {
    if (list.length <= 1) return [list];
    return list.flatMap((item, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map(rest => [item, ...rest]));
  }

  function placeRows(rows) {
    rows.forEach((row, index) => {
      const total = row.length * BOX.w + (row.length - 1) * BOX.gapX;
      row.forEach((mod, i) => {
        mod.x = (BOX.width - total) / 2 + i * (BOX.w + BOX.gapX);
        mod.y = BOX.pad + index * BOX.pitchY;
        mod.cx = mod.x + BOX.w / 2;
        mod.cy = mod.y + BOX.h / 2;
      });
    });
  }

  function countCrossings(rows) {
    placeRows(rows);
    const edges = modules.flatMap(m => m.directDeps.map(d => ({ from: m, to: modules.find(x => x.stem === d) })));
    let crossings = 0;
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const a = edges[i], b = edges[j];
        if (a.from === b.from || a.to === b.to || a.from === b.to || a.to === b.from) continue;
        if (segmentsCross([[a.from.cx, a.from.cy], [a.to.cx, a.to.cy]], [[b.from.cx, b.from.cy], [b.to.cx, b.to.cy]])) crossings++;
      }
    }
    return crossings;
  }

  function layoutRows() {
    const rows = [];
    modules.forEach(mod => { (rows[mod.layer] = rows[mod.layer] || []).push(mod); });
    rows.forEach(row => row.sort((a, b) => a.stem.localeCompare(b.stem)));

    // Essai de toutes les combinaisons d'ordres (les rangées sont petites) ; on garde celle qui croise le moins
    const options = rows.map(row => permutations(row));
    const combinations = options.reduce((n, o) => n * o.length, 1);
    if (combinations <= 20000) {
      let best = null, bestScore = Infinity;
      const visit = (index, chosen) => {
        if (index === options.length) {
          const score = countCrossings(chosen);
          if (score < bestScore) { bestScore = score; best = chosen.slice(); }
          return;
        }
        for (const order of options[index]) { chosen[index] = order; visit(index + 1, chosen); }
      };
      visit(0, []);
      best.forEach((row, i) => { rows[i] = row; });
    }
    placeRows(rows);
    return rows.length;
  }

  // --- Routage : lignes à angles droits, points d'attache répartis, pistes séparées dans chaque couloir ---

  function roundedPath(points) {
    const r = BOX.corner;
    let d = `M${points[0][0]},${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i++) {
      const [px, py] = points[i - 1], [x, y] = points[i], [nx, ny] = points[i + 1];
      const before = Math.min(r, Math.hypot(x - px, y - py) / 2), after = Math.min(r, Math.hypot(nx - x, ny - y) / 2);
      const ux = Math.sign(x - px), uy = Math.sign(y - py), vx = Math.sign(nx - x), vy = Math.sign(ny - y);
      d += ` L${x - ux * before},${y - uy * before} Q${x},${y} ${x + vx * after},${y + vy * after}`;
    }
    const last = points[points.length - 1];
    return d + ` L${last[0]},${last[1]}`;
  }

  function routeEdges() {
    const edges = modules.flatMap(mod => mod.directDeps.map(depStem => {
      const target = modules.find(m => m.stem === depStem);
      return { source: mod, target, long: mod.layer - target.layer > 1, laneX: 0, xs: 0, xt: 0 };
    }));

    // Les arêtes qui traversent plusieurs couches passent dans une allée à gauche ou à droite des boîtes
    const lanesUsed = { left: 0, right: 0 };
    for (const edge of edges.filter(e => e.long)) {
      const side = edge.target.cx < BOX.width / 2 ? 'left' : 'right';
      const offset = BOX.lane + lanesUsed[side]++ * BOX.laneGap;
      edge.laneX = side === 'left' ? offset : BOX.width - offset;
    }

    // Points d'attache : en haut de la boîte pour ce qu'elle utilise, en bas pour ce qui l'utilise
    for (const mod of modules) {
      const spread = (list, xKey, portKey) => {
        list.sort((a, b) => xKey(a) - xKey(b)).forEach((edge, i) => { edge[portKey] = mod.x + BOX.w * (i + 1) / (list.length + 1); });
      };
      spread(edges.filter(e => e.source === mod), e => (e.long ? e.laneX : e.target.cx), 'xs');
      spread(edges.filter(e => e.target === mod), e => (e.long ? e.laneX : e.source.cx), 'xt');
    }

    // Segments horizontaux par couloir (couloir c = entre la rangée c et la rangée c + 1) : une piste par segment qui se chevauche
    const channels = new Map();
    const addSegment = (channel, edge, part, a, b) => {
      if (!channels.has(channel)) channels.set(channel, []);
      channels.get(channel).push({ edge, part, x0: Math.min(a, b), x1: Math.max(a, b) });
    };
    for (const edge of edges) {
      if (edge.long) {
        addSegment(edge.source.layer - 1, edge, 'src', edge.xs, edge.laneX);
        addSegment(edge.target.layer, edge, 'dst', edge.laneX, edge.xt);
      } else {
        addSegment(edge.target.layer, edge, 'src', edge.xs, edge.xt);
      }
    }
    for (const [channel, segments] of channels) {
      segments.sort((a, b) => a.x0 - b.x0 || a.x1 - b.x1);
      const trackEnds = [];
      for (const seg of segments) {
        let track = trackEnds.findIndex(end => end < seg.x0 - 3);
        if (track === -1) track = trackEnds.length;
        trackEnds[track] = seg.x1;
        seg.track = track;
      }
      const top = BOX.pad + channel * BOX.pitchY + BOX.h;
      for (const seg of segments) {
        seg.edge['y' + seg.part] = top + CHANNEL * (seg.track + 1) / (trackEnds.length + 1);
      }
    }

    return edges.map(edge => {
      const bottom = edge.target.y + BOX.h;
      const points = edge.long
        ? [[edge.xs, edge.source.y], [edge.xs, edge.ysrc], [edge.laneX, edge.ysrc], [edge.laneX, edge.ydst], [edge.xt, edge.ydst], [edge.xt, bottom]]
        : (Math.abs(edge.xs - edge.xt) < 0.5
          ? [[edge.xs, edge.source.y], [edge.xt, bottom]]
          : [[edge.xs, edge.source.y], [edge.xs, edge.ysrc], [edge.xt, edge.ysrc], [edge.xt, bottom]]);
      return { source: edge.source, target: edge.target, d: roundedPath(points) };
    });
  }

  function renderDiagram() {
    const rowCount = layoutRows();
    const height = BOX.pad * 2 + (rowCount - 1) * BOX.pitchY + BOX.h;
    const root = svg('svg', { viewBox: `0 0 ${BOX.width} ${height}`, role: 'img', 'aria-label': 'Dépendances entre les modules C++' });

    const defs = svg('defs');
    for (const [id, color] of [['arrow', '#5b6b85'], ['arrow-dep', '#00d8ff'], ['arrow-use', '#ff00ff']]) {
      const marker = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' });
      marker.appendChild(svg('path', { d: 'M0,1 L10,5 L0,9 z', fill: color }));
      defs.appendChild(marker);
    }
    root.appendChild(defs);

    // Flèches : du module vers ce qu'il utilise (elles pointent vers les fondations)
    const edgeLayer = svg('g', { class: 'edges' });
    for (const edge of routeEdges()) {
      edgeLayer.appendChild(svg('path', {
        class: 'edge', 'data-from': edge.source.stem, 'data-to': edge.target.stem, d: edge.d, 'marker-end': 'url(#arrow)'
      }));
    }
    root.appendChild(edgeLayer);

    for (const mod of modules) {
      const color = CATEGORIES[mod.info.category].color;
      const group = svg('g', { class: 'mod', 'data-stem': mod.stem, tabindex: 0, role: 'button', 'aria-label': `Module ${mod.stem}`, style: `--c: ${color}` });
      group.appendChild(svg('title', {}, `${mod.stem} — ${mod.info.role}`));
      group.appendChild(svg('rect', { x: mod.x, y: mod.y, width: BOX.w, height: BOX.h, rx: 9 }));
      group.appendChild(svg('text', { class: 'mod-name', x: mod.cx, y: mod.cy + 4, 'text-anchor': 'middle' }, mod.stem));
      group.addEventListener('click', () => selectModule(mod.stem));
      group.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectModule(mod.stem); } });
      root.appendChild(group);
    }

    el.diagram.replaceChildren(root);
    el.legend.replaceChildren(...Object.values(CATEGORIES).filter(cat => modules.some(m => CATEGORIES[m.info.category] === cat)).map(cat => {
      const item = document.createElement('span');
      item.className = 'legend-chip';
      item.innerHTML = `<i style="background:${cat.color}"></i>${cat.label}`;
      return item;
    }));
  }

  function markDiagram() {
    for (const group of el.diagram.querySelectorAll('.mod')) {
      const stem = group.dataset.stem;
      group.classList.toggle('selected', stem === selected.stem);
      group.classList.toggle('dep', selected.deps.has(stem));
      group.classList.toggle('user', selected.usedBy.includes(stem));
    }
    for (const edge of el.diagram.querySelectorAll('.edge')) {
      const isDep = edge.dataset.from === selected.stem;
      const isUse = edge.dataset.to === selected.stem;
      edge.classList.toggle('dep', isDep);
      edge.classList.toggle('use', isUse);
      edge.setAttribute('marker-end', isDep ? 'url(#arrow-dep)' : isUse ? 'url(#arrow-use)' : 'url(#arrow)');
    }
  }

  // ====================================================================
  // Détail d'un module
  // ====================================================================

  function stemChips(stems) {
    return stems.length
      ? stems.map(s => `<button type="button" class="chip-link" data-stem="${s}">${s}</button>`).join('')
      : '<span class="muted">aucun</span>';
  }

  function renderDetail() {
    const mod = selected;
    const cat = CATEGORIES[mod.info.category];
    const outline = mod.files.map(file => {
      const items = file.outline.map(o => {
        const label = o.kind === 'function' ? (o.signature || o.name) : `${o.kind} ${o.name}`;
        return `<li><button type="button" class="outline-item" data-file="${file.path}" data-line="${o.line}" title="${escapeHtml(label)}">`
             + `<span class="oi oi-${o.kind.replace(' ', '-')}">${OUTLINE_ICONS[o.kind] || '·'}</span>`
             + `<span class="oi-name">${escapeHtml(o.kind === 'function' ? o.name : o.name)}</span>`
             + `<span class="oi-line">${o.line}</span></button></li>`;
      }).join('');
      return `<div class="outline-group"><div class="outline-title">${file.name} <span class="muted">· ${file.outline.length} éléments</span></div><ul>${items}</ul></div>`;
    }).join('');

    el.detail.innerHTML =
      `<div class="detail-head"><span class="cat-pill" style="--c:${cat.color}">${cat.label}</span><h3>${mod.stem}</h3></div>`
      + `<p class="detail-role">${mod.info.role}</p>`
      + `<dl class="detail-links">`
      + `<dt>Utilise</dt><dd>${stemChips([...mod.deps])}</dd>`
      + `<dt>Utilisé par</dt><dd>${stemChips(mod.usedBy)}</dd>`
      + `</dl>`
      + `<div class="detail-outline">${outline}</div>`;
  }

  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ====================================================================
  // Lecteur de code (coloration syntaxique C++ simplifiée)
  // ====================================================================

  const KEYWORDS = new Set(('alignas auto break case catch class const constexpr continue default delete do else enum explicit extern false for '
    + 'friend if inline namespace new noexcept nullptr operator override private protected public return static struct switch template this throw '
    + 'true try typedef typename union using virtual while').split(' '));
  const TYPES = new Set('bool char double float int long short signed size_t unsigned void wchar_t'.split(' '));
  const TOKEN_RE = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(^[ \t]*#[^\n]*)|\b(0x[0-9a-fA-F]+|\d+\.?\d*(?:[eE][+-]?\d+)?[fFuUlL]*)\b|\b([A-Za-z_]\w*)\b/gm;

  function highlightLines(code) {
    const lines = [];
    let current = '';
    const emit = (text, cls) => {
      const parts = text.split('\n');
      parts.forEach((part, index) => {
        if (index > 0) { lines.push(current); current = ''; }
        if (part) current += cls ? `<span class="${cls}">${escapeHtml(part)}</span>` : escapeHtml(part);
      });
    };

    let last = 0;
    for (const match of code.matchAll(TOKEN_RE)) {
      emit(code.slice(last, match.index));
      const text = match[0];
      if (match[1] !== undefined) emit(text, 'tk-comment');
      else if (match[2] !== undefined) emit(text, 'tk-string');
      else if (match[3] !== undefined) emit(text, 'tk-preproc');
      else if (match[4] !== undefined) emit(text, 'tk-number');
      else if (KEYWORDS.has(text)) emit(text, 'tk-keyword');
      else if (TYPES.has(text)) emit(text, 'tk-type');
      else if (code[match.index + text.length] === '(') emit(text, 'tk-fn');
      else if (/^[A-Z][a-z]/.test(text)) emit(text, 'tk-type');
      else emit(text);
      last = match.index + text.length;
    }
    emit(code.slice(last));
    if (current) lines.push(current);
    return lines;
  }

  function codeHtml(file) {
    if (!highlightCache.has(file.path)) {
      highlightCache.set(file.path, highlightLines(file.code)
        .map((html, index) => `<div class="cl" id="cl-${index + 1}"><span class="ln">${index + 1}</span><span class="lc">${html || ' '}</span></div>`)
        .join(''));
    }
    return highlightCache.get(file.path);
  }

  function showFile(file, line) {
    currentFile = file;
    el.tabs.querySelectorAll('.file-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.file === file.path));
    el.path.textContent = file.path;
    el.code.innerHTML = codeHtml(file);
    el.code.scrollTop = 0;
    el.code.scrollLeft = 0;
    if (line) goToLine(line);
  }

  function goToLine(line) {
    const row = el.code.querySelector(`#cl-${line}`);
    if (!row) return;
    el.code.scrollTop = Math.max(0, row.offsetTop - el.code.clientHeight / 3);
    row.classList.remove('flash');
    void row.offsetWidth;   // relance l'animation
    row.classList.add('flash');
  }

  function renderTabs() {
    el.tabs.replaceChildren(...selected.files.map(file => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'file-tab';
      tab.dataset.file = file.path;
      tab.innerHTML = `${escapeHtml(file.name)} <span class="muted">${file.lines} l.</span>`;
      tab.addEventListener('click', () => showFile(file));
      return tab;
    }));
  }

  // ====================================================================
  // Sélection d'un module
  // ====================================================================

  function selectModule(stem, { file = null, line = null } = {}) {
    selected = modules.find(m => m.stem === stem);
    if (!selected) return;
    markDiagram();
    renderDetail();
    renderTabs();
    const target = (file && selected.files.find(f => f.path === file)) || selected.files[0];
    showFile(target, line);
  }

  // ====================================================================
  // Ouverture / fermeture
  // ====================================================================

  function build() {
    if (built) return;
    if (typeof ENGINE_SOURCES === 'undefined') {
      el.body.innerHTML = '<p class="engine-missing">Le code du moteur n\'est pas chargé : générez <code>web/engine-sources.js</code> avec <code>make web-sources</code>.</p>';
      built = true;
      return;
    }
    modules = buildModules();
    renderDiagram();
    selectModule('quantum_circuit');
    built = true;
  }

  function open() {
    build();
    document.getElementById('infoPanel')?.classList.remove('visible');
    panel.classList.add('visible');
    panel.setAttribute('aria-hidden', 'false');
    el.close.focus({ preventScroll: true });
  }

  function close() {
    panel.classList.remove('visible');
    panel.setAttribute('aria-hidden', 'true');
  }

  navLink.addEventListener('click', (e) => { e.preventDefault(); open(); });
  el.close.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('visible')) close(); });

  // Chips « Utilise / Utilisé par » et plan du fichier
  el.detail.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip-link');
    if (chip) { selectModule(chip.dataset.stem); return; }
    const item = e.target.closest('.outline-item');
    if (item) {
      const file = selected.files.find(f => f.path === item.dataset.file);
      if (file !== currentFile) showFile(file, +item.dataset.line);
      else goToLine(+item.dataset.line);
    }
  });
})();
