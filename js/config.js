/**
 * config.js
 * Veškeré nastavení mapy na jednom místě: texty, tiráž, podkladové mapy,
 * ortofoto a tematické vrstvy se svými znaky.
 */
const CONFIG = {

  // ---- Texty -------------------------------------------------------------
  title: 'HRAD STRAŽIŠTĚ',
  subtitle: 'PODTITUL MAPY',

  // ---- Tiráž (licence a autorství) ----------------------------------------
  colophon: [
    { label: 'Autor',        value: 'AUTOR / ORGANIZACE' },
    { label: 'Data',         value: 'ZDROJ DAT' },
    { label: 'Ortofoto',     value: 'ZDROJ ORTOFOTA' },
    { label: 'Licence',      value: 'LICENCE (např. CC BY 4.0)' },
    { label: 'Rok vydání',   value: 'ROK' }
  ],

  // ---- Mapa --------------------------------------------------------------
  map: {
    center: [49.5417, 16.9309],
    zoom: 18,
    minZoom: 16,            // záloha; za běhu se přepočítá podle zájmového území
    maxZoom: 21,
    maskLayerId: 'orez_maska',  // vrstva s hranicí zájmového území (omezuje pohyb a oddálení)
    maxBoundsPadding: 10.0       // o kolik (násobek rozměru území) smí uživatel odjet za jeho hranici;
                                // 3.0 = zhruba 3 úrovně oddálení navíc a volný posun do stran
  },

  // ---- Podkladové mapy (v TOC jako přepínač, vždy je vidět jedna) --------
  basemaps: [
    {
      id: 'osm',
      title: 'OpenStreetMap',
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      options: {
        maxNativeZoom: 19,
        maxZoom: 21,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">přispěvatelé OpenStreetMap</a>'
      }
    },
    {
      id: 'esri',
      title: 'Satelitní snímky (Esri)',
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      options: {
        maxNativeZoom: 19,
        maxZoom: 21,
        attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics, GIS User Community'
      }
    }
  ],
  defaultBasemap: 'osm',

  // ---- Vlastní ortofoto (dlaždice z Orto_tiles.mbtiles) -------------------
  // enabled: vrstva existuje a je v legendě (skupina Snímky), kde se dá zapínat a vypínat
  // visible: po otevření stránky je zapnutá (false = uživatel ji zapne sám v legendě)
  orto: {
    enabled: true,
    visible: true,
    title: 'Ortofoto (NÁZEV SNÍMKU)',
    url: 'data/tiles/{z}/{x}/{y}.webp',
    options: {
      minZoom: 16,
      maxZoom: 21,
      maxNativeZoom: 21,
      // hranice z metadat mbtiles: [[jih, západ], [sever, východ]]
      bounds: [[49.54052, 16.92899], [49.54298, 16.93266]],
      attribution: 'Ortofoto: ZDROJ ORTOFOTA'
    }
  },

  // ---- Tematické vrstvy ---------------------------------------------------
  // Pořadí = pořadí vykreslování od spodní vrstvy k horní.
  // V TOC se zobrazují opačně (horní vrstva nahoře).
  layers: [
    {
      id: 'orez_maska',
      title: 'Zájmové území',
      file: 'data/orez_maska.geojson',
      // Pouze obvod, výplň je průhledná.
      symbol: { type: 'polygon', outlineOnly: true, stroke: '#3b2d20', weight: 3 }
    },
    {
      id: 'hrbitov',
      title: 'Hřbitov',
      file: 'data/hrbitov.geojson',
      symbol: { type: 'polygon', fill: '#2f9e44', fillOpacity: 0.3, stroke: '#2b7a3d' }
    },
    {
      id: 'hrobka',
      title: 'Hrobka',
      file: 'data/hrobka.geojson',
      symbol: { type: 'polygon', fill: '#5f3dc4', fillOpacity: 0.65, stroke: '#3b2490' }
    },
    {
      id: 'kostel',
      title: 'Kostel',
      file: 'data/kostel.geojson',
      symbol: { type: 'polygon', fill: '#9c5a2b', fillOpacity: 0.65, stroke: '#6b3a16' }
    },
    {
      id: 'stezka',
      title: 'Stezka',
      file: 'data/stezka.geojson',
      symbol: { type: 'line', color: '#f08c00', weight: 3.5, dashArray: '7 6' }
    },
    {
      id: 'jeskyne',
      title: 'Jeskyně',
      file: 'data/jeskyne.geojson',
      symbol: { type: 'point', shape: 'cave', color: '#0c8599', size: 28 }
    },
    {
      id: 'krize',
      title: 'Kříž',
      file: 'data/krize.geojson',
      symbol: { type: 'point', shape: 'cross', color: '#c92a2a', size: 26 }
    },
    {
      id: 'zastaveni',
      title: 'Zastavení křížové cesty',
      file: 'data/zastaveni.geojson',
      // Znak kaple s číslem: římská číslice se vezme z názvu ("XIII. zastavení ...")
      // a podle ní se vybere obrázek data/ikony/kaple_XIII.png.
      symbol: {
        type: 'point',
        image: {
          url: 'data/ikony/kaple_{cislo}.png',
          legendUrl: 'data/ikony/kaple.png',   // znak bez čísla (legenda, název bez číslice)
          size: [18, 33]                       // šířka a výška v px; platí pro mapu i legendu
        },
        labelPattern: /^([IVXLC]+)\./
      }
    }
  ]
};