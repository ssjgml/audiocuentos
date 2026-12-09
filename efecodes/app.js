'use strict';

const $ = (id) => document.getElementById(id);
const story = window.CUENTO;
const audio = $('audio');
const book = $('book');
const spread = $('spread');
const narrow = matchMedia('(max-width: 700px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const svgNS = 'http://www.w3.org/2000/svg';

if (story?.pages?.length) {
  initialise(story);
} else {
  $('error').textContent = 'No se ha podido abrir el cuento. Comprueba que cuento-data.js esté junto a index.html.';
  $('error').hidden = false;
}

function initialise({ title, language, pages, layout }) {
  const facsimile = layout === 'facsimile';
  const alternating = layout === 'alternating';
  let transcriptOpen = false;
  book.classList.toggle('book-facsimile', facsimile);
  book.classList.toggle('book-alternating', alternating);
  let index = 0;
  let mode = 'manual';
  let followNarration = false;
  let turningSheet;
  let pointerStart;
  let currentCue;
  let mediaRequest = 0;
  let loadedIndex = -1;
  let visible = [];
  let cues = [];

  document.title = title;
  document.documentElement.lang = language;
  const last = pages.length - 1;
  const jump = $('jump');

  pages.forEach((page, position) => {
    jump.add(new Option(pageLabel(position) + ' · ' + page.title, String(position)));
  });

  function pageLabel(position) {
    const type = pages[position].type;
    if (type === 'cover') return 'Portada';
    if (type === 'back') return 'Contraportada';
    const number = pages[0].type === 'cover' ? position : position + 1;
    return 'Página ' + number;
  }

  function spreadAt(position) {
    if (facsimile || (narrow.matches && !alternating) || pages[position].type !== 'page') return [position];

    let start = position;
    while (start > 0 && pages[start - 1].type === 'page') start -= 1;
    const left = position - (position - start) % 2;
    return pages[left + 1]?.type === 'page' ? [left, left + 1] : [left];
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function icon(name) {
    const svg = document.createElementNS(svgNS, 'svg');
    const use = document.createElementNS(svgNS, 'use');
    svg.classList.add('icon');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-' + name);
    svg.append(use);
    return svg;
  }

  function controlState(id, label, name) {
    const control = $(id);
    control.setAttribute('aria-label', label);
    control.title = label;
    control.querySelector('use').setAttribute('href', '#i-' + name);
  }

  function timedText(tag, className, text, position, timing) {
    const node = element(tag, className, text);
    if (Number.isFinite(timing?.start) && Number.isFinite(timing?.end)) {
      cues.push({ node, position, start: timing.start, end: timing.end });
    }
    return node;
  }

  function makeFacsimile(position) {
    const page = pages[position];
    const leaf = element('article', 'leaf facsimile-page');
    leaf.setAttribute('aria-label', pageLabel(position));
    const image = element('img', 'facsimile-image');
    image.src = page.image;
    image.alt = page.alt;
    image.draggable = false;

    const actions = element('div', 'facsimile-actions');
    const transcript = element('details', 'facsimile-transcript');
    transcript.open = transcriptOpen;
    transcript.addEventListener('toggle', () => {
      if (transcript.isConnected) transcriptOpen = transcript.open;
    });
    transcript.append(element('summary', '', 'Transcripción'));
    const copy = element('div', 'facsimile-copy');
    copy.append(timedText(position === 0 ? 'h1' : 'h2', '', page.title, position, page.titleTiming));
    const paragraph = element('p');
    page.paragraphs.forEach((part, i) => {
      if (i > 0) paragraph.append(' ');
      paragraph.append(timedText('span', '', part.text, position, part));
    });
    copy.append(paragraph);
    transcript.append(copy);

    if (page.type === 'cover' || page.type === 'back') {
      const isCover = page.type === 'cover';
      const action = element('button', 'cover-action', isCover ? 'Abrir cuento' : 'Volver a la portada');
      action.type = 'button';
      action.append(icon(isCover ? 'arrow' : 'replay'));
      action.addEventListener('click', () => {
        if (isCover) go(1);
        else returnToCover();
      });
      actions.append(action);
    }

    actions.append(transcript);
    leaf.append(image, actions);
    return leaf;
  }

  function makeAlternatingPage(position, leaf, image) {
    const page = pages[position];
    const copy = element('div', 'alternating-copy');
    const read = element('button', 'read-page');
    read.type = 'button';
    read.setAttribute('aria-label', 'Escuchar: ' + page.title);
    read.title = 'Escuchar esta página';
    read.append(icon('volume'));
    read.addEventListener('click', () => selectPage(position, { play: true, restart: true }));

    const text = element('p');
    page.paragraphs.forEach((part, i) => {
      if (i > 0) text.append(' ');
      text.append(timedText('span', '', part.text, position, part));
    });

    const imageFirst = pages[0].type === 'cover' ? position % 2 === 0 : position % 2 === 1;
    leaf.classList.add('alternating-page');
    leaf.classList.toggle('image-first', imageFirst);
    copy.append(read, text);
    leaf.append(copy, image);
    return leaf;
  }

  function makePage(position) {
    const page = pages[position];
    const isCover = page.type === 'cover';
    const isBack = page.type === 'back';
    const leaf = element('article', 'leaf');
    leaf.setAttribute('aria-label', pageLabel(position));

    const image = element('img', 'page-art');
    image.src = page.image;
    image.alt = page.alt || '';
    image.draggable = false;

    if (isCover || isBack) {
      leaf.classList.add('cover');
      if (isBack) leaf.classList.add('back');
      const copy = element('div', 'cover-copy');
      const illustration = element('div', 'cover-image');
      illustration.append(image);
      const coverTitle = timedText(isCover ? 'h1' : 'h2', '', page.title, position, page.titleTiming);
      if (page.titleInImage) coverTitle.classList.add('sr-only');
      copy.append(coverTitle);
      page.paragraphs.forEach((part) => {
        copy.append(timedText('p', '', part.text, position, part));
      });
      const action = element('button', 'cover-action', isCover ? 'Abrir cuento' : 'Volver a la portada');
      action.type = 'button';
      action.append(icon(isCover ? 'arrow' : 'replay'));
      action.addEventListener('click', () => {
        if (isCover) go(1);
        else returnToCover();
      });
      copy.append(action);
      leaf.append(copy, illustration);
      return leaf;
    }

    if (alternating) return makeAlternatingPage(position, leaf, image);

    leaf.classList.add('story-page');
    const copy = element('div', 'page-copy');
    const heading = element('div', 'page-heading');
    const read = element('button', 'read-page');
    read.type = 'button';
    read.setAttribute('aria-label', 'Escuchar: ' + page.title);
    read.title = 'Escuchar esta página';
    read.append(icon('volume'));
    read.addEventListener('click', () => selectPage(position, { play: true, restart: true }));
    heading.append(timedText('h2', '', page.title, position, page.titleTiming), read);
    copy.append(heading);
    page.paragraphs.forEach((part) => {
      const prompt = part.text.startsWith('Tu turno.');
      const paragraph = timedText('p', prompt ? 'prompt' : '', part.text, position, part);
      if (prompt) paragraph.replaceChildren(element('strong', '', 'Tu turno. '), part.text.slice(10).trimStart());
      copy.append(paragraph);
    });
    leaf.append(image, copy);
    return leaf;
  }

  function draw() {
    visible = spreadAt(index);
    cues = [];
    currentCue = undefined;
    spread.style.setProperty('--columns', visible.length);
    spread.classList.toggle('double', visible.length === 2);
    spread.replaceChildren(...visible.map(facsimile ? makeFacsimile : makePage));
    updateHighlight();
  }

  function animate(oldLeaf, forward, double, height) {
    turningSheet?.remove();
    if (!oldLeaf || reducedMotion.matches || typeof oldLeaf.animate !== 'function') return;
    const sheet = element('div', 'turning-sheet');
    sheet.inert = true;
    sheet.setAttribute('aria-hidden', 'true');
    sheet.style.width = double ? '50%' : '100%';
    sheet.style.height = height + 'px';
    sheet.style[forward ? 'right' : 'left'] = '0';
    sheet.style.transformOrigin = forward ? 'left center' : 'right center';
    sheet.append(oldLeaf);
    book.append(sheet);
    turningSheet = sheet;
    const sign = forward ? -1 : 1;
    const animation = sheet.animate([
      { transform: 'rotateY(0deg)', opacity: 1 },
      { transform: 'rotateY(' + 70 * sign + 'deg)', opacity: .94, offset: .62 },
      { transform: 'rotateY(' + 171 * sign + 'deg)', opacity: 0 },
    ], { duration: 590, easing: 'cubic-bezier(.36,.09,.22,1)' });
    animation.onfinish = () => sheet.remove();
    animation.oncancel = () => sheet.remove();
  }

  function updateNavigation() {
    $('prev').disabled = visible[0] === 0;
    $('next').disabled = visible.at(-1) === last;
    jump.value = String(index);
    const caption = visible.length === 2
      ? 'Págs. ' + pageLabel(visible[0]).split(' ').at(-1) + '–' + pageLabel(visible[1]).split(' ').at(-1)
      : pageLabel(index);
    $('location').textContent = caption;
    $('announcement').textContent = pageLabel(index) + ' · ' + pages[index].title;
  }

  function go(position, options) {
    if (position === index) return;
    selectPage(position, { play: followNarration, ...options });
  }

  function selectPage(position, { play = false, restart = false } = {}) {
    if (!Number.isInteger(position) || position < 0 || position > last) return;
    const forward = position > index;
    const changed = !visible.includes(position);
    const focusInside = spread.contains(document.activeElement);
    const oldLeaf = changed && !reducedMotion.matches
      ? (forward ? spread.lastElementChild : spread.firstElementChild)?.cloneNode(true)
      : null;
    const oldHeight = oldLeaf ? spread.offsetHeight : 0;
    const double = visible.length === 2;
    const differentTrack = position !== index;

    index = position;
    if (changed) {
      draw();
      animate(oldLeaf, forward, double, oldHeight);
      if (narrow.matches && book.getBoundingClientRect().top < 0) {
        book.scrollIntoView({ block: 'start' });
      }
      if (focusInside) {
        book.tabIndex = -1;
        book.focus({ preventScroll: true });
      }
    }
    if (differentTrack) {
      loadAudio();
    } else if (restart) {
      audio.currentTime = 0;
    }
    updateNavigation();
    if (play) playAudio();
  }

  function step(direction) {
    const position = direction > 0 ? visible.at(-1) + 1 : visible[0] - 1;
    if (position < 0 || position > last) return;
    go(spreadAt(position)[0]);
  }

  function loadAudio() {
    mediaRequest += 1;
    audio.pause();
    audio.src = pages[index].audio;
    loadedIndex = index;
    $('elapsed').textContent = '0:00';
    $('error').hidden = true;
    if (currentCue) {
      currentCue.node.classList.remove('speaking');
      currentCue = undefined;
    }
  }

  function playAudio() {
    if (loadedIndex !== index) loadAudio();
    if (audio.ended) audio.currentTime = 0;
    followNarration = true;
    $('error').hidden = true;
    const request = ++mediaRequest;
    audio.play().catch((error) => {
      if (request !== mediaRequest || error.name === 'AbortError') return;
      followNarration = false;
      notice('Pulsa Reproducir para reintentar la narración de esta página.');
    });
  }

  function toggleAudio() {
    if (audio.paused || audio.ended) {
      playAudio();
    } else {
      followNarration = false;
      mediaRequest += 1;
      audio.pause();
    }
  }

  function updateHighlight() {
    const time = audio.currentTime;
    const active = !audio.ended && (time > 0 || !audio.paused)
      ? cues.find((cue) => cue.position === index && time >= cue.start && time < cue.end)
      : undefined;
    if (active !== currentCue) {
      currentCue?.node.classList.remove('speaking');
      active?.node.classList.add('speaking');
      currentCue = active;
    }
    const seconds = Math.floor(time || 0);
    $('elapsed').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function setMode(value) {
    mode = value;
    $('manual').setAttribute('aria-pressed', String(mode === 'manual'));
    $('auto').setAttribute('aria-pressed', String(mode === 'auto'));
  }

  function notice(message) {
    $('error').textContent = message;
    $('error').hidden = false;
  }

  audio.addEventListener('play', () => controlState('play', 'Pausar narración', 'pause'));
  audio.addEventListener('pause', () => controlState('play', 'Reproducir narración', 'play'));
  audio.addEventListener('timeupdate', updateHighlight);
  audio.addEventListener('error', () => {
    followNarration = false;
    notice('La pista de esta página no se ha podido abrir. Comprueba la carpeta assets/audio.');
  });
  audio.addEventListener('ended', () => {
    updateHighlight();
    controlState('play', 'Reproducir narración', 'play');
    if (!followNarration || index === last) return;
    if (visible.includes(index + 1) || mode === 'auto') go(index + 1);
  });

  function returnToCover() {
    followNarration = false;
    mediaRequest += 1;
    audio.pause();
    go(0);
  }

  $('home').addEventListener('click', returnToCover);
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  jump.addEventListener('change', () => go(Number(jump.value)));
  $('play').addEventListener('click', toggleAudio);
  $('replay').addEventListener('click', () => selectPage(index, { play: true, restart: true }));
  $('manual').addEventListener('click', () => setMode('manual'));
  $('auto').addEventListener('click', () => setMode('auto'));

  const volume = $('volume');
  audio.volume = Number(volume.value);
  volume.addEventListener('input', () => {
    audio.muted = false;
    audio.volume = Number(volume.value);
  });
  $('mute').addEventListener('click', () => {
    if (audio.volume === 0 && !audio.muted) audio.volume = .85;
    else audio.muted = !audio.muted;
  });
  audio.addEventListener('volumechange', () => {
    volume.value = String(audio.volume);
    const silent = audio.muted || audio.volume === 0;
    controlState('mute', silent ? 'Activar sonido' : 'Silenciar', silent ? 'muted' : 'volume');
  });

  const reader = $('reader');
  function fullState() {
    const full = document.fullscreenElement === reader || reader.classList.contains('expanded');
    controlState('fullscreen', full ? 'Salir de pantalla completa' : 'Pantalla completa', full ? 'exit' : 'full');
  }
  $('fullscreen').addEventListener('click', async () => {
    if (reader.classList.contains('expanded')) {
      reader.classList.remove('expanded');
    } else if (document.fullscreenElement === reader) {
      await document.exitFullscreen();
    } else {
      try {
        await reader.requestFullscreen();
      } catch {
        reader.classList.add('expanded');
      }
    }
    fullState();
  });
  document.addEventListener('fullscreenchange', fullState);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key === 'Escape' && reader.classList.contains('expanded')) {
      reader.classList.remove('expanded');
      fullState();
    }
    if (event.target.closest('input, select, textarea, [contenteditable="true"]')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
    if (event.code === 'Space' && !event.target.closest('button, a')) {
      event.preventDefault();
      toggleAudio();
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      go(event.key === 'Home' ? 0 : last);
    }
  });

  book.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' || !event.isPrimary || event.target.closest('button')) return;
    pointerStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  book.addEventListener('pointerup', (event) => {
    if (event.pointerId !== pointerStart?.id) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    pointerStart = undefined;
    if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  });
  book.addEventListener('pointercancel', () => { pointerStart = undefined; });
  narrow.addEventListener('change', () => {
    turningSheet?.remove();
    draw();
    updateNavigation();
  });

  draw();
  updateNavigation();
  loadAudio();
}
