/* Portfolio site engine.
   Every page (home, work, about, contact) is a list of blocks stored in content/site.json → pages.
   Projects live in content/projects.json. Everything is edited visually at /admin. */

(() => {
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);

/* ---------- editor bridge: inside /admin the page reads the unsaved draft ---------- */
function draft() { try { return window.parent !== window && window.parent.__DRAFT ? window.parent.__DRAFT : null; } catch (e) { return null; } }
const EDIT = !!draft();
const u = (s) => { const d = draft(); return (d && d.blobs && d.blobs[s]) || s; };
const ea = (path) => (EDIT ? ` data-e="${esc(path)}"` : '');   // text you can click and type into
const ia = (path) => (EDIT ? ` data-img="${esc(path)}"` : ''); // image you can click to replace
const uid = () => Math.random().toString(36).slice(2, 9);

async function load(path) {
  const d = draft();
  if (d && d[path]) return JSON.parse(JSON.stringify(d[path]));
  const r = await fetch(path + '?v=' + Date.now());
  if (!r.ok) throw new Error('Could not load ' + path);
  return r.json();
}

/* ---------- site-wide settings ---------- */
const LABELS = {
  available: 'Available for work', get_in_touch: 'Get in touch', all: 'All', all_work: '← All work', next_project: 'Next project',
  client: 'Client', category: 'Category', services: 'Services', year: 'Year',
  challenge: 'The challenge', idea: 'The idea', result: 'The result',
  contact_info: 'Contact info', location: 'Location', social: 'Social', experience: 'Experience'
};
const L = (site, k) => (site.labels && site.labels[k]) || LABELS[k];
const HEADER = { logo: '', logo_height: '32', logo_text: '', show_icon: true, nav_home: 'Home', nav_work: 'Work', nav_about: 'About', nav_contact: 'Contact', show_button: false, button_text: "Let's talk" };
const THEME = { bg: '#0C0E0F', surface: '#151819', text: '#FFFFFF', headings: '#FFFFFF', muted: '#C4C9CC', accent: '#FF4A2E', line: '#2A2E30', display_font: 'Syne', body_font: 'Inter', heading_size: 'normal' };
const lay = (site) => ({ project_columns: '1', cursor_ring: true, ...(site.layout || {}) });

function applyTheme(site) {
  const t = { ...THEME, ...(site.theme || {}) };
  const r = document.documentElement.style;
  const set = (v, val) => val && r.setProperty(v, val);
  set('--bg', t.bg); set('--bg2', t.surface); set('--text', t.text); set('--head', t.headings);
  set('--muted', t.muted); set('--accent', t.accent); set('--line', t.line);
  set('--display', `'${t.display_font}', sans-serif`); set('--body', `'${t.body_font}', system-ui, sans-serif`);
  r.setProperty('--hs', { small: 0.82, normal: 1, large: 1.15 }[t.heading_size] || 1);
  const fams = [...new Set([t.display_font, t.body_font])].filter((f) => f && !['Syne', 'Inter'].includes(f));
  if (fams.length) {
    const href = 'https://fonts.googleapis.com/css2?' + fams.map((f) => 'family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@400;500;600;700').join('&') + '&display=swap';
    if (!document.querySelector(`link[href="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); }
  }
}

/* ---------- helpers ---------- */
function media(src, color, label, path) {
  return src
    ? `<div class="media"><img src="${esc(u(src))}" alt="${esc(label)}" loading="lazy"${path ? ia(path) : ''}></div>`
    : `<div class="media"><div class="ph" style="--c:${esc(color || '#1F2326')}"${path ? ia(path) : ''}>${esc(label || 'Image')}</div></div>`;
}
const projectUrl = (p) => `project.html?p=${encodeURIComponent(p.slug || '')}`;
const rowsOf = (p, site) => (p.rows && p.rows.length ? p.rows : (p.gallery || []).length ? [{ cols: lay(site).project_columns, ratio: 'auto', images: p.gallery }] : [])
  .filter((r) => (r.images || []).length);
const paras = (t) => String(t || '').split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
const orderedCats = (site, projects) => {
  const used = [...new Set(projects.map((p) => p.category).filter(Boolean))];
  return [...(site.categories || []).filter((c) => used.includes(c)), ...used.filter((c) => !(site.categories || []).includes(c))];
};
function embedUrl(url) {
  const s = String(url || '');
  let m = s.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/);
  if (m) return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
  m = s.match(/vimeo\.com\/(\d+)/);
  if (m) return 'https://player.vimeo.com/video/' + m[1];
  return '';
}
function sliderItems(s, site, projects) {
  if (s.mode === 'manual') return (s.images || []).map((img) => ({ img, href: (projects.find((p) => (p.gallery || []).includes(img)) || {}).slug }));
  const items = [];
  projects.filter((p) => (s.categories || []).includes(p.category)).forEach((p) => {
    const imgs = rowsOf(p, site).flatMap((r) => r.images || []);
    (imgs.length ? imgs : p.cover ? [p.cover] : []).forEach((img) => items.push({ img, href: p.slug }));
  });
  return items;
}

/* ---------- block library ---------- */
// Each block: label, group, default props, editable fields, default spacing per device, render().
const P = (b, k) => `block:${b.id}:${k}`;
const title = (b, k = 'title', tag = 'h2', cls = 'blk-title') => (b.props[k] || EDIT ? `<${tag} class="${cls}"${ea(P(b, k))}>${esc(b.props[k])}</${tag}>` : '');

const BLOCKS = {
  hero: {
    label: 'Big heading', group: 'Text', sdef: { desktop: { pt: 140, pb: 110, align: 'center' }, mobile: { pt: 80, pb: 60 } },
    defaults: { headline: 'Your big headline', subline: 'A short line under the headline', show_meta: false },
    fields: [['headline', 'textarea', 'Headline'], ['subline', 'textarea', 'Line under the headline'], ['show_meta', 'bool', 'Show "available for work" and your city']],
    render: (b, { site }) => `<div class="bw">
      <h1 class="h1"${ea(P(b, 'headline'))}>${esc(b.props.headline)}</h1>
      ${b.props.subline || EDIT ? `<p class="sub"${ea(P(b, 'subline'))}>${esc(b.props.subline)}</p>` : ''}
      ${b.props.show_meta ? `<div class="meta">${site.available ? `<span><span class="dot"></span><span${ea('site:labels.available')}>${esc(L(site, 'available'))}</span></span>` : '<span></span>'}<span class="muted"${ea('site:location')}>${esc(site.location)}</span></div>` : ''}
    </div>`
  },
  text: {
    label: 'Text', group: 'Text', sdef: { desktop: { pt: 80, pb: 80 }, mobile: { pt: 50, pb: 50 } },
    defaults: { eyebrow: '', heading: 'A heading', body: 'Write a paragraph here. Leave an empty line between paragraphs.', size: 'normal' },
    fields: [['eyebrow', 'text', 'Small line above (optional)'], ['heading', 'textarea', 'Heading'], ['body', 'textarea', 'Text'], ['size', 'select', 'Text size', ['normal', 'large', 'statement']]],
    render: (b) => `<div class="bw txt sz-${esc(b.props.size)}">
      ${b.props.eyebrow || EDIT ? `<p class="eyebrow"${ea(P(b, 'eyebrow'))}>${esc(b.props.eyebrow)}</p>` : ''}
      ${title(b, 'heading')}
      ${EDIT ? `<div class="body"${ea(P(b, 'body'))}>${esc(b.props.body)}</div>` : `<div class="body">${paras(b.props.body).map((x) => `<p>${esc(x)}</p>`).join('')}</div>`}
    </div>`
  },
  numbers: {
    label: 'Numbers', group: 'Text', sdef: { desktop: { pt: 80, pb: 80 }, mobile: { pt: 50, pb: 50 } },
    defaults: { title: '', items: [{ number: '10+', label: 'Years of experience' }, { number: '50+', label: 'Brands designed' }, { number: '4', label: 'Countries' }] },
    fields: [['title', 'text', 'Title (optional)'], ['items', 'items', 'Numbers', [['number', 'text', 'Number'], ['label', 'text', 'Label']]]],
    render: (b) => `<div class="bw">${title(b)}<div class="nums">${(b.props.items || []).map((x, i) => `<div class="num"><b${ea(P(b, `items.${i}.number`))}>${esc(x.number)}</b><span${ea(P(b, `items.${i}.label`))}>${esc(x.label)}</span></div>`).join('')}</div></div>`
  },
  quote: {
    label: 'Client quote', group: 'Text', sdef: { desktop: { pt: 60, pb: 140, align: 'center' }, mobile: { pt: 40, pb: 90 } },
    defaults: { quote: 'A short testimonial from a client.', author: 'Client name', role: 'Role, Company', photo: '' },
    fields: [['quote', 'textarea', 'Quote'], ['author', 'text', 'Name'], ['role', 'text', 'Role and company'], ['photo', 'image', 'Photo']],
    render: (b) => `<div class="bw quote">
      <div class="ava"${ia(P(b, 'photo'))}>${b.props.photo ? `<img src="${esc(u(b.props.photo))}" alt="">` : ''}</div>
      <p>“<span${ea(P(b, 'quote'))}>${esc(b.props.quote)}</span>”</p>
      <small><span${ea(P(b, 'author'))}>${esc(b.props.author)}</span>${b.props.role ? ', ' : ''}<span${ea(P(b, 'role'))}>${esc(b.props.role)}</span></small>
    </div>`
  },
  cta: {
    label: 'Call to action', group: 'Text', sdef: { desktop: { pt: 100, pb: 100, align: 'center' }, mobile: { pt: 70, pb: 70 } },
    defaults: { heading: 'Have a project in mind?', text: '', button_text: 'Get in touch', link: 'contact.html' },
    fields: [['heading', 'textarea', 'Heading'], ['text', 'textarea', 'Text (optional)'], ['button_text', 'text', 'Button text'], ['link', 'text', 'Button link (page or full address)']],
    render: (b) => `<div class="bw cta-b">${title(b, 'heading')}${b.props.text || EDIT ? `<p class="sub"${ea(P(b, 'text'))}>${esc(b.props.text)}</p>` : ''}
      ${b.props.button_text ? `<a class="btn" href="${esc(b.props.link || 'contact.html')}"><span${ea(P(b, 'button_text'))}>${esc(b.props.button_text)}</span></a>` : ''}</div>`
  },
  marquee: {
    label: 'Moving words', group: 'Text', sdef: { desktop: { pt: 0, pb: 0 }, mobile: { pt: 0, pb: 0 } },
    defaults: { words: ['Branding', 'Typography', 'Social media'], separator: '✦', speed: 'normal' },
    fields: [['words', 'list', 'Words (one per line)'], ['separator', 'text', 'Separator'], ['speed', 'select', 'Speed', ['slow', 'normal', 'fast']]],
    render: (b) => { const w = (b.props.words || []).map((x) => `<span>${esc(x)}</span><em>${esc(b.props.separator)}</em>`).join(''); const d = { slow: 40, normal: 26, fast: 14 }[b.props.speed] || 26; return `<div class="marq"><div class="track" style="animation-duration:${d}s">${w}${w}${w}${w}</div></div>`; }
  },
  projects: {
    label: 'Projects grid', group: 'Work', sdef: { desktop: { pt: 0, pb: 140, width: 'full' }, mobile: { pt: 0, pb: 90 } },
    defaults: { title: '', source: 'featured', category: '', limit: '0', columns: '2', ratio: '16/9', captions: 'hover' },
    fields: [['title', 'text', 'Title (optional)'], ['source', 'select', 'Show', ['featured', 'all', 'category']], ['category', 'category', 'Category (when "category" is chosen)'], ['limit', 'select', 'How many (0 = all)', ['0', '2', '3', '4', '6', '8', '9', '12']], ['columns', 'select', 'Per row', ['1', '2', '3']], ['ratio', 'select', 'Image shape', ['16/9', '4/3', '1/1', '4/5', '3/4']], ['captions', 'select', 'Project name', ['hover', 'always', 'none']]],
    render: (b, { projects }) => {
      let list = b.props.source === 'all' ? projects : b.props.source === 'category' ? projects.filter((p) => p.category === b.props.category) : projects.filter((p) => p.featured !== false);
      if (+b.props.limit) list = list.slice(0, +b.props.limit);
      const tiles = list.map((p) => `<a class="tile cap-${esc(b.props.captions)}" href="${projectUrl(p)}">${media(p.cover, p.color, p.title)}<div class="cap"><b>${esc(p.title)}</b><span>${esc(p.category)}</span></div></a>`).join('');
      return `${b.props.title || EDIT ? `<div class="bw">${title(b)}</div>` : ''}<div class="bw"><div class="wall c${esc(b.props.columns)}" style="--tr:${esc(b.props.ratio)}">${tiles || (EDIT ? '<p class="muted">No projects match these settings yet.</p>' : '')}</div></div>`;
    }
  },
  work_grid: {
    label: 'Work grid with filters', group: 'Work', sdef: { desktop: { pt: 0, pb: 160 }, mobile: { pt: 0, pb: 90 } },
    defaults: { columns: '2', card_ratio: '16/9', card_style: 'card', show_filters: true, show_tags: true },
    fields: [['columns', 'select', 'Per row', ['1', '2', '3']], ['card_ratio', 'select', 'Image shape', ['16/9', '4/3', '1/1', '4/5', '3/4']], ['card_style', 'select', 'Card style', ['card', 'plain']], ['show_filters', 'bool', 'Show category filter buttons'], ['show_tags', 'bool', 'Show tags under project names']],
    render: (b, { site, projects }) => {
      const w = b.props, cats = orderedCats(site, projects);
      const card = (p) => `<a class="card" href="${projectUrl(p)}" data-cat="${esc(p.category)}">${media(p.cover, p.color, p.title)}<h3>${esc(p.title)}</h3>${w.show_tags && (p.tags || []).length ? `<div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</a>`;
      return `<div class="bw">${w.show_filters && cats.length > 1 ? `<div class="filters"><button class="on" data-f="*">${esc(L(site, 'all'))}</button>${cats.map((c) => `<button data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
        <div class="grid c${esc(w.columns)} ${w.card_style === 'plain' ? 'plain' : ''}" style="--cr:${esc(w.card_ratio)}">${projects.map(card).join('')}</div></div>`;
    }
  },
  slider: {
    label: 'Moving image slider', group: 'Images', sdef: { desktop: { pt: 0, pb: 140, width: 'full' }, mobile: { pt: 0, pb: 90 } },
    defaults: { title: 'Social media & typography', mode: 'categories', categories: ['Social media', 'Typography'], images: [], speed: 'normal', ratio: '3/4' },
    fields: [['title', 'text', 'Title (optional)'], ['mode', 'select', 'Images come from', ['categories', 'manual']], ['categories', 'categories', 'Categories (automatic mode)'], ['images', 'images', 'Images (manual mode)'], ['speed', 'select', 'Speed', ['slow', 'normal', 'fast']], ['ratio', 'select', 'Image shape', ['3/4', '4/5', '1/1', '16/9']]],
    render: (b, { site, projects }) => {
      const items = sliderItems(b.props, site, projects);
      if (!items.length) return EDIT ? `<div class="bw"><p class="muted">Slider: choose categories or images in the panel.</p></div>` : '';
      let loop = [...items]; while (loop.length < 10) loop = loop.concat(items);
      const per = { slow: 6, normal: 4, fast: 2.5 }[b.props.speed] || 4;
      const card = (it) => `<a class="sl-item" style="aspect-ratio:${esc(b.props.ratio)}" ${it.href ? `href="project.html?p=${encodeURIComponent(it.href)}"` : ''}><img src="${esc(u(it.img))}" alt="" loading="lazy"></a>`;
      return `${b.props.title || EDIT ? `<div class="bw">${title(b)}</div>` : ''}<div class="sl-view"><div class="sl-track" style="--dur:${Math.round(loop.length * per)}s">${loop.map(card).join('')}${loop.map(card).join('')}</div></div>`;
    }
  },
  images: {
    label: 'Images', group: 'Images', sdef: { desktop: { pt: 40, pb: 40 }, mobile: { pt: 24, pb: 24 } },
    defaults: { images: [], cols: '2', ratio: 'auto', caption: '' },
    fields: [['images', 'images', 'Images'], ['cols', 'select', 'Per row', ['1', '2', '3', '4']], ['ratio', 'select', 'Image shape', ['auto', '16/9', '4/3', '1/1', '4/5', '3/4']], ['caption', 'text', 'Caption (optional)']],
    render: (b) => `<div class="bw"><div class="p-row c${esc(b.props.cols)}" ${b.props.ratio !== 'auto' ? `style="--r:${esc(b.props.ratio)}" data-r` : ''}>${(b.props.images || []).map((g, i) => `<img src="${esc(u(g))}" alt="" loading="lazy"${ia(P(b, 'images.' + i))}>`).join('') || (EDIT ? `<div class="ph" style="aspect-ratio:16/9;border-radius:10px"${ia(P(b, 'images.0'))}>Click to add an image</div>` : '')}</div>
      ${b.props.caption || EDIT ? `<p class="caption"${ea(P(b, 'caption'))}>${esc(b.props.caption)}</p>` : ''}</div>`
  },
  video: {
    label: 'Video (YouTube / Vimeo)', group: 'Images', sdef: { desktop: { pt: 40, pb: 40 }, mobile: { pt: 24, pb: 24 } },
    defaults: { url: '', ratio: '16/9' },
    fields: [['url', 'text', 'YouTube or Vimeo link'], ['ratio', 'select', 'Shape', ['16/9', '4/3', '1/1', '9/16']]],
    render: (b) => { const e = embedUrl(b.props.url); return `<div class="bw"><div class="video" style="aspect-ratio:${esc(b.props.ratio)}">${e ? `<iframe src="${esc(e)}" title="Video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>` : '<div class="ph">Paste a YouTube or Vimeo link in the panel</div>'}</div></div>`; }
  },
  about_hero: {
    label: 'About header with photo', group: 'About', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { headline: 'Graphic designer based in Cairo', portrait: '', stripe: true },
    fields: [['headline', 'textarea', 'Headline'], ['portrait', 'image', 'Your photo'], ['stripe', 'bool', 'Show the striped shape']],
    render: (b) => `<div class="ab-hero">${b.props.stripe ? '<div class="stripe"></div>' : ''}<div class="por">${media(b.props.portrait, 'var(--line)', 'Your portrait', P(b, 'portrait'))}</div><h1${ea(P(b, 'headline'))}>${esc(b.props.headline)}</h1></div>`
  },
  points: {
    label: 'Numbered paragraphs', group: 'About', sdef: { desktop: { pt: 40, pb: 120 }, mobile: { pt: 20, pb: 80 } },
    defaults: { items: [{ text: 'First paragraph.' }, { text: 'Second paragraph.' }] },
    fields: [['items', 'items', 'Paragraphs', [['text', 'textarea', 'Text']]]],
    render: (b) => `<div class="bw"><div class="points">${(b.props.items || []).map((x, i) => `<div class="point"><b>${String(i + 1).padStart(2, '0')}</b><p${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p></div>`).join('')}</div></div>`
  },
  experience: {
    label: 'Experience and skills', group: 'About', sdef: { desktop: { pt: 40, pb: 140 }, mobile: { pt: 20, pb: 90 } },
    defaults: { title: 'Experience', items: [], skills: [] },
    fields: [['title', 'text', 'Title'], ['items', 'items', 'Jobs', [['company', 'text', 'Company'], ['role', 'text', 'Role'], ['place', 'text', 'Country or city'], ['years', 'text', 'Years']]], ['skills', 'list', 'Skills and tools (one per line)']],
    render: (b) => `<div class="bw xp">${title(b)}<div>${(b.props.items || []).map((x, i) => `<div class="xp-row"><b${ea(P(b, `items.${i}.company`))}>${esc(x.company)}</b><span${ea(P(b, `items.${i}.role`))}>${esc(x.role)}</span><span${ea(P(b, `items.${i}.place`))}>${esc(x.place)}</span><span${ea(P(b, `items.${i}.years`))}>${esc(x.years)}</span></div>`).join('')}</div>
      ${(b.props.skills || []).length ? `<div class="skills">${b.props.skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}</div>`
  },
  clients: {
    label: 'Clients / logos', group: 'About', sdef: { desktop: { pt: 40, pb: 140, align: 'center' }, mobile: { pt: 20, pb: 90 } },
    defaults: { title: 'Brands I’ve worked with', items: [] },
    fields: [['title', 'textarea', 'Title'], ['items', 'items', 'Clients', [['name', 'text', 'Name'], ['logo', 'image', 'Logo (light version)']]]],
    render: (b) => `<div class="bw">${title(b)}<div class="logos">${(b.props.items || []).map((c, i) => c.logo ? `<img src="${esc(u(c.logo))}" alt="${esc(c.name)}"${ia(P(b, `items.${i}.logo`))}>` : `<span${ea(P(b, `items.${i}.name`))}>${esc(c.name)}</span>`).join('')}</div></div>`
  },
  contact_hero: {
    label: 'Contact heading', group: 'Contact', sdef: { desktop: { pt: 120, pb: 90 }, mobile: { pt: 70, pb: 50 } },
    defaults: { headline: "Let's create something great together!", show_email: true },
    fields: [['headline', 'textarea', 'Headline'], ['show_email', 'bool', 'Show your email under it']],
    render: (b, { site }) => `<div class="bw c-hero"><h1${ea(P(b, 'headline'))}>${esc(b.props.headline)}</h1>${b.props.show_email ? `<a href="mailto:${esc(site.email)}"${ea('site:email')}>${esc(site.email)}</a>` : ''}</div>`
  },
  contact_boxes: {
    label: 'Contact boxes', group: 'Contact', sdef: { desktop: { pt: 0, pb: 140 }, mobile: { pt: 0, pb: 90 } },
    defaults: { location_text: '' },
    fields: [['location_text', 'textarea', 'Location text (empty = your city)']],
    render: (b, { site }) => {
      const socials = (site.socials || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('<br>');
      return `<div class="bw"><div class="boxes">
        <div class="box"><h3${ea('site:labels.contact_info')}>${esc(L(site, 'contact_info'))}</h3><p><span${ea('site:phone')}>${esc(site.phone)}</span><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></div>
        <div class="box"><h3${ea('site:labels.location')}>${esc(L(site, 'location'))}</h3><p${ea(P(b, 'location_text'))}>${esc(b.props.location_text || site.location)}</p></div>
        <div class="box"><h3${ea('site:labels.social')}>${esc(L(site, 'social'))}</h3><p>${socials}</p></div></div></div>`;
    }
  },
  divider: {
    label: 'Line', group: 'Layout', sdef: { desktop: { pt: 20, pb: 20 }, mobile: { pt: 12, pb: 12 } }, defaults: {}, fields: [],
    render: () => '<div class="bw"><hr class="hr"></div>'
  },
  spacer: {
    label: 'Empty space', group: 'Layout', sdef: { desktop: { pt: 60, pb: 0 }, mobile: { pt: 30, pb: 0 } }, defaults: {}, fields: [],
    render: () => (EDIT ? '<div class="spacer-hint">empty space</div>' : '')
  }
};

/* default pages, built from the older single-page settings so nothing is lost */
function defaultBlocks(site, page) {
  const B = (type, props = {}, style) => ({ id: uid(), type, props: { ...JSON.parse(JSON.stringify(BLOCKS[type].defaults)), ...props }, ...(style ? { style } : {}) });
  const a = site.about || {}, sl = site.slider || {}, w = site.work || {}, t = site.testimonial || {};
  if (page === 'home') return [
    B('hero', { headline: site.home?.headline || 'Your headline', subline: site.home?.subline || '', show_meta: true }),
    B('projects', { columns: site.layout?.home_columns || '2' }),
    B('slider', { ...sl }),
    ...(t.quote ? [{ ...B('quote', { quote: t.quote, author: t.author, role: t.role, photo: t.photo }), hidden: !t.show }] : [])
  ];
  if (page === 'work') return [
    B('hero', { headline: w.headline || 'Selected work', subline: w.subline || '' }),
    B('work_grid', { columns: w.columns || site.layout?.work_columns || '2', card_ratio: w.card_ratio || '16/9', card_style: w.card_style || 'card', show_filters: w.show_filters !== false, show_tags: w.show_tags !== false })
  ];
  if (page === 'about') return [
    B('about_hero', { headline: a.headline || 'About me', portrait: a.portrait || '' }),
    B('text', { eyebrow: '', heading: '', body: a.intro || '', size: 'statement' }, { desktop: { pt: 140, pb: 20 }, mobile: { pt: 80, pb: 10 } }),
    B('points', { items: a.points || [] }),
    B('experience', { title: a.experience_title || 'Experience', items: a.experience || [], skills: a.skills || [] }),
    B('clients', { title: a.clients_title || '', items: a.clients || [] })
  ];
  if (page === 'contact') return [
    B('contact_hero', { headline: site.contact?.headline || "Let's talk" }),
    B('contact_boxes', { location_text: site.contact?.location_text || '' })
  ];
  return [];
}
const pageBlocks = (site, page) => (site.pages && site.pages[page] && site.pages[page].blocks) || defaultBlocks(site, page);

/* per-block, per-device styles → CSS */
const WIDTH = { narrow: '820px', normal: '1344px', wide: '1640px', full: '100%' };
const MEDIA = { desktop: '', tablet: '@media (max-width:1024px)', mobile: '@media (max-width:700px)' };
function blockCSS(blocks) {
  let css = '';
  blocks.forEach((b) => {
    const def = BLOCKS[b.type]; if (!def) return;
    ['desktop', 'tablet', 'mobile'].forEach((d) => {
      const s = { ...((def.sdef || {})[d] || {}), ...(((b.style || {})[d]) || {}) };
      const v = [];
      if (s.pt !== undefined && s.pt !== '') v.push(`--pt:${+s.pt}px`);
      if (s.pb !== undefined && s.pb !== '') v.push(`--pb:${+s.pb}px`);
      if (s.bg) v.push(`--bbg:${s.bg}`);
      if (s.color) v.push(`--btc:${s.color}`);
      if (s.head) v.push(`--bhc:${s.head}`);
      if (s.size) v.push(`--bsz:${(+s.size) / 100}`);
      if (s.align) v.push(`--bal:${s.align}`, `--ml:${s.align === 'left' ? 0 : 'auto'}`, `--mr:${s.align === 'right' ? 0 : 'auto'}`);
      if (s.width) v.push(`--bmw:${WIDTH[s.width] || s.width}`);
      if (s.radius) v.push(`--brd:${+s.radius}px`);
      if (s.hide) v.push(EDIT ? 'opacity:.3' : 'display:none');
      if (!v.length) return;
      const rule = `#b-${b.id}{${v.join(';')}}`;
      css += MEDIA[d] ? `${MEDIA[d]}{${rule}}` : rule;
    });
  });
  return css;
}

function renderBlocks(site, projects, page) {
  const blocks = pageBlocks(site, page).map((b) => ({ ...b, props: { ...(BLOCKS[b.type] || {}).defaults, ...b.props } }));
  return `<style>${blockCSS(blocks)}</style>` + blocks.map((b) => {
    const def = BLOCKS[b.type];
    if (!def || (b.hidden && !EDIT)) return '';
    return `<section id="b-${b.id}" class="blk blk-${b.type}${b.hidden ? ' is-hidden' : ''}" data-block="${b.id}"${EDIT ? ` data-label="${esc(def.label)}"` : ''}>${def.render(b, { site, projects })}</section>`;
  }).join('');
}

/* ---------- header, footer, project page ---------- */
function nav(site, page) {
  const h = { ...HEADER, ...(site.header || {}) };
  const l = (href, key) => `<a href="${href}" class="${page === key ? 'on' : ''}"${ea('site:header.nav_' + key)}>${esc(h['nav_' + key])}</a>`;
  const text = h.logo_text || site.name;
  const brand = h.logo
    ? `<img src="${esc(u(h.logo))}" alt="${esc(text)}" style="height:${esc(h.logo_height)}px;width:auto"${ia('site:header.logo')}>`
    : `${h.show_icon ? '<i></i>' : ''}<span${ea(h.logo_text ? 'site:header.logo_text' : 'site:name')}>${esc(text)}</span>`;
  return `<header class="nav"${EDIT ? ' data-zone="header"' : ''}><div class="nav-in">
    <a class="logo" href="index.html">${brand}</a>
    <nav class="links">${l('index.html', 'home')}${l('work.html', 'work')}${l('about.html', 'about')}${l('contact.html', 'contact')}${h.show_button ? `<a class="nav-btn" href="contact.html"${ea('site:header.button_text')}>${esc(h.button_text)}</a>` : ''}</nav>
  </div></header>`;
}

function footer(site) {
  const H = { ...HEADER, ...(site.header || {}) };
  const f = site.footer || {};
  const words = (f.marquee || []).map((w) => `<span>${esc(w)}</span><em>↑</em>`).join('');
  const socials = (site.socials || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('');
  return `<footer class="foot"${EDIT ? ' data-zone="footer"' : ''}>
    ${f.cta || EDIT ? `<div class="cta"><h2${ea('site:footer.cta')}>${esc(f.cta)}</h2><a class="btn" href="contact.html"><span${ea('site:labels.get_in_touch')}>${esc(L(site, 'get_in_touch'))}</span></a></div>` : ''}
    ${words ? `<div class="marq"><div class="track">${words}${words}${words}${words}</div></div>` : ''}
    <div class="tiles"><a href="work.html">${esc(H.nav_work)}</a><a href="about.html">${esc(H.nav_about)}</a><a href="contact.html">${esc(H.nav_contact)}</a></div>
    <div class="bottom"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><div>${socials}</div><span>${esc(site.location)}</span></div>
  </footer>`;
}

function project(site, projects) {
  const slug = new URLSearchParams(location.search).get('p');
  const i = Math.max(0, projects.findIndex((p) => p.slug === slug));
  const p = projects[i];
  if (!p) return `<section class="blk" style="--pt:140px;--pb:140px"><div class="bw"><h1 class="h1">Project not found</h1><p class="sub"><a href="work.html">Back to work →</a></p></div></section>`;
  document.title = `${p.title} — ${site.name}`;
  const next = projects[(i + 1) % projects.length];
  const pp = (k) => `project:${p.slug}:${k}`;
  const block = (lk, k) => p[k] || EDIT ? `<div><h3${ea('site:labels.' + lk)}>${esc(L(site, lk))}</h3><p${ea(pp(k))}>${esc(p[k])}</p></div>` : '';
  return `<div${EDIT ? ' data-zone="project"' : ''}>
  <section class="blk p-head" style="--pt:120px;--pb:64px"><div class="bw">
    <a class="back" href="work.html"${ea('site:labels.all_work')}>${esc(L(site, 'all_work'))}</a>
    <h1${ea(pp('title'))}>${esc(p.title)}</h1>
    ${p.summary || EDIT ? `<p class="sub"${ea(pp('summary'))}>${esc(p.summary)}</p>` : ''}
    <div class="p-info">
      ${p.client ? `<div><small>${esc(L(site, 'client'))}</small><span${ea(pp('client'))}>${esc(p.client)}</span></div>` : ''}
      ${p.category ? `<div><small>${esc(L(site, 'category'))}</small>${esc(p.category)}</div>` : ''}
      ${(p.tags || []).length ? `<div><small>${esc(L(site, 'services'))}</small>${p.tags.map(esc).join(', ')}</div>` : ''}
      ${p.year ? `<div><small>${esc(L(site, 'year'))}</small><span${ea(pp('year'))}>${esc(p.year)}</span></div>` : ''}
    </div></div></section>
  <section class="blk p-cover"><div class="bw">${media(p.cover, p.color, p.title)}</div></section>
  <section class="blk"><div class="bw"><div class="p-text">${block('challenge', 'challenge')}${block('idea', 'idea')}${block('result', 'result')}</div></div></section>
  ${rowsOf(p, site).length ? `<section class="blk" style="--pb:120px"><div class="bw p-gal">${rowsOf(p, site).map((r) => `<div class="p-row c${esc(r.cols)}" ${r.ratio && r.ratio !== 'auto' ? `style="--r:${esc(r.ratio)}" data-r` : ''}>${(r.images || []).map((g) => `<img src="${esc(u(g))}" alt="${esc(p.title)}" loading="lazy">`).join('')}</div>`).join('')}</div></section>` : ''}
  ${next && next !== p ? `<a class="p-next" href="${projectUrl(next)}"><small${ea('site:labels.next_project')}>${esc(L(site, 'next_project'))}</small><b>${esc(next.title)} →</b></a>` : ''}
  </div>`;
}

/* ---------- boot ---------- */
let SITE = {}, PROJECTS = [], SEL = null;
const PAGE = document.body.dataset.page;

async function render() {
  const [site, projects] = await Promise.all([load('content/site.json'), load('content/projects.json')]);
  SITE = site; PROJECTS = projects;
  applyTheme(site);
  if (PAGE !== 'project') document.title = `${site.name} — ${site.role}`;
  $('#nav').innerHTML = nav(site, PAGE === 'project' ? 'work' : PAGE);
  $('#app').innerHTML = PAGE === 'project' ? project(site, projects) : renderBlocks(site, projects, PAGE);
  $('#foot').innerHTML = footer(site);
  wire();
}

function wire() {
  document.querySelectorAll('.filters button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.card').forEach((c) => { c.style.display = b.dataset.f === '*' || c.dataset.cat === b.dataset.f ? '' : 'none'; });
  }));
  if (EDIT) { if (SEL) select(SEL, false); return; }
  const targets = document.querySelectorAll('#app .blk > .bw > *, #app .ab-hero h1, #app .tile, #app .card, .foot .cta');
  targets.forEach((el) => el.classList.add('rv'));
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.06 });
  targets.forEach((el) => io.observe(el));
}

function cursorRing() {
  if (lay(SITE).cursor_ring === false || EDIT || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const ring = document.createElement('div'); ring.className = 'cur'; document.body.appendChild(ring);
  let x = -100, y = -100, rx = x, ry = y;
  addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; ring.classList.add('on'); }, { passive: true });
  document.addEventListener('mouseleave', () => ring.classList.remove('on'));
  document.addEventListener('mouseover', (e) => ring.classList.toggle('big', !!e.target.closest('a,button,.tile,.sl-item,.card,label')));
  document.addEventListener('mousedown', () => ring.classList.add('press'));
  document.addEventListener('mouseup', () => ring.classList.remove('press'));
  (function loop() { rx += (x - rx) * 0.22; ry += (y - ry) * 0.22; ring.style.transform = `translate(${rx}px, ${ry}px)`; requestAnimationFrame(loop); })();
}

/* ---------- visual editing (only inside /admin) ---------- */
function select(id, scroll = true) {
  SEL = id;
  document.querySelectorAll('.pf-sel').forEach((x) => x.classList.remove('pf-sel'));
  const el = id && document.querySelector(`[data-block="${id}"]`);
  if (el) { el.classList.add('pf-sel'); if (scroll) { const r = el.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.7) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }
}

function editHooks() {
  document.body.classList.add('editing');
  const host = window.parent.__pf;
  document.addEventListener('click', (e) => {
    const img = e.target.closest('[data-img]');
    const txt = e.target.closest('[data-e]');
    const blk = e.target.closest('[data-block]');
    const zone = e.target.closest('[data-zone]');
    if (e.target.closest('a,button') || img) e.preventDefault();
    if (blk) { select(blk.dataset.block, false); host.select(blk.dataset.block); }
    else if (zone) host.zone(zone.dataset.zone, PAGE === 'project' ? new URLSearchParams(location.search).get('p') : null);
    if (img) { host.pickImage(img.dataset.img); return; }
    if (txt && txt.getAttribute('contenteditable') !== 'true') {
      txt.setAttribute('contenteditable', 'true'); txt.focus();
      const sel = getSelection(); const r = document.createRange(); r.selectNodeContents(txt); r.collapse(false); sel.removeAllRanges(); sel.addRange(r);
    }
  }, true);
  document.addEventListener('input', (e) => { const t = e.target.closest('[data-e]'); if (t) host.edit(t.dataset.e, t.innerText.replace(/\n$/, '')); });
  document.addEventListener('paste', (e) => { if (e.target.closest('[data-e]')) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); } });
  document.addEventListener('focusout', (e) => { const t = e.target.closest('[data-e]'); if (t) { t.removeAttribute('contenteditable'); host.editDone(); } });
  document.addEventListener('keydown', (e) => {
    const t = e.target.closest('[data-e]');
    if (t && e.key === 'Escape') t.blur();
    if ((e.metaKey || e.ctrlKey) && !t && ['z', 'Z', 's'].includes(e.key)) { e.preventDefault(); host.key(e.key, e.shiftKey); }
  });
  window.__pfRender = render;
  window.__pfSelect = select;
}

window.PF = { BLOCKS, defaultBlocks, uid, THEME, HEADER, LABELS };

if (PAGE) {
  render().then(() => { cursorRing(); if (EDIT) editHooks(); }).catch((e) => {
    $('#app').innerHTML = `<section class="blk" style="--pt:140px;--pb:140px"><div class="bw"><p class="sub">${esc(e.message)}</p></div></section>`;
  });
}

})();
