import { el } from './data.js?v=50';

const main = document.querySelector('[data-page]');
try {
  const response = await fetch(new URL('../../content/site.json?v=50', import.meta.url));
  if (!response.ok) throw new Error('Could not load page content.');
  const content = await response.json();
  main.replaceChildren(el('h1', 'page-heading', 'About'));

  const statement = el('div', 'about-statement');
  for (const paragraph of content.about.paragraphs) statement.append(el('p', '', paragraph));
  const body = el('div', 'about-body');
  body.append(statement);

  const contact = el('section', 'about-contact');
  contact.id = 'contact';
  contact.setAttribute('aria-label', 'Contact information');
  const list = el('dl', 'contact-list');
  const contacts = [
    ['Email', content.contact.email, `mailto:${content.contact.email}`],
    ['Instagram', `@${content.contact.instagram}`, `https://www.instagram.com/${encodeURIComponent(content.contact.instagram)}/`]
  ];
  for (const [label, value, href] of contacts) {
    const row = el('div', 'contact-row');
    const details = el('dd');
    const link = el('a', '', value);
    link.href = href;
    if (label === 'Instagram') {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    details.append(link);
    row.append(el('dt', '', label), details);
    list.append(row);
  }
  contact.append(list);
  body.append(contact);
  main.append(body);
} catch (error) {
  main.replaceChildren(el('p', '', error.message));
}
