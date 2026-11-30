// Coloration du code Python (mêmes classes que outils/construire.py : py-c, py-s, py-d, py-k, py-b, py-n).
(() => {
  "use strict";
  const JETON = /(#[^\n]*)|([rRbBfF]{0,2}(?:'''[\s\S]*?'''|"""[\s\S]*?"""|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"))|(@\w+)|\b(False|None|True|and|as|assert|async|await|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield)\b|\b(print|range|len|enumerate|zip|abs|sum|min|max|list|dict|tuple|float|int|str|round|isinstance|super|self|np|plt|torch)\b|\b(\d+\.?\d*(?:e-?\d+)?j?)\b/g;
  const CLASSES = ["py-c", "py-s", "py-d", "py-k", "py-b", "py-n"];
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  // Noms de la bibliothèque du cours (remplis par l'éditeur quand Python est prêt) : couleur à part
  window.TERNoms = window.TERNoms || new Set();
  const texte = (t) => esc(t).replace(/\b[A-Za-z_]\w*\b/g, (n) => (window.TERNoms.has(n) ? `<span class="py-l">${n}</span>` : n));
  window.TERColorer = function (code) {
    let out = "", i = 0, m;
    JETON.lastIndex = 0;
    while ((m = JETON.exec(code))) {
      if (!m[0]) { JETON.lastIndex++; continue; }
      const g = m.slice(1).findIndex((x) => x !== undefined);
      out += texte(code.slice(i, m.index)) + `<span class="${CLASSES[g]}">${esc(m[0])}</span>`;
      i = m.index + m[0].length;
    }
    return out + texte(code.slice(i));
  };
})();
