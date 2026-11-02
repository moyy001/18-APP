/* Original report reader. No generated pixels, text or statistics. */
(() => {
  'use strict';
  const links = [...document.querySelectorAll('.apr-report .report-original')];
  const dialog = document.getElementById('report-reader');
  if (!links.length || !dialog || typeof dialog.showModal !== 'function') return;
  const image = document.getElementById('report-reader-image');
  const label = document.getElementById('report-reader-page');
  const canvas = dialog.querySelector('.report-reader-canvas');
  const prev = dialog.querySelector('[data-reader="prev"]');
  const next = dialog.querySelector('[data-reader="next"]');
  const size = dialog.querySelector('[data-reader="size"]');
  let current = 0;
  let opener;
  let previousOverflow = '';
  function render(index) {
    current = Math.max(0, Math.min(links.length - 1, index));
    const source = links[current].querySelector('img');
    image.src = source.getAttribute('src');
    image.alt = source.alt;
    image.width = Number(source.getAttribute('width'));
    image.height = Number(source.getAttribute('height'));
    label.textContent = (current + 1) + ' / ' + links.length + ' · ' + source.getAttribute('width') + ' × ' + source.getAttribute('height') + ' 原图';
    prev.disabled = current === 0;
    next.disabled = current === links.length - 1;
    canvas.scrollTop = 0;
    canvas.scrollLeft = 0;
  }
  links.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    render(index);
    dialog.classList.remove('is-fit');
    size.textContent = '适应屏幕';
    size.setAttribute('aria-pressed', 'true');
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
  }));
  prev.addEventListener('click', () => render(current - 1));
  next.addEventListener('click', () => render(current + 1));
  size.addEventListener('click', () => {
    const fit = dialog.classList.toggle('is-fit');
    size.textContent = fit ? '原尺寸' : '适应屏幕';
    size.setAttribute('aria-pressed', String(!fit));
  });
  dialog.querySelector('[data-reader="close"]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.target === canvas) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); render(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); render(current - 1); }
  });
  dialog.addEventListener('close', () => {
    document.body.style.overflow = previousOverflow;
    opener?.focus({preventScroll: true});
  });
})();
