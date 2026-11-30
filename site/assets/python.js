// Python dans le navigateur (Pyodide : CPython et NumPy compilés en WebAssembly), partagé par l'éditeur
// et par les cellules des chapitres. Charge aussi la bibliothèque du cours (source.quantum_*), dont les circuits
// sont calculés par TER-qml-c++ compilé en WebAssembly (ter_cpp), et un « torch » de remplacement fondé sur NumPy.
(() => {
  "use strict";
  const ASSETS = new URL(".", document.currentScript.src).href;
  const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";
  const FICHIERS = ["source/__init__.py", "source/function.py", "source/quantum_circuit.py", "source/quantum_doors.py", "source/quantum_encoding.py",
    "source/quantum_entangling_gate.py", "source/quantum_fourier_serie.py", "source/quantum_model.py", "source/quantum_utils.py",
    "source/qubit_3D_simulation.py", "torch/__init__.py", "ter_cpp.py", "_ter_aide.py"];
  const ROUE_CPP = "py/ter_qml_cpp-1.0.0-cp312-cp312-pyodide_2024_0_wasm32.whl"; // TER-qml-c++ compilé par outils/cpp/construire.sh
  const PRELUDE = `
import sys, io, base64, os
sys.path.insert(0, "/home/pyodide")
os.chdir("/home/pyodide")
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from js import terImage
def _ter_montrer(*a, **k):
    for n in plt.get_fignums():
        f = plt.figure(n); b = io.BytesIO()
        f.savefig(b, format="png", dpi=100, bbox_inches="tight", facecolor="white")
        terImage(base64.b64encode(b.getvalue()).decode())
    plt.close("all")
plt.show = _ter_montrer
# Pas de threads dans le navigateur : ThreadPoolExecutor exécute les tâches l'une après l'autre.
import concurrent.futures as _cf
class _ExecuteurSequentiel:
    def __init__(self, *a, **k): pass
    def __enter__(self): return self
    def __exit__(self, *a): return False
    def submit(self, fn, *a, **k):
        f = _cf.Future()
        try: f.set_result(fn(*a, **k))
        except BaseException as e: f.set_exception(e)
        return f
    def map(self, fn, *its, **k): return map(fn, *its)
    def shutdown(self, *a, **k): pass
_cf.ThreadPoolExecutor = _ExecuteurSequentiel
`;
  const script = (src) => new Promise((ok, ko) => {
    if ([...document.scripts].some((s) => s.src === src)) return ok();
    const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => ko(new Error("Impossible de charger " + src)); document.head.append(s);
  });
  const ecouteurs = new Set();
  const etat = (t) => ecouteurs.forEach((f) => { try { f(t); } catch (e) { /* rien */ } });
  let promesse = null, py = null, cible = null;

  globalThis.terImage = (b64) => { if (cible) cible.image(b64); };

  function charger() {
    if (promesse) return promesse;
    promesse = (async () => {
      etat("Chargement de Python (WebAssembly)…");
      await script(PYODIDE + "pyodide.js");
      py = await loadPyodide({ indexURL: PYODIDE, stdout: (t) => cible && cible.texte(t + "\n"), stderr: (t) => cible && cible.texte(t + "\n") }); // eslint-disable-line no-undef
      etat("Chargement de NumPy et Matplotlib…");
      await py.loadPackage(["numpy", "matplotlib"]);
      etat("Chargement de la bibliothèque du cours…");
      ["/home/pyodide/source", "/home/pyodide/torch"].forEach((d) => py.FS.mkdirTree(d));
      await Promise.all(FICHIERS.map(async (f) => {
        const r = await fetch(ASSETS + "py/" + f, { cache: "no-cache" }); if (!r.ok) throw new Error("Fichier manquant : " + f);
        py.FS.writeFile("/home/pyodide/" + f, await r.text());
      }));
      etat("Chargement de la bibliothèque C++ (WebAssembly)…");
      await py.loadPackage(ASSETS + ROUE_CPP, { messageCallback: () => {}, errorCallback: () => {} });
      await py.runPythonAsync(PRELUDE + `
import os, ter_cpp, ter_qml_cpp
ter_cpp.charger(os.path.join(os.path.dirname(ter_qml_cpp.__file__), "libter.so"))
`);
      etat("prêt");
      return py;
    })();
    promesse.catch((e) => { promesse = null; etat("erreur : " + e.message); });
    return promesse;
  }

  function nettoyer(message) {
    const lignes = String(message).split("\n");
    const k = lignes.findIndex((l) => /File "<exec>"|File "cellule/.test(l));
    let utiles = (k >= 0 ? lignes.slice(k) : lignes).filter((l) => !/\/lib\/python|_pyodide|pyodide\/|^Traceback/.test(l));
    utiles = utiles.map((l) => l.replace('File "<exec>"', "Cellule"));
    let texte = utiles.join("\n").trim();
    if (/fetch_|URLError|urlopen|HTTPError/.test(texte)) texte += "\n\n→ Ce jeu de données se télécharge depuis Internet, ce que Python ne peut pas faire depuis le navigateur.";
    if (/can't start new thread|RuntimeError: can't start/.test(texte)) texte += "\n\n→ Le navigateur n'a pas de threads : utilise la version séquentielle de la fonction.";
    return texte;
  }

  // La bibliothèque du cours (qui importe SciPy) calcule ses circuits en C++ : on la branche une fois
  let branchee = null;
  function brancherBibliotheque(p) {
    if (!branchee) branchee = (async () => {
      await p.loadPackage(["scipy"], { messageCallback: () => {}, errorCallback: () => {} });
      await p.runPythonAsync("import ter_cpp\nter_cpp.brancher()");
    })();
    branchee.catch(() => { branchee = null; });
    return branchee;
  }

  // cible : { texte(t), image(b64), erreur(t) }
  async function executer(code, sortie) {
    const p = await charger();
    code = code.split("\n").filter((l) => !/^\s*[%!]/.test(l)).join("\n");
    cible = sortie;
    try {
      await p.loadPackagesFromImports(code, { messageCallback: () => {}, errorCallback: () => {} });
      if (/\bsource\b/.test(code)) await brancherBibliotheque(p);
      const r = await p.runPythonAsync(code);
      await p.runPythonAsync("_ter_montrer()");
      if (r !== undefined && r !== null) {
        const t = r.toString(); if (r.destroy) r.destroy();
        if (t && t !== "None") sortie.texte(t + "\n");
      }
      return true;
    } catch (e) {
      try { await p.runPythonAsync("_ter_montrer()"); } catch (e2) { /* rien */ }
      sortie.erreur(nettoyer(e.message || e));
      return false;
    } finally { cible = null; }
  }

  // Suggestions (complétion + documentation) : renvoie { debut, liste: [{ nom, genre, signature, doc }] }
  async function completer(code, pos) {
    if (!py) return { debut: pos, liste: [] };
    try {
      if (/\bsource\b/.test(code)) await brancherBibliotheque(py);
      py.globals.set("_ter_code", code); py.globals.set("_ter_pos", pos);
      const r = await py.runPythonAsync("import json as _j, _ter_aide as _a\n_j.dumps(_a.completer(_ter_code, _ter_pos, globals()))");
      return JSON.parse(r);
    } catch (e) { return { debut: pos, liste: [] }; }
  }
  async function nomsBibliotheque() {
    const p = await charger();
    await brancherBibliotheque(p);
    return JSON.parse(await p.runPythonAsync("import json as _j, _ter_aide as _a\n_j.dumps(_a.noms_bibliotheque())"));
  }

  async function reinitialiser() {
    if (!py) return;
    await py.runPythonAsync("for _n in [k for k in list(globals()) if not k.startswith('_') and k not in ('sys','io','base64','os','matplotlib','plt','terImage','_ter_code','_ter_pos')]: del globals()[_n]");
  }

  window.TERPython = { charger, executer, reinitialiser, completer, nomsBibliotheque, surEtat: (f) => ecouteurs.add(f), pret: () => !!py };
})();
