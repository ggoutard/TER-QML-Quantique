"""Suggestions de l'éditeur : complétion et documentation, calculées par introspection dans Python.

Les imports du code sont rejoués dans un espace à part : la bibliothèque est reconnue avant même
d'exécuter le code. Rien d'autre n'est exécuté (pas d'eval du code de l'utilisateur).
"""
import ast, builtins, inspect, keyword, pkgutil, importlib, re, sys

_MOTS_CLES = [k for k in keyword.kwlist if len(k) > 1]


def _espace(code, glob):
    ns = dict(glob)
    try:
        arbre = ast.parse(code)
    except SyntaxError:
        arbre = None
        lignes = [l for l in code.split("\n") if re.match(r"\s*(import|from)\s", l)]
        try: arbre = ast.parse("\n".join(l.strip() for l in lignes))
        except SyntaxError: pass
    if arbre is not None:
        for n in ast.walk(arbre):
            if isinstance(n, (ast.Import, ast.ImportFrom)):
                mods = [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module or ""]
                if any(m.split(".")[0] in _A_EFFETS for m in mods):
                    continue
                try: exec(compile(ast.Module(body=[n], type_ignores=[]), "<imports>", "exec"), ns)
                except Exception: pass
    return ns


def _genre(o):
    if inspect.ismodule(o): return "module"
    if inspect.isclass(o): return "classe"
    if inspect.isroutine(o): return "fonction"
    if isinstance(o, (int, float, complex, str, bool)): return "valeur"
    return type(o).__name__


def _signature(nom, o):
    try:
        if inspect.isclass(o) or inspect.isroutine(o): return nom + str(inspect.signature(o))
    except (TypeError, ValueError): pass
    if hasattr(o, "shape"): return f"{nom} : {type(o).__name__} {tuple(o.shape)}"
    return nom


def _doc(o):
    if inspect.ismodule(o) or inspect.isclass(o) or inspect.isroutine(o):
        d = inspect.getdoc(o) or ""
    else:
        d = ""
    d = re.sub(r"\*\*|\*", "", d).strip()
    return "\n".join(d.split("\n")[:8])


def _entree(nom, o):
    return {"nom": nom, "genre": _genre(o), "signature": _signature(nom, o), "doc": _doc(o)}


def _modules(paquet):
    try:
        p = importlib.import_module(paquet)
        return [m.name for m in pkgutil.iter_modules(p.__path__) if not m.name.startswith("_")]
    except Exception:
        return []


def _rang(nom, debut):
    """Classement insensible à la casse : 0 = préfixe exact, 1 = préfixe insensible, 2 = sous-chaîne (len>=2)."""
    if not debut:
        return 0
    if nom.startswith(debut):
        return 0
    nl, dl = nom.lower(), debut.lower()
    if nl.startswith(dl):
        return 1
    if len(dl) >= 2 and dl in nl:
        return 2
    return None


def _filtrer(noms, debut):
    trouves = []
    for n in noms:
        r = _rang(n, debut)
        if r is not None:
            trouves.append((r, n.lower(), n))
    trouves.sort()
    return [n for _, _, n in trouves]


def completer(code, pos, glob):
    avant = code[:pos]
    ligne = avant.split("\n")[-1]
    # « from paquet. » / « import paquet. » : les modules du paquet
    m = re.match(r"\s*(?:from|import)\s+([\w.]*)$", ligne)
    if m:
        chemin = m.group(1); paquet, _, debut = chemin.rpartition(".")
        noms = _modules(paquet) if paquet else sorted({x.name for x in pkgutil.iter_modules() if not x.name.startswith("_")} | {"source"})
        candidats = [n for n in _filtrer(noms, debut) if n not in _A_EFFETS][:60]
        return {"debut": len(avant) - len(debut), "liste": [{"nom": n, "genre": "module", "signature": (paquet + "." if paquet else "") + n, "doc": _doc(_sans_effet((paquet + "." if paquet else "") + n))} for n in candidats]}
    # « from module import nom »
    m = re.match(r"\s*from\s+([\w.]+)\s+import\s+(?:.*,\s*)?(\w*)$", ligne)
    if m:
        mod = _essai_import(m.group(1)); debut = m.group(2)
        if mod is None: return {"debut": pos, "liste": []}
        noms = _filtrer([n for n in dir(mod) if not n.startswith("_")], debut)[:60]
        return {"debut": pos - len(debut), "liste": [_entree(n, getattr(mod, n)) for n in noms]}
    # expression pointée : objet.attribut
    m = re.search(r"([A-Za-z_][\w]*(?:\.[A-Za-z_]\w*)*)\.(\w*)$", avant)
    ns = _espace(code, glob)
    if m:
        obj = _resoudre(m.group(1), ns); debut = m.group(2)
        if obj is None: return {"debut": pos, "liste": []}
        pool = [n for n in dir(obj) if (debut.startswith("_") or not n.startswith("_"))]
        noms = _filtrer(pool, debut)[:80]
        liste = []
        for n in noms:
            try: liste.append(_entree(n, getattr(obj, n)))
            except Exception: liste.append({"nom": n, "genre": "", "signature": n, "doc": ""})
        return {"debut": pos - len(debut), "liste": liste}
    # nom simple
    m = re.search(r"([A-Za-z_]\w*)$", avant)
    if not m: return {"debut": pos, "liste": []}
    debut = m.group(1)
    vus, items = set(), []
    for n, o in list(ns.items()) + [(k, getattr(builtins, k)) for k in dir(builtins)]:
        if not n.startswith("_") and n not in vus and n != debut:
            r = _rang(n, debut)
            if r is not None:
                vus.add(n); items.append((r, False, n.lower(), _entree(n, o)))
    for k in _MOTS_CLES:
        if k != debut:
            r = _rang(k, debut)
            if r is not None:
                items.append((r, True, k.lower(), {"nom": k, "genre": "mot-clé", "signature": k, "doc": ""}))
    items.sort(key=lambda t: (t[0], t[1], t[2]))
    return {"debut": pos - len(debut), "liste": [e for _, _, _, e in items[:60]]}


# Modules qui agissent dès leur import (antigravity ouvre xkcd, this imprime le Zen) : jamais proposés ni importés.
_A_EFFETS = {"antigravity", "this", "__hello__", "__phello__", "idlelib", "turtledemo", "tkinter", "turtle"}


def _sans_effet(nom):
    """Module pour la description d'une suggestion, sans rien importer de nouveau
    (sauf la bibliothèque du cours) : importer chaque candidat déclenchait leurs effets."""
    if nom in sys.modules:
        return sys.modules[nom]
    if nom == "source" or nom.startswith("source."):
        return _essai_import(nom)
    return None


def _essai_import(nom):
    if nom.split(".")[0] in _A_EFFETS:
        return None
    try: return importlib.import_module(nom)
    except Exception: return None


def _resoudre(chemin, ns):
    parties = chemin.split(".")
    if parties[0] in ns: o = ns[parties[0]]
    elif hasattr(builtins, parties[0]): o = getattr(builtins, parties[0])
    else:
        o = _essai_import(parties[0])
        if o is None: return None
    for p in parties[1:]:
        try: o = getattr(o, p)
        except Exception:
            sous = _essai_import(chemin[: chemin.index(p) + len(p)])
            if sous is None: return None
            o = sous
    return o


def noms_bibliotheque():
    """Classes, fonctions et modules de la bibliothèque du cours, pour la coloration."""
    noms = {"source"}
    for m in _modules("source"):
        noms.add(m); mod = _essai_import("source." + m)
        if mod is None: continue
        for n, o in vars(mod).items():
            if not n.startswith("_") and (inspect.isclass(o) or inspect.isfunction(o)) and getattr(o, "__module__", "") == mod.__name__:
                noms.add(n)
    return sorted(noms)
