// Fichier généré par tools/embed_sources.py (make web-sources) : ne pas modifier à la main.
const ENGINE_SOURCES = {
 "files": [
  {
   "path": "include/functions.hpp",
   "name": "functions.hpp",
   "stem": "functions",
   "kind": "header",
   "lines": 24,
   "brief": "Reference target functions used to benchmark the model (sine, Fourier sums, polynomial).",
   "includes": [],
   "outline": [
    {
     "line": 10,
     "kind": "class",
     "name": "BenchmarkFunctions"
    },
    {
     "line": 12,
     "kind": "function",
     "name": "sin_func",
     "signature": "static double sin_func(double x);"
    },
    {
     "line": 13,
     "kind": "function",
     "name": "coefficients_conjugue_symetrique",
     "signature": "static double coefficients_conjugue_symetrique(double x); ///< Fourier sum with conjugate-symmetric coefficients"
    },
    {
     "line": 14,
     "kind": "function",
     "name": "sinusoidale_complexe",
     "signature": "static double sinusoidale_complexe(double x);"
    },
    {
     "line": 15,
     "kind": "function",
     "name": "sinusoidale_complexe_2",
     "signature": "static double sinusoidale_complexe_2(double x);"
    },
    {
     "line": 16,
     "kind": "function",
     "name": "sinusoidale_complexe_3",
     "signature": "static double sinusoidale_complexe_3(double x);"
    },
    {
     "line": 19,
     "kind": "function",
     "name": "poly_approx",
     "signature": "static double poly_approx(double x);"
    }
   ],
   "code": "/**\n * @file functions.hpp\n * @brief Reference target functions used to benchmark the model (sine, Fourier sums, polynomial).\n */\n#ifndef FUNCTIONS_HPP\n#define FUNCTIONS_HPP\n\nnamespace qml {\n\nclass BenchmarkFunctions {\npublic:\n    static double sin_func(double x);\n    static double coefficients_conjugue_symetrique(double x);  ///< Fourier sum with conjugate-symmetric coefficients\n    static double sinusoidale_complexe(double x);\n    static double sinusoidale_complexe_2(double x);\n    static double sinusoidale_complexe_3(double x);\n\n    /// Degree-3 polynomial approximation, normalized in [0, 1].\n    static double poly_approx(double x);\n};\n\n}  // namespace qml\n\n#endif  // FUNCTIONS_HPP\n"
  },
  {
   "path": "include/optimizer.hpp",
   "name": "optimizer.hpp",
   "stem": "optimizer",
   "kind": "header",
   "lines": 50,
   "brief": "Adam optimizer with a finite-difference gradient (the model has no analytic gradient).",
   "includes": [],
   "outline": [
    {
     "line": 13,
     "kind": "class",
     "name": "AdamOptimizer"
    },
    {
     "line": 28,
     "kind": "function",
     "name": "AdamOptimizer",
     "signature": "explicit AdamOptimizer( double learning_rate = 0.01, double b1 = 0.9, double b2 = 0.999, double eps = 1e-8, double d = 1e-5, double aw = 0.5 );"
    },
    {
     "line": 38,
     "kind": "function",
     "name": "reset",
     "signature": "void reset();"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "compute_gradient",
     "signature": "std::vector<double> compute_gradient(const Objective& f, const std::vector<double>& w);"
    },
    {
     "line": 45,
     "kind": "function",
     "name": "step",
     "signature": "std::vector<double> step(const Objective& f_loss, const std::vector<double>& w, const Objective& f_acc = nullptr);"
    }
   ],
   "code": "/**\n * @file optimizer.hpp\n * @brief Adam optimizer with a finite-difference gradient (the model has no analytic gradient).\n */\n#ifndef OPTIMIZER_HPP\n#define OPTIMIZER_HPP\n\n#include <functional>\n#include <vector>\n\nnamespace qml {\n\nclass AdamOptimizer {\npublic:\n    using Objective = std::function<double(const std::vector<double>&)>;\n\n    double lr;          ///< learning rate\n    double beta1;       ///< decay of the first-moment estimate\n    double beta2;       ///< decay of the second-moment estimate\n    double epsilon;     ///< numerical stabilizer of the update\n    double delta;       ///< finite-difference step\n    double acc_weight;  ///< weight of the accuracy term when an accuracy function is given\n\n    int t = 0;                ///< number of steps taken\n    std::vector<double> m;    ///< first-moment estimate\n    std::vector<double> v;    ///< second-moment estimate\n\n    explicit AdamOptimizer(\n        double learning_rate = 0.01,\n        double b1 = 0.9,\n        double b2 = 0.999,\n        double eps = 1e-8,\n        double d = 1e-5,\n        double aw = 0.5\n    );\n\n    /// Forgets the moment estimates and the step counter.\n    void reset();\n\n    /// Central finite-difference gradient of `f` at `w`.\n    std::vector<double> compute_gradient(const Objective& f, const std::vector<double>& w);\n\n    /// One Adam step minimizing `f_loss` (minus `acc_weight * f_acc` when `f_acc` is given).\n    /// Returns the updated weights; `w` is left untouched.\n    std::vector<double> step(const Objective& f_loss, const std::vector<double>& w, const Objective& f_acc = nullptr);\n};\n\n}  // namespace qml\n\n#endif  // OPTIMIZER_HPP\n"
  },
  {
   "path": "include/quantum_circuit.hpp",
   "name": "quantum_circuit.hpp",
   "stem": "quantum_circuit",
   "kind": "header",
   "lines": 135,
   "brief": "Text circuits: parsing, gate registry (including composite gates) and simulation.",
   "includes": [
    "quantum_doors",
    "quantum_entangling_gate",
    "quantum_types"
   ],
   "outline": [
    {
     "line": 33,
     "kind": "struct",
     "name": "ParamSpec"
    },
    {
     "line": 39,
     "kind": "function",
     "name": "ParamSpec",
     "signature": "explicit ParamSpec(double value = 0.0) : type(Type::Value), val(value)"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "make_var",
     "signature": "static ParamSpec make_var()"
    },
    {
     "line": 42,
     "kind": "function",
     "name": "make_feature",
     "signature": "static ParamSpec make_feature()"
    },
    {
     "line": 45,
     "kind": "function",
     "name": "ParamSpec",
     "signature": "explicit ParamSpec(Type t) : type(t), val(0.0)"
    },
    {
     "line": 49,
     "kind": "struct",
     "name": "CircuitNode"
    },
    {
     "line": 60,
     "kind": "class",
     "name": "QuantumCircuit"
    },
    {
     "line": 65,
     "kind": "function",
     "name": "init_default_gates",
     "signature": "static void init_default_gates();"
    },
    {
     "line": 69,
     "kind": "function",
     "name": "add_door",
     "signature": "static void add_door(const std::string& new_gate_name, const std::string& combination_str);"
    },
    {
     "line": 72,
     "kind": "function",
     "name": "add_door",
     "signature": "static void add_door(const std::string& new_gate_name, const Matrix2x2& mat);"
    },
    {
     "line": 75,
     "kind": "function",
     "name": "add_door",
     "signature": "static void add_door(const std::string& new_gate_name, Gate1QFunc func);"
    },
    {
     "line": 78,
     "kind": "function",
     "name": "clear_gates",
     "signature": "static void clear_gates();"
    },
    {
     "line": 81,
     "kind": "function",
     "name": "display_gates",
     "signature": "static void display_gates();"
    },
    {
     "line": 84,
     "kind": "function",
     "name": "parse_token",
     "signature": "static CircuitNode parse_token(const std::string& token);"
    },
    {
     "line": 88,
     "kind": "function",
     "name": "QuantumCircuit",
     "signature": "explicit QuantumCircuit(const std::string& code);"
    },
    {
     "line": 90,
     "kind": "function",
     "name": "num_qubits",
     "signature": "int num_qubits() const"
    },
    {
     "line": 91,
     "kind": "function",
     "name": "get_programme",
     "signature": "const std::string& get_programme() const"
    },
    {
     "line": 94,
     "kind": "function",
     "name": "get_grid",
     "signature": "const std::vector<std::vector<CircuitNode>>& get_grid() const"
    },
    {
     "line": 97,
     "kind": "function",
     "name": "count_variables",
     "signature": "int count_variables() const;"
    },
    {
     "line": 98,
     "kind": "function",
     "name": "count_features",
     "signature": "int count_features() const;"
    },
    {
     "line": 101,
     "kind": "function",
     "name": "replace_values",
     "signature": "void replace_values(const std::vector<double>& new_values);"
    },
    {
     "line": 104,
     "kind": "function",
     "name": "apply_circuit",
     "signature": "std::vector<QubitState> apply_circuit();"
    },
    {
     "line": 107,
     "kind": "function",
     "name": "get_draw_string",
     "signature": "std::string get_draw_string(const std::vector<std::string>& measurement_labels ="
    },
    {
     "line": 108,
     "kind": "function",
     "name": "draw",
     "signature": "void draw(const std::vector<std::string>& measurement_labels ="
    },
    {
     "line": 114,
     "kind": "struct",
     "name": "GateRegistry"
    },
    {
     "line": 119,
     "kind": "function",
     "name": "registry",
     "signature": "static GateRegistry& registry();"
    },
    {
     "line": 121,
     "kind": "function",
     "name": "build_grid",
     "signature": "void build_grid();"
    },
    {
     "line": 122,
     "kind": "function",
     "name": "count_params",
     "signature": "int count_params(ParamSpec::Type type) const;"
    },
    {
     "line": 123,
     "kind": "function",
     "name": "apply_single_qubit_gate",
     "signature": "void apply_single_qubit_gate(int wire, const CircuitNode& node);"
    },
    {
     "line": 124,
     "kind": "function",
     "name": "apply_entangling_group",
     "signature": "void apply_entangling_group(const std::string& gate_name, std::vector<std::pair<int, int>> group);"
    }
   ],
   "code": "/**\n * @file quantum_circuit.hpp\n * @brief Text circuits: parsing, gate registry (including composite gates) and simulation.\n *\n * A circuit is written one wire per line, gates separated by '-':\n *\n *     W(v,v,v)-S(x)-W(v,v,v)\n *\n * `v` is a trainable parameter, `x` an input feature. Entangling gates carry a marker\n * (`CNOT#1` on the control wire, `CNOT#2` on the target wire, same column).\n *\n * As in the notebooks' `apply_circuit`, the 4 amplitudes returned by a two-qubit gate are cut into\n * two halves, one per wire; the halves are not renormalized. Entangling gates of a column must\n * therefore involve exactly two wires (the three-qubit gates are matrix functions of\n * `QuantumEntanglingGate`, not circuit gates).\n */\n#ifndef QUANTUM_CIRCUIT_HPP\n#define QUANTUM_CIRCUIT_HPP\n\n#include <functional>\n#include <map>\n#include <string>\n#include <utility>\n#include <vector>\n\n#include \"quantum_doors.hpp\"\n#include \"quantum_entangling_gate.hpp\"\n#include \"quantum_types.hpp\"\n\nnamespace qml {\n\n/// Argument of a gate: a fixed number, a trainable variable ('v' / 'θ') or an input feature ('x').\nstruct ParamSpec {\n    enum class Type { Value, Variable, Feature };\n\n    Type type;\n    double val;  ///< meaningful for `Type::Value` only\n\n    explicit ParamSpec(double value = 0.0) : type(Type::Value), val(value) {}\n\n    static ParamSpec make_var() { return ParamSpec(Type::Variable); }\n    static ParamSpec make_feature() { return ParamSpec(Type::Feature); }\n\nprivate:\n    explicit ParamSpec(Type t) : type(t), val(0.0) {}\n};\n\n/// One gate placed on a wire (one cell of the circuit grid).\nstruct CircuitNode {\n    std::string gate_name;\n    std::vector<ParamSpec> param_specs;\n    std::vector<double> concrete_params;  ///< `param_specs` resolved to numbers by `replace_values`\n    int marker = 0;                       ///< entangling gates: 1 = control, 2 = target, ...\n    std::string original_token;\n};\n\nusing Gate1QFunc = std::function<QubitState(const QubitState&, const std::vector<double>&)>;\nusing Gate2QFunc = std::function<std::vector<Complex>(const QubitState&, const QubitState&)>;  ///< returns the 4 amplitudes\n\nclass QuantumCircuit {\npublic:\n    // --- Gate registry (shared by every circuit) ---\n\n    /// Registers the standard gates. Called automatically; calling it again does nothing.\n    static void init_default_gates();\n\n    /// Defines a composite gate from a chain such as \"RZ(v)-RY(v)-RZ(v)\".\n    /// Its parameters are consumed in order by the `v` / `x` arguments of the chain.\n    static void add_door(const std::string& new_gate_name, const std::string& combination_str);\n\n    /// Defines a gate from an explicit 2x2 matrix.\n    static void add_door(const std::string& new_gate_name, const Matrix2x2& mat);\n\n    /// Defines a gate from any callable.\n    static void add_door(const std::string& new_gate_name, Gate1QFunc func);\n\n    /// Removes every user-defined gate and restores the standard ones.\n    static void clear_gates();\n\n    /// Prints the table of registered gates.\n    static void display_gates();\n\n    /// Parses one token such as \"RX(v)\", \"S(x)\" or \"CNOT#1\".\n    static CircuitNode parse_token(const std::string& token);\n\n    // --- Circuit ---\n\n    explicit QuantumCircuit(const std::string& code);\n\n    int num_qubits() const { return num_qubits_; }\n    const std::string& get_programme() const { return general_programme_; }\n\n    /// Grid of gates indexed [wire][column].\n    const std::vector<std::vector<CircuitNode>>& get_grid() const { return grid_; }\n\n    /// Number of `v` / `x` arguments in the circuit.\n    int count_variables() const;\n    int count_features() const;\n\n    /// Sets the value of every `v` and `x` argument, in reading order (wire by wire, left to right).\n    void replace_values(const std::vector<double>& new_values);\n\n    /// Runs the circuit on |0...0> and returns the final state of every qubit.\n    std::vector<QubitState> apply_circuit();\n\n    /// ASCII drawing of the circuit; `measurement_labels` names the measure at the end of each wire.\n    std::string get_draw_string(const std::vector<std::string>& measurement_labels = {}) const;\n    void draw(const std::vector<std::string>& measurement_labels = {}) const;\n\nprivate:\n    /// Entangling gates of one column: gate name -> (wire, marker) pairs.\n    using EntanglingGroups = std::map<std::string, std::vector<std::pair<int, int>>>;\n\n    struct GateRegistry {\n        std::map<std::string, Gate1QFunc> one_qubit;\n        std::map<std::string, Gate2QFunc> two_qubit;\n        bool initialized = false;\n    };\n    static GateRegistry& registry();\n\n    void build_grid();\n    int count_params(ParamSpec::Type type) const;\n    void apply_single_qubit_gate(int wire, const CircuitNode& node);\n    void apply_entangling_group(const std::string& gate_name, std::vector<std::pair<int, int>> group);\n\n    std::string general_programme_;\n    int num_qubits_ = 0;\n    std::vector<QubitState> qubits_;\n    std::vector<std::vector<CircuitNode>> grid_;\n    std::vector<double> values_;\n};\n\n}  // namespace qml\n\n#endif  // QUANTUM_CIRCUIT_HPP\n"
  },
  {
   "path": "include/quantum_doors.hpp",
   "name": "quantum_doors.hpp",
   "stem": "quantum_doors",
   "kind": "header",
   "lines": 46,
   "brief": "Standard single-qubit gates (\"doors\"): Pauli, Hadamard, phase and rotation gates.",
   "includes": [
    "quantum_types"
   ],
   "outline": [
    {
     "line": 14,
     "kind": "class",
     "name": "QuantumDoor"
    },
    {
     "line": 17,
     "kind": "function",
     "name": "I",
     "signature": "static QubitState I(const QubitState& q);"
    },
    {
     "line": 18,
     "kind": "function",
     "name": "Pauli_X",
     "signature": "static QubitState Pauli_X(const QubitState& q);"
    },
    {
     "line": 19,
     "kind": "function",
     "name": "Pauli_Y",
     "signature": "static QubitState Pauli_Y(const QubitState& q);"
    },
    {
     "line": 20,
     "kind": "function",
     "name": "Pauli_Z",
     "signature": "static QubitState Pauli_Z(const QubitState& q);"
    },
    {
     "line": 21,
     "kind": "function",
     "name": "Hadamard",
     "signature": "static QubitState Hadamard(const QubitState& q);"
    },
    {
     "line": 22,
     "kind": "function",
     "name": "S",
     "signature": "static QubitState S(const QubitState& q); ///< phase gate: |1> -> i|1>"
    },
    {
     "line": 23,
     "kind": "function",
     "name": "T",
     "signature": "static QubitState T(const QubitState& q); ///< pi/8 gate: |1> -> e^(i*pi/4)|1>"
    },
    {
     "line": 26,
     "kind": "function",
     "name": "RX",
     "signature": "static QubitState RX(const QubitState& q, double theta);"
    },
    {
     "line": 27,
     "kind": "function",
     "name": "RY",
     "signature": "static QubitState RY(const QubitState& q, double theta);"
    },
    {
     "line": 28,
     "kind": "function",
     "name": "RZ",
     "signature": "static QubitState RZ(const QubitState& q, double theta);"
    },
    {
     "line": 31,
     "kind": "function",
     "name": "get_door_I",
     "signature": "static Matrix2x2 get_door_I();"
    },
    {
     "line": 32,
     "kind": "function",
     "name": "get_door_X",
     "signature": "static Matrix2x2 get_door_X();"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "get_door_Y",
     "signature": "static Matrix2x2 get_door_Y();"
    },
    {
     "line": 34,
     "kind": "function",
     "name": "get_door_Z",
     "signature": "static Matrix2x2 get_door_Z();"
    },
    {
     "line": 35,
     "kind": "function",
     "name": "get_door_Hadamard",
     "signature": "static Matrix2x2 get_door_Hadamard();"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "get_door_S",
     "signature": "static Matrix2x2 get_door_S();"
    },
    {
     "line": 37,
     "kind": "function",
     "name": "get_door_T",
     "signature": "static Matrix2x2 get_door_T();"
    },
    {
     "line": 39,
     "kind": "function",
     "name": "get_door_RX",
     "signature": "static Matrix2x2 get_door_RX(double theta);"
    },
    {
     "line": 40,
     "kind": "function",
     "name": "get_door_RY",
     "signature": "static Matrix2x2 get_door_RY(double theta);"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "get_door_RZ",
     "signature": "static Matrix2x2 get_door_RZ(double theta);"
    }
   ],
   "code": "/**\n * @file quantum_doors.hpp\n * @brief Standard single-qubit gates (\"doors\"): Pauli, Hadamard, phase and rotation gates.\n *\n * Each gate exists twice: applied to a qubit (`X(q)`) and as its unitary matrix (`get_door_X()`).\n */\n#ifndef QUANTUM_DOORS_HPP\n#define QUANTUM_DOORS_HPP\n\n#include \"quantum_types.hpp\"\n\nnamespace qml {\n\nclass QuantumDoor {\npublic:\n    // --- Gates applied to a qubit ---\n    static QubitState I(const QubitState& q);\n    static QubitState Pauli_X(const QubitState& q);\n    static QubitState Pauli_Y(const QubitState& q);\n    static QubitState Pauli_Z(const QubitState& q);\n    static QubitState Hadamard(const QubitState& q);\n    static QubitState S(const QubitState& q);  ///< phase gate: |1> -> i|1>\n    static QubitState T(const QubitState& q);  ///< pi/8 gate: |1> -> e^(i*pi/4)|1>\n\n    /// Rotations by `theta` radians around the X, Y and Z axes of the Bloch sphere.\n    static QubitState RX(const QubitState& q, double theta);\n    static QubitState RY(const QubitState& q, double theta);\n    static QubitState RZ(const QubitState& q, double theta);\n\n    // --- Unitary matrices ---\n    static Matrix2x2 get_door_I();\n    static Matrix2x2 get_door_X();\n    static Matrix2x2 get_door_Y();\n    static Matrix2x2 get_door_Z();\n    static Matrix2x2 get_door_Hadamard();\n    static Matrix2x2 get_door_S();\n    static Matrix2x2 get_door_T();\n\n    static Matrix2x2 get_door_RX(double theta);\n    static Matrix2x2 get_door_RY(double theta);\n    static Matrix2x2 get_door_RZ(double theta);\n};\n\n}  // namespace qml\n\n#endif  // QUANTUM_DOORS_HPP\n"
  },
  {
   "path": "include/quantum_encoding.hpp",
   "name": "quantum_encoding.hpp",
   "stem": "quantum_encoding",
   "kind": "header",
   "lines": 49,
   "brief": "Data-encoding building blocks: G (encoding), R / W (trainable rotations) and the U layer stack.",
   "includes": [
    "quantum_doors",
    "quantum_types"
   ],
   "outline": [
    {
     "line": 16,
     "kind": "class",
     "name": "QuantumEncoding"
    },
    {
     "line": 21,
     "kind": "function",
     "name": "Hamiltonian",
     "signature": "static Matrix2x2 Hamiltonian(PauliOp pauli);"
    },
    {
     "line": 24,
     "kind": "function",
     "name": "G",
     "signature": "static QubitState G(const QubitState& q, double x, PauliOp op = PauliOp::X);"
    },
    {
     "line": 27,
     "kind": "function",
     "name": "R",
     "signature": "static QubitState R(const QubitState& q, double phi, double theta, double omega);"
    },
    {
     "line": 30,
     "kind": "function",
     "name": "W",
     "signature": "static QubitState W(const QubitState& q, const std::array<double, 3>& theta);"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "W_conjuguee",
     "signature": "static QubitState W_conjuguee(const QubitState& q, const std::array<double, 3>& theta);"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "U",
     "signature": "static QubitState U(const QubitState& q, const std::vector<std::array<double, 3>>& weights, const std::vector<double>& X);"
    },
    {
     "line": 39,
     "kind": "function",
     "name": "get_door_R",
     "signature": "static Matrix2x2 get_door_R(double phi, double theta, double omega);"
    },
    {
     "line": 40,
     "kind": "function",
     "name": "get_door_W",
     "signature": "static Matrix2x2 get_door_W(const std::array<double, 3>& theta);"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "get_door_W_conjuguee",
     "signature": "static Matrix2x2 get_door_W_conjuguee(const std::array<double, 3>& theta);"
    },
    {
     "line": 44,
     "kind": "function",
     "name": "x_tilde",
     "signature": "static double x_tilde(double gamma, double x)"
    }
   ],
   "code": "/**\n * @file quantum_encoding.hpp\n * @brief Data-encoding building blocks: G (encoding), R / W (trainable rotations) and the U layer stack.\n */\n#ifndef QUANTUM_ENCODING_HPP\n#define QUANTUM_ENCODING_HPP\n\n#include <array>\n#include <vector>\n\n#include \"quantum_doors.hpp\"\n#include \"quantum_types.hpp\"\n\nnamespace qml {\n\nclass QuantumEncoding {\npublic:\n    enum class PauliOp { X, Y, Z };\n\n    /// Hamiltonian H = 0.5 * Pauli, the generator of the encoding gate G.\n    static Matrix2x2 Hamiltonian(PauliOp pauli);\n\n    /// Encoding gate G: e^(i * x * H), a rotation of angle `x` around the chosen Pauli axis.\n    static QubitState G(const QubitState& q, double x, PauliOp op = PauliOp::X);\n\n    /// General rotation: RZ(omega), then RY(theta), then RZ(phi).\n    static QubitState R(const QubitState& q, double phi, double theta, double omega);\n\n    /// Trainable rotation W(theta) = R(theta[0], theta[1], theta[2]).\n    static QubitState W(const QubitState& q, const std::array<double, 3>& theta);\n\n    /// Inverse of W: W(-theta[2], -theta[1], -theta[0]).\n    static QubitState W_conjuguee(const QubitState& q, const std::array<double, 3>& theta);\n\n    /// Layer stack: for every weight set W, alternates W and G(x) over all features, then a final W.\n    static QubitState U(const QubitState& q, const std::vector<std::array<double, 3>>& weights, const std::vector<double>& X);\n\n    // --- Unitary matrices ---\n    static Matrix2x2 get_door_R(double phi, double theta, double omega);\n    static Matrix2x2 get_door_W(const std::array<double, 3>& theta);\n    static Matrix2x2 get_door_W_conjuguee(const std::array<double, 3>& theta);\n\n    /// Scaled feature: gamma * x.\n    static double x_tilde(double gamma, double x) { return gamma * x; }\n};\n\n}  // namespace qml\n\n#endif  // QUANTUM_ENCODING_HPP\n"
  },
  {
   "path": "include/quantum_entangling_gate.hpp",
   "name": "quantum_entangling_gate.hpp",
   "stem": "quantum_entangling_gate",
   "kind": "header",
   "lines": 43,
   "brief": "Two- and three-qubit gates (CNOT, CZ, SWAP, ISWAP, CCNOT, CSWAP, GHZ).",
   "includes": [
    "quantum_types"
   ],
   "outline": [
    {
     "line": 18,
     "kind": "class",
     "name": "QuantumEntanglingGate"
    },
    {
     "line": 21,
     "kind": "function",
     "name": "CNOT",
     "signature": "static std::vector<Complex> CNOT(const QubitState& q_control, const QubitState& q_target);"
    },
    {
     "line": 22,
     "kind": "function",
     "name": "CZ",
     "signature": "static std::vector<Complex> CZ(const QubitState& q_control, const QubitState& q_target);"
    },
    {
     "line": 23,
     "kind": "function",
     "name": "SWAP",
     "signature": "static std::vector<Complex> SWAP(const QubitState& q1, const QubitState& q2);"
    },
    {
     "line": 24,
     "kind": "function",
     "name": "ISWAP",
     "signature": "static std::vector<Complex> ISWAP(const QubitState& q1, const QubitState& q2);"
    },
    {
     "line": 27,
     "kind": "function",
     "name": "CCNOT",
     "signature": "static std::vector<Complex> CCNOT(const QubitState& qc1, const QubitState& qc2, const QubitState& qt);"
    },
    {
     "line": 28,
     "kind": "function",
     "name": "CSWAP",
     "signature": "static std::vector<Complex> CSWAP(const QubitState& qc, const QubitState& qt1, const QubitState& qt2);"
    },
    {
     "line": 29,
     "kind": "function",
     "name": "GHZ",
     "signature": "static std::vector<Complex> GHZ(const QubitState& q1, const QubitState& q2, const QubitState& q3);"
    },
    {
     "line": 32,
     "kind": "function",
     "name": "get_door_CNOT",
     "signature": "static Matrix4x4 get_door_CNOT();"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "get_door_CZ",
     "signature": "static Matrix4x4 get_door_CZ();"
    },
    {
     "line": 34,
     "kind": "function",
     "name": "get_door_SWAP",
     "signature": "static Matrix4x4 get_door_SWAP();"
    },
    {
     "line": 35,
     "kind": "function",
     "name": "get_door_ISWAP",
     "signature": "static Matrix4x4 get_door_ISWAP();"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "get_door_CCNOT",
     "signature": "static Matrix8x8 get_door_CCNOT();"
    },
    {
     "line": 37,
     "kind": "function",
     "name": "get_door_CSWAP",
     "signature": "static Matrix8x8 get_door_CSWAP();"
    },
    {
     "line": 38,
     "kind": "function",
     "name": "get_door_GHZ",
     "signature": "static Matrix8x8 get_door_GHZ();"
    }
   ],
   "code": "/**\n * @file quantum_entangling_gate.hpp\n * @brief Two- and three-qubit gates (CNOT, CZ, SWAP, ISWAP, CCNOT, CSWAP, GHZ).\n *\n * A gate is applied to the Kronecker product of its qubits and returns the resulting state vector\n * (4 amplitudes for two qubits, 8 for three), like the notebooks' `quantum_entangling_gate` module.\n * Cutting that vector back into one state per wire is the job of the circuit (see quantum_circuit.hpp).\n */\n#ifndef QUANTUM_ENTANGLING_GATE_HPP\n#define QUANTUM_ENTANGLING_GATE_HPP\n\n#include <vector>\n\n#include \"quantum_types.hpp\"\n\nnamespace qml {\n\nclass QuantumEntanglingGate {\npublic:\n    // --- Two-qubit gates: the 4 amplitudes of the resulting |q1 q2> ---\n    static std::vector<Complex> CNOT(const QubitState& q_control, const QubitState& q_target);\n    static std::vector<Complex> CZ(const QubitState& q_control, const QubitState& q_target);\n    static std::vector<Complex> SWAP(const QubitState& q1, const QubitState& q2);\n    static std::vector<Complex> ISWAP(const QubitState& q1, const QubitState& q2);\n\n    // --- Three-qubit gates: the 8 amplitudes of the resulting |q1 q2 q3> ---\n    static std::vector<Complex> CCNOT(const QubitState& qc1, const QubitState& qc2, const QubitState& qt);\n    static std::vector<Complex> CSWAP(const QubitState& qc, const QubitState& qt1, const QubitState& qt2);\n    static std::vector<Complex> GHZ(const QubitState& q1, const QubitState& q2, const QubitState& q3);\n\n    // --- Unitary matrices ---\n    static Matrix4x4 get_door_CNOT();\n    static Matrix4x4 get_door_CZ();\n    static Matrix4x4 get_door_SWAP();\n    static Matrix4x4 get_door_ISWAP();\n    static Matrix8x8 get_door_CCNOT();\n    static Matrix8x8 get_door_CSWAP();\n    static Matrix8x8 get_door_GHZ();\n};\n\n}  // namespace qml\n\n#endif  // QUANTUM_ENTANGLING_GATE_HPP\n"
  },
  {
   "path": "include/quantum_model.hpp",
   "name": "quantum_model.hpp",
   "stem": "quantum_model",
   "kind": "header",
   "lines": 124,
   "brief": "Variational model: a circuit whose output is the sum of <Z> over the wires, trained with Adam.",
   "includes": [
    "optimizer",
    "quantum_circuit"
   ],
   "outline": [
    {
     "line": 22,
     "kind": "class",
     "name": "QuantumModel"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "simulate_circuit",
     "signature": "double simulate_circuit(const std::vector<double>& x, const std::vector<double>& w);"
    },
    {
     "line": 42,
     "kind": "function",
     "name": "simulate_circuit",
     "signature": "double simulate_circuit(const std::vector<double>& x);"
    },
    {
     "line": 43,
     "kind": "function",
     "name": "simulate_circuit",
     "signature": "double simulate_circuit(double x, const std::vector<double>& w);"
    },
    {
     "line": 44,
     "kind": "function",
     "name": "simulate_circuit",
     "signature": "double simulate_circuit(double x);"
    },
    {
     "line": 47,
     "kind": "function",
     "name": "first_qubit",
     "signature": "QubitState first_qubit(const std::vector<double>& x);"
    },
    {
     "line": 50,
     "kind": "function",
     "name": "forward",
     "signature": "std::vector<double> forward(const std::vector<std::vector<double>>& X);"
    },
    {
     "line": 51,
     "kind": "function",
     "name": "forward",
     "signature": "std::vector<double> forward(const std::vector<double>& x_values);"
    },
    {
     "line": 53,
     "kind": "function",
     "name": "predict",
     "signature": "double predict(double x);"
    },
    {
     "line": 54,
     "kind": "function",
     "name": "predict",
     "signature": "std::vector<double> predict(const std::vector<double>& x_values);"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "predict_grid",
     "signature": "std::pair<std::vector<double>, std::vector<double>> predict_grid(double x_min, double x_max, int num_points = 100);"
    },
    {
     "line": 62,
     "kind": "function",
     "name": "square_loss",
     "signature": "static double square_loss(const std::vector<double>& targets, const std::vector<double>& predictions);"
    },
    {
     "line": 64,
     "kind": "function",
     "name": "compute_loss",
     "signature": "double compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch, const std::vector<double>& w);"
    },
    {
     "line": 65,
     "kind": "function",
     "name": "compute_loss",
     "signature": "double compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch);"
    },
    {
     "line": 68,
     "kind": "function",
     "name": "accuracy",
     "signature": "static double accuracy(const std::vector<double>& targets, const std::vector<double>& predictions, double threshold = 0.1);"
    },
    {
     "line": 72,
     "kind": "function",
     "name": "load_weights",
     "signature": "void load_weights(const std::vector<double>& w);"
    },
    {
     "line": 75,
     "kind": "function",
     "name": "init_weights",
     "signature": "void init_weights(WeightInit mode, unsigned seed);"
    },
    {
     "line": 76,
     "kind": "function",
     "name": "get_weights",
     "signature": "const std::vector<double>& get_weights() const"
    },
    {
     "line": 79,
     "kind": "function",
     "name": "train_step",
     "signature": "void train_step(AdamOptimizer& opt, const std::vector<std::vector<double>>& X, const std::vector<double>& y, int batch_size, double& out_loss, double& out_acc);"
    },
    {
     "line": 83,
     "kind": "function",
     "name": "train",
     "signature": "void train(const std::vector<std::vector<double>>& X, const std::vector<double>& y, int steps = 100, double learning_rate = 0.1, int batch_size = 25, StepCallback callback = nullptr);"
    },
    {
     "line": 87,
     "kind": "function",
     "name": "train_function",
     "signature": "std::vector<double> train_function(std::function<double(double)> target_func, std::pair<double, double> linespace ="
    },
    {
     "line": 94,
     "kind": "struct",
     "name": "VarBinding"
    },
    {
     "line": 99,
     "kind": "function",
     "name": "parse_bindings",
     "signature": "void parse_bindings();"
    },
    {
     "line": 100,
     "kind": "function",
     "name": "run_circuit",
     "signature": "std::vector<QubitState> run_circuit(const std::vector<double>& x, const std::vector<double>& w);"
    },
    {
     "line": 101,
     "kind": "function",
     "name": "sample_batch",
     "signature": "std::vector<size_t> sample_batch(size_t dataset_size, size_t batch_size);"
    },
    {
     "line": 109,
     "kind": "function",
     "name": "approximate",
     "signature": "QuantumModel approximate( std::function<double(double)> target_function, const std::string& circuit, std::pair<double, double> linespace ="
    }
   ],
   "code": "/**\n * @file quantum_model.hpp\n * @brief Variational model: a circuit whose output is the sum of <Z> over the wires, trained with Adam.\n *\n * The `x` arguments of the circuit receive `gamma * feature`, where wire `k` reads feature `k`\n * (a single input value feeds every wire). The `v` arguments are the trainable weights.\n */\n#ifndef QUANTUM_MODEL_HPP\n#define QUANTUM_MODEL_HPP\n\n#include <functional>\n#include <random>\n#include <string>\n#include <utility>\n#include <vector>\n\n#include \"optimizer.hpp\"\n#include \"quantum_circuit.hpp\"\n\nnamespace qml {\n\nclass QuantumModel {\npublic:\n    using StepCallback = std::function<void(int step, double loss, double accuracy)>;\n\n    /// Initial weights: `Small` = 0.1 * N(0, 1) (notebook 12), `Wide` = 2*pi * U(0, 1) (notebook 6).\n    enum class WeightInit { Small, Wide };\n\n    std::string circuit_template;\n    double gamma;            ///< scale applied to the input features before encoding\n    bool with_predictor;     ///< true: read only wire 0 instead of summing every wire\n    int num_weights = 0;\n    std::vector<double> weights;\n    bool batch_with_replacement = false;  ///< true: mini-batches drawn with replacement, false: distinct samples\n\n    QuantumModel(const std::string& circuit_code, double gamma_val = 1.0, bool predictor = false);\n\n    // --- Inference ---\n\n    /// Circuit output for one input (one value per feature) and a given set of weights.\n    double simulate_circuit(const std::vector<double>& x, const std::vector<double>& w);\n    double simulate_circuit(const std::vector<double>& x);\n    double simulate_circuit(double x, const std::vector<double>& w);\n    double simulate_circuit(double x);\n\n    /// State of wire 0 after the circuit, normalized (for display: entangling gates leave it unnormalized).\n    QubitState first_qubit(const std::vector<double>& x);\n\n    /// Predictions for a batch of multidimensional inputs / for a list of 1D inputs.\n    std::vector<double> forward(const std::vector<std::vector<double>>& X);\n    std::vector<double> forward(const std::vector<double>& x_values);\n\n    double predict(double x);\n    std::vector<double> predict(const std::vector<double>& x_values);\n\n    /// Predictions on `num_points` evenly spaced inputs of [x_min, x_max]; returns (inputs, predictions).\n    std::pair<std::vector<double>, std::vector<double>> predict_grid(double x_min, double x_max, int num_points = 100);\n\n    // --- Metrics ---\n\n    /// Half of the mean squared error.\n    static double square_loss(const std::vector<double>& targets, const std::vector<double>& predictions);\n\n    double compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch, const std::vector<double>& w);\n    double compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch);\n\n    /// Share of predictions closer than `threshold` to their target.\n    static double accuracy(const std::vector<double>& targets, const std::vector<double>& predictions, double threshold = 0.1);\n\n    // --- Training ---\n\n    void load_weights(const std::vector<double>& w);\n\n    /// Draws new initial weights; the same seed always gives the same weights.\n    void init_weights(WeightInit mode, unsigned seed);\n    const std::vector<double>& get_weights() const { return weights; }\n\n    /// One Adam step on a random mini-batch; reports the batch loss and accuracy after the update.\n    void train_step(AdamOptimizer& opt, const std::vector<std::vector<double>>& X, const std::vector<double>& y,\n                    int batch_size, double& out_loss, double& out_acc);\n\n    /// Full training loop; keeps the weights of the step with the best batch accuracy.\n    void train(const std::vector<std::vector<double>>& X, const std::vector<double>& y,\n               int steps = 100, double learning_rate = 0.1, int batch_size = 25, StepCallback callback = nullptr);\n\n    /// Trains on `target_func` sampled at `number_points` points of `linespace`; returns the final predictions.\n    std::vector<double> train_function(std::function<double(double)> target_func,\n                                       std::pair<double, double> linespace = {-6.0, 6.0}, int number_points = 100,\n                                       int steps = 100, double learning_rate = 0.3, int batch_size = 25,\n                                       StepCallback callback = nullptr);\n\nprivate:\n    /// Where an argument of the circuit takes its value from.\n    struct VarBinding {\n        int wire;\n        bool is_feature;  ///< true: `gamma * feature[wire]`, false: next trainable weight\n    };\n\n    void parse_bindings();\n    std::vector<QubitState> run_circuit(const std::vector<double>& x, const std::vector<double>& w);\n    std::vector<size_t> sample_batch(size_t dataset_size, size_t batch_size);\n\n    QuantumCircuit simulator_;\n    std::vector<VarBinding> var_bindings_;\n    std::mt19937 batch_rng_;\n};\n\n/// Builds a model and trains it on a target function (the notebooks' `approximate`).\nQuantumModel approximate(\n    std::function<double(double)> target_function,\n    const std::string& circuit,\n    std::pair<double, double> linespace = {-6.0, 6.0},\n    int number_points = 100,\n    double gamma = 2.0,\n    int steps = 100,\n    double learning_rate = 0.3,\n    int batch_size = 25,\n    bool with_predictor = false,\n    QuantumModel::StepCallback callback = nullptr\n);\n\n}  // namespace qml\n\n#endif  // QUANTUM_MODEL_HPP\n"
  },
  {
   "path": "include/quantum_types.hpp",
   "name": "quantum_types.hpp",
   "stem": "quantum_types",
   "kind": "header",
   "lines": 122,
   "brief": "Basic value types of the simulator: qubit state, gate matrices, Kronecker products.",
   "includes": [],
   "outline": [
    {
     "line": 25,
     "kind": "struct",
     "name": "QubitState"
    },
    {
     "line": 31,
     "kind": "function",
     "name": "norm",
     "signature": "double norm() const"
    },
    {
     "line": 34,
     "kind": "function",
     "name": "normalize",
     "signature": "void normalize()"
    },
    {
     "line": 43,
     "kind": "function",
     "name": "expval_z",
     "signature": "double expval_z() const"
    },
    {
     "line": 47,
     "kind": "struct",
     "name": "Matrix2x2"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "identity",
     "signature": "static Matrix2x2 identity()"
    },
    {
     "line": 60,
     "kind": "function",
     "name": "scaled",
     "signature": "Matrix2x2 scaled(double factor) const"
    },
    {
     "line": 84,
     "kind": "struct",
     "name": "StateMatrix"
    },
    {
     "line": 91,
     "kind": "function",
     "name": "result",
     "signature": "std::vector<Complex> result(N, Complex(0.0, 0.0));"
    },
    {
     "line": 105,
     "kind": "function",
     "name": "kron",
     "signature": "inline std::vector<Complex> kron(const QubitState& q1, const QubitState& q2)"
    },
    {
     "line": 110,
     "kind": "function",
     "name": "kron",
     "signature": "inline std::vector<Complex> kron(const QubitState& q1, const QubitState& q2, const QubitState& q3)"
    },
    {
     "line": 112,
     "kind": "function",
     "name": "result",
     "signature": "std::vector<Complex> result(8);"
    }
   ],
   "code": "/**\n * @file quantum_types.hpp\n * @brief Basic value types of the simulator: qubit state, gate matrices, Kronecker products.\n *\n * Every other module builds on these types. Nothing here depends on another project header.\n */\n#ifndef QUANTUM_TYPES_HPP\n#define QUANTUM_TYPES_HPP\n\n#include <cmath>\n#include <complex>\n#include <cstddef>\n#include <vector>\n\nnamespace qml {\n\nusing Complex = std::complex<double>;\n\nconstexpr double PI = 3.14159265358979323846;\n\n/// Amplitudes (or squared norms) below this value are treated as zero.\nconstexpr double NORM_EPSILON = 1e-12;\n\n/// State of one qubit: |psi> = c0|0> + c1|1>.\nstruct QubitState {\n    Complex c0;\n    Complex c1;\n\n    QubitState(Complex zero = 1.0, Complex one = 0.0) : c0(zero), c1(one) {}\n\n    double norm() const { return std::sqrt(std::norm(c0) + std::norm(c1)); }\n\n    /// Rescales the amplitudes to unit norm (a null state is left unchanged).\n    void normalize() {\n        const double n = norm();\n        if (n > NORM_EPSILON) {\n            c0 /= n;\n            c1 /= n;\n        }\n    }\n\n    /// Expectation value of the Pauli-Z observable: <Z> = |c0|^2 - |c1|^2.\n    double expval_z() const { return std::norm(c0) - std::norm(c1); }\n};\n\n/// 2x2 complex matrix: a single-qubit gate.\nstruct Matrix2x2 {\n    Complex m[2][2];\n\n    Matrix2x2() : m{} {}\n\n    Matrix2x2(Complex a00, Complex a01, Complex a10, Complex a11) {\n        m[0][0] = a00; m[0][1] = a01;\n        m[1][0] = a10; m[1][1] = a11;\n    }\n\n    static Matrix2x2 identity() { return Matrix2x2(1.0, 0.0, 0.0, 1.0); }\n\n    /// Returns this matrix with every entry multiplied by `factor`.\n    Matrix2x2 scaled(double factor) const {\n        return Matrix2x2(factor * m[0][0], factor * m[0][1], factor * m[1][0], factor * m[1][1]);\n    }\n\n    /// Matrix product.\n    Matrix2x2 operator*(const Matrix2x2& other) const {\n        Matrix2x2 result;\n        for (int i = 0; i < 2; ++i) {\n            for (int j = 0; j < 2; ++j) {\n                result.m[i][j] = m[i][0] * other.m[0][j] + m[i][1] * other.m[1][j];\n            }\n        }\n        return result;\n    }\n\n    /// Applies the gate to a qubit.\n    QubitState operator*(const QubitState& q) const {\n        return QubitState(m[0][0] * q.c0 + m[0][1] * q.c1,\n                          m[1][0] * q.c0 + m[1][1] * q.c1);\n    }\n};\n\n/// NxN complex matrix acting on a state vector of log2(N) qubits (entangling gates).\ntemplate <std::size_t N>\nstruct StateMatrix {\n    Complex m[N][N];\n\n    StateMatrix() : m{} {}\n\n    /// Applies the gate to a state vector of N amplitudes.\n    std::vector<Complex> operator*(const std::vector<Complex>& v) const {\n        std::vector<Complex> result(N, Complex(0.0, 0.0));\n        for (std::size_t i = 0; i < N; ++i) {\n            for (std::size_t j = 0; j < N; ++j) {\n                result[i] += m[i][j] * v[j];\n            }\n        }\n        return result;\n    }\n};\n\nusing Matrix4x4 = StateMatrix<4>;  ///< two-qubit gates\nusing Matrix8x8 = StateMatrix<8>;  ///< three-qubit gates\n\n/// Kronecker product of two qubits: the 4 amplitudes of |q1 q2>.\ninline std::vector<Complex> kron(const QubitState& q1, const QubitState& q2) {\n    return {q1.c0 * q2.c0, q1.c0 * q2.c1, q1.c1 * q2.c0, q1.c1 * q2.c1};\n}\n\n/// Kronecker product of three qubits: the 8 amplitudes of |q1 q2 q3>.\ninline std::vector<Complex> kron(const QubitState& q1, const QubitState& q2, const QubitState& q3) {\n    const std::vector<Complex> q12 = kron(q1, q2);\n    std::vector<Complex> result(8);\n    for (std::size_t i = 0; i < 4; ++i) {\n        result[2 * i]     = q12[i] * q3.c0;\n        result[2 * i + 1] = q12[i] * q3.c1;\n    }\n    return result;\n}\n\n}  // namespace qml\n\n#endif  // QUANTUM_TYPES_HPP\n"
  },
  {
   "path": "include/quantum_utils.hpp",
   "name": "quantum_utils.hpp",
   "stem": "quantum_utils",
   "kind": "header",
   "lines": 38,
   "brief": "Read-only helpers on a qubit state: Bloch angles and coordinates, probabilities, printing.",
   "includes": [
    "quantum_types"
   ],
   "outline": [
    {
     "line": 14,
     "kind": "class",
     "name": "QuantumUtils"
    },
    {
     "line": 17,
     "kind": "function",
     "name": "theta",
     "signature": "static double theta(const QubitState& q);"
    },
    {
     "line": 18,
     "kind": "function",
     "name": "theta_degre",
     "signature": "static double theta_degre(const QubitState& q);"
    },
    {
     "line": 21,
     "kind": "function",
     "name": "phi",
     "signature": "static double phi(const QubitState& q);"
    },
    {
     "line": 22,
     "kind": "function",
     "name": "phi_degre",
     "signature": "static double phi_degre(const QubitState& q);"
    },
    {
     "line": 25,
     "kind": "function",
     "name": "P0",
     "signature": "static double P0(const QubitState& q, bool as_percent = true);"
    },
    {
     "line": 26,
     "kind": "function",
     "name": "P1",
     "signature": "static double P1(const QubitState& q, bool as_percent = true);"
    },
    {
     "line": 29,
     "kind": "function",
     "name": "bloch_coordinates",
     "signature": "static std::tuple<double, double, double> bloch_coordinates(double theta_val, double phi_val);"
    },
    {
     "line": 30,
     "kind": "function",
     "name": "bloch_coordinates_qubit",
     "signature": "static std::tuple<double, double, double> bloch_coordinates_qubit(const QubitState& q);"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "show",
     "signature": "static void show(const QubitState& q);"
    }
   ],
   "code": "/**\n * @file quantum_utils.hpp\n * @brief Read-only helpers on a qubit state: Bloch angles and coordinates, probabilities, printing.\n */\n#ifndef QUANTUM_UTILS_HPP\n#define QUANTUM_UTILS_HPP\n\n#include <tuple>\n\n#include \"quantum_types.hpp\"\n\nnamespace qml {\n\nclass QuantumUtils {\npublic:\n    /// Polar angle of the Bloch vector: 2 * acos(|c0|), in radians / degrees.\n    static double theta(const QubitState& q);\n    static double theta_degre(const QubitState& q);\n\n    /// Azimuthal angle of the Bloch vector: arg(c1), in radians / degrees.\n    static double phi(const QubitState& q);\n    static double phi_degre(const QubitState& q);\n\n    /// Probability of measuring |0> / |1>: a percentage when `as_percent` is true, else in [0, 1].\n    static double P0(const QubitState& q, bool as_percent = true);\n    static double P1(const QubitState& q, bool as_percent = true);\n\n    /// Cartesian (x, y, z) point on the Bloch sphere.\n    static std::tuple<double, double, double> bloch_coordinates(double theta_val, double phi_val);\n    static std::tuple<double, double, double> bloch_coordinates_qubit(const QubitState& q);\n\n    /// Prints amplitudes, angles and probabilities on standard output.\n    static void show(const QubitState& q);\n};\n\n}  // namespace qml\n\n#endif  // QUANTUM_UTILS_HPP\n"
  },
  {
   "path": "include/wasm_api.hpp",
   "name": "wasm_api.hpp",
   "stem": "wasm_api",
   "kind": "header",
   "lines": 120,
   "brief": "C interface (extern \"C\") for WebAssembly: gate registration, model lifecycle, training and inference.",
   "includes": [],
   "outline": [
    {
     "line": 25,
     "kind": "function",
     "name": "wasm_add_door",
     "signature": "QML_EXPORT void wasm_add_door(const char* name, const char* combination);"
    },
    {
     "line": 28,
     "kind": "function",
     "name": "wasm_add_door_matrix",
     "signature": "QML_EXPORT void wasm_add_door_matrix( const char* name, double m00_r, double m00_i, double m01_r, double m01_i, double m10_r, double m10_i, double m11_r, double m11_i );"
    },
    {
     "line": 37,
     "kind": "function",
     "name": "wasm_clear_gates",
     "signature": "QML_EXPORT void wasm_clear_gates();"
    },
    {
     "line": 42,
     "kind": "function",
     "name": "wasm_create_model",
     "signature": "QML_EXPORT int wasm_create_model(const char* circuit_code, double gamma, int with_predictor);"
    },
    {
     "line": 43,
     "kind": "function",
     "name": "wasm_destroy_model",
     "signature": "QML_EXPORT void wasm_destroy_model(int handle);"
    },
    {
     "line": 46,
     "kind": "function",
     "name": "wasm_model_set_gamma",
     "signature": "QML_EXPORT void wasm_model_set_gamma(int handle, double gamma);"
    },
    {
     "line": 50,
     "kind": "function",
     "name": "wasm_model_get_num_weights",
     "signature": "QML_EXPORT int wasm_model_get_num_weights(int handle);"
    },
    {
     "line": 52,
     "kind": "function",
     "name": "wasm_model_get_weights",
     "signature": "QML_EXPORT void wasm_model_get_weights(int handle, double* out_weights);"
    },
    {
     "line": 53,
     "kind": "function",
     "name": "wasm_model_set_weights",
     "signature": "QML_EXPORT void wasm_model_set_weights(int handle, const double* in_weights, int count);"
    },
    {
     "line": 56,
     "kind": "function",
     "name": "wasm_model_init_weights",
     "signature": "QML_EXPORT void wasm_model_init_weights(int handle, int wide, unsigned seed);"
    },
    {
     "line": 61,
     "kind": "function",
     "name": "wasm_model_set_batch_replacement",
     "signature": "QML_EXPORT void wasm_model_set_batch_replacement(int handle, int with_replacement);"
    },
    {
     "line": 64,
     "kind": "function",
     "name": "wasm_model_reset_optimizer",
     "signature": "QML_EXPORT void wasm_model_reset_optimizer(int handle);"
    },
    {
     "line": 68,
     "kind": "function",
     "name": "wasm_model_train_step",
     "signature": "QML_EXPORT void wasm_model_train_step( int handle, const double* x_flat, const double* y, int n_samples, int dim, double lr, int batch_size, double* out_loss, double* out_acc );"
    },
    {
     "line": 81,
     "kind": "function",
     "name": "wasm_model_forward",
     "signature": "QML_EXPORT void wasm_model_forward( int handle, const double* x_flat, int n_samples, int dim, double* out_preds );"
    },
    {
     "line": 90,
     "kind": "function",
     "name": "wasm_model_first_qubit",
     "signature": "QML_EXPORT void wasm_model_first_qubit(int handle, const double* x, int dim, double* out4);"
    },
    {
     "line": 93,
     "kind": "function",
     "name": "wasm_model_predict_single",
     "signature": "QML_EXPORT double wasm_model_predict_single(int handle, double x);"
    },
    {
     "line": 96,
     "kind": "function",
     "name": "wasm_model_predict_grid",
     "signature": "QML_EXPORT void wasm_model_predict_grid( int handle, double x_min, double x_max, int n_points, double* out_preds );"
    },
    {
     "line": 108,
     "kind": "function",
     "name": "wasm_circuit_info",
     "signature": "QML_EXPORT int wasm_circuit_info(const char* circuit_code, int* out3);"
    },
    {
     "line": 111,
     "kind": "function",
     "name": "wasm_circuit_draw",
     "signature": "QML_EXPORT const char* wasm_circuit_draw(const char* circuit_code);"
    },
    {
     "line": 114,
     "kind": "function",
     "name": "wasm_benchmark_eval",
     "signature": "QML_EXPORT double wasm_benchmark_eval(int func_id, double x);"
    }
   ],
   "code": "/**\n * @file wasm_api.hpp\n * @brief C interface (extern \"C\") for WebAssembly: gate registration, model lifecycle, training and inference.\n *\n * Models are referred to by an integer handle (> 0). Every function tolerates an unknown handle or\n * a null pointer and then does nothing (or returns 0 / -1 / an empty string).\n */\n#ifndef WASM_API_HPP\n#define WASM_API_HPP\n\n#ifdef __EMSCRIPTEN__\n#include <emscripten.h>\n#define QML_EXPORT EMSCRIPTEN_KEEPALIVE\n#else\n#define QML_EXPORT\n#endif\n\n#ifdef __cplusplus\nextern \"C\" {\n#endif\n\n// --- Gate registration ---\n\n/// Registers a composite gate, e.g. name \"W\", combination \"RZ(v)-RY(v)-RZ(v)\".\nQML_EXPORT void wasm_add_door(const char* name, const char* combination);\n\n/// Registers a gate from its 2x2 complex matrix (real and imaginary part of each entry, row by row).\nQML_EXPORT void wasm_add_door_matrix(\n    const char* name,\n    double m00_r, double m00_i,\n    double m01_r, double m01_i,\n    double m10_r, double m10_i,\n    double m11_r, double m11_i\n);\n\n/// Removes the user-defined gates and restores the standard ones.\nQML_EXPORT void wasm_clear_gates();\n\n// --- Model lifecycle ---\n\n/// Creates a model; returns its handle (> 0), or -1 on error.\nQML_EXPORT int wasm_create_model(const char* circuit_code, double gamma, int with_predictor);\nQML_EXPORT void wasm_destroy_model(int handle);\n\n/// Scale applied to the input features before encoding (`gamma * x`).\nQML_EXPORT void wasm_model_set_gamma(int handle, double gamma);\n\n// --- Weights ---\n\nQML_EXPORT int wasm_model_get_num_weights(int handle);\n/// `out_weights` must hold `wasm_model_get_num_weights(handle)` values.\nQML_EXPORT void wasm_model_get_weights(int handle, double* out_weights);\nQML_EXPORT void wasm_model_set_weights(int handle, const double* in_weights, int count);\n\n/// Draws new initial weights and restarts the optimizer. `wide` = 0: 0.1 * N(0, 1), 1: 2*pi * U(0, 1).\nQML_EXPORT void wasm_model_init_weights(int handle, int wide, unsigned seed);\n\n// --- Training and inference ---\n\n/// Mini-batch drawing: 1 = with replacement, 0 = distinct samples (default).\nQML_EXPORT void wasm_model_set_batch_replacement(int handle, int with_replacement);\n\n/// Forgets the optimizer state (moment estimates and step counter).\nQML_EXPORT void wasm_model_reset_optimizer(int handle);\n\n/// One training step. `x_flat` holds n_samples * dim values (sample after sample), `y` holds n_samples values.\n/// The batch loss and accuracy are written to `out_loss` / `out_acc` when they are not null.\nQML_EXPORT void wasm_model_train_step(\n    int handle,\n    const double* x_flat,\n    const double* y,\n    int n_samples,\n    int dim,\n    double lr,\n    int batch_size,\n    double* out_loss,\n    double* out_acc\n);\n\n/// Predictions for n_samples inputs of `dim` values; `out_preds` must hold n_samples values.\nQML_EXPORT void wasm_model_forward(\n    int handle,\n    const double* x_flat,\n    int n_samples,\n    int dim,\n    double* out_preds\n);\n\n/// State of wire 0 (normalized) for one input of `dim` values: writes Re(c0), Im(c0), Re(c1), Im(c1) to `out4`.\nQML_EXPORT void wasm_model_first_qubit(int handle, const double* x, int dim, double* out4);\n\n/// Prediction for a single 1D input.\nQML_EXPORT double wasm_model_predict_single(int handle, double x);\n\n/// Predictions on n_points evenly spaced inputs of [x_min, x_max]; `out_preds` must hold n_points values.\nQML_EXPORT void wasm_model_predict_grid(\n    int handle,\n    double x_min,\n    double x_max,\n    int n_points,\n    double* out_preds\n);\n\n// --- Utilities ---\n\n/// Reads a circuit: writes its number of wires, of trainable arguments (`v`) and of input arguments (`x`)\n/// to `out3`. Returns 1, or 0 when the circuit cannot be read.\nQML_EXPORT int wasm_circuit_info(const char* circuit_code, int* out3);\n\n/// ASCII drawing of a circuit. The returned buffer is owned by the library and valid until the next call.\nQML_EXPORT const char* wasm_circuit_draw(const char* circuit_code);\n\n/// Reference function: 0 = sin, 1 = Fourier sum, 2 / 3 = complex sinusoids, 4 = polynomial (others return 0).\nQML_EXPORT double wasm_benchmark_eval(int func_id, double x);\n\n#ifdef __cplusplus\n}\n#endif\n\n#endif  // WASM_API_HPP\n"
  },
  {
   "path": "src/functions.cpp",
   "name": "functions.cpp",
   "stem": "functions",
   "kind": "source",
   "lines": 56,
   "brief": "Reference target functions used to benchmark the model.",
   "includes": [
    "functions"
   ],
   "outline": [
    {
     "line": 12,
     "kind": "function",
     "name": "BenchmarkFunctions::sin_func",
     "signature": "double BenchmarkFunctions::sin_func(double x)"
    },
    {
     "line": 16,
     "kind": "function",
     "name": "BenchmarkFunctions::coefficients_conjugue_symetrique",
     "signature": "double BenchmarkFunctions::coefficients_conjugue_symetrique(double x)"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "BenchmarkFunctions::sinusoidale_complexe",
     "signature": "double BenchmarkFunctions::sinusoidale_complexe(double x)"
    },
    {
     "line": 40,
     "kind": "function",
     "name": "BenchmarkFunctions::sinusoidale_complexe_2",
     "signature": "double BenchmarkFunctions::sinusoidale_complexe_2(double x)"
    },
    {
     "line": 44,
     "kind": "function",
     "name": "BenchmarkFunctions::sinusoidale_complexe_3",
     "signature": "double BenchmarkFunctions::sinusoidale_complexe_3(double x)"
    },
    {
     "line": 52,
     "kind": "function",
     "name": "BenchmarkFunctions::poly_approx",
     "signature": "double BenchmarkFunctions::poly_approx(double x)"
    }
   ],
   "code": "/**\n * @file functions.cpp\n * @brief Reference target functions used to benchmark the model.\n */\n#include \"functions.hpp\"\n\n#include <cmath>\n#include <complex>\n\nnamespace qml {\n\ndouble BenchmarkFunctions::sin_func(double x) {\n    return std::sin(x);\n}\n\ndouble BenchmarkFunctions::coefficients_conjugue_symetrique(double x) {\n    // Fourier sum over frequencies n = -5..5 with conjugate-symmetric coefficients (c_-n = conj(c_n)).\n    constexpr int MAX_FREQUENCY = 5;\n    constexpr double AMPLITUDE_SCALE = 0.65;\n\n    std::complex<double> sum = 0.0;\n    for (int n = -MAX_FREQUENCY; n <= MAX_FREQUENCY; ++n) {\n        std::complex<double> coefficient;\n        if (n < 0) {\n            coefficient = 2.0 * std::complex<double>(0.05, 0.05);\n        } else if (n == 0) {\n            coefficient = 0.0;\n        } else {\n            coefficient = 2.0 * std::complex<double>(0.05, -0.05);\n        }\n        sum += coefficient * std::exp(std::complex<double>(0.0, 2.0 * n * x));\n    }\n    return sum.real() * AMPLITUDE_SCALE;\n}\n\ndouble BenchmarkFunctions::sinusoidale_complexe(double x) {\n    return 0.5 * std::cos(2.0 * x) - 0.3 * std::sin(4.0 * x);\n}\n\ndouble BenchmarkFunctions::sinusoidale_complexe_2(double x) {\n    return 0.5 * std::cos(2.0 * x) - 0.3 * std::sin(4.0 * x) + 0.2 * std::sin(6.0 * x);\n}\n\ndouble BenchmarkFunctions::sinusoidale_complexe_3(double x) {\n    return 0.45 * std::cos(2.0 * x)\n         - 0.25 * std::sin(4.0 * x)\n         + 0.15 * std::cos(6.0 * x)\n         - 0.10 * std::sin(8.0 * x)\n         + 0.05 * std::cos(10.0 * x);\n}\n\ndouble BenchmarkFunctions::poly_approx(double x) {\n    return 0.1 + 0.8 * x - 0.4 * x * x + 0.3 * x * x * x;\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/optimizer.cpp",
   "name": "optimizer.cpp",
   "stem": "optimizer",
   "kind": "source",
   "lines": 62,
   "brief": "Adam optimizer with a central finite-difference gradient.",
   "includes": [
    "optimizer"
   ],
   "outline": [
    {
     "line": 14,
     "kind": "function",
     "name": "AdamOptimizer::reset",
     "signature": "void AdamOptimizer::reset()"
    },
    {
     "line": 20,
     "kind": "function",
     "name": "AdamOptimizer::compute_gradient",
     "signature": "std::vector<double> AdamOptimizer::compute_gradient(const Objective& f, const std::vector<double>& w)"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "AdamOptimizer::step",
     "signature": "std::vector<double> AdamOptimizer::step(const Objective& f_loss, const std::vector<double>& w, const Objective& f_acc)"
    }
   ],
   "code": "/**\n * @file optimizer.cpp\n * @brief Adam optimizer with a central finite-difference gradient.\n */\n#include \"optimizer.hpp\"\n\n#include <cmath>\n\nnamespace qml {\n\nAdamOptimizer::AdamOptimizer(double learning_rate, double b1, double b2, double eps, double d, double aw)\n    : lr(learning_rate), beta1(b1), beta2(b2), epsilon(eps), delta(d), acc_weight(aw) {}\n\nvoid AdamOptimizer::reset() {\n    t = 0;\n    m.clear();\n    v.clear();\n}\n\nstd::vector<double> AdamOptimizer::compute_gradient(const Objective& f, const std::vector<double>& w) {\n    std::vector<double> gradient(w.size(), 0.0);\n\n    for (std::size_t i = 0; i < w.size(); ++i) {\n        std::vector<double> w_plus = w;\n        std::vector<double> w_minus = w;\n        w_plus[i] += delta;\n        w_minus[i] -= delta;\n        gradient[i] = (f(w_plus) - f(w_minus)) / (2.0 * delta);\n    }\n    return gradient;\n}\n\nstd::vector<double> AdamOptimizer::step(const Objective& f_loss, const std::vector<double>& w, const Objective& f_acc) {\n    const std::size_t n = w.size();\n    if (m.size() != n) {\n        m.assign(n, 0.0);\n        v.assign(n, 0.0);\n    }\n    ++t;\n\n    // Minimize the loss, and maximize the accuracy when an accuracy function is provided.\n    const Objective objective = [&](const std::vector<double>& weights) {\n        return f_acc ? f_loss(weights) - acc_weight * f_acc(weights) : f_loss(weights);\n    };\n    const std::vector<double> gradient = compute_gradient(objective, w);\n\n    const double bias_correction_1 = 1.0 - std::pow(beta1, t);\n    const double bias_correction_2 = 1.0 - std::pow(beta2, t);\n\n    std::vector<double> updated(n);\n    for (std::size_t i = 0; i < n; ++i) {\n        m[i] = beta1 * m[i] + (1.0 - beta1) * gradient[i];\n        v[i] = beta2 * v[i] + (1.0 - beta2) * (gradient[i] * gradient[i]);\n\n        const double m_hat = m[i] / bias_correction_1;\n        const double v_hat = v[i] / bias_correction_2;\n        updated[i] = w[i] - lr * m_hat / (std::sqrt(v_hat) + epsilon);\n    }\n    return updated;\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_circuit.cpp",
   "name": "quantum_circuit.cpp",
   "stem": "quantum_circuit",
   "kind": "source",
   "lines": 425,
   "brief": "Circuit parsing, gate registry (standard and composite gates), simulation and ASCII drawing.",
   "includes": [
    "quantum_circuit"
   ],
   "outline": [
    {
     "line": 18,
     "kind": "function",
     "name": "trim",
     "signature": "std::string trim(const std::string& text)"
    },
    {
     "line": 26,
     "kind": "function",
     "name": "split_outside_parens",
     "signature": "std::vector<std::string> split_outside_parens(const std::string& text, char delimiter)"
    },
    {
     "line": 48,
     "kind": "function",
     "name": "is_identity_gate",
     "signature": "bool is_identity_gate(const std::string& name)"
    },
    {
     "line": 53,
     "kind": "function",
     "name": "fixed_gate",
     "signature": "Gate1QFunc fixed_gate(QubitState (*apply)(const QubitState&))"
    },
    {
     "line": 58,
     "kind": "function",
     "name": "rotation_gate",
     "signature": "Gate1QFunc rotation_gate(QubitState (*rotate)(const QubitState&, double))"
    },
    {
     "line": 64,
     "kind": "function",
     "name": "parse_param",
     "signature": "ParamSpec parse_param(const std::string& text)"
    },
    {
     "line": 75,
     "kind": "function",
     "name": "format_cell",
     "signature": "std::string format_cell(const CircuitNode& node)"
    },
    {
     "line": 109,
     "kind": "function",
     "name": "QuantumCircuit::registry",
     "signature": "QuantumCircuit::GateRegistry& QuantumCircuit::registry()"
    },
    {
     "line": 114,
     "kind": "function",
     "name": "QuantumCircuit::init_default_gates",
     "signature": "void QuantumCircuit::init_default_gates()"
    },
    {
     "line": 139,
     "kind": "function",
     "name": "QuantumCircuit::clear_gates",
     "signature": "void QuantumCircuit::clear_gates()"
    },
    {
     "line": 147,
     "kind": "function",
     "name": "QuantumCircuit::display_gates",
     "signature": "void QuantumCircuit::display_gates()"
    },
    {
     "line": 163,
     "kind": "function",
     "name": "QuantumCircuit::add_door",
     "signature": "void QuantumCircuit::add_door(const std::string& new_gate_name, const std::string& combination_str)"
    },
    {
     "line": 197,
     "kind": "function",
     "name": "QuantumCircuit::add_door",
     "signature": "void QuantumCircuit::add_door(const std::string& new_gate_name, const Matrix2x2& mat)"
    },
    {
     "line": 202,
     "kind": "function",
     "name": "QuantumCircuit::add_door",
     "signature": "void QuantumCircuit::add_door(const std::string& new_gate_name, Gate1QFunc func)"
    },
    {
     "line": 211,
     "kind": "function",
     "name": "QuantumCircuit::parse_token",
     "signature": "CircuitNode QuantumCircuit::parse_token(const std::string& raw_token)"
    },
    {
     "line": 254,
     "kind": "function",
     "name": "QuantumCircuit::build_grid",
     "signature": "void QuantumCircuit::build_grid()"
    },
    {
     "line": 287,
     "kind": "function",
     "name": "QuantumCircuit::count_params",
     "signature": "int QuantumCircuit::count_params(ParamSpec::Type type) const"
    },
    {
     "line": 298,
     "kind": "function",
     "name": "QuantumCircuit::count_variables",
     "signature": "int QuantumCircuit::count_variables() const"
    },
    {
     "line": 299,
     "kind": "function",
     "name": "QuantumCircuit::count_features",
     "signature": "int QuantumCircuit::count_features() const"
    },
    {
     "line": 301,
     "kind": "function",
     "name": "QuantumCircuit::replace_values",
     "signature": "void QuantumCircuit::replace_values(const std::vector<double>& new_values)"
    },
    {
     "line": 323,
     "kind": "function",
     "name": "QuantumCircuit::apply_single_qubit_gate",
     "signature": "void QuantumCircuit::apply_single_qubit_gate(int wire, const CircuitNode& node)"
    },
    {
     "line": 334,
     "kind": "function",
     "name": "QuantumCircuit::apply_entangling_group",
     "signature": "void QuantumCircuit::apply_entangling_group(const std::string& gate_name, std::vector<std::pair<int, int>> group)"
    },
    {
     "line": 357,
     "kind": "function",
     "name": "QuantumCircuit::apply_circuit",
     "signature": "std::vector<QubitState> QuantumCircuit::apply_circuit()"
    },
    {
     "line": 388,
     "kind": "function",
     "name": "QuantumCircuit::get_draw_string",
     "signature": "std::string QuantumCircuit::get_draw_string(const std::vector<std::string>& measurement_labels) const"
    },
    {
     "line": 421,
     "kind": "function",
     "name": "QuantumCircuit::draw",
     "signature": "void QuantumCircuit::draw(const std::vector<std::string>& measurement_labels) const"
    }
   ],
   "code": "/**\n * @file quantum_circuit.cpp\n * @brief Circuit parsing, gate registry (standard and composite gates), simulation and ASCII drawing.\n */\n#include \"quantum_circuit.hpp\"\n\n#include <algorithm>\n#include <cmath>\n#include <cstdlib>\n#include <iomanip>\n#include <iostream>\n#include <sstream>\n\nnamespace qml {\n\nnamespace {\n\nstd::string trim(const std::string& text) {\n    const std::size_t first = text.find_first_not_of(\" \\t\\r\\n\");\n    if (first == std::string::npos) return \"\";\n    const std::size_t last = text.find_last_not_of(\" \\t\\r\\n\");\n    return text.substr(first, last - first + 1);\n}\n\n/// Splits `text` on `delimiter`, ignoring delimiters inside parentheses; empty parts are dropped.\nstd::vector<std::string> split_outside_parens(const std::string& text, char delimiter) {\n    std::vector<std::string> parts;\n    std::string current;\n    int depth = 0;\n\n    const auto flush = [&]() {\n        const std::string part = trim(current);\n        if (!part.empty()) parts.push_back(part);\n        current.clear();\n    };\n\n    for (char ch : text) {\n        if (ch == '(') ++depth;\n        else if (ch == ')') --depth;\n\n        if (ch == delimiter && depth == 0) flush();\n        else current += ch;\n    }\n    flush();\n    return parts;\n}\n\nbool is_identity_gate(const std::string& name) {\n    return name == \"I\" || name == \"*\";\n}\n\n/// Gate without parameter, taken from a `QuantumDoor` function.\nGate1QFunc fixed_gate(QubitState (*apply)(const QubitState&)) {\n    return [apply](const QubitState& q, const std::vector<double>&) { return apply(q); };\n}\n\n/// Rotation gate: its angle is the first parameter (0 when missing).\nGate1QFunc rotation_gate(QubitState (*rotate)(const QubitState&, double)) {\n    return [rotate](const QubitState& q, const std::vector<double>& params) {\n        return rotate(q, params.empty() ? 0.0 : params[0]);\n    };\n}\n\nParamSpec parse_param(const std::string& text) {\n    if (text == \"v\" || text == \"θ\") return ParamSpec::make_var();\n    if (text == \"x\") return ParamSpec::make_feature();\n    if (text == \"pi\" || text == \"π\") return ParamSpec(PI);\n    // Leading number of the text (like JavaScript's parseFloat); anything unreadable counts as 0.\n    char* end = nullptr;\n    const double value = std::strtod(text.c_str(), &end);\n    return ParamSpec(end != text.c_str() && std::isfinite(value) ? value : 0.0);\n}\n\n/// Text of one circuit cell for the ASCII drawing, e.g. \"[RX(v)]\" or \"[CNOT(1)]\".\nstd::string format_cell(const CircuitNode& node) {\n    if (is_identity_gate(node.gate_name)) return \"[I]\";\n    if (node.marker > 0) return \"[\" + node.gate_name + \"(\" + std::to_string(node.marker) + \")]\";\n\n    std::string cell = \"[\" + node.gate_name;\n    if (!node.param_specs.empty()) {\n        cell += \"(\";\n        for (std::size_t i = 0; i < node.param_specs.size(); ++i) {\n            const ParamSpec& spec = node.param_specs[i];\n            if (i > 0) cell += \",\";\n            if (spec.type == ParamSpec::Type::Variable) {\n                cell += \"v\";\n            } else if (spec.type == ParamSpec::Type::Feature) {\n                cell += \"x\";\n            } else {\n                std::ostringstream value;\n                value << std::fixed << std::setprecision(2) << spec.val;\n                cell += value.str();\n            }\n        }\n        cell += \")\";\n    }\n    return cell + \"]\";\n}\n\nconstexpr std::size_t MIN_CELL_WIDTH = 3;\nconst char* const WIRE_DASH = \"—\";  // 3 bytes in UTF-8\n\n}  // namespace\n\n// ====================================================================\n// Gate registry\n// ====================================================================\n\nQuantumCircuit::GateRegistry& QuantumCircuit::registry() {\n    static GateRegistry instance;\n    return instance;\n}\n\nvoid QuantumCircuit::init_default_gates() {\n    GateRegistry& gates = registry();\n    if (gates.initialized) return;\n\n    gates.one_qubit[\"I\"] = fixed_gate(QuantumDoor::I);\n    gates.one_qubit[\"*\"] = gates.one_qubit[\"I\"];\n    gates.one_qubit[\"X\"] = fixed_gate(QuantumDoor::Pauli_X);\n    gates.one_qubit[\"Y\"] = fixed_gate(QuantumDoor::Pauli_Y);\n    gates.one_qubit[\"Z\"] = fixed_gate(QuantumDoor::Pauli_Z);\n    gates.one_qubit[\"H\"] = fixed_gate(QuantumDoor::Hadamard);\n    gates.one_qubit[\"S\"] = fixed_gate(QuantumDoor::S);\n    gates.one_qubit[\"T\"] = fixed_gate(QuantumDoor::T);\n    gates.one_qubit[\"RX\"] = rotation_gate(QuantumDoor::RX);\n    gates.one_qubit[\"RY\"] = rotation_gate(QuantumDoor::RY);\n    gates.one_qubit[\"RZ\"] = rotation_gate(QuantumDoor::RZ);\n\n    gates.two_qubit[\"CNOT\"] = QuantumEntanglingGate::CNOT;\n    gates.two_qubit[\"CX\"] = gates.two_qubit[\"CNOT\"];\n    gates.two_qubit[\"CZ\"] = QuantumEntanglingGate::CZ;\n    gates.two_qubit[\"SWAP\"] = QuantumEntanglingGate::SWAP;\n    gates.two_qubit[\"ISWAP\"] = QuantumEntanglingGate::ISWAP;\n\n    gates.initialized = true;\n}\n\nvoid QuantumCircuit::clear_gates() {\n    GateRegistry& gates = registry();\n    gates.one_qubit.clear();\n    gates.two_qubit.clear();\n    gates.initialized = false;\n    init_default_gates();\n}\n\nvoid QuantumCircuit::display_gates() {\n    init_default_gates();\n    const GateRegistry& gates = registry();\n\n    const auto print_rows = [](const auto& gate_map, const char* description) {\n        for (const auto& entry : gate_map) {\n            std::cout << \"| \" << std::left << std::setw(8) << entry.first << \" | \" << std::setw(45) << description << \" |\\n\";\n        }\n    };\n\n    std::cout << \"| Name     | Type                                          |\\n\"\n              << \"|----------|-----------------------------------------------|\\n\";\n    print_rows(gates.one_qubit, \"1-Qubit Gate\");\n    print_rows(gates.two_qubit, \"2-Qubit Entangling Gate\");\n}\n\nvoid QuantumCircuit::add_door(const std::string& new_gate_name, const std::string& combination_str) {\n    init_default_gates();\n\n    std::vector<CircuitNode> steps;\n    for (const std::string& token : split_outside_parens(combination_str, '-')) {\n        steps.push_back(parse_token(token));\n    }\n\n    // The composite gate receives one value per `v` / `x` argument of its steps, in order.\n    registry().one_qubit[new_gate_name] = [steps](const QubitState& q, const std::vector<double>& params) {\n        QubitState state = q;\n        std::size_t next_param = 0;\n\n        for (const CircuitNode& step : steps) {\n            std::vector<double> actual_params;\n            for (const ParamSpec& spec : step.param_specs) {\n                if (spec.type == ParamSpec::Type::Value) {\n                    actual_params.push_back(spec.val);\n                } else {\n                    actual_params.push_back(next_param < params.size() ? params[next_param++] : 0.0);\n                }\n            }\n\n            const auto gate = registry().one_qubit.find(step.gate_name);\n            if (gate != registry().one_qubit.end()) {\n                state = gate->second(state, actual_params);\n            } else {\n                std::cerr << \"Warning: gate '\" << step.gate_name << \"' not found in the 1-qubit gates\\n\";\n            }\n        }\n        return state;\n    };\n}\n\nvoid QuantumCircuit::add_door(const std::string& new_gate_name, const Matrix2x2& mat) {\n    init_default_gates();\n    registry().one_qubit[new_gate_name] = [mat](const QubitState& q, const std::vector<double>&) { return mat * q; };\n}\n\nvoid QuantumCircuit::add_door(const std::string& new_gate_name, Gate1QFunc func) {\n    init_default_gates();\n    registry().one_qubit[new_gate_name] = std::move(func);\n}\n\n// ====================================================================\n// Parsing\n// ====================================================================\n\nCircuitNode QuantumCircuit::parse_token(const std::string& raw_token) {\n    CircuitNode node;\n    std::string token = trim(raw_token);\n    if (token.empty()) return node;\n\n    // A token may be wrapped in brackets: \"[RX(v)]\".\n    if (token.front() == '[' && token.back() == ']') {\n        token = trim(token.substr(1, token.size() - 2));\n    }\n    node.original_token = token;\n\n    // Entangling gate marker: \"CX#1\" (control), \"CX#2\" (target).\n    const std::size_t hash = token.find('#');\n    if (hash != std::string::npos) {\n        node.gate_name = trim(token.substr(0, hash));\n        const long marker = std::strtol(trim(token.substr(hash + 1)).c_str(), nullptr, 10);\n        node.marker = marker > 0 ? static_cast<int>(marker) : 1;  // unreadable marker: first wire\n        return node;\n    }\n\n    // Arguments: \"RX(v)\", \"W(v,v,v)\", \"S(x)\".\n    const std::size_t open = token.find('(');\n    const std::size_t close = token.rfind(')');\n    if (open == std::string::npos || close == std::string::npos || close < open) {\n        node.gate_name = token;\n        return node;\n    }\n\n    node.gate_name = trim(token.substr(0, open));\n    for (const std::string& arg : split_outside_parens(token.substr(open + 1, close - open - 1), ',')) {\n        node.param_specs.push_back(parse_param(arg));\n    }\n    return node;\n}\n\nQuantumCircuit::QuantumCircuit(const std::string& code)\n    : general_programme_(code) {\n    init_default_gates();\n    build_grid();\n    values_.assign(count_variables(), 0.0);\n    replace_values(values_);\n}\n\nvoid QuantumCircuit::build_grid() {\n    std::vector<std::string> wires;\n    std::istringstream stream(general_programme_);\n    for (std::string line; std::getline(stream, line);) {\n        const std::string wire = trim(line);\n        if (!wire.empty()) wires.push_back(wire);\n    }\n\n    num_qubits_ = static_cast<int>(wires.size());\n    qubits_.assign(num_qubits_, QubitState(1.0, 0.0));\n    grid_.clear();\n\n    std::size_t max_columns = 0;\n    for (const std::string& wire : wires) {\n        std::vector<CircuitNode> row;\n        for (const std::string& token : split_outside_parens(wire, '-')) {\n            row.push_back(parse_token(token));\n        }\n        max_columns = std::max(max_columns, row.size());\n        grid_.push_back(std::move(row));\n    }\n\n    // Pad short wires with identity gates so that every wire has the same number of columns.\n    for (auto& row : grid_) {\n        while (row.size() < max_columns) {\n            CircuitNode identity;\n            identity.gate_name = \"I\";\n            identity.original_token = \"I\";\n            row.push_back(identity);\n        }\n    }\n}\n\nint QuantumCircuit::count_params(ParamSpec::Type type) const {\n    int count = 0;\n    for (const auto& row : grid_) {\n        for (const CircuitNode& node : row) {\n            count += static_cast<int>(std::count_if(node.param_specs.begin(), node.param_specs.end(),\n                                                    [type](const ParamSpec& spec) { return spec.type == type; }));\n        }\n    }\n    return count;\n}\n\nint QuantumCircuit::count_variables() const { return count_params(ParamSpec::Type::Variable); }\nint QuantumCircuit::count_features() const { return count_params(ParamSpec::Type::Feature); }\n\nvoid QuantumCircuit::replace_values(const std::vector<double>& new_values) {\n    values_ = new_values;\n    std::size_t next_value = 0;\n\n    for (auto& row : grid_) {\n        for (CircuitNode& node : row) {\n            node.concrete_params.clear();\n            for (const ParamSpec& spec : node.param_specs) {\n                if (spec.type == ParamSpec::Type::Value) {\n                    node.concrete_params.push_back(spec.val);\n                } else {  // variable or feature: takes the next value, 0 when the values run out\n                    node.concrete_params.push_back(next_value < new_values.size() ? new_values[next_value++] : 0.0);\n                }\n            }\n        }\n    }\n}\n\n// ====================================================================\n// Simulation\n// ====================================================================\n\nvoid QuantumCircuit::apply_single_qubit_gate(int wire, const CircuitNode& node) {\n    if (is_identity_gate(node.gate_name)) return;\n\n    const auto gate = registry().one_qubit.find(node.gate_name);\n    if (gate == registry().one_qubit.end()) {\n        std::cerr << \"Warning: gate '\" << node.gate_name << \"' not recognized\\n\";\n        return;\n    }\n    qubits_[wire] = gate->second(qubits_[wire], node.concrete_params);\n}\n\nvoid QuantumCircuit::apply_entangling_group(const std::string& gate_name, std::vector<std::pair<int, int>> group) {\n    if (group.size() != 2) {\n        std::cerr << \"Warning: gate '\" << gate_name << \"' must be applied to exactly 2 wires in a column, found \"\n                  << group.size() << \"\\n\";\n        return;\n    }\n\n    const auto gate = registry().two_qubit.find(gate_name);\n    if (gate == registry().two_qubit.end()) {\n        std::cerr << \"Warning: 2Q gate '\" << gate_name << \"' not found\\n\";\n        return;\n    }\n\n    // Marker order gives the argument order: 1 = control, 2 = target.\n    std::sort(group.begin(), group.end(), [](const auto& a, const auto& b) { return a.second < b.second; });\n    const int first = group[0].first, second = group[1].first;\n\n    // The 4 amplitudes are cut into two halves, one per wire (np.split in the notebooks).\n    const std::vector<Complex> result = gate->second(qubits_[first], qubits_[second]);\n    qubits_[first] = QubitState(result[0], result[1]);\n    qubits_[second] = QubitState(result[2], result[3]);\n}\n\nstd::vector<QubitState> QuantumCircuit::apply_circuit() {\n    qubits_.assign(num_qubits_, QubitState(1.0, 0.0));\n    if (num_qubits_ == 0 || grid_.empty()) return qubits_;\n\n    const std::size_t columns = grid_[0].size();\n    for (std::size_t col = 0; col < columns; ++col) {\n        // Entangling gates of this column, grouped by gate name.\n        EntanglingGroups groups;\n        std::vector<bool> is_entangled(num_qubits_, false);\n        for (int wire = 0; wire < num_qubits_; ++wire) {\n            const CircuitNode& node = grid_[wire][col];\n            if (node.marker > 0) {\n                groups[node.gate_name].push_back({wire, node.marker});\n                is_entangled[wire] = true;\n            }\n        }\n\n        for (int wire = 0; wire < num_qubits_; ++wire) {\n            if (!is_entangled[wire]) apply_single_qubit_gate(wire, grid_[wire][col]);\n        }\n        for (const auto& [gate_name, group] : groups) {\n            apply_entangling_group(gate_name, group);\n        }\n    }\n    return qubits_;\n}\n\n// ====================================================================\n// ASCII drawing\n// ====================================================================\n\nstd::string QuantumCircuit::get_draw_string(const std::vector<std::string>& measurement_labels) const {\n    if (num_qubits_ == 0 || grid_.empty()) return \"\";\n\n    const std::size_t columns = grid_[0].size();\n    std::vector<std::vector<std::string>> cells(num_qubits_, std::vector<std::string>(columns));\n    std::vector<std::size_t> widths(columns, MIN_CELL_WIDTH);\n\n    for (int wire = 0; wire < num_qubits_; ++wire) {\n        for (std::size_t col = 0; col < columns; ++col) {\n            cells[wire][col] = format_cell(grid_[wire][col]);\n            widths[col] = std::max(widths[col], cells[wire][col].length());\n        }\n    }\n\n    std::ostringstream out;\n    out << \"\\n--- Circuit ---\\n\";\n    for (int wire = 0; wire < num_qubits_; ++wire) {\n        std::string line = \"|\" + std::to_string(wire) + \"\\xe2\\x9f\\xa9\";  // |wire⟩\n        for (std::size_t col = 0; col < columns; ++col) {\n            if (cells[wire][col] == \"[I]\") {\n                line += std::string(widths[col] + 2, '-');\n            } else {\n                std::string padded = WIRE_DASH + cells[wire][col];\n                while (padded.length() < widths[col] + 2) padded += WIRE_DASH;\n                line += padded;\n            }\n        }\n        const std::string label = static_cast<std::size_t>(wire) < measurement_labels.size() ? measurement_labels[wire] : \"M\";\n        out << line << \"—> \" << label << \"\\n\";\n    }\n    return out.str();\n}\n\nvoid QuantumCircuit::draw(const std::vector<std::string>& measurement_labels) const {\n    std::cout << get_draw_string(measurement_labels);\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_doors.cpp",
   "name": "quantum_doors.cpp",
   "stem": "quantum_doors",
   "kind": "source",
   "lines": 82,
   "brief": "Single-qubit gates: unitary matrices and their application to a qubit.",
   "includes": [
    "quantum_doors"
   ],
   "outline": [
    {
     "line": 13,
     "kind": "function",
     "name": "QuantumDoor::I",
     "signature": "QubitState QuantumDoor::I(const QubitState& q)"
    },
    {
     "line": 14,
     "kind": "function",
     "name": "QuantumDoor::Pauli_X",
     "signature": "QubitState QuantumDoor::Pauli_X(const QubitState& q)"
    },
    {
     "line": 15,
     "kind": "function",
     "name": "QuantumDoor::Pauli_Y",
     "signature": "QubitState QuantumDoor::Pauli_Y(const QubitState& q)"
    },
    {
     "line": 16,
     "kind": "function",
     "name": "QuantumDoor::Pauli_Z",
     "signature": "QubitState QuantumDoor::Pauli_Z(const QubitState& q)"
    },
    {
     "line": 17,
     "kind": "function",
     "name": "QuantumDoor::Hadamard",
     "signature": "QubitState QuantumDoor::Hadamard(const QubitState& q)"
    },
    {
     "line": 18,
     "kind": "function",
     "name": "QuantumDoor::S",
     "signature": "QubitState QuantumDoor::S(const QubitState& q)"
    },
    {
     "line": 19,
     "kind": "function",
     "name": "QuantumDoor::T",
     "signature": "QubitState QuantumDoor::T(const QubitState& q)"
    },
    {
     "line": 21,
     "kind": "function",
     "name": "QuantumDoor::RX",
     "signature": "QubitState QuantumDoor::RX(const QubitState& q, double theta)"
    },
    {
     "line": 22,
     "kind": "function",
     "name": "QuantumDoor::RY",
     "signature": "QubitState QuantumDoor::RY(const QubitState& q, double theta)"
    },
    {
     "line": 23,
     "kind": "function",
     "name": "QuantumDoor::RZ",
     "signature": "QubitState QuantumDoor::RZ(const QubitState& q, double theta)"
    },
    {
     "line": 27,
     "kind": "function",
     "name": "QuantumDoor::get_door_I",
     "signature": "Matrix2x2 QuantumDoor::get_door_I()"
    },
    {
     "line": 31,
     "kind": "function",
     "name": "QuantumDoor::get_door_X",
     "signature": "Matrix2x2 QuantumDoor::get_door_X()"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "QuantumDoor::get_door_Y",
     "signature": "Matrix2x2 QuantumDoor::get_door_Y()"
    },
    {
     "line": 41,
     "kind": "function",
     "name": "QuantumDoor::get_door_Z",
     "signature": "Matrix2x2 QuantumDoor::get_door_Z()"
    },
    {
     "line": 46,
     "kind": "function",
     "name": "QuantumDoor::get_door_Hadamard",
     "signature": "Matrix2x2 QuantumDoor::get_door_Hadamard()"
    },
    {
     "line": 52,
     "kind": "function",
     "name": "QuantumDoor::get_door_S",
     "signature": "Matrix2x2 QuantumDoor::get_door_S()"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "QuantumDoor::get_door_T",
     "signature": "Matrix2x2 QuantumDoor::get_door_T()"
    },
    {
     "line": 62,
     "kind": "function",
     "name": "QuantumDoor::get_door_RX",
     "signature": "Matrix2x2 QuantumDoor::get_door_RX(double theta)"
    },
    {
     "line": 69,
     "kind": "function",
     "name": "QuantumDoor::get_door_RY",
     "signature": "Matrix2x2 QuantumDoor::get_door_RY(double theta)"
    },
    {
     "line": 76,
     "kind": "function",
     "name": "QuantumDoor::get_door_RZ",
     "signature": "Matrix2x2 QuantumDoor::get_door_RZ(double theta)"
    }
   ],
   "code": "/**\n * @file quantum_doors.cpp\n * @brief Single-qubit gates: unitary matrices and their application to a qubit.\n */\n#include \"quantum_doors.hpp\"\n\n#include <cmath>\n\nnamespace qml {\n\n// --- Gates applied to a qubit ---\n\nQubitState QuantumDoor::I(const QubitState& q)         { return get_door_I() * q; }\nQubitState QuantumDoor::Pauli_X(const QubitState& q)   { return get_door_X() * q; }\nQubitState QuantumDoor::Pauli_Y(const QubitState& q)   { return get_door_Y() * q; }\nQubitState QuantumDoor::Pauli_Z(const QubitState& q)   { return get_door_Z() * q; }\nQubitState QuantumDoor::Hadamard(const QubitState& q)  { return get_door_Hadamard() * q; }\nQubitState QuantumDoor::S(const QubitState& q)         { return get_door_S() * q; }\nQubitState QuantumDoor::T(const QubitState& q)         { return get_door_T() * q; }\n\nQubitState QuantumDoor::RX(const QubitState& q, double theta) { return get_door_RX(theta) * q; }\nQubitState QuantumDoor::RY(const QubitState& q, double theta) { return get_door_RY(theta) * q; }\nQubitState QuantumDoor::RZ(const QubitState& q, double theta) { return get_door_RZ(theta) * q; }\n\n// --- Unitary matrices ---\n\nMatrix2x2 QuantumDoor::get_door_I() {\n    return Matrix2x2::identity();\n}\n\nMatrix2x2 QuantumDoor::get_door_X() {\n    return Matrix2x2(0.0, 1.0,\n                     1.0, 0.0);\n}\n\nMatrix2x2 QuantumDoor::get_door_Y() {\n    return Matrix2x2(0.0,               Complex(0.0, 1.0),\n                     Complex(0.0, -1.0), 0.0);\n}\n\nMatrix2x2 QuantumDoor::get_door_Z() {\n    return Matrix2x2(1.0,  0.0,\n                     0.0, -1.0);\n}\n\nMatrix2x2 QuantumDoor::get_door_Hadamard() {\n    const double inv_sqrt2 = 1.0 / std::sqrt(2.0);\n    return Matrix2x2(inv_sqrt2,  inv_sqrt2,\n                     inv_sqrt2, -inv_sqrt2);\n}\n\nMatrix2x2 QuantumDoor::get_door_S() {\n    return Matrix2x2(1.0, 0.0,\n                     0.0, Complex(0.0, 1.0));\n}\n\nMatrix2x2 QuantumDoor::get_door_T() {\n    return Matrix2x2(1.0, 0.0,\n                     0.0, std::exp(Complex(0.0, PI / 4.0)));\n}\n\nMatrix2x2 QuantumDoor::get_door_RX(double theta) {\n    const double c = std::cos(theta / 2.0);\n    const double s = std::sin(theta / 2.0);\n    return Matrix2x2(c,                Complex(0.0, -s),\n                     Complex(0.0, -s), c);\n}\n\nMatrix2x2 QuantumDoor::get_door_RY(double theta) {\n    const double c = std::cos(theta / 2.0);\n    const double s = std::sin(theta / 2.0);\n    return Matrix2x2(c, -s,\n                     s,  c);\n}\n\nMatrix2x2 QuantumDoor::get_door_RZ(double theta) {\n    const double half = theta / 2.0;\n    return Matrix2x2(std::exp(Complex(0.0, -half)), 0.0,\n                     0.0,                           std::exp(Complex(0.0, half)));\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_encoding.cpp",
   "name": "quantum_encoding.cpp",
   "stem": "quantum_encoding",
   "kind": "source",
   "lines": 80,
   "brief": "Encoding gate G, trainable rotations R / W and the layered circuit U.",
   "includes": [
    "quantum_encoding"
   ],
   "outline": [
    {
     "line": 13,
     "kind": "function",
     "name": "pauli_matrix",
     "signature": "Matrix2x2 pauli_matrix(QuantumEncoding::PauliOp pauli)"
    },
    {
     "line": 24,
     "kind": "function",
     "name": "QuantumEncoding::Hamiltonian",
     "signature": "Matrix2x2 QuantumEncoding::Hamiltonian(PauliOp pauli)"
    },
    {
     "line": 28,
     "kind": "function",
     "name": "QuantumEncoding::G",
     "signature": "QubitState QuantumEncoding::G(const QubitState& q, double x, PauliOp op)"
    },
    {
     "line": 42,
     "kind": "function",
     "name": "QuantumEncoding::R",
     "signature": "QubitState QuantumEncoding::R(const QubitState& q, double phi, double theta, double omega)"
    },
    {
     "line": 47,
     "kind": "function",
     "name": "QuantumEncoding::W",
     "signature": "QubitState QuantumEncoding::W(const QubitState& q, const std::array<double, 3>& theta)"
    },
    {
     "line": 51,
     "kind": "function",
     "name": "QuantumEncoding::W_conjuguee",
     "signature": "QubitState QuantumEncoding::W_conjuguee(const QubitState& q, const std::array<double, 3>& theta)"
    },
    {
     "line": 55,
     "kind": "function",
     "name": "QuantumEncoding::U",
     "signature": "QubitState QuantumEncoding::U(const QubitState& q, const std::vector<std::array<double, 3>>& weights, const std::vector<double>& X)"
    },
    {
     "line": 68,
     "kind": "function",
     "name": "QuantumEncoding::get_door_R",
     "signature": "Matrix2x2 QuantumEncoding::get_door_R(double phi, double theta, double omega)"
    },
    {
     "line": 72,
     "kind": "function",
     "name": "QuantumEncoding::get_door_W",
     "signature": "Matrix2x2 QuantumEncoding::get_door_W(const std::array<double, 3>& theta)"
    },
    {
     "line": 76,
     "kind": "function",
     "name": "QuantumEncoding::get_door_W_conjuguee",
     "signature": "Matrix2x2 QuantumEncoding::get_door_W_conjuguee(const std::array<double, 3>& theta)"
    }
   ],
   "code": "/**\n * @file quantum_encoding.cpp\n * @brief Encoding gate G, trainable rotations R / W and the layered circuit U.\n */\n#include \"quantum_encoding.hpp\"\n\n#include <cmath>\n\nnamespace qml {\n\nnamespace {\n\nMatrix2x2 pauli_matrix(QuantumEncoding::PauliOp pauli) {\n    switch (pauli) {\n        case QuantumEncoding::PauliOp::X: return QuantumDoor::get_door_X();\n        case QuantumEncoding::PauliOp::Y: return QuantumDoor::get_door_Y();\n        case QuantumEncoding::PauliOp::Z: return QuantumDoor::get_door_Z();\n    }\n    return Matrix2x2::identity();  // unreachable: the switch covers every enumerator\n}\n\n}  // namespace\n\nMatrix2x2 QuantumEncoding::Hamiltonian(PauliOp pauli) {\n    return pauli_matrix(pauli).scaled(0.5);\n}\n\nQubitState QuantumEncoding::G(const QubitState& q, double x, PauliOp op) {\n    // e^(i * x * H) with H = P / 2 equals cos(x/2) * I + i * sin(x/2) * P for a Pauli matrix P.\n    const double c = std::cos(x / 2.0);\n    const double s = std::sin(x / 2.0);\n\n    Matrix2x2 gate;\n    switch (op) {\n        case PauliOp::X: gate = Matrix2x2(c, Complex(0.0, s), Complex(0.0, s), c); break;\n        case PauliOp::Y: gate = Matrix2x2(c, -s, s, c); break;\n        case PauliOp::Z: gate = Matrix2x2(Complex(c, s), 0.0, 0.0, Complex(c, -s)); break;\n    }\n    return gate * q;\n}\n\nQubitState QuantumEncoding::R(const QubitState& q, double phi, double theta, double omega) {\n    // Order of application: RZ(omega), then RY(theta), then RZ(phi).\n    return QuantumDoor::RZ(QuantumDoor::RY(QuantumDoor::RZ(q, omega), theta), phi);\n}\n\nQubitState QuantumEncoding::W(const QubitState& q, const std::array<double, 3>& theta) {\n    return R(q, theta[0], theta[1], theta[2]);\n}\n\nQubitState QuantumEncoding::W_conjuguee(const QubitState& q, const std::array<double, 3>& theta) {\n    return W(q, {-theta[2], -theta[1], -theta[0]});\n}\n\nQubitState QuantumEncoding::U(const QubitState& q, const std::vector<std::array<double, 3>>& weights, const std::vector<double>& X) {\n    QubitState state = q;\n    for (const auto& theta : weights) {\n        for (double x : X) {\n            state = G(W(state, theta), x);\n        }\n    }\n    if (!weights.empty()) {\n        state = W(state, weights.back());\n    }\n    return state;\n}\n\nMatrix2x2 QuantumEncoding::get_door_R(double phi, double theta, double omega) {\n    return QuantumDoor::get_door_RZ(phi) * QuantumDoor::get_door_RY(theta) * QuantumDoor::get_door_RZ(omega);\n}\n\nMatrix2x2 QuantumEncoding::get_door_W(const std::array<double, 3>& theta) {\n    return get_door_R(theta[0], theta[1], theta[2]);\n}\n\nMatrix2x2 QuantumEncoding::get_door_W_conjuguee(const std::array<double, 3>& theta) {\n    return get_door_W({-theta[2], -theta[1], -theta[0]});\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_entangling_gate.cpp",
   "name": "quantum_entangling_gate.cpp",
   "stem": "quantum_entangling_gate",
   "kind": "source",
   "lines": 107,
   "brief": "Two- and three-qubit gates: unitary matrices applied to the Kronecker product of their qubits.",
   "includes": [
    "quantum_entangling_gate"
   ],
   "outline": [
    {
     "line": 11,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_CNOT",
     "signature": "Matrix4x4 QuantumEntanglingGate::get_door_CNOT()"
    },
    {
     "line": 20,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_CZ",
     "signature": "Matrix4x4 QuantumEntanglingGate::get_door_CZ()"
    },
    {
     "line": 29,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_SWAP",
     "signature": "Matrix4x4 QuantumEntanglingGate::get_door_SWAP()"
    },
    {
     "line": 38,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_ISWAP",
     "signature": "Matrix4x4 QuantumEntanglingGate::get_door_ISWAP()"
    },
    {
     "line": 47,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_CCNOT",
     "signature": "Matrix8x8 QuantumEntanglingGate::get_door_CCNOT()"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_CSWAP",
     "signature": "Matrix8x8 QuantumEntanglingGate::get_door_CSWAP()"
    },
    {
     "line": 68,
     "kind": "function",
     "name": "QuantumEntanglingGate::get_door_GHZ",
     "signature": "Matrix8x8 QuantumEntanglingGate::get_door_GHZ()"
    },
    {
     "line": 79,
     "kind": "function",
     "name": "QuantumEntanglingGate::CNOT",
     "signature": "std::vector<Complex> QuantumEntanglingGate::CNOT(const QubitState& q_control, const QubitState& q_target)"
    },
    {
     "line": 83,
     "kind": "function",
     "name": "QuantumEntanglingGate::CZ",
     "signature": "std::vector<Complex> QuantumEntanglingGate::CZ(const QubitState& q_control, const QubitState& q_target)"
    },
    {
     "line": 87,
     "kind": "function",
     "name": "QuantumEntanglingGate::SWAP",
     "signature": "std::vector<Complex> QuantumEntanglingGate::SWAP(const QubitState& q1, const QubitState& q2)"
    },
    {
     "line": 91,
     "kind": "function",
     "name": "QuantumEntanglingGate::ISWAP",
     "signature": "std::vector<Complex> QuantumEntanglingGate::ISWAP(const QubitState& q1, const QubitState& q2)"
    },
    {
     "line": 95,
     "kind": "function",
     "name": "QuantumEntanglingGate::CCNOT",
     "signature": "std::vector<Complex> QuantumEntanglingGate::CCNOT(const QubitState& qc1, const QubitState& qc2, const QubitState& qt)"
    },
    {
     "line": 99,
     "kind": "function",
     "name": "QuantumEntanglingGate::CSWAP",
     "signature": "std::vector<Complex> QuantumEntanglingGate::CSWAP(const QubitState& qc, const QubitState& qt1, const QubitState& qt2)"
    },
    {
     "line": 103,
     "kind": "function",
     "name": "QuantumEntanglingGate::GHZ",
     "signature": "std::vector<Complex> QuantumEntanglingGate::GHZ(const QubitState& q1, const QubitState& q2, const QubitState& q3)"
    }
   ],
   "code": "/**\n * @file quantum_entangling_gate.cpp\n * @brief Two- and three-qubit gates: unitary matrices applied to the Kronecker product of their qubits.\n */\n#include \"quantum_entangling_gate.hpp\"\n\nnamespace qml {\n\n// --- Unitary matrices ---\n\nMatrix4x4 QuantumEntanglingGate::get_door_CNOT() {\n    Matrix4x4 gate;\n    gate.m[0][0] = 1.0;\n    gate.m[1][1] = 1.0;\n    gate.m[2][3] = 1.0;\n    gate.m[3][2] = 1.0;\n    return gate;\n}\n\nMatrix4x4 QuantumEntanglingGate::get_door_CZ() {\n    Matrix4x4 gate;\n    gate.m[0][0] = 1.0;\n    gate.m[1][1] = 1.0;\n    gate.m[2][2] = 1.0;\n    gate.m[3][3] = -1.0;\n    return gate;\n}\n\nMatrix4x4 QuantumEntanglingGate::get_door_SWAP() {\n    Matrix4x4 gate;\n    gate.m[0][0] = 1.0;\n    gate.m[1][2] = 1.0;\n    gate.m[2][1] = 1.0;\n    gate.m[3][3] = 1.0;\n    return gate;\n}\n\nMatrix4x4 QuantumEntanglingGate::get_door_ISWAP() {\n    Matrix4x4 gate;\n    gate.m[0][0] = 1.0;\n    gate.m[1][2] = Complex(0.0, 1.0);\n    gate.m[2][1] = Complex(0.0, 1.0);\n    gate.m[3][3] = 1.0;\n    return gate;\n}\n\nMatrix8x8 QuantumEntanglingGate::get_door_CCNOT() {\n    Matrix8x8 gate;\n    for (int i = 0; i < 6; ++i) {\n        gate.m[i][i] = 1.0;\n    }\n    gate.m[6][7] = 1.0;\n    gate.m[7][6] = 1.0;\n    return gate;\n}\n\nMatrix8x8 QuantumEntanglingGate::get_door_CSWAP() {\n    Matrix8x8 gate;\n    for (int i = 0; i < 5; ++i) {\n        gate.m[i][i] = 1.0;\n    }\n    gate.m[5][6] = 1.0;\n    gate.m[6][5] = 1.0;\n    gate.m[7][7] = 1.0;\n    return gate;\n}\n\nMatrix8x8 QuantumEntanglingGate::get_door_GHZ() {\n    Matrix8x8 gate;\n    gate.m[0][0] = 1.0; gate.m[0][7] = 1.0;\n    gate.m[7][0] = 1.0; gate.m[7][7] = 1.0;\n    return gate;\n}\n\n// --- Gates applied to qubits ---\n//\n// SWAP and ISWAP are symmetric matrices, so `matrix * kron` equals the notebooks' `kron @ matrix`.\n\nstd::vector<Complex> QuantumEntanglingGate::CNOT(const QubitState& q_control, const QubitState& q_target) {\n    return get_door_CNOT() * kron(q_control, q_target);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::CZ(const QubitState& q_control, const QubitState& q_target) {\n    return get_door_CZ() * kron(q_control, q_target);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::SWAP(const QubitState& q1, const QubitState& q2) {\n    return get_door_SWAP() * kron(q1, q2);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::ISWAP(const QubitState& q1, const QubitState& q2) {\n    return get_door_ISWAP() * kron(q1, q2);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::CCNOT(const QubitState& qc1, const QubitState& qc2, const QubitState& qt) {\n    return get_door_CCNOT() * kron(qc1, qc2, qt);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::CSWAP(const QubitState& qc, const QubitState& qt1, const QubitState& qt2) {\n    return get_door_CSWAP() * kron(qc, qt1, qt2);\n}\n\nstd::vector<Complex> QuantumEntanglingGate::GHZ(const QubitState& q1, const QubitState& q2, const QubitState& q3) {\n    return get_door_GHZ() * kron(q1, q2, q3);\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_model.cpp",
   "name": "quantum_model.cpp",
   "stem": "quantum_model",
   "kind": "source",
   "lines": 286,
   "brief": "Variational model: inference, losses and metrics, Adam training on random mini-batches.",
   "includes": [
    "quantum_model"
   ],
   "outline": [
    {
     "line": 37,
     "kind": "function",
     "name": "QuantumModel::parse_bindings",
     "signature": "void QuantumModel::parse_bindings()"
    },
    {
     "line": 56,
     "kind": "function",
     "name": "QuantumModel::init_weights",
     "signature": "void QuantumModel::init_weights(WeightInit mode, unsigned seed)"
    },
    {
     "line": 71,
     "kind": "function",
     "name": "QuantumModel::run_circuit",
     "signature": "std::vector<QubitState> QuantumModel::run_circuit(const std::vector<double>& x, const std::vector<double>& w)"
    },
    {
     "line": 95,
     "kind": "function",
     "name": "QuantumModel::simulate_circuit",
     "signature": "double QuantumModel::simulate_circuit(const std::vector<double>& x, const std::vector<double>& w)"
    },
    {
     "line": 108,
     "kind": "function",
     "name": "QuantumModel::first_qubit",
     "signature": "QubitState QuantumModel::first_qubit(const std::vector<double>& x)"
    },
    {
     "line": 115,
     "kind": "function",
     "name": "QuantumModel::simulate_circuit",
     "signature": "double QuantumModel::simulate_circuit(const std::vector<double>& x)"
    },
    {
     "line": 116,
     "kind": "function",
     "name": "QuantumModel::simulate_circuit",
     "signature": "double QuantumModel::simulate_circuit(double x, const std::vector<double>& w)"
    },
    {
     "line": 117,
     "kind": "function",
     "name": "QuantumModel::simulate_circuit",
     "signature": "double QuantumModel::simulate_circuit(double x)"
    },
    {
     "line": 119,
     "kind": "function",
     "name": "QuantumModel::forward",
     "signature": "std::vector<double> QuantumModel::forward(const std::vector<std::vector<double>>& X)"
    },
    {
     "line": 128,
     "kind": "function",
     "name": "QuantumModel::forward",
     "signature": "std::vector<double> QuantumModel::forward(const std::vector<double>& x_values)"
    },
    {
     "line": 137,
     "kind": "function",
     "name": "QuantumModel::predict",
     "signature": "double QuantumModel::predict(double x)"
    },
    {
     "line": 138,
     "kind": "function",
     "name": "QuantumModel::predict",
     "signature": "std::vector<double> QuantumModel::predict(const std::vector<double>& x_values)"
    },
    {
     "line": 140,
     "kind": "function",
     "name": "QuantumModel::predict_grid",
     "signature": "std::pair<std::vector<double>, std::vector<double>> QuantumModel::predict_grid(double x_min, double x_max, int num_points)"
    },
    {
     "line": 155,
     "kind": "function",
     "name": "QuantumModel::square_loss",
     "signature": "double QuantumModel::square_loss(const std::vector<double>& targets, const std::vector<double>& predictions)"
    },
    {
     "line": 166,
     "kind": "function",
     "name": "QuantumModel::compute_loss",
     "signature": "double QuantumModel::compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch, const std::vector<double>& w)"
    },
    {
     "line": 176,
     "kind": "function",
     "name": "QuantumModel::compute_loss",
     "signature": "double QuantumModel::compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch)"
    },
    {
     "line": 180,
     "kind": "function",
     "name": "QuantumModel::accuracy",
     "signature": "double QuantumModel::accuracy(const std::vector<double>& targets, const std::vector<double>& predictions, double threshold)"
    },
    {
     "line": 194,
     "kind": "function",
     "name": "QuantumModel::load_weights",
     "signature": "void QuantumModel::load_weights(const std::vector<double>& w)"
    },
    {
     "line": 200,
     "kind": "function",
     "name": "QuantumModel::sample_batch",
     "signature": "std::vector<std::size_t> QuantumModel::sample_batch(std::size_t dataset_size, std::size_t batch_size)"
    },
    {
     "line": 215,
     "kind": "function",
     "name": "QuantumModel::train_step",
     "signature": "void QuantumModel::train_step(AdamOptimizer& opt, const std::vector<std::vector<double>>& X, const std::vector<double>& y, int batch_size, double& out_loss, double& out_acc)"
    },
    {
     "line": 232,
     "kind": "function",
     "name": "QuantumModel::train",
     "signature": "void QuantumModel::train(const std::vector<std::vector<double>>& X, const std::vector<double>& y, int steps, double learning_rate, int batch_size, StepCallback callback)"
    },
    {
     "line": 260,
     "kind": "function",
     "name": "QuantumModel::train_function",
     "signature": "std::vector<double> QuantumModel::train_function(std::function<double(double)> target_func, std::pair<double, double> linespace, int number_points, int steps, double learning_rate, int batch_size, StepCallback callback)"
    },
    {
     "line": 278,
     "kind": "function",
     "name": "approximate",
     "signature": "QuantumModel approximate(std::function<double(double)> target_function, const std::string& circuit, std::pair<double, double> linespace, int number_points, double gamma, int steps, double learning_rate, int batch_size, bool with_predictor, QuantumModel::StepCallback callback)"
    }
   ],
   "code": "/**\n * @file quantum_model.cpp\n * @brief Variational model: inference, losses and metrics, Adam training on random mini-batches.\n */\n#include \"quantum_model.hpp\"\n\n#include <algorithm>\n#include <iomanip>\n#include <iostream>\n#include <numeric>\n\nnamespace qml {\n\nnamespace {\n\nconstexpr unsigned DEFAULT_WEIGHT_SEED = 42;    // fixed: a new model always starts from the same weights\nconstexpr double SMALL_WEIGHT_STDDEV = 0.1;     // small weights, as in notebook 12 (0.1 * normal)\n\n}  // namespace\n\n// ====================================================================\n// Construction\n// ====================================================================\n\nQuantumModel::QuantumModel(const std::string& circuit_code, double gamma_val, bool predictor)\n    : circuit_template(circuit_code),\n      gamma(gamma_val),\n      with_predictor(predictor),\n      simulator_(circuit_code),\n      batch_rng_(std::random_device{}()) {\n    QuantumCircuit::init_default_gates();\n    parse_bindings();\n    init_weights(WeightInit::Small, DEFAULT_WEIGHT_SEED);\n}\n\n/// Records, for every argument of the circuit, whether it is a feature or a trainable weight.\nvoid QuantumModel::parse_bindings() {\n    var_bindings_.clear();\n    num_weights = 0;\n\n    const auto& grid = simulator_.get_grid();\n    for (std::size_t wire = 0; wire < grid.size(); ++wire) {\n        for (const CircuitNode& node : grid[wire]) {\n            for (const ParamSpec& spec : node.param_specs) {\n                if (spec.type == ParamSpec::Type::Variable) {\n                    var_bindings_.push_back({static_cast<int>(wire), false});\n                    ++num_weights;\n                } else if (spec.type == ParamSpec::Type::Feature) {\n                    var_bindings_.push_back({static_cast<int>(wire), true});\n                }\n            }\n        }\n    }\n}\n\nvoid QuantumModel::init_weights(WeightInit mode, unsigned seed) {\n    std::mt19937 rng(seed);\n    std::normal_distribution<double> small(0.0, SMALL_WEIGHT_STDDEV);\n    std::uniform_real_distribution<double> wide(0.0, 2.0 * PI);\n\n    weights.resize(num_weights);\n    for (double& weight : weights) {\n        weight = mode == WeightInit::Wide ? wide(rng) : small(rng);\n    }\n}\n\n// ====================================================================\n// Inference\n// ====================================================================\n\nstd::vector<QubitState> QuantumModel::run_circuit(const std::vector<double>& x, const std::vector<double>& w) {\n    // Values of the circuit arguments in reading order: gamma * feature, or the next weight.\n    std::vector<double> values;\n    values.reserve(var_bindings_.size());\n\n    std::size_t next_weight = 0;\n    for (const VarBinding& binding : var_bindings_) {\n        if (binding.is_feature) {\n            double feature = 0.0;\n            if (static_cast<std::size_t>(binding.wire) < x.size()) {\n                feature = x[binding.wire];\n            } else if (!x.empty()) {\n                feature = x[0];  // fewer features than wires: the first one feeds the extra wires\n            }\n            values.push_back(gamma * feature);\n        } else {\n            values.push_back(next_weight < w.size() ? w[next_weight++] : 0.0);\n        }\n    }\n\n    simulator_.replace_values(values);\n    return simulator_.apply_circuit();\n}\n\ndouble QuantumModel::simulate_circuit(const std::vector<double>& x, const std::vector<double>& w) {\n    const std::vector<QubitState> qubits = run_circuit(x, w);\n\n    if (with_predictor && !qubits.empty()) {\n        return qubits[0].expval_z();\n    }\n    double total = 0.0;\n    for (const QubitState& q : qubits) {\n        total += q.expval_z();\n    }\n    return total;\n}\n\nQubitState QuantumModel::first_qubit(const std::vector<double>& x) {\n    const std::vector<QubitState> qubits = run_circuit(x, weights);\n    QubitState first = qubits.empty() ? QubitState(1.0, 0.0) : qubits[0];\n    first.normalize();\n    return first;\n}\n\ndouble QuantumModel::simulate_circuit(const std::vector<double>& x) { return simulate_circuit(x, weights); }\ndouble QuantumModel::simulate_circuit(double x, const std::vector<double>& w) { return simulate_circuit(std::vector<double>{x}, w); }\ndouble QuantumModel::simulate_circuit(double x) { return simulate_circuit(std::vector<double>{x}, weights); }\n\nstd::vector<double> QuantumModel::forward(const std::vector<std::vector<double>>& X) {\n    std::vector<double> predictions;\n    predictions.reserve(X.size());\n    for (const auto& x : X) {\n        predictions.push_back(simulate_circuit(x, weights));\n    }\n    return predictions;\n}\n\nstd::vector<double> QuantumModel::forward(const std::vector<double>& x_values) {\n    std::vector<double> predictions;\n    predictions.reserve(x_values.size());\n    for (double x : x_values) {\n        predictions.push_back(simulate_circuit(x));\n    }\n    return predictions;\n}\n\ndouble QuantumModel::predict(double x) { return simulate_circuit(x); }\nstd::vector<double> QuantumModel::predict(const std::vector<double>& x_values) { return forward(x_values); }\n\nstd::pair<std::vector<double>, std::vector<double>> QuantumModel::predict_grid(double x_min, double x_max, int num_points) {\n    num_points = std::max(num_points, 2);\n    const double spacing = (x_max - x_min) / (num_points - 1);\n\n    std::vector<double> grid(num_points);\n    for (int i = 0; i < num_points; ++i) {\n        grid[i] = x_min + i * spacing;\n    }\n    return {grid, forward(grid)};\n}\n\n// ====================================================================\n// Metrics\n// ====================================================================\n\ndouble QuantumModel::square_loss(const std::vector<double>& targets, const std::vector<double>& predictions) {\n    if (targets.empty() || targets.size() != predictions.size()) return 0.0;\n\n    double sum_of_squares = 0.0;\n    for (std::size_t i = 0; i < targets.size(); ++i) {\n        const double error = targets[i] - predictions[i];\n        sum_of_squares += error * error;\n    }\n    return 0.5 * (sum_of_squares / targets.size());\n}\n\ndouble QuantumModel::compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch,\n                                  const std::vector<double>& w) {\n    std::vector<double> predictions;\n    predictions.reserve(x_batch.size());\n    for (const auto& x : x_batch) {\n        predictions.push_back(simulate_circuit(x, w));\n    }\n    return square_loss(y_batch, predictions);\n}\n\ndouble QuantumModel::compute_loss(const std::vector<std::vector<double>>& x_batch, const std::vector<double>& y_batch) {\n    return compute_loss(x_batch, y_batch, weights);\n}\n\ndouble QuantumModel::accuracy(const std::vector<double>& targets, const std::vector<double>& predictions, double threshold) {\n    if (targets.empty() || targets.size() != predictions.size()) return 0.0;\n\n    std::size_t correct = 0;\n    for (std::size_t i = 0; i < targets.size(); ++i) {\n        if (std::abs(targets[i] - predictions[i]) < threshold) ++correct;\n    }\n    return static_cast<double>(correct) / targets.size();\n}\n\n// ====================================================================\n// Training\n// ====================================================================\n\nvoid QuantumModel::load_weights(const std::vector<double>& w) {\n    weights = w;\n}\n\n/// Picks `batch_size` random indices out of `dataset_size`: with replacement (notebook 6) or, by default,\n/// all distinct (notebook 12; the whole dataset when the batch is larger).\nstd::vector<std::size_t> QuantumModel::sample_batch(std::size_t dataset_size, std::size_t batch_size) {\n    if (batch_with_replacement) {\n        std::uniform_int_distribution<std::size_t> pick(0, dataset_size - 1);\n        std::vector<std::size_t> drawn(batch_size);\n        for (std::size_t& index : drawn) index = pick(batch_rng_);\n        return drawn;\n    }\n\n    std::vector<std::size_t> indices(dataset_size);\n    std::iota(indices.begin(), indices.end(), 0);\n    std::shuffle(indices.begin(), indices.end(), batch_rng_);\n    indices.resize(std::min(batch_size, dataset_size));\n    return indices;\n}\n\nvoid QuantumModel::train_step(AdamOptimizer& opt, const std::vector<std::vector<double>>& X, const std::vector<double>& y,\n                              int batch_size, double& out_loss, double& out_acc) {\n    if (X.empty()) return;\n\n    std::vector<std::vector<double>> x_batch;\n    std::vector<double> y_batch;\n    for (std::size_t index : sample_batch(X.size(), static_cast<std::size_t>(batch_size))) {\n        x_batch.push_back(X[index]);\n        y_batch.push_back(y[index]);\n    }\n\n    weights = opt.step([&](const std::vector<double>& w) { return compute_loss(x_batch, y_batch, w); }, weights);\n\n    out_loss = compute_loss(x_batch, y_batch, weights);\n    out_acc = accuracy(y_batch, forward(x_batch));\n}\n\nvoid QuantumModel::train(const std::vector<std::vector<double>>& X, const std::vector<double>& y,\n                         int steps, double learning_rate, int batch_size, StepCallback callback) {\n    AdamOptimizer optimizer(learning_rate);\n    double best_accuracy = -1.0;\n    std::vector<double> best_weights = weights;\n\n    for (int step = 1; step <= steps; ++step) {\n        double loss = 0.0;\n        double acc = 0.0;\n        train_step(optimizer, X, y, batch_size, loss, acc);\n\n        if (acc > best_accuracy) {\n            best_accuracy = acc;\n            best_weights = weights;\n        }\n\n        if (callback) {\n            callback(step, loss, acc);\n        } else {\n            std::cout << \"Step \" << std::setw(4) << step\n                      << \": Loss = \" << std::fixed << std::setprecision(6) << loss\n                      << \", Accuracy = \" << std::setprecision(2) << (acc * 100.0) << \"%\\n\";\n        }\n    }\n\n    weights = best_weights;\n}\n\nstd::vector<double> QuantumModel::train_function(std::function<double(double)> target_func, std::pair<double, double> linespace,\n                                                 int number_points, int steps, double learning_rate, int batch_size,\n                                                 StepCallback callback) {\n    number_points = std::max(number_points, 2);\n    const double spacing = (linespace.second - linespace.first) / (number_points - 1);\n\n    std::vector<std::vector<double>> X(number_points);\n    std::vector<double> y(number_points);\n    for (int i = 0; i < number_points; ++i) {\n        const double x = linespace.first + i * spacing;\n        X[i] = {x};\n        y[i] = target_func(x);\n    }\n\n    train(X, y, steps, learning_rate, batch_size, callback);\n    return forward(X);\n}\n\nQuantumModel approximate(std::function<double(double)> target_function, const std::string& circuit,\n                         std::pair<double, double> linespace, int number_points, double gamma, int steps,\n                         double learning_rate, int batch_size, bool with_predictor, QuantumModel::StepCallback callback) {\n    QuantumModel model(circuit, gamma, with_predictor);\n    model.train_function(target_function, linespace, number_points, steps, learning_rate, batch_size, callback);\n    return model;\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/quantum_utils.cpp",
   "name": "quantum_utils.cpp",
   "stem": "quantum_utils",
   "kind": "source",
   "lines": 64,
   "brief": "Bloch-sphere angles and coordinates, measurement probabilities and printing of a qubit.",
   "includes": [
    "quantum_utils"
   ],
   "outline": [
    {
     "line": 20,
     "kind": "function",
     "name": "QuantumUtils::theta",
     "signature": "double QuantumUtils::theta(const QubitState& q)"
    },
    {
     "line": 25,
     "kind": "function",
     "name": "QuantumUtils::theta_degre",
     "signature": "double QuantumUtils::theta_degre(const QubitState& q)"
    },
    {
     "line": 29,
     "kind": "function",
     "name": "QuantumUtils::phi",
     "signature": "double QuantumUtils::phi(const QubitState& q)"
    },
    {
     "line": 33,
     "kind": "function",
     "name": "QuantumUtils::phi_degre",
     "signature": "double QuantumUtils::phi_degre(const QubitState& q)"
    },
    {
     "line": 37,
     "kind": "function",
     "name": "QuantumUtils::P0",
     "signature": "double QuantumUtils::P0(const QubitState& q, bool as_percent)"
    },
    {
     "line": 42,
     "kind": "function",
     "name": "QuantumUtils::P1",
     "signature": "double QuantumUtils::P1(const QubitState& q, bool as_percent)"
    },
    {
     "line": 47,
     "kind": "function",
     "name": "QuantumUtils::bloch_coordinates",
     "signature": "std::tuple<double, double, double> QuantumUtils::bloch_coordinates(double theta_val, double phi_val)"
    },
    {
     "line": 53,
     "kind": "function",
     "name": "QuantumUtils::bloch_coordinates_qubit",
     "signature": "std::tuple<double, double, double> QuantumUtils::bloch_coordinates_qubit(const QubitState& q)"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "QuantumUtils::show",
     "signature": "void QuantumUtils::show(const QubitState& q)"
    }
   ],
   "code": "/**\n * @file quantum_utils.cpp\n * @brief Bloch-sphere angles and coordinates, measurement probabilities and printing of a qubit.\n */\n#include \"quantum_utils.hpp\"\n\n#include <algorithm>\n#include <cmath>\n#include <iostream>\n\nnamespace qml {\n\nnamespace {\n\nconstexpr double DEGREES_PER_RADIAN = 180.0 / PI;\nconstexpr double PERCENT = 100.0;\n\n}  // namespace\n\ndouble QuantumUtils::theta(const QubitState& q) {\n    const double magnitude = std::min(std::abs(q.c0), 1.0);  // guards acos against rounding above 1\n    return 2.0 * std::acos(magnitude);\n}\n\ndouble QuantumUtils::theta_degre(const QubitState& q) {\n    return theta(q) * DEGREES_PER_RADIAN;\n}\n\ndouble QuantumUtils::phi(const QubitState& q) {\n    return std::arg(q.c1);\n}\n\ndouble QuantumUtils::phi_degre(const QubitState& q) {\n    return phi(q) * DEGREES_PER_RADIAN;\n}\n\ndouble QuantumUtils::P0(const QubitState& q, bool as_percent) {\n    const double probability = std::norm(q.c0);\n    return as_percent ? probability * PERCENT : probability;\n}\n\ndouble QuantumUtils::P1(const QubitState& q, bool as_percent) {\n    const double probability = std::norm(q.c1);\n    return as_percent ? probability * PERCENT : probability;\n}\n\nstd::tuple<double, double, double> QuantumUtils::bloch_coordinates(double theta_val, double phi_val) {\n    return {std::sin(theta_val) * std::cos(phi_val),\n            std::sin(theta_val) * std::sin(phi_val),\n            std::cos(theta_val)};\n}\n\nstd::tuple<double, double, double> QuantumUtils::bloch_coordinates_qubit(const QubitState& q) {\n    return bloch_coordinates(theta(q), phi(q));\n}\n\nvoid QuantumUtils::show(const QubitState& q) {\n    std::cout << \"[\" << q.c0 << \", \" << q.c1 << \"]\\n\"\n              << \"phi(\" << phi_degre(q) << \"°), theta(\" << theta_degre(q) << \"°)\\n\"\n              << \"Probabilité d'avoir 0 : \" << P0(q) << \" %\\n\"\n              << \"Probabilité d'avoir 1 : \" << P1(q) << \" %\\n\";\n}\n\n}  // namespace qml\n"
  },
  {
   "path": "src/wasm_api.cpp",
   "name": "wasm_api.cpp",
   "stem": "wasm_api",
   "kind": "source",
   "lines": 214,
   "brief": "C interface of the simulator (see wasm_api.hpp): models live here and are addressed by handle.",
   "includes": [
    "wasm_api",
    "functions",
    "quantum_circuit",
    "quantum_model"
   ],
   "outline": [
    {
     "line": 30,
     "kind": "function",
     "name": "find_slot",
     "signature": "ModelSlot* find_slot(int handle)"
    },
    {
     "line": 36,
     "kind": "function",
     "name": "to_samples",
     "signature": "std::vector<std::vector<double>> to_samples(const double* flat, int n_samples, int dim)"
    },
    {
     "line": 52,
     "kind": "function",
     "name": "wasm_add_door",
     "signature": "void wasm_add_door(const char* name, const char* combination)"
    },
    {
     "line": 57,
     "kind": "function",
     "name": "wasm_add_door_matrix",
     "signature": "void wasm_add_door_matrix(const char* name, double m00_r, double m00_i, double m01_r, double m01_i, double m10_r, double m10_i, double m11_r, double m11_i)"
    },
    {
     "line": 66,
     "kind": "function",
     "name": "wasm_clear_gates",
     "signature": "void wasm_clear_gates()"
    },
    {
     "line": 72,
     "kind": "function",
     "name": "wasm_create_model",
     "signature": "int wasm_create_model(const char* circuit_code, double gamma, int with_predictor)"
    },
    {
     "line": 84,
     "kind": "function",
     "name": "wasm_destroy_model",
     "signature": "void wasm_destroy_model(int handle)"
    },
    {
     "line": 88,
     "kind": "function",
     "name": "wasm_model_set_gamma",
     "signature": "void wasm_model_set_gamma(int handle, double gamma)"
    },
    {
     "line": 94,
     "kind": "function",
     "name": "wasm_model_get_num_weights",
     "signature": "int wasm_model_get_num_weights(int handle)"
    },
    {
     "line": 99,
     "kind": "function",
     "name": "wasm_model_get_weights",
     "signature": "void wasm_model_get_weights(int handle, double* out_weights)"
    },
    {
     "line": 107,
     "kind": "function",
     "name": "wasm_model_set_weights",
     "signature": "void wasm_model_set_weights(int handle, const double* in_weights, int count)"
    },
    {
     "line": 114,
     "kind": "function",
     "name": "wasm_model_init_weights",
     "signature": "void wasm_model_init_weights(int handle, int wide, unsigned seed)"
    },
    {
     "line": 124,
     "kind": "function",
     "name": "wasm_model_set_batch_replacement",
     "signature": "void wasm_model_set_batch_replacement(int handle, int with_replacement)"
    },
    {
     "line": 128,
     "kind": "function",
     "name": "wasm_model_reset_optimizer",
     "signature": "void wasm_model_reset_optimizer(int handle)"
    },
    {
     "line": 132,
     "kind": "function",
     "name": "wasm_model_train_step",
     "signature": "void wasm_model_train_step(int handle, const double* x_flat, const double* y, int n_samples, int dim, double lr, int batch_size, double* out_loss, double* out_acc)"
    },
    {
     "line": 148,
     "kind": "function",
     "name": "wasm_model_forward",
     "signature": "void wasm_model_forward(int handle, const double* x_flat, int n_samples, int dim, double* out_preds)"
    },
    {
     "line": 156,
     "kind": "function",
     "name": "wasm_model_first_qubit",
     "signature": "void wasm_model_first_qubit(int handle, const double* x, int dim, double* out4)"
    },
    {
     "line": 167,
     "kind": "function",
     "name": "wasm_model_predict_single",
     "signature": "double wasm_model_predict_single(int handle, double x)"
    },
    {
     "line": 172,
     "kind": "function",
     "name": "wasm_model_predict_grid",
     "signature": "void wasm_model_predict_grid(int handle, double x_min, double x_max, int n_points, double* out_preds)"
    },
    {
     "line": 182,
     "kind": "function",
     "name": "wasm_circuit_info",
     "signature": "int wasm_circuit_info(const char* circuit_code, int* out3)"
    },
    {
     "line": 192,
     "kind": "function",
     "name": "wasm_circuit_draw",
     "signature": "const char* wasm_circuit_draw(const char* circuit_code)"
    },
    {
     "line": 202,
     "kind": "function",
     "name": "wasm_benchmark_eval",
     "signature": "double wasm_benchmark_eval(int func_id, double x)"
    }
   ],
   "code": "/**\n * @file wasm_api.cpp\n * @brief C interface of the simulator (see wasm_api.hpp): models live here and are addressed by handle.\n */\n#include \"wasm_api.hpp\"\n\n#include <cstring>\n#include <memory>\n#include <string>\n#include <unordered_map>\n#include <vector>\n\n#include \"functions.hpp\"\n#include \"quantum_circuit.hpp\"\n#include \"quantum_model.hpp\"\n\nnamespace {\n\nconstexpr double DEFAULT_LEARNING_RATE = 0.1;\n\nstruct ModelSlot {\n    std::unique_ptr<qml::QuantumModel> model;\n    std::unique_ptr<qml::AdamOptimizer> optimizer;\n};\n\nstd::unordered_map<int, ModelSlot> g_models;\nint g_next_handle = 1;\nstd::string g_circuit_draw_buffer;  // keeps the string returned by wasm_circuit_draw alive\n\nModelSlot* find_slot(int handle) {\n    const auto it = g_models.find(handle);\n    return it == g_models.end() ? nullptr : &it->second;\n}\n\n/// Splits a flat buffer of n_samples * dim values into one vector per sample.\nstd::vector<std::vector<double>> to_samples(const double* flat, int n_samples, int dim) {\n    std::vector<std::vector<double>> samples(n_samples, std::vector<double>(dim));\n    for (int i = 0; i < n_samples; ++i) {\n        for (int d = 0; d < dim; ++d) {\n            samples[i][d] = flat[i * dim + d];\n        }\n    }\n    return samples;\n}\n\n}  // namespace\n\nextern \"C\" {\n\n// --- Gate registration ---\n\nvoid wasm_add_door(const char* name, const char* combination) {\n    if (!name || !combination) return;\n    qml::QuantumCircuit::add_door(name, combination);\n}\n\nvoid wasm_add_door_matrix(const char* name,\n                          double m00_r, double m00_i, double m01_r, double m01_i,\n                          double m10_r, double m10_i, double m11_r, double m11_i) {\n    if (!name) return;\n    const qml::Matrix2x2 matrix(qml::Complex(m00_r, m00_i), qml::Complex(m01_r, m01_i),\n                                qml::Complex(m10_r, m10_i), qml::Complex(m11_r, m11_i));\n    qml::QuantumCircuit::add_door(name, matrix);\n}\n\nvoid wasm_clear_gates() {\n    qml::QuantumCircuit::clear_gates();\n}\n\n// --- Model lifecycle ---\n\nint wasm_create_model(const char* circuit_code, double gamma, int with_predictor) {\n    if (!circuit_code) return -1;\n    try {\n        const int handle = g_next_handle++;\n        g_models[handle] = {std::make_unique<qml::QuantumModel>(circuit_code, gamma, with_predictor != 0),\n                            std::make_unique<qml::AdamOptimizer>(DEFAULT_LEARNING_RATE)};\n        return handle;\n    } catch (...) {\n        return -1;\n    }\n}\n\nvoid wasm_destroy_model(int handle) {\n    g_models.erase(handle);\n}\n\nvoid wasm_model_set_gamma(int handle, double gamma) {\n    if (ModelSlot* slot = find_slot(handle)) slot->model->gamma = gamma;\n}\n\n// --- Weights ---\n\nint wasm_model_get_num_weights(int handle) {\n    const ModelSlot* slot = find_slot(handle);\n    return slot ? slot->model->num_weights : 0;\n}\n\nvoid wasm_model_get_weights(int handle, double* out_weights) {\n    const ModelSlot* slot = find_slot(handle);\n    if (!slot || !out_weights) return;\n\n    const std::vector<double>& weights = slot->model->get_weights();\n    std::memcpy(out_weights, weights.data(), weights.size() * sizeof(double));\n}\n\nvoid wasm_model_set_weights(int handle, const double* in_weights, int count) {\n    const ModelSlot* slot = find_slot(handle);\n    if (!slot || !in_weights) return;\n\n    slot->model->load_weights(std::vector<double>(in_weights, in_weights + count));\n}\n\nvoid wasm_model_init_weights(int handle, int wide, unsigned seed) {\n    ModelSlot* slot = find_slot(handle);\n    if (!slot) return;\n\n    slot->model->init_weights(wide ? qml::QuantumModel::WeightInit::Wide : qml::QuantumModel::WeightInit::Small, seed);\n    slot->optimizer->reset();\n}\n\n// --- Training and inference ---\n\nvoid wasm_model_set_batch_replacement(int handle, int with_replacement) {\n    if (ModelSlot* slot = find_slot(handle)) slot->model->batch_with_replacement = with_replacement != 0;\n}\n\nvoid wasm_model_reset_optimizer(int handle) {\n    if (ModelSlot* slot = find_slot(handle)) slot->optimizer->reset();\n}\n\nvoid wasm_model_train_step(int handle, const double* x_flat, const double* y, int n_samples, int dim,\n                           double lr, int batch_size, double* out_loss, double* out_acc) {\n    ModelSlot* slot = find_slot(handle);\n    if (!slot || !x_flat || !y) return;\n\n    slot->optimizer->lr = lr;\n    const std::vector<double> targets(y, y + n_samples);\n\n    double loss = 0.0;\n    double acc = 0.0;\n    slot->model->train_step(*slot->optimizer, to_samples(x_flat, n_samples, dim), targets, batch_size, loss, acc);\n\n    if (out_loss) *out_loss = loss;\n    if (out_acc) *out_acc = acc;\n}\n\nvoid wasm_model_forward(int handle, const double* x_flat, int n_samples, int dim, double* out_preds) {\n    ModelSlot* slot = find_slot(handle);\n    if (!slot || !x_flat || !out_preds) return;\n\n    const std::vector<double> predictions = slot->model->forward(to_samples(x_flat, n_samples, dim));\n    std::memcpy(out_preds, predictions.data(), predictions.size() * sizeof(double));\n}\n\nvoid wasm_model_first_qubit(int handle, const double* x, int dim, double* out4) {\n    ModelSlot* slot = find_slot(handle);\n    if (!slot || !x || !out4) return;\n\n    const qml::QubitState q = slot->model->first_qubit(std::vector<double>(x, x + dim));\n    out4[0] = q.c0.real();\n    out4[1] = q.c0.imag();\n    out4[2] = q.c1.real();\n    out4[3] = q.c1.imag();\n}\n\ndouble wasm_model_predict_single(int handle, double x) {\n    ModelSlot* slot = find_slot(handle);\n    return slot ? slot->model->predict(x) : 0.0;\n}\n\nvoid wasm_model_predict_grid(int handle, double x_min, double x_max, int n_points, double* out_preds) {\n    ModelSlot* slot = find_slot(handle);\n    if (!slot || !out_preds || n_points <= 0) return;\n\n    const auto grid = slot->model->predict_grid(x_min, x_max, n_points);\n    std::memcpy(out_preds, grid.second.data(), static_cast<std::size_t>(n_points) * sizeof(double));\n}\n\n// --- Utilities ---\n\nint wasm_circuit_info(const char* circuit_code, int* out3) {\n    if (!circuit_code || !out3) return 0;\n\n    const qml::QuantumCircuit circuit(circuit_code);\n    out3[0] = circuit.num_qubits();\n    out3[1] = circuit.count_variables();\n    out3[2] = circuit.count_features();\n    return 1;\n}\n\nconst char* wasm_circuit_draw(const char* circuit_code) {\n    if (!circuit_code) return \"\";\n    try {\n        g_circuit_draw_buffer = qml::QuantumCircuit(circuit_code).get_draw_string();\n        return g_circuit_draw_buffer.c_str();\n    } catch (...) {\n        return \"Error parsing circuit.\";\n    }\n}\n\ndouble wasm_benchmark_eval(int func_id, double x) {\n    using qml::BenchmarkFunctions;\n    switch (func_id) {\n        case 0: return BenchmarkFunctions::sin_func(x);\n        case 1: return BenchmarkFunctions::coefficients_conjugue_symetrique(x);\n        case 2: return BenchmarkFunctions::sinusoidale_complexe(x);\n        case 3: return BenchmarkFunctions::sinusoidale_complexe_2(x);\n        case 4: return BenchmarkFunctions::poly_approx(x);\n        default: return 0.0;\n    }\n}\n\n}  // extern \"C\"\n"
  }
 ]
};
