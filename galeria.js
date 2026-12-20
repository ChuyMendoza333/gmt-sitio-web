const gallery = document.querySelector('.case-gallery');
const viewer = document.querySelector('#visor-foto');
if (gallery && viewer && typeof viewer.showModal === 'function') {
  const buttons = Array.from(gallery.querySelectorAll('[data-photo]'));
  const photo = viewer.querySelector('[data-image]');
  const caption = viewer.querySelector('[data-caption]');
  const position = viewer.querySelector('[data-position]');
  let current = 0;
  let opener = null;

  function show(index) {
    current = (index + buttons.length) % buttons.length;
    const thumbnail = buttons[current];
    const description = thumbnail.querySelector('img').alt;
    photo.src = thumbnail.dataset.photo;
    photo.alt = description;
    caption.textContent = description;
    position.textContent = (current + 1) + ' de ' + buttons.length;
  }

  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      opener = button;
      show(index);
      viewer.showModal();
    });
  });

  viewer.querySelector('[data-prev]').addEventListener('click', () => show(current - 1));
  viewer.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
  viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('close', () => opener?.focus());
}
