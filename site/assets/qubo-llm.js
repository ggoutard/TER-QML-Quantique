// Moteur WebGPU 100 % navigateur (zéro backend) pour Qubo — charge K2-0.9B-chirurgical_385 (387 Mo, 5 morceaux <= 80 MiB)
// via la version patchée de qwen35-bonsai.js (Llama + PTQ1_0 Hadamard-512 + input_scale_* + YaRN RoPE + Range virtuel).
import { Qwen3_5ForConditionalGeneration } from "./vendor/qwen35-bonsai.js?v=202611302016";

const MODELE_VER = "202612011425";
// Important : MODELE_URL doit finir strictement par ".gguf" (sinon qwen35-bonsai.js le traite comme un dépôt HF).
// L'invalidation de cache se fait via MANIFEST_URL (?v= + no-cache) et chaque morceau partXX?v=<sha256>.
export const MODELE_URL = new URL("./modeles/k2_09b_chirurgical_385/k2_09b_chirurgical_385.gguf", import.meta.url).href;
export const MANIFEST_URL = new URL(`./modeles/k2_09b_chirurgical_385/k2_09b_chirurgical_385.gguf.manifest.json?v=${MODELE_VER}`, import.meta.url).href;
export const MODELE_INFO = {
  nom: "K2-0.9B v2.1 spécialiste cours + Python (PTQ1_0 + Q4_0/Q8_0)",
  tailleMo: 387,
};

const ETAPES = {
  "Preparing weight upload": "upload",
  "Uploading to GPU": "upload",
  "Compiling kernels (warmup)": "compile",
  "Tuning decode pipeline": "tune",
};

let etat = {
  statut: "idle", // idle | loading | ready | error
  model: null,
  session: null,
  gpu: null,
  erreur: null,
  promesse: null,
  dernieresStats: null,
};

// ——— Adaptateur Range HTTP pour GGUF découpé en morceaux <= 80 MiB (compatible GitHub Pages sans Git LFS) ———
let manifestCache = null;
let fetchPatche = false;

export async function installerChargeurDecoupe(modeleUrl = MODELE_URL, manifestUrl = MANIFEST_URL) {
  if (!manifestCache) {
    const r = await fetch(manifestUrl, { cache: "no-cache" });
    if (!r.ok) return null; // repli transparent sur fichier .gguf unique
    const m = await r.json();
    const base = new URL(".", manifestUrl).href;
    const tag = m.sha256 ? `?v=${m.sha256.slice(0, 12)}` : "";
    let offset = 0;
    const parts = m.parts.map((p) => {
      const ent = { url: `${new URL(p.file, base).href}${tag}`, start: offset, end: offset + p.bytes - 1, bytes: p.bytes };
      offset += p.bytes;
      return ent;
    });
    manifestCache = { totalBytes: m.totalBytes, parts };
  }
  if (fetchPatche) return manifestCache;
  fetchPatche = true;

  const origFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init = {}) => {
    const reqUrl = typeof input === "string" ? input : (input instanceof URL ? input.href : input?.url);
    if (reqUrl !== modeleUrl || !manifestCache) return origFetch(input, init);

    const method = (init?.method || (typeof input === "object" && input?.method) || "GET").toUpperCase();
    const total = manifestCache.totalBytes;
    if (method === "HEAD") {
      return new Response(null, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Length": String(total),
          "Accept-Ranges": "bytes",
        },
      });
    }

    const hdrs = new Headers(init?.headers || (typeof input === "object" && input?.headers) || undefined);
    const rangeHdr = hdrs.get("range") || hdrs.get("Range");
    let start = 0;
    let end = total - 1;
    let isPartial = false;
    if (rangeHdr) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHdr.trim());
      if (m) {
        isPartial = true;
        if (m[1] === "" && m[2] !== "") {
          const suffix = parseInt(m[2], 10);
          start = Math.max(0, total - suffix);
          end = total - 1;
        } else {
          start = m[1] ? parseInt(m[1], 10) : 0;
          end = m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
        }
      }
    }
    if (start > end || start >= total) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
    }

    const len = end - start + 1;
    const out = new Uint8Array(len);
    const jobs = [];
    for (const part of manifestCache.parts) {
      if (part.end < start || part.start > end) continue;
      const segStart = Math.max(start, part.start);
      const segEnd = Math.min(end, part.end);
      const relStart = segStart - part.start;
      const relEnd = segEnd - part.start;
      const dstOff = segStart - start;
      jobs.push((async () => {
        const resp = await origFetch(part.url, {
          headers: { Range: `bytes=${relStart}-${relEnd}` },
          signal: init?.signal,
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status} sur ${part.url}`);
        const buf = new Uint8Array(await resp.arrayBuffer());
        // Si le serveur a renvoyé 200 (fichier complet) au lieu de 206, découper la tranche exacte.
        const tranche = resp.status === 206 ? buf : buf.subarray(relStart, relEnd + 1);
        out.set(tranche, dstOff);
      })());
    }
    await Promise.all(jobs);

    return new Response(out, {
      status: isPartial ? 206 : 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(len),
        "Accept-Ranges": "bytes",
        ...(isPartial ? { "Content-Range": `bytes ${start}-${end}/${total}` } : {}),
      },
    });
  };
  return manifestCache;
}

export function getEtat() {
  return {
    statut: etat.statut,
    gpu: etat.gpu,
    erreur: etat.erreur,
    stats: etat.dernieresStats,
  };
}

export async function verifierWebGPU() {
  if (!navigator.gpu) return { ok: false, raison: "WebGPU indisponible dans ce navigateur (utilise Chrome ou Edge récent)." };
  try {
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) return { ok: false, raison: "Aucun GPU WebGPU détecté sur cette machine." };
    const info = adapter.info || {};
    const gpu = [info.description, info.architecture, info.vendor].filter(Boolean).join(" · ") || "GPU WebGPU";
    return { ok: true, gpu };
  } catch (e) {
    return { ok: false, raison: e.message || String(e) };
  }
}

export async function chargerModele({ onProgress = () => {} } = {}) {
  if (etat.statut === "ready" && etat.session) return etat;
  if (etat.promesse) return etat.promesse;

  etat.statut = "loading";
  etat.erreur = null;

  etat.promesse = (async () => {
    try {
      const check = await verifierWebGPU();
      if (!check.ok) throw new Error(check.raison);
      etat.gpu = check.gpu;
      onProgress({ etape: "check", texte: `GPU détecté : ${check.gpu}`, fraction: 0.02 });

      await installerChargeurDecoupe();

      const dispo = await Qwen3_5ForConditionalGeneration.checkAvailability(MODELE_URL, { mmproj: null });
      if (!dispo.ok) throw new Error(dispo.reason || "Modèle non supporté par ce GPU.");

      let etape = "download";
      const model = await Qwen3_5ForConditionalGeneration.from_pretrained(MODELE_URL, {
        mmproj: null,
        onProgress: (e) => {
          if (e.kind === "bytes") {
            const pct = Math.round((e.fraction || 0) * 100);
            const mb = ((e.loaded || 0) / 1e6).toFixed(0);
            const tot = ((e.total || 0) / 1e6).toFixed(0);
            onProgress({ etape: "download", texte: `Chargement du modèle (${mb} / ${tot} Mo · ${pct} %)…`, fraction: e.fraction || 0 });
            return;
          }
          if (e.message && ETAPES[e.message]) etape = ETAPES[e.message];
          const lib = etape === "upload" ? "Envoi des poids vers le GPU…"
            : etape === "compile" ? "Compilation des shaders WebGPU…"
            : etape === "tune" ? "Calibrage du pipeline de décodage…"
            : (e.message || "Préparation WebGPU…");
          const frac = e.kind === "tensors" && e.total ? e.loaded / e.total : undefined;
          onProgress({ etape, texte: lib, fraction: frac });
        },
        runtimeOptions: {
          diagnosticSink: (d) => console.warn("[Qubo WebGPU]", d?.message || d),
        },
      });

      etat.model = model;
      etat.session = model.create_session();
      etat.statut = "ready";
      onProgress({ etape: "ready", texte: `Prêt · ${etat.gpu}`, fraction: 1 });
      return etat;
    } catch (err) {
      etat.statut = "error";
      etat.erreur = err?.message || String(err);
      etat.promesse = null;
      throw err;
    }
  })();

  return etat.promesse;
}

let fileAttente = Promise.resolve();

export function generer(messages, { maxTokens = 240, onToken = () => {}, signal } = {}) {
  const tache = fileAttente.then(async () => {
    if (!etat.session) throw new Error("Le modèle WebGPU n'est pas encore chargé.");
    // Chaque requête RAG embarque son propre document : réinitialiser les états KV/SSM évite toute fuite entre tours.
    etat.session.reset();
    const t0 = performance.now();
    let texte = "";
    let nChunks = 0;
    let tPremier = null;
    const turn = etat.session.generate(messages, {
      max_new_tokens: maxTokens,
      enable_thinking: false,
      do_sample: false,
      signal,
    });
    for await (const ev of turn) {
      if (ev.type !== "text") continue;
      if (tPremier === null) tPremier = performance.now();
      texte += ev.text;
      nChunks++;
      onToken(texte, ev.text);
    }
    const res = await turn.result;
    const dt = (performance.now() - t0) / 1000;
    etat.dernieresStats = {
      tokPerSec: res?.timings?.tokens_per_second ?? (nChunks / Math.max(dt, 0.01)),
      ttftMs: res?.timings?.ttft_ms ?? (tPremier ? tPremier - t0 : null),
    };
    return { texte: texte.trim(), stats: etat.dernieresStats };
  });
  fileAttente = tache.catch(() => {});
  return tache;
}
