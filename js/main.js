/**
 * main.js
 * Inicializace mapy a propojení všech částí.
 */
(function () {

  // ---- Texty stránky a tiráž ----------------------------------------------
  function fillTexts() {
    document.title = CONFIG.title;
    document.getElementById('map-title').textContent = CONFIG.title;
    document.getElementById('map-subtitle').textContent = CONFIG.subtitle;

    const colophon = document.getElementById('colophon');
    CONFIG.colophon.forEach((item) => {
      const span = document.createElement('span');
      span.className = 'colophon__item';
      const label = document.createElement('strong');
      label.textContent = `${item.label}: `;
      span.append(label, document.createTextNode(item.value));
      colophon.append(span);
    });
  }

  // ---- Sidebary (levý text, pravý TOC) -------------------------------------
  // Na počítači jsou po otevření stránky otevřené oba. Na úzké obrazovce by
  // zakryly celou mapu, proto tam začínají sbalené a otevírají se přes mapu.
  function initSidebars(map) {
    const app = document.getElementById('app');
    const narrow = window.matchMedia('(max-width: 720px)');
    const panels = Array.from(document.querySelectorAll('[data-sidebar-toggle]')).map((button) => ({
      button,
      sidebar: document.getElementById(button.dataset.sidebarToggle)
    }));

    function setOpen(panel, open) {
      panel.sidebar.classList.toggle('is-collapsed', !open);
      panel.sidebar.inert = !open;
      panel.button.setAttribute('aria-expanded', String(open));
    }

    panels.forEach((panel) => {
      setOpen(panel, !narrow.matches);
      panel.button.addEventListener('click', () => {
        const open = panel.sidebar.classList.contains('is-collapsed');
        if (open && narrow.matches) {
          panels.forEach((other) => other !== panel && setOpen(other, false));
        }
        setOpen(panel, open);
      });
    });

    // Animace se zapnou až po úvodním nastavení, ať panely při startu "nejezdí".
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('is-ready')));

    // Mapa se při změně šířky (sbalení/rozbalení sidebaru) přepočítá sama.
    new ResizeObserver(() => map.invalidateSize()).observe(document.getElementById('map'));
  }

  // ---- Omezení pohybu a oddálení na zájmové území ---------------------------
  function limitToTerritory(map, territory) {
    const limit = territory.pad(CONFIG.map.maxBoundsPadding);
    map.setMaxBounds(limit);

    // Nejmenší povolené oddálení = takové, při kterém se území s rezervou vejde
    // do okna. Přepočítá se i při změně velikosti okna.
    const updateMinZoom = () => map.setMinZoom(map.getBoundsZoom(limit));
    updateMinZoom();
    map.on('resize', updateMinZoom);
  }

  // ---- Chyba při načítání dat ---------------------------------------------
  function showError(error) {
    console.error(error);
    const box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.className = 'map-error';
    box.textContent = 'Data se nepodařilo načíst. Spusť stránku přes webový server ' +
      '(např. "python -m http.server"), ne přímo ze souboru. Detail: ' + error.message;
    document.querySelector('.map-wrap').append(box);
  }

  // ---- Start --------------------------------------------------------------
  async function init() {
    fillTexts();

    const map = L.map('map', {
      center: CONFIG.map.center,
      zoom: CONFIG.map.zoom,
      minZoom: CONFIG.map.minZoom,
      maxZoom: CONFIG.map.maxZoom,
      maxBoundsViscosity: 1.0,   // za hranici povoleného území se nedá odtáhnout
      zoomControl: false
    });

    // Ovládací prvky: přiblížení vpravo dole (nahoře jsou tlačítka sidebarů)
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

    // Podkladové mapy a ortofoto
    const basemaps = Basemaps.createBasemaps();
    basemaps[CONFIG.defaultBasemap].addTo(map);
    const orto = Basemaps.createOrto();
    if (orto && CONFIG.orto.visible) orto.addTo(map);

    initSidebars(map);

    try {
      const layers = await Layers.loadAll(map);

      layers.forEach(({ layer }) => layer.addTo(map));

      TOC.build(document.getElementById('toc'), {
        map,
        basemaps,
        orto,
        layers,
        activeBasemap: CONFIG.defaultBasemap
      });

      // Zájmové území = hranice z vrstvy masky (jinak rozsah všech vrstev)
      const mask = layers.find((l) => l.cfg.id === CONFIG.map.maskLayerId);
      const territory = (mask ? mask.layer : L.featureGroup(layers.map((l) => l.layer))).getBounds();

      limitToTerritory(map, territory);
      map.fitBounds(territory, { padding: [30, 30] });
    } catch (error) {
      showError(error);
    }
  }

  init();
})();