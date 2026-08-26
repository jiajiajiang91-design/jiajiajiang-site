const header = document.querySelector('[data-header]');
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
const sectionLinks = [...document.querySelectorAll('.nav-links a')];
const onlineProductLinks = [...document.querySelectorAll('[data-online-product]')];

if (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost') {
  onlineProductLinks.forEach((link) => link.setAttribute('href', 'http://127.0.0.1:5173/?from=portfolio'));
}

const gallery = document.querySelector('#product-tour');
const galleryImage = document.querySelector('[data-gallery-image]');
const galleryTitle = document.querySelector('[data-gallery-title]');
const galleryDescription = document.querySelector('[data-gallery-description]');
const galleryCount = document.querySelector('[data-gallery-count]');
const galleryIndex = document.querySelector('[data-gallery-index]');
const galleryOpen = document.querySelector('[data-gallery-open]');
const galleryThumbnailRail = document.querySelector('.gallery-thumbnails');
const galleryThumbs = [...document.querySelectorAll('.gallery-thumb')];

const imageDialog = document.querySelector('[data-image-dialog]');
const dialogImage = document.querySelector('[data-dialog-image]');
const dialogTitle = document.querySelector('[data-dialog-title]');
const dialogCount = document.querySelector('[data-dialog-count]');
const dialogOriginal = document.querySelector('[data-dialog-original]');
const dialogStage = document.querySelector('.image-dialog-stage');
const dialogZoomOut = document.querySelector('[data-dialog-zoom-out]');
const dialogZoomReset = document.querySelector('[data-dialog-zoom-reset]');
const dialogZoomIn = document.querySelector('[data-dialog-zoom-in]');

const slides = galleryThumbs.map((thumb) => ({
  src: thumb.dataset.src,
  title: thumb.dataset.title,
  description: thumb.dataset.description,
  alt: thumb.dataset.alt
}));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let currentIndex = 0;
let dialogZoom = 1;
let dialogPanX = 0;
let dialogPanY = 0;
let panPointerId = null;
let panStartX = 0;
let panStartY = 0;

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function updateDialogView() {
  if (!dialogImage || !dialogStage) return;
  dialogImage.style.transform = `translate3d(${dialogPanX}px, ${dialogPanY}px, 0) scale(${dialogZoom})`;
  dialogStage.classList.toggle('is-zoomed', dialogZoom > 1);
  if (dialogZoomOut) dialogZoomOut.disabled = dialogZoom <= 1;
  if (dialogZoomReset) {
    dialogZoomReset.disabled = dialogZoom <= 1;
    dialogZoomReset.textContent = `${Math.round(dialogZoom * 100)}%`;
  }
  if (dialogZoomIn) dialogZoomIn.disabled = dialogZoom >= 3;
}

function resetDialogView() {
  dialogZoom = 1;
  dialogPanX = 0;
  dialogPanY = 0;
  dialogStage?.classList.remove('is-panning');
  updateDialogView();
}

function setDialogZoom(value) {
  dialogZoom = clamp(Math.round(value * 4) / 4, 1, 3);
  if (dialogZoom === 1) {
    dialogPanX = 0;
    dialogPanY = 0;
  } else if (dialogStage) {
    const bounds = dialogStage.getBoundingClientRect();
    dialogPanX = clamp(dialogPanX, -bounds.width * (dialogZoom - 1) / 2, bounds.width * (dialogZoom - 1) / 2);
    dialogPanY = clamp(dialogPanY, -bounds.height * (dialogZoom - 1) / 2, bounds.height * (dialogZoom - 1) / 2);
  }
  updateDialogView();
}

function setHeaderState() {
  header?.classList.toggle('is-scrolled', window.scrollY > 24);
}

function closeMobileNav() {
  navLinks?.classList.remove('open');
  navToggle?.setAttribute('aria-expanded', 'false');
}

function setActiveNav() {
  let activeId = '';
  sectionLinks.forEach((link) => {
    const target = document.querySelector(link.getAttribute('href'));
    if (target && target.getBoundingClientRect().top <= 180) activeId = link.getAttribute('href');
  });
  sectionLinks.forEach((link) => link.classList.toggle('active', link.getAttribute('href') === activeId));
}

function normalizedIndex(index) {
  return (index + slides.length) % slides.length;
}

function updateDialog(slide) {
  if (!dialogImage || !dialogTitle || !dialogCount) return;
  dialogImage.src = slide.src;
  dialogImage.alt = slide.alt;
  dialogTitle.textContent = slide.title;
  dialogCount.textContent = `${currentIndex + 1} / ${slides.length}`;
  if (dialogOriginal) dialogOriginal.href = slide.src;
  resetDialogView();
}

function preloadAdjacentSlides() {
  [-1, 1].forEach((offset) => {
    const image = new Image();
    image.src = slides[normalizedIndex(currentIndex + offset)].src;
  });
}

function revealThumbnail(thumb) {
  if (!galleryThumbnailRail || !thumb) return;
  const railRect = galleryThumbnailRail.getBoundingClientRect();
  const thumbRect = thumb.getBoundingClientRect();
  let top = galleryThumbnailRail.scrollTop;

  if (thumbRect.top < railRect.top) {
    top -= railRect.top - thumbRect.top;
  } else if (thumbRect.bottom > railRect.bottom) {
    top += thumbRect.bottom - railRect.bottom;
  } else {
    return;
  }

  galleryThumbnailRail.scrollTo({
    top,
    behavior: reducedMotion ? 'auto' : 'smooth'
  });
}

function setSlide(index, options = {}) {
  if (!slides.length || !galleryImage || !galleryTitle || !galleryDescription || !galleryIndex) return;
  currentIndex = normalizedIndex(index);
  const slide = slides[currentIndex];

  galleryImage.src = slide.src;
  galleryImage.alt = slide.alt;
  galleryTitle.textContent = slide.title;
  galleryDescription.textContent = slide.description;
  if (galleryCount) galleryCount.textContent = `${currentIndex + 1} / ${slides.length}`;
  galleryIndex.textContent = String(currentIndex + 1).padStart(2, '0');

  galleryThumbs.forEach((thumb, thumbIndex) => {
    const active = thumbIndex === currentIndex;
    thumb.classList.toggle('is-active', active);
    thumb.setAttribute('aria-current', String(active));
  });

  if (options.revealThumbnail !== false) {
    revealThumbnail(galleryThumbs[currentIndex]);
  }

  if (imageDialog?.open) updateDialog(slide);
  preloadAdjacentSlides();
}

function showPrevious() {
  setSlide(currentIndex - 1);
}

function showNext() {
  setSlide(currentIndex + 1);
}

function openImageDialog() {
  if (!imageDialog || typeof imageDialog.showModal !== 'function') return;
  updateDialog(slides[currentIndex]);
  imageDialog.showModal();
  document.body.classList.add('dialog-open');
}

function closeImageDialog() {
  imageDialog?.close();
}

function registerSwipe(surface) {
  if (!surface) return;
  let startX = null;
  let startY = null;

  surface.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    startX = touch.clientX;
    startY = touch.clientY;
  }, { passive: true });

  surface.addEventListener('touchend', (event) => {
    if (startX === null || startY === null) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;
    startX = null;
    startY = null;

    if (surface.hasAttribute('data-dialog-swipe-surface') && dialogZoom > 1) return;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
    if (deltaX > 0) showPrevious();
    else showNext();
  }, { passive: true });
}

navToggle?.addEventListener('click', () => {
  const open = navLinks?.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(Boolean(open)));
});

sectionLinks.forEach((link) => link.addEventListener('click', closeMobileNav));

galleryThumbs.forEach((thumb, index) => {
  thumb.addEventListener('click', () => setSlide(index));
});

document.querySelector('[data-gallery-prev]')?.addEventListener('click', showPrevious);
document.querySelector('[data-gallery-next]')?.addEventListener('click', showNext);
document.querySelector('[data-dialog-prev]')?.addEventListener('click', showPrevious);
document.querySelector('[data-dialog-next]')?.addEventListener('click', showNext);
dialogZoomOut?.addEventListener('click', () => setDialogZoom(dialogZoom - 0.5));
dialogZoomReset?.addEventListener('click', resetDialogView);
dialogZoomIn?.addEventListener('click', () => setDialogZoom(dialogZoom + 0.5));
galleryOpen?.addEventListener('click', openImageDialog);
document.querySelector('[data-dialog-close]')?.addEventListener('click', closeImageDialog);

dialogStage?.addEventListener('pointerdown', (event) => {
  if (dialogZoom <= 1 || event.target.closest('button')) return;
  panPointerId = event.pointerId;
  panStartX = event.clientX - dialogPanX;
  panStartY = event.clientY - dialogPanY;
  dialogStage.setPointerCapture(event.pointerId);
  dialogStage.classList.add('is-panning');
});

dialogStage?.addEventListener('pointermove', (event) => {
  if (panPointerId !== event.pointerId || dialogZoom <= 1) return;
  const bounds = dialogStage.getBoundingClientRect();
  const maxX = bounds.width * (dialogZoom - 1) / 2;
  const maxY = bounds.height * (dialogZoom - 1) / 2;
  dialogPanX = clamp(event.clientX - panStartX, -maxX, maxX);
  dialogPanY = clamp(event.clientY - panStartY, -maxY, maxY);
  updateDialogView();
});

function stopDialogPan(event) {
  if (panPointerId !== event.pointerId) return;
  panPointerId = null;
  dialogStage?.classList.remove('is-panning');
}

dialogStage?.addEventListener('pointerup', stopDialogPan);
dialogStage?.addEventListener('pointercancel', stopDialogPan);
dialogStage?.addEventListener('dblclick', (event) => {
  if (event.target.closest('button')) return;
  setDialogZoom(dialogZoom > 1 ? 1 : 2);
});
dialogStage?.addEventListener('wheel', (event) => {
  event.preventDefault();
  setDialogZoom(dialogZoom + (event.deltaY < 0 ? 0.25 : -0.25));
}, { passive: false });

gallery?.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    showPrevious();
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    showNext();
  }
});

imageDialog?.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeImageDialog();
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    showPrevious();
  }
  if (event.key === 'ArrowRight') {
    event.preventDefault();
    showNext();
  }
});

imageDialog?.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeImageDialog();
});

imageDialog?.addEventListener('click', (event) => {
  if (event.target === imageDialog) closeImageDialog();
});

imageDialog?.addEventListener('close', () => {
  document.body.classList.remove('dialog-open');
  resetDialogView();
  galleryOpen?.focus();
});

registerSwipe(document.querySelector('[data-swipe-surface]'));
registerSwipe(document.querySelector('[data-dialog-swipe-surface]'));

window.addEventListener('scroll', () => {
  setHeaderState();
  setActiveNav();
}, { passive: true });

window.addEventListener('resize', () => {
  if (window.innerWidth > 820) closeMobileNav();
});

setSlide(0, { revealThumbnail: false });
setHeaderState();
setActiveNav();
