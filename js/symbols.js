/**
 * symbols.js
 * Generování značek (znaků) vrstev: SVG ikony bodů, styly polygonů a linií
 * a malé náhledy pro TOC. Vše se řídí popisem `symbol` v config.js.
 */
const Symbols = (() => {

  // Tvary bodových značek, kreslené v prostoru 24 x 24
  const SHAPES = {
    circle: (color) =>
      `<circle cx="12" cy="12" r="10" fill="${color}" stroke="#fff" stroke-width="2"/>`,

    cross: (color) =>
      `<path d="M10 2h4v5h5v4h-5v11h-4V11H5V7h5z" fill="${color}" stroke="#fff"
             stroke-width="1.5" stroke-linejoin="round"/>`,

    cave: (color) =>
      `<path d="M2.5 21V12a9.5 9.5 0 0 1 19 0v9z" fill="${color}" stroke="#fff" stroke-width="1.5"/>
       <path d="M8.5 21v-7.5a3.5 3.5 0 0 1 7 0V21z" fill="#fff" fill-opacity=".9"/>`
  };

  /** Vrátí SVG řetězec bodové značky; `label` je volitelný text uvnitř. */
  function pointSvg(shape, color, size, label) {
    const draw = SHAPES[shape] || SHAPES.circle;
    let text = '';
    if (label) {
      const fontSize = label.length <= 2 ? 11 : (label.length === 3 ? 9 : 7.5);
      text = `<text x="12" y="12.5" text-anchor="middle" dominant-baseline="central"
                    font-family="system-ui, Arial, sans-serif" font-size="${fontSize}"
                    font-weight="700" fill="#fff">${label}</text>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"
                 width="${size}" height="${size}" aria-hidden="true">${draw(color)}${text}</svg>`;
  }

  /** Text pro popisek v bodové značce (např. "XIII" z "XIII. zastavení ..."). */
  function labelFor(symbol, feature) {
    if (!symbol.labelPattern) return '';
    const name = (feature.properties && feature.properties.nazev) || '';
    const match = name.match(symbol.labelPattern);
    return match ? match[1] : '';
  }

  /** Ikona z obrázku (PNG). Zakotvená je ve středu spodní hrany, aby budova stála na bodu. */
  function imageIcon(symbol, feature) {
    const { url, legendUrl, size } = symbol.image;
    const label = labelFor(symbol, feature);
    const [w, h] = size;
    return L.icon({
      iconUrl: label ? url.replace('{cislo}', label) : legendUrl,
      iconSize: [w, h],
      iconAnchor: [w / 2, h],
      popupAnchor: [0, -h],
      tooltipAnchor: [0, -h]
    });
  }

  /** Leaflet ikona pro konkrétní bod. */
  function pointIcon(symbol, feature) {
    if (symbol.image) return imageIcon(symbol, feature);
    const label = labelFor(symbol, feature);
    const size = label ? symbol.size + 6 : symbol.size;
    return L.divIcon({
      className: 'map-symbol',
      html: pointSvg(symbol.shape, symbol.color, size, label),
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
      popupAnchor: [0, -size / 2],
      tooltipAnchor: [0, -size / 2]
    });
  }

  /** Styl linie nebo polygonu pro L.geoJSON. */
  function pathStyle(symbol) {
    if (symbol.type === 'line') {
      return {
        color: symbol.color,
        weight: symbol.weight || 3.5,
        dashArray: symbol.dashArray || null,
        lineCap: 'round',
        lineJoin: 'round'
      };
    }
    if (symbol.outlineOnly) {
      return { color: symbol.stroke, weight: symbol.weight || 3, fill: false };
    }
    return {
      color: symbol.stroke,
      weight: symbol.weight || 2,
      fillColor: symbol.fill,
      fillOpacity: symbol.fillOpacity
    };
  }

  /**
   * Náhled znaku pro TOC. Body mají v legendě přesně stejnou velikost jako na mapě,
   * linie a obrysy stejnou tloušťku a čárkování.
   */
  function swatch(symbol) {
    if (symbol.type === 'point' && symbol.image) {
      const [w, h] = symbol.image.size;
      return `<img src="${symbol.image.legendUrl}" width="${w}" height="${h}" alt="">`;
    }
    if (symbol.type === 'point') {
      // stejná velikost jako v pointIcon (značka s číslem je o 6 px větší)
      const size = symbol.labelPattern ? symbol.size + 6 : symbol.size;
      return pointSvg(symbol.shape, symbol.color, size, '');
    }
    if (symbol.type === 'line') {
      const dash = symbol.dashArray ? ` stroke-dasharray="${symbol.dashArray}"` : '';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="30" height="20" aria-hidden="true">
                <path d="M2 16C9 4 15 18 28 4" fill="none" stroke="${symbol.color}"
                      stroke-width="${symbol.weight || 3.5}" stroke-linecap="round"${dash}/>
              </svg>`;
    }
    if (symbol.outlineOnly) {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                <rect x="2.5" y="4" width="15" height="12" rx="2" fill="none"
                      stroke="${symbol.stroke}" stroke-width="${symbol.weight || 3}"/>
              </svg>`;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
              <rect x="2" y="3.5" width="16" height="13" rx="2" fill="${symbol.fill}"
                    fill-opacity="${symbol.fillOpacity}" stroke="${symbol.stroke}" stroke-width="${symbol.weight || 2}"/>
            </svg>`;
  }

  return { pointIcon, pathStyle, swatch };
})();