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

  // ---- Výsuvný TOC na mobilu ---------------------------------------------
  function initTocToggle(map) {
    const button = document.getElementById('toc-toggle');
    const toc = document.getElementById('toc');
    button.addEventListener('click', () => {
      const open = toc.classList.toggle('is-open');
      button.setAttribute('aria-expanded', String(open));
      // Po zavření/otevření panelu se rozměry mapy nemění, invalidace je pro jistotu.
      map.invalidateSize();
    });
  }

  // ---- Chyba při načítání dat ---------------------------------------------
  function showError(error) {
    console.error(error);
    const box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:absolute;z-index:1200;top:12px;left:50%;transform:translateX(-50%);' +
      'max-width:90%;padding:10px 14px;background:#fff3f3;border:1px solid #c92a2a;border-radius:4px;color:#7a1414;';
    box.textContent = 'Data se nepodařilo načíst. Spusť stránku přes webový server ' +
      '(např. "python -m http.server"), ne přímo ze souboru. Detail: ' + error.message;
    document.querySelector('.main').append(box);
  }

  // ---- Start --------------------------------------------------------------
  async function init() {
    fillTexts();

    const map = L.map('map', {
      center: CONFIG.map.center,
      zoom: CONFIG.map.zoom,
      minZoom: CONFIG.map.minZoom,
      maxZoom: CONFIG.map.maxZoom
    });

    // Měřítko (metrické)
    L.control.scale({ metric: true, imperial: false, position: 'bottomleft' }).addTo(map);

    // Podkladové mapy a ortofoto
    const basemaps = Basemaps.createBasemaps();
    basemaps[CONFIG.defaultBasemap].addTo(map);
    const orto = Basemaps.createOrto();
    if (orto) orto.addTo(map);

    initTocToggle(map);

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

      // Přiblížení na rozsah všech vrstev
      const group = L.featureGroup(layers.map((l) => l.layer));
      map.fitBounds(group.getBounds(), { padding: [30, 30] });
    } catch (error) {
      showError(error);
    }
  }

  init();
})();
