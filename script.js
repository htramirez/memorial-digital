const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
const navLinks = [...document.querySelectorAll('.nav-link')];
const years = ['2022', '2023', '2024', '2025', '2026'];

document.querySelectorAll('.memory-video').forEach(video => {
  const unavailable = video.nextElementSibling;
  const source = video.querySelector('source');
  const showUnavailable = () => {
    video.hidden = true;
    unavailable.hidden = false;
  };
  source.addEventListener('error', showUnavailable);
  video.addEventListener('error', showUnavailable);
  video.addEventListener('loadedmetadata', () => {
    video.hidden = false;
    unavailable.hidden = true;
  });
  if (video.networkState === video.NETWORK_NO_SOURCE) showUnavailable();
});

const manifestResponse = await fetch('assets/photo-manifest.json', { cache: 'no-store' });
if (!manifestResponse.ok) throw new Error(`Não foi possível carregar o catálogo de imagens (${manifestResponse.status}). Execute python build.py antes de abrir ou publicar o site.`);
const photoManifest = await manifestResponse.json();
if (!Array.isArray(photoManifest.images)) throw new TypeError('O catálogo de imagens está em um formato inválido. Execute python build.py novamente.');
const imagePositions = {
  '1 2023.jpeg': '50% 48%',
  '1 2025.jpeg': '50% 44%',
  '1 2026.jpeg': '50% 44%',
  '3 2022.jpeg': '50% 52%',
  '3 2023.jpeg': '50% 42%',
  '3 2024.jpeg': '50% 42%',
  '4 2026.jpeg': '50% 42%'
};
const supportedImageExtension = /\.(?:avif|bmp|gif|jpe?g|png|svg|webp)$/i;
const photoCatalog = photoManifest.images
  .filter(photo => supportedImageExtension.test(photo.filename))
  .map(photo => {
    const filename = photo.filename;
    const match = filename.match(/(?:^|\D)(2022|2023|2024|2025|2026)(?=\D|$)/);
    const numberToken = (filename.match(/\d+/g) || []).find(token => !years.includes(token));
    return {
      filename,
      src: new URL(`assets/${encodeURIComponent(filename)}`, document.baseURI).href,
      year: match ? match[1] : null,
      number: numberToken ? Number(numberToken) : null,
      position: imagePositions[filename] || '50% 50%'
    };
  })
  .sort((first, second) => {
    const yearOrder = (first.year || '9999').localeCompare(second.year || '9999');
    if (yearOrder) return yearOrder;
    if (first.number !== second.number) {
      if (first.number === null) return 1;
      if (second.number === null) return -1;
      return first.number - second.number;
    }
    return first.filename.localeCompare(second.filename, undefined, { numeric: true, sensitivity: 'base' });
  });
const photosByYear = new Map(years.map(year => [
  year,
  photoCatalog.filter(photo => photo.year === year)
]));
const unassignedPhotos = photoCatalog.filter(photo => !photo.year);

function createPhotoImage(photo, alt, loading = 'lazy') {
  const image = document.createElement('img');
  image.src = photo.src;
  image.alt = alt;
  image.loading = loading;
  image.decoding = 'async';
  image.dataset.filename = photo.filename;
  image.style.setProperty('--image-position', photo.position);
  image.style.setProperty('--gallery-position', photo.position);
  image.style.setProperty('--hero-position', photo.position);
  return image;
}

function renderYearPhotoComposition(panel) {
  const composition = panel.querySelector('.year-photo-composition');
  const year = panel.dataset.panel;
  const photos = photosByYear.get(year) || [];
  const coverPhoto = photos.find(photo => photo.number === 1) || photos[0];
  composition.replaceChildren();

  if (!coverPhoto) {
    const message = document.createElement('p');
    message.className = 'year-photo-empty';
    message.textContent = 'As fotografias deste período serão adicionadas.';
    composition.append(message);
    return;
  }

  composition.dataset.layout = 'single';
  const frame = document.createElement('figure');
  frame.className = 'year-photo-frame';
  const image = createPhotoImage(coverPhoto, `Fotografia de capa do acervo coletivo de ${year}`);
  frame.append(image);
  composition.append(frame);
}

function renderYearPhotoGallery(container, year) {
  const photos = photosByYear.get(year) || [];
  container.replaceChildren();

  if (!photos.length) {
    const message = document.createElement('p');
    message.className = 'year-gallery-empty';
    message.textContent = 'As fotografias deste período serão adicionadas.';
    container.append(message);
    return;
  }

  photos.forEach((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'collective-photo-button';
    button.dataset.caption = `Acervo coletivo · ${year} · Fotografia ${String(index + 1).padStart(2, '0')}`;
    button.append(createPhotoImage(photo, button.dataset.caption));
    container.append(button);
  });
}

function renderGallery() {
  const galleryGrid = document.querySelector('#galleryGrid');
  const photoNumberByYear = new Map(years.map(year => [year, 0]));

  photoCatalog.filter(photo => photo.year).forEach(photo => {
    const index = photoNumberByYear.get(photo.year);
    photoNumberByYear.set(photo.year, index + 1);
    const caption = `Acervo coletivo · ${photo.year} · Fotografia ${String(index + 1).padStart(2, '0')}`;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'gallery-item reveal';
    if (index % 6 === 0) item.classList.add('gallery-large');
    if (index % 6 === 3) item.classList.add('gallery-offset');
    item.dataset.category = photo.year;
    item.dataset.caption = caption;
    const image = createPhotoImage(photo, caption);
    image.className = 'gallery-photo';
    item.append(image);
    const label = document.createElement('span');
    label.textContent = `${photo.year} · Fotografia ${String(index + 1).padStart(2, '0')}`;
    item.append(label);
    galleryGrid.append(item);
    revealObserver.observe(item);
  });
}

function updateHeader() {
  header.classList.toggle('scrolled', window.scrollY > 60);
  const scrollMax = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollMax > 0 ? (window.scrollY / scrollMax) * 100 : 0;
  document.querySelector('#scrollProgress').style.width = `${progress}%`;
}

window.addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

menuToggle.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

navLinks.forEach(link => link.addEventListener('click', () => {
  mainNav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
}));

const sections = [...document.querySelectorAll('main section[id]')];
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`));
  });
}, { rootMargin: '-35% 0px -55%', threshold: 0 });
sections.forEach(section => sectionObserver.observe(section));

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => revealObserver.observe(element));

const heroMedia = document.querySelector('#heroMedia');
const heroDotsContainer = document.querySelector('#heroDots');
const heroSlides = [];
const heroDots = [];
['2022', '2024', '2026'].forEach(year => {
  const photo = (photosByYear.get(year) || [])[0];
  if (!photo) return;

  const slide = document.createElement('div');
  slide.className = `hero-slide${heroSlides.length === 0 ? ' active' : ''}`;
  const image = createPhotoImage(photo, '', heroSlides.length === 0 ? 'eager' : 'lazy');
  if (heroSlides.length === 0) image.fetchPriority = 'high';
  slide.append(image);
  heroMedia.append(slide);

  const dot = document.createElement('button');
  dot.type = 'button';
  dot.className = `hero-dot${heroSlides.length === 0 ? ' active' : ''}`;
  dot.setAttribute('aria-label', `Fotografia de destaque de ${year}`);
  dot.dataset.slide = String(heroSlides.length);
  heroDotsContainer.append(dot);
  heroSlides.push(slide);
  heroDots.push(dot);
});
let heroIndex = 0;
let heroTimer;

function showHeroSlide(index) {
  heroIndex = index;
  heroSlides.forEach((slide, i) => slide.classList.toggle('active', i === index));
  heroDots.forEach((dot, i) => dot.classList.toggle('active', i === index));
}

function startHeroTimer() {
  clearInterval(heroTimer);
  if (heroSlides.length < 2) return;
  heroTimer = setInterval(() => showHeroSlide((heroIndex + 1) % heroSlides.length), 6500);
}

heroDots.forEach(dot => dot.addEventListener('click', () => {
  showHeroSlide(Number(dot.dataset.slide));
  startHeroTimer();
}));
startHeroTimer();

const timelineYears = [...document.querySelectorAll('.timeline-year')];
const timelinePanels = [...document.querySelectorAll('.timeline-panel')];
timelinePanels.forEach(renderYearPhotoComposition);

function showTimelineYear(year) {
  timelineYears.forEach(button => button.classList.toggle('active', button.dataset.year === year));
  timelinePanels.forEach(panel => panel.classList.toggle('active', panel.dataset.panel === year));
  timelineYears.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.year === year)));
}

timelineYears.forEach(button => button.addEventListener('click', () => showTimelineYear(button.dataset.year)));

const collectiveMemoryView = document.querySelector('#collectiveMemoryView');
const collectiveYearGallery = document.querySelector('#collectiveYearGallery');
const collectiveMemoryChoices = [...document.querySelectorAll('.collective-year-choice')];
const collectiveYearGalleryTitle = document.querySelector('#collectiveYearGalleryTitle');

function showCollectiveMemory(year) {
  const panel = timelinePanels.find(item => item.dataset.panel === year);
  if (!panel) throw new Error(`Não há um capítulo cadastrado para ${year}.`);

  showTimelineYear(year);
  renderYearPhotoGallery(collectiveYearGallery, year);
  collectiveYearGalleryTitle.textContent = `Fotografias de ${year}`;
  document.querySelector('#collectiveMemoryYear').textContent = year;
  document.querySelector('#collectiveMemoryDate').textContent = year;
  document.querySelector('#collectiveMemoryTitle').textContent = panel.querySelector('h3').textContent;
  document.querySelector('#collectiveMemoryDescription').textContent =
    panel.querySelector('.panel-content > p:not(.panel-year)').textContent;

  const highlights = document.querySelector('#collectiveMemoryHighlights');
  highlights.replaceChildren();
  panel.querySelectorAll('.memory-tags li').forEach(tag => {
    const item = document.createElement('li');
    item.textContent = tag.textContent;
    highlights.append(item);
  });

  collectiveMemoryChoices.forEach(button => {
    button.setAttribute('aria-current', String(button.dataset.collectiveYear === year));
  });
  collectiveMemoryView.hidden = false;
  collectiveMemoryView.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

timelineYears.forEach(button => button.addEventListener('click', () => {
  collectiveMemoryView.hidden = true;
}));
collectiveMemoryChoices.forEach(button => button.addEventListener('click', () => {
  showCollectiveMemory(button.dataset.collectiveYear);
}));
document.querySelector('#collectiveReturn').addEventListener('click', () => {
  collectiveMemoryView.hidden = true;
  document.querySelector('#timeline').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

renderGallery();
if (unassignedPhotos.length) {
  const notice = document.querySelector('#unassignedPhotoNotice');
  notice.textContent = `${unassignedPhotos.length} imagem${unassignedPhotos.length === 1 ? '' : 'ns'} (${unassignedPhotos.map(photo => photo.filename).join(', ')}) não foi${unassignedPhotos.length === 1 ? '' : 'ram'} exibida${unassignedPhotos.length === 1 ? '' : 's'} porque o nome não identifica um ano entre 2022 e 2026. Renomeie o arquivo para incluí-lo na cronologia.`;
  notice.hidden = false;
}

const filters = [...document.querySelectorAll('.filter')];
const galleryItems = [...document.querySelectorAll('.gallery-item')];

filters.forEach(filter => filter.addEventListener('click', () => {
  const category = filter.dataset.filter;
  filters.forEach(button => button.classList.toggle('active', button === filter));
  galleryItems.forEach(item => {
    item.classList.toggle('hidden', category !== 'todos' && item.dataset.category !== category);
  });
}));

const lightbox = document.querySelector('#lightbox');
const lightboxMedia = document.querySelector('#lightboxMedia');
const lightboxCaption = document.querySelector('#lightboxCaption');

function openLightbox(mediaImage, caption) {
  document.body.classList.add('dialog-open');
  lightboxMedia.className = 'lightbox-media';
  lightboxMedia.replaceChildren();
  lightboxMedia.classList.add('has-photo');
  const image = document.createElement('img');
  image.src = mediaImage;
  image.alt = caption;
  image.decoding = 'async';
  lightboxMedia.append(image);
  lightboxCaption.textContent = caption;
  lightbox.showModal();
}

document.querySelector('#galleryGrid').addEventListener('click', event => {
  const item = event.target.closest('.gallery-item');
  if (!item) return;
  openLightbox(item.querySelector('.gallery-photo').src, item.dataset.caption);
});

collectiveYearGallery.addEventListener('click', event => {
  const item = event.target.closest('.collective-photo-button');
  if (!item) return;
  openLightbox(item.querySelector('img').src, item.dataset.caption);
});

document.querySelectorAll('.memory-open').forEach(button => button.addEventListener('click', () => {
  showCollectiveMemory(button.dataset.year);
}));

function closeDialog(dialog) {
  dialog.close();
  document.body.classList.remove('dialog-open');
}

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.dialog-close').addEventListener('click', () => closeDialog(dialog));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) closeDialog(dialog);
  });
});

