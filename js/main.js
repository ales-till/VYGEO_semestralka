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

    document.getElementById('map-badge').textContent = CONFIG.title;

    // Tiráž je v dokumentu dvakrát: dole pod mapou (počítač, tablet)
    // a na konci textového panelu (telefon).
    document.querySelectorAll('.colophon').forEach((colophon) => {
      CONFIG.colophon.forEach((item) => {
        const span = document.createElement('span');
        span.className = 'colophon__item';
        const label = document.createElement('strong');
        label.textContent = `${item.label}: `;
        span.append(label, document.createTextNode(item.value));
        colophon.append(span);
      });
    });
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

    // Ovládací prvky: přiblížení vpravo dole (nahoře jsou tlačítka panelů)
    //
    // Měřítko je vlevo dole jen tehdy, když je mapa dost široká. Na úzké mapě
    // (telefon, tablet, počítač s oběma panely) by se kryl s licenčním pásem,
    // proto je pak vpravo nad ním. Leaflet prvky v jednom rohu skládá nad sebe,
    // takže se nepřekryjí ani když se licenční pás zalomí na dva řádky.
    const SCALE_LEFT_MIN_MAP_WIDTH = 520;
    const scalePosition = () => (map.getSize().x >= SCALE_LEFT_MIN_MAP_WIDTH ? 'bottomleft' : 'bottomright');

    const scale = L.control.scale({ metric: true, imperial: false, position: scalePosition() }).addTo(map);
    const zoom = L.control.zoom({ position: 'bottomright' }).addTo(map);

    map.on('resize', () => {
      if (scale.options.position === scalePosition()) return;
      scale.setPosition(scalePosition());
      zoom.setPosition('bottomright'); // znovu nahoru, aby zůstalo pořadí: přiblížení, měřítko, licence
    });

    // Podkladové mapy a ortofoto
    const basemaps = Basemaps.createBasemaps();
    basemaps[CONFIG.defaultBasemap].addTo(map);
    const orto = Basemaps.createOrto();
    if (orto && CONFIG.orto.visible) orto.addTo(map);

    Panels.init(map);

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