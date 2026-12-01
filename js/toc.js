/**
 * toc.js
 * Legenda ve formě obsahu (TOC): skupiny Podkladové mapy, Snímky a Tematické vrstvy.
 * Každá položka má přepínač a náhled znaku.
 */
const TOC = (() => {

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  /** Skupina (rozbalovací sekce) s nadpisem. */
  function createGroup(title) {
    const details = el('details', 'toc__group');
    details.open = true;
    details.append(el('summary', null, title));
    const list = el('ul', 'toc__list');
    details.append(list);
    return { details, list };
  }

  /** Jedna položka TOC. `input` je checkbox nebo radio. */
  function createItem({ type, name, title, symbolHtml, count, checked, onChange }) {
    const li = el('li');
    const label = el('label', 'toc__item');

    const input = document.createElement('input');
    input.type = type;
    input.checked = checked;
    if (name) input.name = name;
    input.addEventListener('change', () => onChange(input.checked));
    label.append(input);

    if (symbolHtml) {
      const sym = el('span', 'toc__symbol');
      sym.innerHTML = symbolHtml; // SVG generované v symbols.js, ne z dat
      label.append(sym);
    }

    label.append(el('span', 'toc__name', title));
    if (count !== undefined) label.append(el('span', 'toc__count', String(count)));

    li.append(label);
    return li;
  }

  /**
   * Sestaví TOC do kontejneru.
   * ctx: { map, basemaps, activeBasemap, orto, layers }
   */
  function build(container, ctx) {
    const { map, basemaps, orto, layers } = ctx;
    let activeBasemap = ctx.activeBasemap;

    // --- Tematické vrstvy (horní vrstva nahoře) ---
    const thematic = createGroup('Tematické vrstvy');
    layers.slice().reverse().forEach(({ cfg, layer, count }) => {
      thematic.list.append(createItem({
        type: 'checkbox',
        title: cfg.title,
        symbolHtml: Symbols.swatch(cfg.symbol),
        count,
        checked: map.hasLayer(layer),
        onChange: (on) => (on ? map.addLayer(layer) : map.removeLayer(layer))
      }));
    });
    container.append(thematic.details);

    // --- Snímky (vlastní ortofoto, pokud je zapnuté) ---
    if (orto) {
      const images = createGroup('Snímky');
      images.list.append(createItem({
        type: 'checkbox',
        title: CONFIG.orto.title,
        symbolHtml: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">' +
          '<rect x="2" y="3.5" width="16" height="13" rx="2" fill="#8a9a7b" stroke="#5c6b50" stroke-width="1.8"/></svg>',
        checked: map.hasLayer(orto),
        onChange: (on) => (on ? map.addLayer(orto) : map.removeLayer(orto))
      }));
      container.append(images.details);
    }

    // --- Podkladové mapy (přepínač) ---
    const base = createGroup('Podkladové mapy');
    CONFIG.basemaps.forEach((b) => {
      base.list.append(createItem({
        type: 'radio',
        name: 'basemap',
        title: b.title,
        checked: b.id === activeBasemap,
        onChange: (on) => {
          if (!on) return;
          map.removeLayer(basemaps[activeBasemap]);
          activeBasemap = b.id;
          map.addLayer(basemaps[activeBasemap]);
        }
      }));
    });
    container.append(base.details);
  }

  return { build };
})();
