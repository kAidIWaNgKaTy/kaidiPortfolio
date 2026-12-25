import { FOCUS_LINE, gridPath, scrollLayout, scrollPose } from './layout.js?v=51';
import { asset, el, loadProjects, projectUrl } from './data.js?v=51';
import { initIndex } from './navigation.js?v=51';
import { aspectRatio, loopBackground, vimeoEmbed } from './vimeo.js?v=51';

// Content order comes from projects.json; columns and initial rows are fixed here.
const MEDIUMS = ['SCULPTURE', 'IMAGE', 'SYSTEM'];
const INITIAL_INQUIRIES = ['PERCEPTION', 'VISIBILITY', 'AGENCY'];
const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';
const desktop = matchMedia('(min-width:801px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const archive = document.querySelector('.archive');
const plane = document.querySelector('.plane');
const scroller = document.querySelector('.coordinate-scroll');
const status = document.querySelector('#status');
const covers = document.querySelector('#covers');
const mediumLabels = document.querySelector('#media');
const inquiryLabels = document.querySelector('#inquiries');

const entries = [];
const inquiryRows = [];
const categoryButtons = [];
const selected = { medium: '', inquiry: '' };
let inquiries = [];
let hoveredSlug = null;
let geometry = null;
let frameRequest = 0;
let gridSvg;
let gridRules;

// Selection and messages -----------------------------------------------------
function matchesFilters(project) {
  return (!selected.medium || project.grid.medium === selected.medium)
    && (!selected.inquiry || project.grid.inquiry === selected.inquiry);
}

function showStatus(message) {
  status.textContent = message;
  status.hidden = !message;
}

function updateSelection() {
  let visibleCount = 0;

  for (const { project, cover, indexLink } of entries) {
    const active = project.slug === hoveredSlug;
    const matches = matchesFilters(project);
    const visible = matches || active;
    if (visible) visibleCount++;

    cover.classList.toggle('excluded', !matches);
    cover.classList.toggle('active', active);
    cover.setAttribute('aria-hidden', String(!visible));
    cover.tabIndex = visible ? 0 : -1;
    indexLink.classList.toggle('dim', !matches);
    indexLink.classList.toggle('active', active);
  }

  const current = entries.find(entry => entry.project.slug === hoveredSlug);
  for (const button of categoryButtons) {
    const { kind, value } = button.dataset;
    button.setAttribute('aria-pressed', String(selected[kind] === value));
    button.classList.toggle('hovered', Boolean(current && current.project.grid[kind] === value));
  }

  showStatus(visibleCount ? '' : 'No works match these categories.');
  scheduleFrame();
}

function centerCover(entry) {
  if (!desktop.matches || !geometry) return;
  const anchor = geometry.anchors[entries.indexOf(entry)];
  scroller.scrollTo({
    top: Math.max(0, anchor.centerY - scroller.clientHeight * FOCUS_LINE),
    behavior: 'instant'
  });
  scheduleFrame();
}

function bindPreview(node, entry, fromIndex = false) {
  const activate = () => {
    hoveredSlug = entry.project.slug;
    updateSelection();
    if (fromIndex) centerCover(entry);
  };
  const deactivate = () => {
    hoveredSlug = null;
    updateSelection();
  };

  node.addEventListener('pointerenter', activate);
  node.addEventListener('pointerleave', deactivate);
  node.addEventListener('focus', () => {
    activate();
    centerCover(entry);
  });
  node.addEventListener('blur', deactivate);
}

function createCategoryButton(value, kind) {
  const button = el('button', 'category-button', value);
  button.type = 'button';
  button.dataset.kind = kind;
  button.dataset.value = value;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    selected[kind] = selected[kind] === value ? '' : value;
    hoveredSlug = null;
    updateSelection();
    if (desktop.matches && selected[kind]) {
      const first = entries.find(entry => matchesFilters(entry.project));
      if (first) centerCover(first);
    }
  });
  categoryButtons.push(button);
  return button;
}

// Cover creation ------------------------------------------------------------
function createCover(project, indexLink) {
  if (!MEDIUMS.includes(project.grid?.medium) || !inquiries.includes(project.grid?.inquiry)) {
    throw new Error(`Missing grid classification for ${project.title}. Check content/projects.json.`);
  }

  const cover = el('a', 'cover');
  cover.href = projectUrl(project);
  cover.setAttribute('aria-label', project.title);
  const media = el('span', 'cover-media fixed-aspect');
  let ratio = (project.coverWidth || 1200) / (project.coverHeight || 900);
  if (project.coverAspectRatio) {
    const [width, height] = aspectRatio(project.coverAspectRatio).split('/').map(Number);
    ratio = width / height;
  }
  media.style.aspectRatio = String(ratio);
  cover.append(media);

  if (project.placeholder) {
    const placeholder = el('div', 'placeholder-media');
    placeholder.append(el('span', 'placeholder-note', 'Documentation forthcoming'));
    media.append(placeholder);
  }

  if (project.cover) {
    const image = el('img');
    image.src = asset(project.cover);
    image.alt = project.coverAlt || project.title;
    image.width = project.coverWidth || 1200;
    image.height = project.coverHeight || 900;
    image.decoding = 'async';
    if (inquiries.indexOf(project.grid.inquiry) > 0) image.loading = 'lazy';
    media.append(image);
  }

  // Small screens and reduced-motion visitors receive still covers.
  if (project.coverVideo && desktop.matches && !reducedMotion.matches) {
    const frame = el('iframe', 'video-preview');
    frame.src = vimeoEmbed(project.coverVideo, true);
    frame.title = `${project.title} — silent cover preview`;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.loading = 'lazy';
    frame.allow = 'autoplay';
    media.append(frame);
    loopBackground(frame);
  }

  cover.append(el('span', 'title', project.title));
  covers.append(cover);
  const entry = { project, cover, indexLink, ratio };
  entries.push(entry);
  bindPreview(indexLink, entry, true);
  bindPreview(cover, entry);
}

// Scroll rendering ----------------------------------------------------------
function scheduleFrame() {
  if (frameRequest) return;
  frameRequest = requestAnimationFrame(() => {
    frameRequest = 0;
    renderFrame();
  });
}

function renderFrame() {
  if (!desktop.matches || !geometry) return;
  const scrollTop = scroller.scrollTop;
  const height = scroller.clientHeight;
  const width = plane.clientWidth;

  entries.forEach((entry, index) => {
    const anchor = geometry.anchors[index];
    const box = scrollPose(anchor, scrollTop, height, width, reducedMotion.matches);
    const style = entry.cover.style;
    style.setProperty('--display-width', `${box.width}px`);
    style.setProperty('--display-height', `${box.height}px`);
    style.setProperty('--media-scale', box.width / anchor.largeWidth);
    style.setProperty('--cover-left', `${box.left}px`);
    style.setProperty('--cover-top', `${box.top}px`);
    style.zIndex = entry.project.slug === hoveredSlug ? '200' : String(1 + Math.round(box.prominence * 100));
  });
}

function configurePlayer(entry, anchor) {
  // Only layout changes resize Vimeo. Scrolling scales its fixed-size wrapper.
  const width = anchor.largeWidth;
  const height = width / entry.ratio;
  const [sourceWidth, sourceHeight] = aspectRatio(
    entry.project.coverVideoAspectRatio || entry.project.coverAspectRatio
  ).split('/').map(Number);
  const sourceRatio = sourceWidth / sourceHeight;
  const frameWidth = Math.ceil(Math.max(width + 16, (height + 16) * sourceRatio));
  const frameHeight = Math.ceil(frameWidth / sourceRatio);
  const style = entry.cover.style;
  style.setProperty('--media-width', `${width}px`);
  style.setProperty('--media-height', `${height}px`);
  style.setProperty('--preview-width', `${frameWidth}px`);
  style.setProperty('--preview-height', `${frameHeight}px`);
  style.setProperty('--preview-left', `${Math.floor((width - frameWidth) / 2)}px`);
  style.setProperty('--preview-top', `${Math.floor((height - frameHeight) / 2)}px`);
}

function updateLayout() {
  if (!desktop.matches) return;
  const width = plane.clientWidth;
  const height = scroller.clientHeight;
  const items = entries.map((entry, order) => ({
    order,
    ratio: entry.ratio,
    row: inquiries.indexOf(entry.project.grid.inquiry),
    column: MEDIUMS.indexOf(entry.project.grid.medium),
    x: entry.project.grid.position?.x || 0
  }));

  geometry = scrollLayout(items, width, height, MEDIUMS.length, inquiries.length);
  archive.style.setProperty('--grid-height', `${geometry.height}px`);
  archive.style.setProperty('--viewport-height', `${height}px`);
  gridSvg.setAttribute('viewBox', `0 0 ${width} ${geometry.height}`);
  gridRules.setAttribute('d', gridPath(width, geometry.height, MEDIUMS.length, geometry.starts));
  inquiryRows.forEach((row, index) => { row.style.height = `${geometry.rows[index]}px`; });
  entries.forEach((entry, index) => configurePlayer(entry, geometry.anchors[index]));
  renderFrame();
}

// Initialization ------------------------------------------------------------
async function initialize() {
  const projects = await loadProjects();
  const indexLinks = await initIndex(projects);
  inquiries = [...new Set([
    ...INITIAL_INQUIRIES,
    ...projects.map(project => project.grid?.inquiry).filter(value => typeof value === 'string' && value.trim())
  ])];
  archive.style.setProperty('--medium-count', MEDIUMS.length);

  gridSvg = document.createElementNS(SVG_NAMESPACE, 'svg');
  gridRules = document.createElementNS(SVG_NAMESPACE, 'path');
  gridSvg.setAttribute('aria-hidden', 'true');
  gridSvg.setAttribute('focusable', 'false');
  gridSvg.append(gridRules);
  plane.querySelector('.grid-lines').replaceChildren(gridSvg);

  for (const value of MEDIUMS) mediumLabels.append(createCategoryButton(value, 'medium'));
  for (const value of inquiries) {
    const row = el('div', 'inquiry-row');
    row.append(createCategoryButton(value, 'inquiry'));
    inquiryRows.push(row);
    inquiryLabels.append(row);
  }
  for (const project of projects) createCover(project, indexLinks.get(project.slug));

  updateLayout();
  new ResizeObserver(updateLayout).observe(scroller);
  scroller.addEventListener('scroll', scheduleFrame, { passive: true });
  reducedMotion.addEventListener('change', scheduleFrame);
  updateSelection();
}

window.addEventListener('works-index-closed', () => {
  hoveredSlug = null;
  if (entries.length) updateSelection();
});
initialize().catch(error => showStatus(error.message));
