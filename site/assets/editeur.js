// Éditeur Python plein écran : zone de code colorée, séparateur redimensionnable, édition avancée
// (Tab/Maj+Tab multi-lignes, Ctrl+/, auto-paires, ligne active, ligne d'erreur), console, ouvrir/télécharger/copier .py.
(() => {
  "use strict";
  const PY = window.TERPython, colorer = window.TERColorer;
  const $ = (s) => document.querySelector(s);
  const zone = $("#ed-code"), calque = $("#ed-calque code"), nums = $("#ed-num"), console_ = $("#ed-console"), etat = $("#ed-etat");
  const btnRun = $("#ed-run"), btnRun2 = $("#ed-run-bas"), choix = $("#ed-exemples");
  const corps = $("#ed-corps"), sep = $("#ed-sep"), nomEl = $("#ed-nom"), posEl = $("#ed-pos");
  const bandeActive = $("#ed-ligne-active"), bandeErr = $("#ed-ligne-err");
  const inputFichier = $("#ed-fichier"), btnOuvrir = $("#ed-ouvrir"), btnDl = $("#ed-telecharger"), btnCopier = $("#ed-copier");
  const CLE = "terqml-editeur-2", CLE_SPLIT = "terqml-editeur-split";
  let nomFichier = "main.py";
  let ligneActive = 1, ligneErreur = null, nbLignes = 0;

  const EXEMPLES = {
    circuit: { nom: "Circuit à deux qubits (bibliothèque du cours)", code: `import numpy as np
from source.quantum_doors import quantum_door
from source.quantum_entangling_gate import quantum_entangling_gate

q0 = np.array([1, 0])                          # |0⟩
q1 = np.array([1, 0])                          # |0⟩

q0 = quantum_door.RY(q0, np.pi / 3)            # porte Ry sur le qubit 0
etat = quantum_entangling_gate.CNOT(q0, q1)    # CNOT : q0 contrôle q1

print(np.abs(etat) ** 2)                       # probabilités de mesure
` },
    fourier: { nom: "Série de Fourier d'un circuit (Matplotlib)", code: `import numpy as np
import matplotlib.pyplot as plt

# Un qubit : W0, puis L fois [encodage RX(x), W], et mesure de Z.
def RX(t): return np.array([[np.cos(t/2), -1j*np.sin(t/2)], [-1j*np.sin(t/2), np.cos(t/2)]])
def W(a, b, c):
    RZ = lambda t: np.diag([np.exp(-1j*t/2), np.exp(1j*t/2)])
    RY = np.array([[np.cos(b/2), -np.sin(b/2)], [np.sin(b/2), np.cos(b/2)]])
    return RZ(a) @ RY @ RZ(c)

rng = np.random.default_rng(3)
x = np.linspace(0, 2*np.pi, 256, endpoint=False)
for L in (1, 2, 3):
    Ws = [W(*rng.uniform(0, 2*np.pi, 3)) for _ in range(L + 1)]
    f = []
    for xi in x:
        psi = Ws[0] @ np.array([1, 0])
        for l in range(1, L + 1):
            psi = Ws[l] @ RX(xi) @ psi
        f.append(abs(psi[0])**2 - abs(psi[1])**2)
    spectre = np.abs(np.fft.rfft(f)) / len(x)
    print(f"L = {L} : plus haute fréquence présente =", np.max(np.nonzero(spectre > 1e-9)))
    plt.plot(x, f, label=f"L = {L}")

plt.xlabel("x"); plt.ylabel("⟨Z⟩"); plt.legend(); plt.title("Sortie du circuit selon le nombre de couches")
plt.show()
` },
    bibliotheque: { nom: "Bibliothèque du cours : portes et circuit", code: `import numpy as np
from source.quantum_doors import quantum_door
from source.quantum_circuit import quantum_circuit

# Une porte de la bibliothèque appliquée à |0⟩
qubit = np.array([1, 0])
print("H|0⟩ =", quantum_door.Hadamard(qubit))

# Le circuit à 4 qubits du chapitre 7, avec la syntaxe du simulateur du cours
quantum_circuit.clear_gates()
code = """
H-I-Z-I-I-X-H
X-H-X-I-I-I-H
I-X-H-Y-H-I-H
H-I-I-X-X-H-Z
"""
qc = quantum_circuit(code)
qc.draw(general=True)
qc.apply_circuit()
` },
    ansatz: { nom: "Circuit paramétré à 4 qubits (ansatz W–S–W)", code: `import numpy as np
from source.quantum_circuit import quantum_circuit

# Portes composées du cours (ansatz variationnel à 4 qubits)
quantum_circuit.clear_gates()
quantum_circuit.add_door("G", "RX(v)")
quantum_circuit.add_door("S", "G(v)")
quantum_circuit.add_door("W", "RZ(v)-RY(v)-RZ(v)")

code = """
W(v,v,v)-S(v)-W(v,v,v)-CNOT#1-I-I
W(v,v,v)-S(v)-W(v,v,v)-CNOT#2-CNOT#1-I
W(v,v,v)-S(v)-W(v,v,v)-I-CNOT#2-CNOT#1
W(v,v,v)-S(v)-W(v,v,v)-I-I-CNOT#2
"""
qc = quantum_circuit(code)
qc.replace_values(list(np.round(np.random.default_rng(1).uniform(-np.pi, np.pi, len(qc.values)), 2)))
qc.draw(general=True)

etats = qc.apply_circuit()
for k, q in enumerate(etats):
    print(f"qubit {k} : P(|0⟩) = {abs(q[0]) ** 2:.3f}  |  P(|1⟩) = {abs(q[1]) ** 2:.3f}")
` }
  };

  // ——— Helpers d'édition (conserve Ctrl+Z natif) ———
  function remplacerPlage(debut, fin, texte, selDeb = debut + texte.length, selFin = selDeb) {
    zone.focus();
    zone.setSelectionRange(debut, fin);
    const ok = document.execCommand && document.execCommand("insertText", false, texte);
    if (!ok) zone.setRangeText(texte, debut, fin, "end");
    zone.setSelectionRange(selDeb, selFin);
    peindre();
  }

  function metriques() {
    const st = getComputedStyle(zone);
    return { lh: parseFloat(st.lineHeight) || 22.4, pt: parseFloat(st.paddingTop) || 16 };
  }

  function placerBandes() {
    const { lh, pt } = metriques();
    if (bandeActive) {
      bandeActive.style.top = (pt + (ligneActive - 1) * lh - zone.scrollTop) + "px";
      bandeActive.style.height = lh + "px";
    }
    if (bandeErr) {
      if (ligneErreur && ligneErreur >= 1 && ligneErreur <= nbLignes) {
        bandeErr.hidden = false;
        bandeErr.style.top = (pt + (ligneErreur - 1) * lh - zone.scrollTop) + "px";
        bandeErr.style.height = lh + "px";
      } else {
        bandeErr.hidden = true;
      }
    }
  }

  function majGouttiereClasses() {
    const enfants = nums.children;
    for (let i = 0; i < enfants.length; i++) {
      enfants[i].classList.toggle("actif", i + 1 === ligneActive);
      enfants[i].classList.toggle("err", i + 1 === ligneErreur);
    }
  }

  function majCurseur() {
    const pos = zone.selectionStart || 0;
    const avant = zone.value.slice(0, pos);
    const lignes = avant.split("\n");
    ligneActive = lignes.length;
    const col = lignes[lignes.length - 1].length + 1;
    if (posEl) posEl.textContent = `Ln ${ligneActive}, Col ${col}`;
    majGouttiereClasses();
    placerBandes();
  }

  function definirErreurLigne(n) {
    ligneErreur = (Number.isInteger(n) && n >= 1) ? n : null;
    majGouttiereClasses();
    placerBandes();
  }

  function allerLigne(n) {
    const lignes = zone.value.split("\n");
    const k = Math.max(1, Math.min(n, lignes.length));
    let off = 0;
    for (let i = 0; i < k - 1; i++) off += lignes[i].length + 1;
    document.body.classList.remove("ed--sortie");
    zone.focus();
    zone.setSelectionRange(off, off + lignes[k - 1].length);
    const { lh } = metriques();
    zone.scrollTop = Math.max(0, (k - 4) * lh);
    suivre();
    majCurseur();
  }

  // ——— Zone de code ———
  const lire = () => zone.value;
  function peindre() {
    calque.innerHTML = colorer(zone.value) + "\n";
    const n = zone.value.split("\n").length;
    if (n !== nbLignes) {
      nbLignes = n;
      const frag = document.createDocumentFragment();
      for (let k = 1; k <= n; k++) {
        const sp = document.createElement("span");
        sp.textContent = String(k);
        frag.append(sp);
      }
      nums.textContent = "";
      nums.append(frag);
    }
    majCurseur();
    try { localStorage.setItem(CLE, zone.value); } catch (e) { /* rien */ }
  }
  function suivre() {
    calque.parentElement.scrollTop = zone.scrollTop;
    calque.parentElement.scrollLeft = zone.scrollLeft;
    nums.scrollTop = zone.scrollTop;
    placerBandes();
  }
  zone.addEventListener("input", () => { if (ligneErreur) definirErreurLigne(null); peindre(); });
  zone.addEventListener("scroll", suivre);
  zone.addEventListener("click", majCurseur);
  zone.addEventListener("keyup", majCurseur);
  zone.addEventListener("focus", majCurseur);
  window.addEventListener("resize", placerBandes);

  // ——— Séparateur redimensionnable ———
  function appliquerSplit(pct) {
    const v = Math.max(25, Math.min(78, pct));
    corps?.style.setProperty("--ed-split", v.toFixed(1) + "%");
    try { localStorage.setItem(CLE_SPLIT, String(v.toFixed(1))); } catch (e) { /* rien */ }
  }
  try {
    const sauve = parseFloat(localStorage.getItem(CLE_SPLIT));
    if (Number.isFinite(sauve) && sauve >= 25 && sauve <= 78) corps?.style.setProperty("--ed-split", sauve + "%");
  } catch (e) { /* rien */ }
  if (sep && corps) {
    let glisse = false;
    sep.addEventListener("pointerdown", (e) => {
      glisse = true;
      sep.setPointerCapture(e.pointerId);
      document.body.classList.add("ed--resize");
    });
    sep.addEventListener("pointermove", (e) => {
      if (!glisse) return;
      const r = corps.getBoundingClientRect();
      appliquerSplit(((e.clientX - r.left) / r.width) * 100);
    });
    const finGlisse = () => { if (!glisse) return; glisse = false; document.body.classList.remove("ed--resize"); };
    sep.addEventListener("pointerup", finGlisse);
    sep.addEventListener("pointercancel", finGlisse);
    sep.addEventListener("dblclick", () => appliquerSplit(55));
    sep.addEventListener("keydown", (e) => {
      const cur = parseFloat(getComputedStyle(corps).getPropertyValue("--ed-split")) || 55;
      if (e.key === "ArrowLeft") { e.preventDefault(); appliquerSplit(cur - 4); }
      else if (e.key === "ArrowRight") { e.preventDefault(); appliquerSplit(cur + 4); }
    });
  }

  // ——— Suggestions (introspection Python) ———
  const sugg = document.createElement("div");
  sugg.className = "sugg"; sugg.hidden = true;
  sugg.innerHTML = '<ul class="sugg__liste" role="listbox" aria-label="Suggestions"></ul><div class="sugg__doc" hidden></div>';
  zone.parentElement.append(sugg);
  const liste = sugg.querySelector("ul"), doc = sugg.querySelector(".sugg__doc");
  const mesure = document.createElement("span"); mesure.textContent = "MMMMMMMMMM"; mesure.setAttribute("aria-hidden", "true");
  mesure.style.cssText = "position:absolute;visibility:hidden;white-space:pre;left:0;top:0"; calque.parentElement.append(mesure);
  const ICONES = { fonction: ["ƒ", "f"], classe: ["C", "c"], module: ["M", "m"], "mot-clé": ["k", ""] };
  let items = [], choisi = 0, debutSugg = 0, numero = 0, minuterie = null;
  const ouverte = () => !sugg.hidden;
  function fermer() { sugg.hidden = true; items = []; zone.removeAttribute("aria-activedescendant"); }
  function placer() {
    const lignes = zone.value.slice(0, zone.selectionStart).split("\n"), st = getComputedStyle(zone);
    const lh = parseFloat(st.lineHeight), cw = mesure.getBoundingClientRect().width / 10;
    const x = parseFloat(st.paddingLeft) + (lignes[lignes.length - 1].length - (zone.selectionStart - debutSugg)) * cw - zone.scrollLeft;
    const y = parseFloat(st.paddingTop) + lignes.length * lh - zone.scrollTop + 4;
    const gauche = Math.max(4, Math.min(x, zone.clientWidth - 240));
    sugg.style.left = gauche + "px"; sugg.style.top = y + "px";
    sugg.classList.toggle("colonne", gauche + 240 + 350 > zone.clientWidth);
  }
  function montrerDoc() {
    const it = items[choisi];
    [...liste.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === choisi)));
    liste.children[choisi]?.scrollIntoView({ block: "nearest" });
    if (!it || (!it.doc && it.signature === it.nom)) { doc.hidden = true; return; }
    doc.hidden = false;
    doc.innerHTML = "";
    const c = document.createElement("code"); c.textContent = it.signature; doc.append(c);
    if (it.doc) { const p = document.createElement("p"); p.textContent = it.doc; doc.append(p); }
  }
  function afficher(r) {
    items = r.liste; debutSugg = r.debut; choisi = 0;
    if (!items.length) return fermer();
    liste.innerHTML = "";
    items.forEach((it, k) => {
      const li = document.createElement("li"), [ic, cl] = ICONES[it.genre] || ["v", ""];
      li.id = "sugg-" + k; li.setAttribute("role", "option");
      li.innerHTML = `<i class="${cl}"></i><b></b><span></span>`;
      li.querySelector("i").textContent = ic; li.querySelector("b").textContent = it.nom; li.querySelector("span").textContent = it.genre;
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); choisi = k; accepter(); });
      liste.append(li);
    });
    sugg.hidden = false; placer(); montrerDoc();
  }
  function accepter() {
    const it = items[choisi]; if (!it) return fermer();
    remplacerPlage(debutSugg, zone.selectionStart, it.nom);
    fermer();
  }
  async function demander() {
    const n = ++numero, pos = zone.selectionStart;
    const r = await PY.completer(zone.value, pos);
    if (n === numero && zone.selectionStart === pos) afficher(r);
  }
  zone.addEventListener("input", (e) => {
    clearTimeout(minuterie);
    const avant = zone.value.slice(0, zone.selectionStart), ligne = avant.split("\n").pop();
    const declenche = e.inputType && e.inputType.startsWith("insert") && (/\.\w*$/.test(ligne) || /(^|[^\w.])[A-Za-z_]\w+$/.test(ligne) || /^\s*(from|import)\s+[\w.]*$/.test(ligne) || /^\s*from\s+[\w.]+\s+import\s+\w*$/.test(ligne));
    if (!declenche || !PY.pret()) { if (!/\w$/.test(ligne)) fermer(); else if (ouverte()) minuterie = setTimeout(demander, 90); return; }
    minuterie = setTimeout(demander, 110);
  });
  zone.addEventListener("keydown", (e) => {
    if (e.ctrlKey && e.key === " ") { e.preventDefault(); demander(); return; }
    if (!ouverte()) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); e.stopImmediatePropagation(); choisi = (choisi + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; montrerDoc(); }
    else if ((e.key === "Enter" && !e.ctrlKey && !e.shiftKey && !e.metaKey) || (e.key === "Tab" && !e.shiftKey)) { e.preventDefault(); e.stopImmediatePropagation(); accepter(); }
    else if (e.key === "Escape") { e.preventDefault(); fermer(); }
  });
  zone.addEventListener("blur", () => setTimeout(fermer, 120));
  zone.addEventListener("scroll", fermer);
  PY.charger().then(() => PY.nomsBibliotheque()).then((noms) => { noms.forEach((n) => window.TERNoms.add(n)); peindre(); }).catch(() => {});

  // ——— Raccourcis d'édition avancés (Tab/Maj+Tab multi-lignes, Ctrl+/, auto-paires, Enter malin) ———
  const PAIRES = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };
  const FERMANTS = new Set([")", "]", "}", '"', "'"]);

  function indenterSelection(desindenter) {
    const v = zone.value, s0 = zone.selectionStart, s1 = zone.selectionEnd;
    const debLigne = v.lastIndexOf("\n", s0 - 1) + 1;
    const finEff = (s1 > s0 && v[s1 - 1] === "\n") ? s1 - 1 : s1;
    let finLigne = v.indexOf("\n", finEff);
    if (finLigne < 0) finLigne = v.length;
    const bloc = v.slice(debLigne, finLigne);
    const lignes = bloc.split("\n");
    if (!desindenter && s0 === s1) {
      remplacerPlage(s0, s1, "    ");
      return;
    }
    let deltaPrem = 0, deltaTot = 0;
    const mod = lignes.map((l, idx) => {
      if (!desindenter) {
        if (idx === 0) deltaPrem = 4;
        deltaTot += 4;
        return "    " + l;
      }
      const m = /^( {1,4}|\t)/.exec(l);
      if (!m) return l;
      const n = m[0].length;
      if (idx === 0) deltaPrem = -n;
      deltaTot -= n;
      return l.slice(n);
    });
    const nouveau = mod.join("\n");
    const ns0 = Math.max(debLigne, s0 + deltaPrem);
    const ns1 = Math.max(ns0, s1 + deltaTot);
    remplacerPlage(debLigne, finLigne, nouveau, ns0, ns1);
  }

  function basculerCommentaire() {
    const v = zone.value, s0 = zone.selectionStart, s1 = zone.selectionEnd;
    const debLigne = v.lastIndexOf("\n", s0 - 1) + 1;
    const finEff = (s1 > s0 && v[s1 - 1] === "\n") ? s1 - 1 : s1;
    let finLigne = v.indexOf("\n", finEff);
    if (finLigne < 0) finLigne = v.length;
    const lignes = v.slice(debLigne, finLigne).split("\n");
    const nonVides = lignes.filter((l) => l.trim().length > 0);
    const dejaComm = nonVides.length > 0 && nonVides.every((l) => /^\s*#/.test(l));
    let mod;
    if (dejaComm) {
      mod = lignes.map((l) => l.replace(/^(\s*)# ?/, "$1"));
    } else {
      const minInd = nonVides.length ? Math.min(...nonVides.map((l) => l.match(/^\s*/)[0].length)) : 0;
      mod = lignes.map((l) => (l.trim().length ? l.slice(0, minInd) + "# " + l.slice(minInd) : l));
    }
    const nouveau = mod.join("\n");
    remplacerPlage(debLigne, finLigne, nouveau, debLigne, debLigne + nouveau.length);
  }

  zone.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey || e.shiftKey)) { e.preventDefault(); lancer(); return; }
    if ((e.ctrlKey || e.metaKey) && (e.key === "/" || e.key === ":")) { e.preventDefault(); basculerCommentaire(); return; }
    if (e.key === "Tab") { e.preventDefault(); indenterSelection(e.shiftKey); return; }

    const s0 = zone.selectionStart, s1 = zone.selectionEnd, v = zone.value;

    // Backspace entre une paire vide (|) -> efface les deux
    if (e.key === "Backspace" && s0 === s1 && s0 > 0 && PAIRES[v[s0 - 1]] === v[s0]) {
      e.preventDefault();
      remplacerPlage(s0 - 1, s0 + 1, "");
      return;
    }

    // Auto-fermeture & saut sur fermant
    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      if (s0 === s1 && FERMANTS.has(e.key) && v[s0] === e.key) {
        e.preventDefault();
        zone.setSelectionRange(s0 + 1, s0 + 1);
        majCurseur();
        return;
      }
      if (PAIRES[e.key]) {
        const ouvr = e.key, ferm = PAIRES[ouvr];
        if (s1 > s0) {
          e.preventDefault();
          const sel = v.slice(s0, s1);
          remplacerPlage(s0, s1, ouvr + sel + ferm, s0 + 1, s1 + 1);
          return;
        }
        const suiv = v[s0] || "", prec = v[s0 - 1] || "";
        const estQuote = ouvr === '"' || ouvr === "'";
        const okAuto = (!suiv || /[\s)\]}:,]/.test(suiv)) && (!estQuote || !/\w/.test(prec));
        if (okAuto) {
          e.preventDefault();
          remplacerPlage(s0, s1, ouvr + ferm, s0 + 1, s0 + 1);
          return;
        }
      }
    }

    if (e.key === "Enter") {
      const debut = v.lastIndexOf("\n", s0 - 1) + 1, ligne = v.slice(debut, s0);
      const indBase = ligne.match(/^\s*/)[0];
      // Entrée entre () / [] / {} -> ouvre un bloc indenté
      if (s0 === s1 && s0 > 0 && PAIRES[v[s0 - 1]] === v[s0] && "([{".includes(v[s0 - 1])) {
        e.preventDefault();
        const ins = "\n" + indBase + "    \n" + indBase;
        remplacerPlage(s0, s1, ins, s0 + 1 + indBase.length + 4, s0 + 1 + indBase.length + 4);
        return;
      }
      const ind = indBase + (/:\s*(#.*)?$/.test(ligne) ? "    " : "");
      e.preventDefault();
      remplacerPlage(s0, s1, "\n" + ind);
    }
  });

  function charger(code, avecUndo = false, nom = null) {
    if (nom) { nomFichier = nom; if (nomEl) nomEl.textContent = nomFichier; }
    definirErreurLigne(null);
    if (avecUndo) {
      remplacerPlage(0, zone.value.length, code, 0, 0);
    } else {
      zone.value = code;
      peindre();
    }
    zone.scrollTop = 0;
    suivre();
  }

  // ——— Fichiers .py : Ouvrir / Télécharger / Copier ———
  btnOuvrir?.addEventListener("click", () => inputFichier?.click());
  inputFichier?.addEventListener("change", async () => {
    const f = inputFichier.files?.[0];
    inputFichier.value = "";
    if (!f) return;
    const texte = await f.text();
    charger(texte, true, f.name);
  });
  btnDl?.addEventListener("click", () => {
    const blob = new Blob([zone.value], { type: "text/x-python;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nomFichier.endsWith(".py") ? nomFichier : nomFichier + ".py";
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  btnCopier?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(zone.value);
      const old = btnCopier.textContent;
      btnCopier.textContent = "Copié ✓";
      btnCopier.classList.add("ok");
      setTimeout(() => { btnCopier.textContent = old; btnCopier.classList.remove("ok"); }, 1400);
    } catch (e) { /* presse-papiers indisponible */ }
  });

  // ——— Console ———
  function extraireLigneErreur(t) {
    const matches = [...String(t).matchAll(/(?:Cellule|File "<exec>"|line)\s*,?\s*(?:line\s+)?(\d+)/gi)];
    if (!matches.length) return null;
    const n = parseInt(matches[matches.length - 1][1], 10);
    return Number.isInteger(n) && n >= 1 ? n : null;
  }

  const cible = {
    texte(t) { let pre = console_.lastElementChild; if (!pre || pre.tagName !== "PRE" || pre.className) { pre = document.createElement("pre"); console_.append(pre); } pre.textContent += t; console_.scrollTop = console_.scrollHeight; },
    image(b64) { const f = document.createElement("figure"); f.innerHTML = `<img alt="Graphique produit par le code" src="data:image/png;base64,${b64}">`; console_.append(f); console_.scrollTop = console_.scrollHeight; },
    erreur(t) {
      const pre = document.createElement("pre"); pre.className = "erreur"; pre.textContent = t; console_.append(pre);
      const ln = extraireLigneErreur(t);
      if (ln) {
        definirErreurLigne(ln);
        const btn = document.createElement("button");
        btn.type = "button"; btn.className = "ed__err-aller";
        btn.textContent = `→ Aller à la ligne ${ln}`;
        btn.addEventListener("click", () => allerLigne(ln));
        console_.append(btn);
      }
      console_.scrollTop = console_.scrollHeight;
    }
  };
  function entete(t) { const p = document.createElement("p"); p.className = "ed__run"; p.textContent = t; console_.append(p); console_.scrollTop = console_.scrollHeight; return p; }
  let enCours = false;
  async function lancer() {
    if (enCours || !pretEditeur) return; enCours = true;
    definirErreurLigne(null);
    [btnRun, btnRun2].forEach((b) => { b.disabled = true; });
    document.body.classList.add("ed--sortie");
    const h = entete("▶ Exécution " + new Date().toLocaleTimeString("fr-FR"));
    const t0 = performance.now();
    const ok = await PY.executer(lire(), cible).catch((e) => { cible.erreur(String(e.message || e)); return false; });
    h.textContent += ` · ${ok ? "terminée" : "erreur"} en ${((performance.now() - t0) / 1000).toFixed(2).replace(".", ",")} s`;
    h.classList.add(ok ? "ok" : "ko");
    [btnRun, btnRun2].forEach((b) => { b.disabled = false; });
    enCours = false;
  }
  const btnRaz = $("#ed-raz");
  const chargeOverlay = $("#ed-charge"), chargeEtape = $("#ed-charge-etape"), chargeDetail = $("#ed-charge-detail");
  const chargeBarre = $("#ed-charge-barre"), chargePct = $("#ed-charge-pct"), btnForcer = $("#ed-charge-forcer");
  let pretEditeur = false;

  function verrouillerEditeur(verrou) {
    pretEditeur = !verrou;
    [choix, btnRun, btnRun2, btnRaz, btnOuvrir].forEach((el) => { if (el) el.disabled = verrou; });
    zone.readOnly = verrou;
    if (!verrou && chargeOverlay) {
      chargeOverlay.classList.add("est-pret");
      setTimeout(() => { chargeOverlay.hidden = true; }, 280);
    }
  }
  verrouillerEditeur(true);
  btnForcer?.addEventListener("click", () => verrouillerEditeur(false));

  function majBarreCharge(t) {
    if (!chargeOverlay) return;
    let pct = 12, titre = "Chargement de l'environnement…";
    if (/Python \(WebAssembly\)/i.test(t)) { pct = 18; titre = "Chargement de Python…"; }
    else if (/NumPy/i.test(t)) { pct = 48; titre = "Chargement de NumPy et Matplotlib…"; }
    else if (/bibliothèque du cours/i.test(t)) { pct = 74; titre = "Chargement de la bibliothèque TER-QML…"; }
    else if (/C\+\+/i.test(t)) { pct = 90; titre = "Activation du moteur C++ (WebAssembly)…"; }
    else if (t === "prêt") { pct = 100; titre = "Environnement prêt !"; }
    else if (/^erreur/i.test(t)) {
      titre = "Chargement Python interrompu";
      if (chargeDetail) chargeDetail.textContent = t;
      if (btnForcer) btnForcer.hidden = false;
      return;
    }
    if (chargeEtape) chargeEtape.textContent = titre;
    if (chargeDetail) chargeDetail.textContent = t === "prêt" ? "Python 3.12 · NumPy · source.* prêts" : t;
    if (chargeBarre) chargeBarre.style.width = pct + "%";
    if (chargePct) chargePct.textContent = pct + " %";
    if (t === "prêt") {
      setTimeout(() => { verrouillerEditeur(false); zone.focus(); }, 220);
    }
  }

  PY.surEtat((t) => {
    if (etat) { etat.textContent = t === "prêt" ? "Python prêt" : t; etat.classList.toggle("pret", t === "prêt"); }
    majBarreCharge(t);
  });
  btnRun.addEventListener("click", lancer); btnRun2.addEventListener("click", lancer);
  $("#ed-effacer").addEventListener("click", () => { console_.innerHTML = ""; definirErreurLigne(null); });
  btnRaz.addEventListener("click", async () => { await PY.reinitialiser(); console_.innerHTML = ""; definirErreurLigne(null); entete("Variables effacées : Python repart de zéro."); });
  $("#ed-voir-code").addEventListener("click", () => document.body.classList.remove("ed--sortie"));
  $("#ed-voir-sortie").addEventListener("click", () => document.body.classList.add("ed--sortie"));
  Object.entries(EXEMPLES).forEach(([k, v]) => { const o = document.createElement("option"); o.value = k; o.textContent = v.nom; choix.append(o); });
  choix.addEventListener("change", () => { if (choix.value) charger(EXEMPLES[choix.value].code, true, "main.py"); choix.value = ""; });

  // Code de départ : une cellule envoyée par un chapitre, sinon la dernière session, sinon l'exemple
  let depart = null;
  try { depart = localStorage.getItem("terqml-editeur-arrivee"); if (depart) localStorage.removeItem("terqml-editeur-arrivee"); } catch (e) { /* rien */ }
  if (!depart) try { depart = localStorage.getItem(CLE); } catch (e) { /* rien */ }
  charger(depart || EXEMPLES.circuit.code);
  window.addEventListener("storage", (e) => { if (e.key === "terqml-editeur-arrivee" && e.newValue) { charger(e.newValue, true, "main.py"); try { localStorage.removeItem(e.key); } catch (x) { /* rien */ } } });
  PY.charger().catch(() => {});
})();
