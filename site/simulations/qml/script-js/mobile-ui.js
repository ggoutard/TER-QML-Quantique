// Interface mobile : bascule Éditeur/Graphique en swipe (+ onglets).
(function () {
  const workspace = document.getElementById('qml-workspace');
  const tabs = document.querySelectorAll('.mobile-tab');
  const panels = {
    'workspace-sidebar': document.querySelector('.workspace-sidebar'),
    'workspace-main': document.querySelector('.workspace-main'),
  };

  if (workspace && tabs.length) {
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const panel = panels[tab.dataset.target];
        if (panel) panel.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      });
    });

    const setActiveFromScroll = () => {
      const index = Math.round(workspace.scrollLeft / Math.max(workspace.clientWidth, 1));
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', String(active));
      });
    };

    let scrollRaf = null;
    workspace.addEventListener('scroll', () => {
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      scrollRaf = requestAnimationFrame(setActiveFromScroll);
    }, { passive: true });
  }

  // Volet « Voir le moteur » sur mobile : le diagramme/la liste des modules
  // devient un tiroir escamotable, pour aller directement au code.
  const engineToggle = document.getElementById('engineModulesToggle');
  const engineLeft = document.getElementById('engine-left');
  if (engineToggle && engineLeft) {
    const setOpen = (open) => {
      engineLeft.classList.toggle('open', open);
      engineToggle.setAttribute('aria-expanded', String(open));
    };
    engineToggle.addEventListener('click', () => setOpen(!engineLeft.classList.contains('open')));
    // Choisir un module dans le diagramme referme le tiroir pour révéler le code.
    engineLeft.addEventListener('click', (e) => {
      if (e.target.closest('.mod')) setOpen(false);
    });
    document.getElementById('enginePanel')?.addEventListener('transitionend', (e) => {
      if (e.target.id === 'enginePanel' && !e.target.classList.contains('visible')) setOpen(false);
    });
  }
})();
