// Compatibility for previously shared .html and ?slug= addresses.
import { asset, loadProjects, projectUrl } from './data.js?v=51';

try {
  let destination;
  const query = new URLSearchParams(location.search);
  if (document.body.dataset.redirect === 'project') {
    const projects = await loadProjects();
    const project = projects.find(item => item.slug === query.get('slug'));
    if (!project) throw new Error('Project not found. Please return to Main.');
    destination = new URL(projectUrl(project));
    query.delete('slug');
  } else {
    destination = new URL(asset(document.body.dataset.redirect));
  }
  destination.search = query.toString();
  destination.hash = document.body.dataset.hash || location.hash;
  location.replace(destination.href);
} catch (error) {
  document.querySelector('[role="status"]').textContent = error.message;
}
