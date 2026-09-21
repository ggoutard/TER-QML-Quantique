/**
 * TER QML Studio - Pont JavaScript vers le moteur C++ (WebAssembly)
 *
 * Toute la logique quantique est exécutée par le code C++ compilé dans qml.wasm : lecture du circuit,
 * portes, simulation, gradient et optimiseur Adam. Ce fichier ne fait que charger le module
 * (createQmlModule, fourni par qml.js) et convertir les tableaux JavaScript en mémoire WebAssembly.
 */

// Portes enregistrées d'origine par le C++ (QuantumCircuit::init_default_gates)
const NATIVE_GATES = ['I', '*', 'X', 'Y', 'Z', 'H', 'S', 'T', 'RX', 'RY', 'RZ'];

class QmlEngine {
  /** Charge le module WebAssembly. `factory` sert aux tests (par défaut : createQmlModule de qml.js). */
  static async load(factory = (typeof createQmlModule !== 'undefined' ? createQmlModule : null)) {
    if (!factory) throw new Error("qml.js n'est pas chargé.");
    return new QmlEngine(await factory());
  }

  constructor(module) {
    this.M = module;
    this.handle = 0;      // modèle courant (0 : aucun)
    this.gates1Q = {};    // portes connues : nom -> true (consulté par l'interface)
    this._registerNativeGates();
  }

  // ---------- Portes ----------

  _registerNativeGates() {
    this.gates1Q = {};
    for (const name of NATIVE_GATES) this.gates1Q[name] = true;
  }

  /** Définit (ou redéfinit) une porte composée, ex. « W » = « RZ(v)-RY(v)-RZ(v) ». */
  addComposite(name, combination) {
    this._withString(name, (namePtr) => this._withString(combination, (defPtr) => {
      this.M._wasm_add_door(namePtr, defPtr);
    }));
    this.gates1Q[name] = true;
  }

  /** Repart des portes d'origine du C++ puis définit les portes composées données ({ nom: définition }). */
  resetGates(composites) {
    this.M._wasm_clear_gates();
    this._registerNativeGates();
    for (const [name, definition] of Object.entries(composites)) this.addComposite(name, definition);
  }

  // ---------- Modèle ----------

  /** Crée le modèle C++ du circuit (remplace le précédent). Lève une Error si le C++ le refuse. */
  createModel(code, gamma) {
    this.destroyModel();
    const handle = this._withString(code, (ptr) => this.M._wasm_create_model(ptr, gamma, 0));
    if (handle <= 0) throw new Error('Le moteur C++ a refusé ce circuit.');
    this.handle = handle;
    return handle;
  }

  destroyModel() {
    if (this.handle) this.M._wasm_destroy_model(this.handle);
    this.handle = 0;
  }

  hasModel() {
    return this.handle > 0;
  }

  setGamma(gamma) {
    if (this.handle) this.M._wasm_model_set_gamma(this.handle, gamma);
  }

  /** Nouveaux poids initiaux (wide : 2π·U(0,1), sinon 0,1·N(0,1)) ; remet aussi Adam à zéro. */
  initWeights(wide, seed = Math.floor(Math.random() * 0x7fffffff)) {
    if (this.handle) this.M._wasm_model_init_weights(this.handle, wide ? 1 : 0, seed);
  }

  setBatchReplacement(withReplacement) {
    if (this.handle) this.M._wasm_model_set_batch_replacement(this.handle, withReplacement ? 1 : 0);
  }

  // ---------- Entraînement et inférence ----------

  /** Un pas d'Adam sur un mini-lot. `xFlat` : n·dim valeurs, échantillon après échantillon. */
  trainStep(xFlat, y, n, dim, lr, batchSize) {
    if (!this.handle) return { loss: 0, acc: 0 };
    return this._withF64(xFlat, (xPtr) => this._withF64(y, (yPtr) => this._withOut(2, (outPtr) => {
      this.M._wasm_model_train_step(this.handle, xPtr, yPtr, n, dim, lr, batchSize, outPtr, outPtr + 8);
      const out = this.M.HEAPF64;
      return { loss: out[outPtr >> 3], acc: out[(outPtr + 8) >> 3] };
    })));
  }

  /** Sortie du modèle pour n entrées de `dim` valeurs (tableau à plat) ; renvoie un Float64Array. */
  forward(xFlat, n, dim) {
    const result = new Float64Array(n);
    if (!this.handle || n === 0) return result;
    this._withF64(xFlat, (xPtr) => this._withOut(n, (outPtr) => {
      this.M._wasm_model_forward(this.handle, xPtr, n, dim, outPtr);
      result.set(this.M.HEAPF64.subarray(outPtr >> 3, (outPtr >> 3) + n));
    }));
    return result;
  }

  /** État (normalisé) du qubit 0 pour une entrée : [{re, im}, {re, im}]. */
  firstQubit(features) {
    if (!this.handle) return null;
    return this._withF64(features, (xPtr) => this._withOut(4, (outPtr) => {
      this.M._wasm_model_first_qubit(this.handle, xPtr, features.length, outPtr);
      const o = this.M.HEAPF64.subarray(outPtr >> 3, (outPtr >> 3) + 4);
      return [{ re: o[0], im: o[1] }, { re: o[2], im: o[3] }];
    }));
  }

  // ---------- Lecture du circuit ----------

  /** Lu par le C++ : { numQubits, numVars (arguments v), numFeatures (arguments x) }. */
  circuitInfo(code) {
    return this._withString(code, (ptr) => this._withOut(2, (outPtr) => {
      if (!this.M._wasm_circuit_info(ptr, outPtr)) throw new Error('Le moteur C++ ne peut pas lire ce circuit.');
      const out = new Int32Array(this.M.HEAPF64.buffer, outPtr, 3);
      return { numQubits: out[0], numVars: out[1], numFeatures: out[2] };
    }));
  }

  // ---------- Mémoire WebAssembly ----------

  _withString(text, fn) {
    const ptr = this.M.stringToNewUTF8(text);
    try { return fn(ptr); } finally { this.M._free(ptr); }
  }

  _withF64(values, fn) {
    const ptr = this.M._malloc(Math.max(1, values.length) * 8);
    try {
      this.M.HEAPF64.set(values, ptr >> 3);
      return fn(ptr);
    } finally {
      this.M._free(ptr);
    }
  }

  _withOut(count, fn) {
    const ptr = this.M._malloc(Math.max(1, count) * 8);
    try { return fn(ptr); } finally { this.M._free(ptr); }
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = { QmlEngine, NATIVE_GATES };
