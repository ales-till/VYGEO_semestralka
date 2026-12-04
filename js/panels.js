/**
 * panels.js
 * Ovládání panelů s textem a s obsahem mapy (TOC):
 *  - počítač (nad 1024 px): oba boční panely otevřené, tlačítka na okrajích mapy je sbalí,
 *  - tablet (721–1024 px): jako počítač, ale pravý panel (vrstvy) začíná sbalený,
 *  - telefon (do 720 px): spodní panel se záložkami Text / Vrstvy a třemi výškami
 *    (zavřený, poloviční, velký), které se přepínají klepnutím nebo tažením za úchyt.
 *
 * Hranice 720 a 1024 px musí odpovídat media queries v css/style.css.
 */
const Panels = (() => {

  const PHONE = window.matchMedia('(max-width: 720px)');
  const TABLET = window.matchMedia('(min-width: 721px) and (max-width: 1024px)');

  // Výška panelu jako podíl výšky oblasti s mapou (musí odpovídat --sheet-frac v CSS).
  const FRACTIONS = { closed: 0, half: 0.5, full: 0.92 };
  const ORDER = ['closed', 'half', 'full'];
  const FLICK_SPEED = 0.5; // px/ms: rychlejší tah posune panel o jednu úroveň

  let app, main, sidebars, tabButtons;
  const state = { sheet: 'closed', tab: 'sidebar-story' };

  const isPhone = () => PHONE.matches;

  // ---- Počítač a tablet: boční panely ----------------------------------------
  function setSidebarOpen(sidebar, open) {
    sidebar.classList.toggle('is-collapsed', !open);
    sidebar.inert = !open;
    document.querySelectorAll(`[data-sidebar-toggle="${sidebar.id}"]`).forEach((button) => {
      button.setAttribute('aria-expanded', String(open));
    });
  }

  // ---- Telefon: spodní panel -------------------------------------------------
  function setSheet(sheet, tab = state.tab) {
    state.sheet = sheet;
    state.tab = tab;
    app.dataset.sheet = sheet;
    app.dataset.tab = tab;

    sidebars.forEach((sidebar) => {
      sidebar.inert = !(sheet !== 'closed' && sidebar.id === tab);
    });
    tabButtons.forEach((button) => {
      const active = sheet !== 'closed' && button.dataset.openTab === tab;
      button.setAttribute('aria-expanded', String(active));
    });
  }

  function onTabClick(tab) {
    if (state.sheet === 'closed') {
      setSheet('half', tab);
    } else if (state.tab === tab) {
      setSheet('closed', tab);
    } else {
      setSheet(state.sheet, tab); // přepnutí záložky, výška zůstane
    }
  }

  /** Tažení panelu za úchyt (pointer události fungují pro prst i myš). */
  function initDrag(handle) {
    let startY = null;
    let startState, startFraction, mainHeight, lastY, lastTime, velocity, moved;

    handle.addEventListener('pointerdown', (event) => {
      if (!isPhone()) return;
      startY = lastY = event.clientY;
      lastTime = event.timeStamp;
      startState = state.sheet;
      startFraction = FRACTIONS[state.sheet];
      mainHeight = main.getBoundingClientRect().height;
      velocity = 0;
      moved = false;
      handle.setPointerCapture(event.pointerId);
      app.classList.add('is-dragging');
    });

    handle.addEventListener('pointermove', (event) => {
      if (startY === null) return;
      const dy = event.clientY - startY;
      if (Math.abs(dy) > 4) moved = true;

      const fraction = Math.min(FRACTIONS.full, Math.max(0, startFraction - dy / mainHeight));
      app.style.setProperty('--sheet-frac', fraction.toFixed(4));

      const dt = event.timeStamp - lastTime;
      if (dt > 0) velocity = (event.clientY - lastY) / dt;
      lastY = event.clientY;
      lastTime = event.timeStamp;
    });

    function finish() {
      if (startY === null) return;
      startY = null;
      const fraction = parseFloat(app.style.getPropertyValue('--sheet-frac'));
      app.classList.remove('is-dragging');
      app.style.removeProperty('--sheet-frac');

      if (!moved) { // klepnutí na úchyt: polovina <-> velký
        setSheet(startState === 'half' ? 'full' : 'half');
        return;
      }

      const index = ORDER.indexOf(startState);
      let target;
      if (velocity > FLICK_SPEED) {
        target = ORDER[Math.max(0, index - 1)];        // rychlý tah dolů
      } else if (velocity < -FLICK_SPEED) {
        target = ORDER[Math.min(ORDER.length - 1, index + 1)]; // rychlý tah nahoru
      } else {                                          // jinak nejbližší úroveň
        target = ORDER.reduce((best, name) =>
          Math.abs(FRACTIONS[name] - fraction) < Math.abs(FRACTIONS[best] - fraction) ? name : best);
      }
      setSheet(target);
    }
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  }

  // ---- Přepnutí rozložení podle šířky okna -------------------------------------
  function applyLayout() {
    if (isPhone()) {
      sidebars.forEach((sidebar) => {
        sidebar.classList.remove('is-collapsed');
        document.querySelectorAll(`[data-sidebar-toggle="${sidebar.id}"]`)
          .forEach((button) => button.setAttribute('aria-expanded', 'false'));
      });
      setSheet('closed', state.tab);
    } else {
      app.classList.remove('is-dragging');
      app.style.removeProperty('--sheet-frac');
      app.removeAttribute('data-sheet');
      app.removeAttribute('data-tab');
      sidebars.forEach((sidebar) => {
        const open = sidebar.id === 'sidebar-story' || !TABLET.matches;
        setSidebarOpen(sidebar, open);
      });
    }
  }

  function init(map) {
    app = document.getElementById('app');
    main = document.querySelector('.main');
    sidebars = Array.from(document.querySelectorAll('.sidebar'));
    tabButtons = Array.from(document.querySelectorAll('.sheet-tabs [data-open-tab]'));

    // Tlačítka na okrajích mapy (počítač, tablet)
    document.querySelectorAll('[data-sidebar-toggle]').forEach((button) => {
      button.addEventListener('click', () => {
        const sidebar = document.getElementById(button.dataset.sidebarToggle);
        setSidebarOpen(sidebar, sidebar.classList.contains('is-collapsed'));
      });
    });

    // Záložky, štítek s názvem a úchyty (telefon)
    document.querySelectorAll('[data-open-tab]').forEach((element) => {
      element.addEventListener('click', () => {
        if (!isPhone()) return;
        const tab = element.dataset.openTab;
        if (element.classList.contains('sheet-tabs__btn')) onTabClick(tab);
        else setSheet('half', tab); // štítek s názvem vždy otevře text
      });
    });
    document.querySelectorAll('.sheet-handle').forEach(initDrag);

    // Klepnutí do mapy nebo na objekt panel zavře, aby byla vidět mapa a popup.
    const closeSheet = () => { if (isPhone() && state.sheet !== 'closed') setSheet('closed'); };
    map.on('click', closeSheet);
    map.on('popupopen', closeSheet);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeSheet();
    });

    applyLayout();
    PHONE.addEventListener('change', applyLayout);
    TABLET.addEventListener('change', applyLayout);

    // Animace se zapnou až po úvodním nastavení, ať panely při startu "nejezdí".
    requestAnimationFrame(() => requestAnimationFrame(() => app.classList.add('is-ready')));

    // Změna šířky mapy (sbalení bočního panelu) = přepočet mapy.
    new ResizeObserver(() => map.invalidateSize()).observe(document.getElementById('map'));
  }

  return { init, isPhone };
})();