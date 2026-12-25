import { asset, el, loadProjects } from './data.js?v=51';
import { aspectRatio, vimeoEmbed } from './vimeo.js?v=51';

const main = document.querySelector('#project-detail');
try {
  const projects = await loadProjects();
  const slug = main.dataset.projectSlug || new URLSearchParams(location.search).get('slug');
  const project = projects.find(item => item.slug === slug);
  if (!project) throw new Error('Project not found.');
  document.title = `Kaidi | ${project.title}`;

  const information = el('section', 'project-info');
  information.setAttribute('aria-label', 'Project information');
  const gallery = el('section', 'project-media');
  gallery.setAttribute('aria-label', 'Project documentation');
  main.replaceChildren(information, gallery);
  information.append(el('h1', '', project.title));
  if (project.year) information.append(el('p', 'year', project.year));
  if (project.credits) information.append(el('p', 'credits', project.credits));
  const facts = [project.dimensions, project.materials].filter(Boolean);
  if (facts.length) information.append(el('p', 'project-facts', facts.join(' · ')));
  if (project.description) information.append(el('p', 'description', project.description));

  if (project.cover && project.showCoverOnProject !== false) {
    const cover = el('img', 'detail-cover');
    cover.src = asset(project.cover);
    cover.alt = project.coverAlt || project.title;
    gallery.append(cover);
  }
  if (project.placeholder) {
    gallery.append(el('div', 'placeholder-documentation', 'Documentation forthcoming.'));
  }
  for (const item of project.media || []) {
    if (item.type === 'vimeo') {
      const wrapper = el('div', 'video-embed');
      wrapper.style.aspectRatio = aspectRatio(item.aspectRatio);
      const frame = el('iframe');
      frame.src = vimeoEmbed(item.src);
      frame.title = item.title || `${project.title} — video`;
      frame.loading = 'lazy';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      wrapper.append(frame);
      gallery.append(wrapper);
    } else {
      const media = el(item.type === 'video' ? 'video' : 'img');
      media.src = asset(item.src);
      if (item.type === 'video') {
        media.controls = true;
        media.preload = 'metadata';
      } else {
        media.alt = item.alt || project.title;
        media.loading = 'lazy';
      }
      gallery.append(media);
    }
  }
} catch (error) {
  main.replaceChildren(el('h1', '', error.message), el('p', '', 'Use “Main” to return to the homepage.'));
}
