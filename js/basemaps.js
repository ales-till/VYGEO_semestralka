/**
 * basemaps.js
 * Vytvoření podkladových map a (volitelně) vlastního ortofota.
 */
const Basemaps = (() => {

  /** Vrátí objekt { id: L.tileLayer } pro všechny podkladové mapy z configu. */
  function createBasemaps() {
    const result = {};
    CONFIG.basemaps.forEach((b) => {
      result[b.id] = L.tileLayer(b.url, b.options);
    });
    return result;
  }

  /** Vrátí vrstvu s vlastním ortofotem, nebo null, pokud je vypnuté. */
  function createOrto() {
    const cfg = CONFIG.orto;
    if (!cfg || !cfg.enabled) return null;
    const layer = L.tileLayer(cfg.url, cfg.options);
    layer.setZIndex(10); // nad podkladovými mapami
    return layer;
  }

  return { createBasemaps, createOrto };
})();
