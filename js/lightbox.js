/**
 * lightbox.js
 * Zvětšení fotografie z popupu na celou obrazovku.
 * Zavření: tlačítko ×, klik kamkoli, nebo klávesa Esc.
 */
const Lightbox = (() => {

  let root, img, caption, closeButton, opener;

  /** Okno se vytvoří až při prvním použití. */
  function ensure() {
    if (root) return;

    root = document.createElement('div');
    root.className = 'lightbox';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Zvětšená fotografie');

    closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'lightbox__close';
    closeButton.setAttribute('aria-label', 'Zavřít');
    closeButton.textContent = '\u00d7';

    const figure = document.createElement('figure');
    figure.className = 'lightbox__figure';
    img = document.createElement('img');
    img.className = 'lightbox__img';
    caption = document.createElement('figcaption');
    caption.className = 'lightbox__caption';
    figure.append(img, caption);

    root.append(closeButton, figure);
    document.body.append(root);

    root.addEventListener('click', close);

    // Zachytáváme dřív než Leaflet, aby Esc nezavřel i popup pod fotkou.
    document.addEventListener('keydown', (event) => {
      if (root.hidden) return;
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeButton.focus();
      }
    }, true);
  }

  function open(src, title, openerElement) {
    ensure();
    opener = openerElement;
    img.src = src;
    img.alt = title;
    caption.textContent = title;
    root.hidden = false;
    document.body.classList.add('lightbox-open');
    closeButton.focus();
  }

  function close() {
    root.hidden = true;
    img.removeAttribute('src');
    document.body.classList.remove('lightbox-open');
    if (opener && opener.isConnected) opener.focus();
  }

  return { open };
})();