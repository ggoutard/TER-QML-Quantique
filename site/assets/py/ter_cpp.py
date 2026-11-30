"""La bibliothèque du cours calcule en C++ : branche source.quantum_circuit sur TER-qml-c++ (compilé en WebAssembly).

Le code Python des notebooks ne change pas : quantum_circuit(...).apply_circuit() appelle le simulateur C++
(QuantumCircuit::apply_circuit, même logique que la version Python), et add_door / clear_gates
tiennent le registre de portes du C++ à jour. Quand le C++ ne peut pas traiter un circuit (porte définie
par une fonction Python, état de départ autre que |0…0⟩, paramètre complexe), la version Python d'origine
est utilisée : le résultat reste le même, seul le moteur change.
"""
import ctypes
import numpy as np

_lib = None
DERNIER_MOTEUR = None   # "C++" ou "Python" : moteur utilisé par le dernier apply_circuit


def charger(chemin):
    global _lib
    lib = ctypes.CDLL(chemin)
    D = ctypes.POINTER(ctypes.c_double)
    lib.ter_appliquer.argtypes = [ctypes.c_char_p, D, ctypes.c_int, D, ctypes.c_int]
    lib.ter_appliquer.restype = ctypes.c_int
    lib.ter_ajouter_porte.argtypes = [ctypes.c_char_p, ctypes.c_char_p]
    lib.ter_ajouter_porte.restype = None
    lib.ter_effacer_portes.argtypes = []
    lib.ter_effacer_portes.restype = None
    lib.ter_erreur.argtypes = []
    lib.ter_erreur.restype = ctypes.c_char_p
    lib.ter_dessin.argtypes = [ctypes.c_char_p]
    lib.ter_dessin.restype = ctypes.c_char_p
    _lib = lib
    return lib


def disponible():
    return _lib is not None


def appliquer(code, valeurs):
    """États finaux des qubits (liste de np.array de 2 amplitudes), calculés en C++ ; None si le C++ refuse."""
    v = np.ascontiguousarray(valeurs, dtype=np.float64)
    sortie = np.zeros(4 * 64, dtype=np.float64)
    D = ctypes.POINTER(ctypes.c_double)
    n = _lib.ter_appliquer(code.encode(), v.ctypes.data_as(D), len(v), sortie.ctypes.data_as(D), len(sortie))
    if n < 0:
        return None
    s = sortie[: 4 * n].reshape(n, 4)
    return [np.array([a + 1j * b, c + 1j * d]) for a, b, c, d in s]


def erreur():
    return _lib.ter_erreur().decode() if _lib else ""


def brancher():
    """Remplace les méthodes de calcul de source.quantum_circuit par leur version C++."""
    from source.quantum_circuit import quantum_circuit as QC
    if getattr(QC, "_ter_cpp", False):
        return
    apply_python, add_python, clear_python = QC.apply_circuit, QC.add_door, QC.clear_gates

    def apply_circuit(self):
        global DERNIER_MOTEUR
        vals = np.asarray(getattr(self, "values", []))
        depart = all(np.allclose(np.asarray(q), [1, 0]) for q in self.qubits)
        if _lib is not None and self.num_qubits and depart and "θ" not in self.general_programme and np.all(np.abs(np.imag(vals)) < 1e-12):
            etats = appliquer(self.general_programme, np.real(vals))
            if etats is not None and len(etats) == self.num_qubits:
                self.qubits = etats
                DERNIER_MOTEUR = "C++"
                return self.qubits
        DERNIER_MOTEUR = "Python"
        return apply_python(self)

    def add_door(*args, **kwargs):
        resultat = add_python(*args, **kwargs)
        textes = [a for a in args if isinstance(a, str)]
        if _lib is not None and len(textes) >= 2:
            _lib.ter_ajouter_porte(textes[0].encode(), textes[1].encode())
        return resultat

    def clear_gates(*args, **kwargs):
        resultat = clear_python(*args, **kwargs)
        if _lib is not None:
            _lib.ter_effacer_portes()
        return resultat

    for nom, f, orig in (("apply_circuit", apply_circuit, apply_python), ("add_door", add_door, add_python), ("clear_gates", clear_gates, clear_python)):
        f.__doc__ = (orig.__doc__ or "") + "\n\n(Calcul délégué à la bibliothèque C++ TER-qml-c++.)"
        f.__name__ = nom
    # quantum_model : chaque point demandait la construction d'un quantum_circuit Python ; le C++ lit et calcule le circuit directement
    import re
    from source import quantum_model as QM
    simuler_python = QM.quantum_model._simulate_circuit
    Z = np.array([[1, 0], [0, -1]], dtype=complex)

    def _simulate_circuit(self, x, weights):
        global DERNIER_MOTEUR
        if _lib is not None:
            jetons = re.findall(r"v|x", self.circuit)
            poids = np.asarray(weights, dtype=float).flatten()
            valeurs, k = [], 0
            for j in jetons:
                if j == "x": valeurs.append(float(self.gamma * x))
                else: valeurs.append(float(poids[k])); k += 1
            etats = appliquer(self.circuit.replace("x", "v"), valeurs)
            if etats is not None:
                DERNIER_MOTEUR = "C++"
                qubits = etats[:1] if self.with_predictor else etats
                return np.sum([np.vdot(q / np.linalg.norm(q), Z @ (q / np.linalg.norm(q))).real for q in qubits])
        DERNIER_MOTEUR = "Python"
        return simuler_python(self, x, weights)

    _simulate_circuit.__doc__ = (simuler_python.__doc__ or "") + "\n\n(Circuit calculé par la bibliothèque C++ TER-qml-c++.)"
    QM.quantum_model._simulate_circuit = _simulate_circuit
    QC.apply_circuit = apply_circuit
    QC.add_door = staticmethod(add_door)
    QC.clear_gates = staticmethod(clear_gates)
    QC._ter_cpp = True
