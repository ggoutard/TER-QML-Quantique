"""
Fichier regroupant tous les éléments liés à la classe dédiée à la simulation quantique.
"""

import re
import numpy as np
from source.quantum_doors import *
from source.quantum_entangling_gate import *
import numpy as np
from concurrent.futures import ThreadPoolExecutor, as_completed


class quantum_circuit:
    """Classe principale pour la simulation quantique."""
    GATES = {
        "I": "quantum_door.I",
        "*": "quantum_door.I",
        "X": "quantum_door.Pauli_X",
        "Y": "quantum_door.Pauli_Y",
        "Z": "quantum_door.Pauli_Z",
        "H": "quantum_door.Hadamard",
        "S": "quantum_door.S",
        "T": "quantum_door.T",
        "RX": "quantum_door.RX",
        "RY": "quantum_door.RY",
        "RZ": "quantum_door.RZ",
        "CNOT": "quantum_entangling_gate.CNOT",
        "CX": "quantum_entangling_gate.CNOT",
        "CCNOT": "quantum_entangling_gate.CCNOT",
        "CCX": "quantum_entangling_gate.CCNOT",
        "CZ": "quantum_entangling_gate.CZ",
        "SWAP": "quantum_entangling_gate.SWAP",
        "ISWAP": "quantum_entangling_gate.ISWAP",
        "CSWAP": "quantum_entangling_gate.CSWAP",
        "GHZ": "quantum_entangling_gate.GHZ"
    }

    def __init__(self, code):
        """
        Constructeur qui initialise le circuit avec tous les éléments de la classe à partir d’un code passé en paramètre.
        - **code** : une chaine de type *string* pour configurer le réseau
        """
        self.device = None  
        self.num_qubits = 0
        self.qubits = []
        self.circuit = []
        self.compile_gates()
        self.general_programme = code
        self.values = np.zeros(len(re.findall(r"[vθ]", code)), dtype=np.complex64)
        self._update_and_build()

    def compile_gates(self):
        """
        Compile dynamiquement les portes quantiques définies sous forme de chaînes de caractères
        dans le dictionnaire `quantum_circuit.GATES`.
        """

        for key, value in quantum_circuit.GATES.items():
            if isinstance(value, str):
                try:
                    quantum_circuit.GATES[key] = eval(value, globals())
                except Exception as e:
                    raise Exception(f"Erreur lors de la compilation de la porte '{key}' : {e}")

    def _update_programme(self):
        """
        Met à jour le programme quantique en remplaçant chaque occurrence de 'v' ou 'θ'
        dans le programme général par les valeurs numériques correspondantes.
        """
        tokens = re.findall(r"[vθ]", self.general_programme)
        if len(tokens) != len(self.values):
            raise ValueError("Le nombre de valeurs doit correspondre aux occurrences de 'v' et 'θ'")
        prog_temp = self.general_programme
        for value in self.values:
            prog_temp = re.sub(r"[vθ]", str(value.item()), prog_temp, count=1)
        self.programme = prog_temp

    @staticmethod
    def _parse_token(token: str, device=None):
        """
        Analyse un jeton de programme quantique (porte avec ou sans paramètres).

        - **token** : chaîne représentant une porte (ex. 'RX(θ)', 'Z', 'RY(pi)#1').
        - **device** : paramètre inutilisé ici (réservé aux extensions avec d'autres backends).

        **Retourne** :Un tuple (nom_de_la_porte, paramètres), où les paramètres peuvent inclure des constantes,
        des symboles ('v', 'θ'), ou des marqueurs (ex. pour les fils cibles).

        """

        token = token.strip()
        if token.startswith("[") and token.endswith("]"):
            content = token[1:-1].strip()
        else:
            content = token

        if '#' in content:
            parts = content.split('#')
            if len(parts) != 2:
                raise Exception(f"Notation invalide pour la porte '{content}'.")
            gate_name = parts[0].strip()
            marker_str = parts[1].strip()
            try:
                marker = int(marker_str)
            except ValueError:
                marker = marker_str
            if gate_name not in quantum_circuit.GATES:
                raise Exception(f"La porte '{gate_name}' n'est pas autorisée.")
            return gate_name, (marker,)

        if "(" in content and content.endswith(")"):
            gate_name = content.split("(", 1)[0].strip()
            if gate_name not in quantum_circuit.GATES:
                raise Exception(f"La porte '{gate_name}' n'est pas autorisée.")
            params_str = content[content.find("(") + 1:-1]
            params = []
            for p in params_str.split(","):
                p = p.strip().strip("()")
                if p in ["v", "θ"]:
                    params.append(p)
                elif p in ["pi", "π"]:
                    params.append(np.array(np.pi, dtype=np.complex64))
                elif p:
                    try:
                        try:
                            val = float(p)
                        except ValueError:
                            val = complex(p)
                        params.append(np.array(val, dtype=np.complex64))
                    except Exception as e:
                        raise ValueError(f"Erreur lors de la conversion du paramètre '{p}': {e}")
            return gate_name, tuple(params)
        else:
            if content not in quantum_circuit.GATES:
                raise Exception(f"La porte '{content}' n'est pas autorisée.")
            return content, tuple()

    def _build_circuit(self):
        """
        Construit la représentation interne du circuit quantique à partir du programme textuel.
        """
        lines = [line.strip() for line in self.programme.strip().splitlines() if line.strip()]
        self.num_qubits = len(lines)
        self.qubits = [np.array([1.0, 0.0], dtype=np.complex64)
                       for _ in range(self.num_qubits)]
        
        def split_outside_parentheses(line):
            tokens = []
            current = ""
            level = 0
            for ch in line:
                if ch == '(':
                    level += 1
                elif ch == ')':
                    level -= 1
                if ch == '-' and level == 0:
                    tokens.append(current.strip())
                    current = ""
                else:
                    current += ch
            if current.strip():
                tokens.append(current.strip())
            return tokens

        grid = [split_outside_parentheses(line) for line in lines]
        ncols = max(len(row) for row in grid)
        for row in grid:
            row.extend(["I"] * (ncols - len(row)))
        self.circuit = [[] for _ in range(self.num_qubits)]
        for i, row in enumerate(grid):
            for token in row:
                token = token.strip()
                if token == "I" or token == "*":
                    node = {"door": quantum_circuit.GATES["I"],
                            "params": np.array([], dtype=np.complex64),
                            "string": f"[{token}]"}
                    self.circuit[i].append(node)
                else:
                    gate_name, params = quantum_circuit._parse_token(token, device=self.device)
                    if gate_name not in quantum_circuit.GATES:
                        raise Exception(f"La porte '{gate_name}' n'est pas autorisée.")
                    node = {"door": quantum_circuit.GATES[gate_name],
                            "params": params,
                            "string": f"[{gate_name}{('(' + ', '.join(map(str, params)) + ')') if params else ''}]"}
                    if params and not isinstance(params[0], np.ndarray):
                        node["marker"] = params[0]
                    self.circuit[i].append(node)

    def _update_and_build(self):
        self._update_programme()
        self._build_circuit()


    def draw(self, general=False, M=None):
        """
        Affiche une représentation ASCII du circuit quantique construit.

        - **general** : booléen (non utilisé ici), prévu pour activer une vue plus générique.
        - **M**       : liste optionnelle d'étiquettes de mesure à afficher en fin de ligne (par défaut : "M").    
        """

        if M is None:
            M = []
        print("\n--- Circuit ---")

        matrix = []
        for row in self.circuit:
            new_row = []
            for cell in row:
                if isinstance(cell, dict):
                    new_row.append(cell.get("string", "[I]"))
                else:
                    new_row.append(cell)
            matrix.append(new_row)

        max_cols = max((len(r) for r in matrix), default=0)
        for r in matrix:
            while len(r) < max_cols:
                r.append("[I]")      
        col_widths = [max(len(r[c]) for r in matrix) for c in range(max_cols)]

        draw_lines = []
        for idx, row in enumerate(matrix):
            line = f"|{idx}⟩"
            for j, cell in enumerate(row):
                line += "—" + cell.ljust(col_widths[j])
            line += "—> " + (str(M.pop(0)) if M else "M")

            line = line.replace("[I]",   "———")
            line = line.replace("[X]",   "—⬤—")
            line = line.replace("[CCX]", "—⊕——")
            line = re.sub(r"\[CSWAP\(\d+\)\]", "—♦—", line)
            line = re.sub(r"\[SWAP\(\d+\)\]",  "—♦—", line)
            line = re.sub(r"\[GHZ\(\d+\)\]",   "⌘—",  line)
            line = line.replace("[CX(1)]", "—⊕—")
            line = line.replace("[CX(2)]", "—⬤—")
            line = re.sub(r"\[CZ\(\d+\)\]",    "—▣—", line)
            draw_lines.append(line)

        max_len = max(len(l) for l in draw_lines)
        draw_lines = [l.ljust(max_len) for l in draw_lines]

        final_lines = []
        for l in draw_lines:
            if "—> " in l:
                cut = l.index("—> ")
                circuit_part = l[:cut].replace(" ", "—")
                final_lines.append(circuit_part + l[cut:])
            else:
                final_lines.append(l.replace(" ", "—"))

        for l in final_lines:
            print(l)
        print()




    def apply_circuit(self):
        """
        Applique séquentiellement chaque colonne du circuit quantique sur les qubits.

        **Retourne** : liste finale des états des qubits après application du circuit.
        """

        if self.num_qubits == 0:
            return []

        ncols = max(len(row) for row in self.circuit)

        for col in range(ncols):
            multi_groups = {}  
            futures = {}
            with ThreadPoolExecutor() as executor:
                for row in range(self.num_qubits):
                    if col < len(self.circuit[row]):
                        node = self.circuit[row][col]
                    else:
                        node = {
                            "door": quantum_circuit.GATES["I"],
                            "params": np.array([], dtype=np.complex64),
                            "string": "[I]"
                        }

                    if "marker" in node:
                        gate_name = node["string"].split('(')[0][1:]
                        multi_groups.setdefault(gate_name, []).append((row, node))
                    else:
                        futures[row] = executor.submit(
                            lambda r=row, n=node: n["door"](self.qubits[r], *n["params"])
                        )
                for row, future in futures.items():
                    self.qubits[row] = future.result()

            for gate_name, group in multi_groups.items():
                if len(group) != 2:
                    raise Exception(
                        f"La porte {gate_name} dans la colonne {col} doit s'appliquer à 2 qubits, trouvée sur {len(group)}."
                    )
                (row1, _), (row2, _) = sorted(group, key=lambda x: x[1].get("marker", 0))
                result = quantum_circuit.GATES[gate_name](self.qubits[row1], self.qubits[row2])
                if not isinstance(result, tuple):
                    result = tuple(result)
                if len(result) != 2:
                    result = np.split(np.array(result), 2)
                self.qubits[row1], self.qubits[row2] = result

        return self.qubits




    @classmethod
    def add_door(cls, new_gate_name, combination_str, device=None):
        """
        Ajoute dynamiquement une nouvelle porte composite à partir d’une séquence de portes existantes.

        **new_gate_name** : nom de la nouvelle porte (clé dans GATES).
        **combination_str** : chaîne de type *string* décrivant la combinaison de portes
        **device** : paramètre optionnel pour compatibilité future 
        """

        tokens = [token.strip() for token in combination_str.split('-') if token.strip()]
        nodes = []
        for token in tokens:
            gate_name, params = cls._parse_token(token, device=device)
            if gate_name not in cls.GATES:
                raise Exception(f"La porte '{gate_name}' n'existe pas dans GATES.")
            gate_function = cls.GATES[gate_name]
            nodes.append({"door": gate_function, "params": params})
        def composite_gate(state, *params):
            param_iter = iter(params)
            result = state
            for node in nodes:
                gate_function = node["door"]
                if isinstance(gate_function, str):
                    gate_function = eval(gate_function, globals())
                actual_params = []
                for p in node["params"]:
                    if isinstance(p, str) and p in ["v", "θ"]:
                        try:
                            actual_params.append(next(param_iter))
                        except StopIteration:
                            raise ValueError("Pas assez de paramètres pour la porte composite")
                    else:
                        actual_params.append(p)
                result = gate_function(result, *actual_params)
            return result
        cls.GATES[new_gate_name] = composite_gate

    @staticmethod
    def clear_gates():
        """
        Réinitialise le dictionnaire GATES avec les portes de base autorisées.
        """
        quantum_circuit.GATES = {
            "I": "quantum_door.I",
            "*": "quantum_door.I",
            "X": "quantum_door.Pauli_X",
            "Y": "quantum_door.Pauli_Y",
            "Z": "quantum_door.Pauli_Z",
            "H": "quantum_door.Hadamard",
            "S": "quantum_door.S",
            "T": "quantum_door.T",
            "RX": "quantum_door.RX",
            "RY": "quantum_door.RY",
            "RZ": "quantum_door.RZ",
            "CNOT": "quantum_entangling_gate.CNOT",
            "CX": "quantum_entangling_gate.CNOT",
            "CCNOT": "quantum_entangling_gate.CCNOT",
            "CCX": "quantum_entangling_gate.CCNOT",
            "CZ": "quantum_entangling_gate.CZ",
            "SWAP": "quantum_entangling_gate.SWAP",
            "ISWAP": "quantum_entangling_gate.ISWAP",
            "CSWAP": "quantum_entangling_gate.CSWAP",
            "GHZ": "quantum_entangling_gate.GHZ"
        }

    @staticmethod
    def display_gates():
        """
        Affiche un tableau Markdown listant toutes les portes actuellement disponibles
        dans le dictionnaire `GATES`.
        """
        markdown_table = "| Name     | Code/Function                                 |\n"
        markdown_table += "|----------|-----------------------------------------------|\n"
        for name, func in quantum_circuit.GATES.items():
            code_str = (func if isinstance(func, str)
                        else func.__name__ if hasattr(func, "__name__")
                        else str(func))
            markdown_table += f"| {name.ljust(8)} | {code_str.ljust(45)} |\n"
        print(markdown_table)

    def replace_values(self, new_values):
        """
        Remplace dynamiquement les valeurs de paramètres variables dans le programme.
        - **new_values** : nouvelle liste (ou tableau NumPy) de valeurs *complex64* correspondant aux symboles 'v' et 'θ' dans le programme quantique.
        """
        self.values = np.array(new_values, dtype=np.complex64)
        self._update_and_build()
