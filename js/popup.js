/**
 * popup.js
 * Obsah popupu: vždy název prvku, fotografie jen pokud je v atributu `foto`.
 */
const Popup = (() => {

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  /** Sestaví obsah popupu jako DOM element (bez rizika vložení HTML z dat). */
  function build(feature, layerCfg) {
    const props = feature.properties || {};
    const name = props.nazev || layerCfg.title;

    const root = el('div', 'popup');
    root.append(el('h3', 'popup__title', name));
    // Druh objektu se píše jen tehdy, když doplňuje název (ne když je totéž).
    if (name !== layerCfg.title) {
      root.append(el('p', 'popup__type', layerCfg.title));
    }

    const foto = typeof props.foto === 'string' ? props.foto.trim() : '';
    if (foto) {
      const figure = el('figure', 'popup__photo');
      const zoom = el('button', 'popup__zoom');
      zoom.type = 'button';
      zoom.setAttribute('aria-label', `Zvětšit fotografii: ${name}`);
      const img = document.createElement('img');
      img.src = foto;
      img.alt = name;
      img.loading = 'lazy';
      // Chybějící soubor: obrázek v popupu prostě nebude.
      img.addEventListener('error', () => figure.remove());
      // Kliknutí na fotku ji otevře ve zvětšeném okně.
      zoom.addEventListener('click', () => Lightbox.open(foto, name, zoom));
      zoom.append(img);
      figure.append(zoom);
      root.append(figure);
    }
    return root;
  }

  /** Po načtení fotky přepočítá velikost a polohu popupu. */
  function refreshOnImageLoad(event) {
    const popupEl = event.popup.getElement();
    const img = popupEl && popupEl.querySelector('img');
    if (img && !img.complete) {
      img.addEventListener('load', () => event.popup.update(), { once: true });
      img.addEventListener('error', () => event.popup.update(), { once: true });
    }
  }

  return { build, refreshOnImageLoad };
})();