// Shared content loader and small DOM/URL helpers.
export async function loadProjects() {
  const response = await fetch(new URL('../../content/projects.json?v=51', import.meta.url));
  if (!response.ok) throw new Error('Could not load projects.');
  const projects = await response.json();
  const slugs = new Set();

  for (const project of projects) {
    const invalid = !project.title || !project.slug
      || (!project.cover && project.featured !== false)
      || slugs.has(project.slug)
      || !project.formats?.length || !project.inquiries?.length
      || project.formats.some(value => typeof value !== 'string' || !value.trim())
      || project.inquiries.some(value => typeof value !== 'string' || !value.trim());
    if (invalid) throw new Error('Check project content and category names.');
    project.title = project.title.toUpperCase();
    slugs.add(project.slug);
  }
  return projects;
}

export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function asset(path) {
  const url = new URL(path, new URL('../../', import.meta.url));
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported media URL');
  return url.href;
}

// Resolve from this module, so links work from nested pages and project sites.
export function projectUrl(project) {
  const path = project.href || `works/${encodeURIComponent(project.slug)}/`;
  return new URL(path, new URL('../../', import.meta.url)).href;
}
