import { el, loadProjects, projectUrl } from './data.js?v=51';

// Shared Index overlay; links stay in the order defined in projects.json.
export async function initIndex(projects) {
  const panel = document.querySelector('#works-panel');
  const toggle = document.querySelector('.index-toggle');
  const list = document.querySelector('#works-index');
  const links = new Map();

  for (const project of projects || await loadProjects()) {
    const link = el('a', '', project.title);
    link.href = projectUrl(project);
    links.set(project.slug, link);
    list.append(link);
  }

  function close(returnFocus = false) {
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    window.dispatchEvent(new Event('works-index-closed'));
    if (returnFocus) toggle.focus();
  }

  toggle.addEventListener('click', () => {
    if (!panel.hidden) return close();
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) close(true);
  });
  document.addEventListener('pointerdown', event => {
    if (!panel.hidden && !panel.contains(event.target) && !toggle.contains(event.target)) close();
  });
  return links;
}

// A wrapped mobile header still leaves the overlay immediately beneath it.
const header = document.querySelector('.site-header');
if (header) {
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }).observe(header);
}
if (!document.querySelector('.archive')) {
  initIndex().catch(() => {
    document.querySelector('#works-index').textContent = 'The index could not load. Please refresh.';
  });
}
