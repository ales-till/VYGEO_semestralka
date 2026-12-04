/**
 * layers.js
 * Načtení GeoJSON souborů a vytvoření tematických vrstev se znaky a popupy.
 */
const Layers = (() => {

  const BASE_Z_INDEX = 410; // nad dlaždicemi (200) a pod popupy (700)
  const HOVER_NONE = window.matchMedia('(hover: none)');

  /** Vytvoří L.geoJSON vrstvu z načtených dat podle popisu v configu. */
  function createLayer(map, layerCfg, data, order) {
    // Každá vrstva má vlastní pane, aby pořadí vykreslování nezáviselo
    // na tom, v jakém pořadí uživatel vrstvy zapíná a vypíná.
    const pane = `pane-${layerCfg.id}`;
    map.createPane(pane).style.zIndex = BASE_Z_INDEX + order;

    const symbol = layerCfg.symbol;

    const layer = L.geoJSON(data, {
      pane,
      style: () => Object.assign({ pane }, Symbols.pathStyle(symbol)),
      pointToLayer: (feature, latlng) =>
        L.marker(latlng, { icon: Symbols.pointIcon(symbol, feature), pane, keyboard: true }),
      onEachFeature: (feature, lyr) => {
        const name = (feature.properties && feature.properties.nazev) || layerCfg.title;
        lyr.bindPopup(() => Popup.build(feature, layerCfg), {
          minWidth: 220,
          maxWidth: 320,
          autoPanPaddingTopLeft: [10, 56],       // popup se při posunu nezasune pod štítek / tlačítka nahoře
          autoPanPaddingBottomRight: [10, 10]
        });
        // Popisek při najetí myší; na dotykových displejích by překážel popupu.
        if (!HOVER_NONE.matches) {
          lyr.bindTooltip(name, { sticky: symbol.type !== 'point', direction: 'top' });
        }
        lyr.on('popupopen', Popup.refreshOnImageLoad);
      }
    });

    return { cfg: layerCfg, layer, count: (data.features || []).length };
  }

  /** Načte všechny vrstvy z configu a vrátí je v pořadí z configu. */
  async function loadAll(map) {
    const results = await Promise.all(
      CONFIG.layers.map(async (layerCfg, order) => {
        const response = await fetch(layerCfg.file);
        if (!response.ok) {
          throw new Error(`Nelze načíst ${layerCfg.file} (${response.status})`);
        }
        const data = await response.json();
        return createLayer(map, layerCfg, data, order);
      })
    );
    return results;
  }

  return { loadAll };
})();