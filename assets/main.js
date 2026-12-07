/* Portfolio site engine (v3).
   Pages are lists of sections in content/site.json → pages.<page>.blocks.
   A section is either a ready-made block (hero, projects grid, slider…) or a custom
   section that holds widgets in columns. Every element can be styled per device
   through site.styles. Projects live in content/projects.json; each project page
   is built from sections too. Everything is edited visually at /admin. */
(() => {
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const br = (v) => esc(v).replace(/\n/g, '<br>');
const $ = (sel) => document.querySelector(sel);
const url = (v) => { const s = String(v || '').trim(); return /^(https?:|mailto:|tel:|data:image\/|\/|\.\/|#|[\w-]+\.html)/i.test(s) ? s : (s ? 'https://' + s.replace(/^\/+/, '') : '#'); };
const ext = 'target="_blank" rel="noopener"';

/* ---------- editor bridge ---------- */
function draft() { try { return window.parent !== window && window.parent.__DRAFT ? window.parent.__DRAFT : null; } catch (e) { return null; } }
const EDIT = !!draft();
const u = (s) => { const d = draft(); return (d && d.blobs && d.blobs[s]) || s; };
const ea = (path) => ` data-e="${esc(path)}"`;
const ia = (path) => (EDIT ? ` data-img="${esc(path)}"` : '');
const uid = () => Math.random().toString(36).slice(2, 9);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function load(path) {
  const d = draft();
  if (d && d[path]) return JSON.parse(JSON.stringify(d[path]));
  const r = await fetch(path + '?v=' + Date.now());
  if (!r.ok) throw new Error('Could not load ' + path);
  return r.json();
}

/* light markdown: **bold**, *italic*, [link](url) */
const md = (t) => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, b) => `<a href="${esc(url(b.replace(/&amp;/g, '&')))}" ${ext}>${a}</a>`);
const mdBlocks = (t) => String(t || '').split(/\n{2,}/).map((p) => `<p>${md(p).replace(/\n/g, '<br>')}</p>`).join('');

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

const FONTS = {
  'Syne': 'Syne:wght@400;500;600;700;800', 'Inter': 'Inter:wght@300;400;500;600;700', 'Space Grotesk': 'Space+Grotesk:wght@300;400;500;600;700',
  'Unbounded': 'Unbounded:wght@300;400;500;600;700', 'Bricolage Grotesque': 'Bricolage+Grotesque:wght@300;400;500;600;700', 'Archivo': 'Archivo:wght@300;400;500;600;700',
  'Archivo Black': 'Archivo+Black', 'Sora': 'Sora:wght@300;400;500;600;700', 'Outfit': 'Outfit:wght@300;400;500;600;700', 'Manrope': 'Manrope:wght@300;400;500;600;700',
  'DM Sans': 'DM+Sans:wght@300;400;500;600;700', 'Work Sans': 'Work+Sans:wght@300;400;500;600;700', 'IBM Plex Sans': 'IBM+Plex+Sans:wght@300;400;500;600;700',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@300;400;500;600;700', 'Instrument Serif': 'Instrument+Serif:ital@0;1', 'DM Serif Display': 'DM+Serif+Display',
  'Playfair Display': 'Playfair+Display:wght@400;500;600;700', 'Fraunces': 'Fraunces:wght@300;400;500;600;700', 'Anton': 'Anton', 'Bebas Neue': 'Bebas+Neue',
  'Oswald': 'Oswald:wght@300;400;500;600;700', 'Cairo': 'Cairo:wght@300;400;500;600;700', 'Tajawal': 'Tajawal:wght@300;400;500;700', 'Almarai': 'Almarai:wght@300;400;700',
  'IBM Plex Sans Arabic': 'IBM+Plex+Sans+Arabic:wght@300;400;500;600;700', 'Readex Pro': 'Readex+Pro:wght@300;400;500;600;700', 'Noto Kufi Arabic': 'Noto+Kufi+Arabic:wght@300;400;500;600;700',
  'Noto Sans Arabic': 'Noto+Sans+Arabic:wght@300;400;500;600;700', 'Reem Kufi': 'Reem+Kufi:wght@400;500;600;700', 'Lalezar': 'Lalezar', 'Aref Ruqaa': 'Aref+Ruqaa:wght@400;700'
};
const loadedFonts = new Set(['Syne', 'Inter']);
function useFont(f) {
  if (!FONTS[f] || loadedFonts.has(f)) return;
  loadedFonts.add(f);
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + FONTS[f] + '&display=swap'; document.head.appendChild(l);
}

function applyTheme(site) {
  const t = { ...THEME, ...(site.theme || {}) };
  const r = document.documentElement.style;
  const set = (v, val) => val && r.setProperty(v, val);
  set('--bg', t.bg); set('--bg2', t.surface); set('--text', t.text); set('--head', t.headings);
  set('--muted', t.muted); set('--accent', t.accent); set('--line', t.line);
  useFont(t.display_font); useFont(t.body_font);
  set('--display', `'${t.display_font}', sans-serif`); set('--body', `'${t.body_font}', system-ui, sans-serif`);
  r.setProperty('--hs', { small: 0.82, normal: 1, large: 1.15 }[t.heading_size] || 1);
  const m = site.meta || {};
  if (m.description) { let d = document.querySelector('meta[name=description]'); if (!d) { d = document.createElement('meta'); d.name = 'description'; document.head.appendChild(d); } d.content = m.description; }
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
function embed(v) {
  const s = String(v || ''); let m;
  if ((m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{6,})/))) return 'https://www.youtube.com/embed/' + m[1] + '?rel=0';
  if ((m = s.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return 'https://player.vimeo.com/video/' + m[1];
  if ((m = s.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return 'https://drive.google.com/file/d/' + m[1] + '/preview';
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

/* ---------- ready-made sections ---------- */
const P = (b, k) => `block:${b.id}:${k}`;
const title = (b, k = 'title', tag = 'h2', cls = 'blk-title') => (b.props[k] || EDIT ? `<${tag} class="${cls}"${ea(P(b, k))}>${esc(b.props[k])}</${tag}>` : '');

const BLOCKS = {
  hero: {
    label: 'Big heading', group: 'Text', sdef: { desktop: { pt: 140, pb: 110, align: 'center' }, mobile: { pt: 80, pb: 60 } },
    defaults: { headline: 'Your big headline', subline: 'A short line under the headline', show_meta: false },
    fields: [['headline', 'textarea', 'Headline'], ['subline', 'textarea', 'Line under the headline'], ['show_meta', 'bool', 'Show "available for work" and your city']],
    render: (b, { site }) => `<div class="bw">
      <h1 class="h1"${ea(P(b, 'headline'))}>${br(b.props.headline)}</h1>
      ${b.props.subline || EDIT ? `<p class="sub"${ea(P(b, 'subline'))}>${br(b.props.subline)}</p>` : ''}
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
      <div class="body"${ea(P(b, 'body'))}>${EDIT ? br(b.props.body) : paras(b.props.body).map((x) => `<p>${md(x).replace(/\n/g, '<br>')}</p>`).join('')}</div>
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
    render: (b) => `<div class="bw cta-b">${title(b, 'heading')}${b.props.text || EDIT ? `<p class="sub"${ea(P(b, 'text'))}>${br(b.props.text)}</p>` : ''}
      ${b.props.button_text ? `<a class="btn" href="${esc(url(b.props.link || 'contact.html'))}"><span${ea(P(b, 'button_text'))}>${esc(b.props.button_text)}</span></a>` : ''}</div>`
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
    defaults: { layout: 'stack', fp_fx: 'wipe', fp_bg: 'auto', fp_size: 'normal', stk_counter: true, columns: '2', card_ratio: '16/9', card_style: 'card', show_filters: true, show_tags: true, stack_button: 'View project' },
    fields: [['layout', 'select', 'Layout', [['stack', 'Showcase — one screen, scroll brings the next project'], ['grid', 'Grid']]],
      ['fp_fx', 'select', 'How the next project comes in', [['wipe', 'Wipe up (like a curtain)'], ['slide', 'Slide up'], ['fade', 'Fade'], ['zoom', 'Fade + zoom']]],
      ['fp_bg', 'select', 'Background', [['auto', 'Auto — blurred for tall images, sharp for wide'], ['blur', 'Always blurred'], ['sharp', 'Always sharp (darkened)'], ['color', 'Plain colour (project colour)']]],
      ['fp_size', 'select', 'Image size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]],
      ['stk_counter', 'bool', 'Show the 01 / 09 counter'],
      ['stack_button', 'text', 'Link text (empty = hide)'], ['columns', 'select', 'Per row (grid layout)', ['1', '2', '3']], ['card_ratio', 'select', 'Image shape', ['16/9', '4/3', '1/1', '4/5', '3/4']], ['card_style', 'select', 'Card style', ['card', 'plain']], ['show_filters', 'bool', 'Show category filter buttons'], ['show_tags', 'bool', 'Show tags under project names']],
    render: (b, { site, projects }) => {
      const w = b.props, cats = orderedCats(site, projects);
      const card = (p) => `<a class="card" href="${projectUrl(p)}" data-cat="${esc(p.category)}">${media(p.cover, p.color, p.title)}<h3>${esc(p.title)}</h3>${w.show_tags && (p.tags || []).length ? `<div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</a>`;
      const filters = w.show_filters && cats.length > 1 ? `<div class="filters"><button class="on" data-f="*">${esc(L(site, 'all'))}</button>${cats.map((c) => `<button data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
      if (w.layout !== 'grid') {
        useFont('Instrument Serif');
        const se = (k) => ` data-e="block:${esc(b.id)}:${k}" data-noedit`, n = projects.length, pad = (x) => String(x).padStart(2, '0');
        const scene = (p, i) => `<article class="fp-sc" data-cat="${esc(p.category)}" style="z-index:${i + 1}${i ? ';clip-path:inset(100% 0 0 0);visibility:hidden' : ''}">
          ${p.cover && w.fp_bg !== 'color' ? `<img class="fp-bg${w.fp_bg === 'blur' ? ' soft' : ''}" src="${esc(u(p.cover))}" alt=""${i > 1 ? ' loading="lazy"' : ''}>` : `<div class="fp-bg" style="background:${esc(p.color || '#1F2326')};filter:none"></div>`}
          <div class="fp-in"${se('stk_box')}><h3 class="fp-t"><a href="${projectUrl(p)}"><span class="hl-a"${se('stk_title')}>${esc(p.title)}</span>${p.tagline ? `<span class="hl-b"${se('stk_sub')}>${esc(p.tagline)}</span>` : ''}</a></h3>
          <a class="fp-c" href="${projectUrl(p)}" style="--bgc:${esc(p.color || '#1F2326')}">${p.cover ? `<img src="${esc(u(p.cover))}" alt="${esc(p.title)}"${i > 1 ? ' loading="lazy"' : ''}>` : '<span class="fp-ph"></span>'}</a></div>
          <div class="fp-m"${se('stk_meta')}><span>${esc(p.category || '')}</span>${w.stack_button ? `<a href="${projectUrl(p)}"${se('stk_btn')}>${esc(w.stack_button)} →</a>` : '<span></span>'}${w.stk_counter !== false ? `<span class="fp-n"${se('stk_count')}>${pad(i + 1)} / ${pad(n)}</span>` : '<span></span>'}</div></article>`;
        return `${filters ? `<div class="bw">${filters}</div>` : ''}<section class="fp" data-fx="${esc(w.fp_fx || 'wipe')}" data-bg="${esc(w.fp_bg || 'auto')}" data-size="${esc(w.fp_size || 'normal')}" style="--n:${n}"><div class="fp-st">${projects.map(scene).join('')}</div></section>`;
      }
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
    label: 'Images row', group: 'Images', sdef: { desktop: { pt: 40, pb: 40 }, mobile: { pt: 24, pb: 24 } },
    defaults: { images: [], cols: '2', ratio: 'auto', caption: '' },
    fields: [['images', 'images', 'Images'], ['cols', 'select', 'Per row', ['1', '2', '3', '4']], ['ratio', 'select', 'Image shape', ['auto', '16/9', '4/3', '1/1', '4/5', '3/4']], ['caption', 'text', 'Caption (optional)']],
    render: (b) => `<div class="bw"><div class="p-row c${esc(b.props.cols)}" ${b.props.ratio !== 'auto' ? `style="--r:${esc(b.props.ratio)}" data-r` : ''}>${(b.props.images || []).map((g, i) => `<img src="${esc(u(g))}" alt="" loading="lazy"${ia(P(b, 'images.' + i))}>`).join('') || (EDIT ? `<div class="ph" style="aspect-ratio:16/9;border-radius:10px"${ia(P(b, 'images.0'))}>Double-click to add an image</div>` : '')}</div>
      ${b.props.caption || EDIT ? `<p class="caption"${ea(P(b, 'caption'))}>${esc(b.props.caption)}</p>` : ''}</div>`
  },
  about_hero: {
    label: 'About header with photo', group: 'About', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { headline: 'Graphic designer based in Cairo', portrait: '', stripe: true },
    fields: [['headline', 'textarea', 'Headline'], ['portrait', 'image', 'Your photo'], ['stripe', 'bool', 'Show the striped shape']],
    render: (b) => `<div class="ab-hero">${b.props.stripe ? '<div class="stripe"></div>' : ''}<div class="por">${media(b.props.portrait, 'var(--line)', 'Your portrait', P(b, 'portrait'))}</div><h1${ea(P(b, 'headline'))}>${br(b.props.headline)}</h1></div>`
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
    render: (b, { site }) => `<div class="bw c-hero"><h1${ea(P(b, 'headline'))}>${br(b.props.headline)}</h1>${b.props.show_email ? `<a href="mailto:${esc(site.email)}"${ea('site:email')}>${esc(site.email)}</a>` : ''}</div>`
  },
  contact_boxes: {
    label: 'Contact boxes', group: 'Contact', sdef: { desktop: { pt: 0, pb: 140 }, mobile: { pt: 0, pb: 90 } },
    defaults: { location_text: '' },
    fields: [['location_text', 'textarea', 'Location text (empty = your city)']],
    render: (b, { site }) => {
      const socials = (site.socials || []).map((s) => `<a href="${esc(url(s.url))}" ${ext}>${esc(s.label)}</a>`).join('<br>');
      return `<div class="bw"><div class="boxes">
        <div class="box"><h3${ea('site:labels.contact_info')}>${esc(L(site, 'contact_info'))}</h3><p><span${ea('site:phone')}>${esc(site.phone)}</span><br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></div>
        <div class="box"><h3${ea('site:labels.location')}>${esc(L(site, 'location'))}</h3><p${ea(P(b, 'location_text'))}>${esc(b.props.location_text || site.location)}</p></div>
        <div class="box"><h3${ea('site:labels.social')}>${esc(L(site, 'social'))}</h3><p>${socials}</p></div></div></div>`;
    }
  },
  /* project page sections (only on project pages) */
  p_head: {
    label: 'Project header', group: 'Project', project: true, sdef: { desktop: { pt: 120, pb: 64 }, mobile: { pt: 70, pb: 40 } }, defaults: {}, fields: [],
    render: (b, { site, project: p }) => { const pp = (k) => `project:${p.slug}:${k}`; return `<div class="bw p-head">
      <a class="back" href="work.html"${ea('site:labels.all_work')}>${esc(L(site, 'all_work'))}</a>
      <h1${ea(pp('title'))}>${esc(p.title)}</h1>
      ${p.summary || EDIT ? `<p class="sub"${ea(pp('summary'))}>${br(p.summary)}</p>` : ''}
      <div class="p-info">
        ${p.client ? `<div><small${ea('site:labels.client')}>${esc(L(site, 'client'))}</small><span${ea(pp('client'))}>${esc(p.client)}</span></div>` : ''}
        ${p.category ? `<div><small${ea('site:labels.category')}>${esc(L(site, 'category'))}</small>${esc(p.category)}</div>` : ''}
        ${(p.tags || []).length ? `<div><small${ea('site:labels.services')}>${esc(L(site, 'services'))}</small>${p.tags.map(esc).join(', ')}</div>` : ''}
        ${p.year ? `<div><small${ea('site:labels.year')}>${esc(L(site, 'year'))}</small><span${ea(pp('year'))}>${esc(p.year)}</span></div>` : ''}
      </div></div>`; }
  },
  p_cover: {
    label: 'Project cover', group: 'Project', project: true, sdef: { desktop: { pt: 0, pb: 0 }, mobile: { pt: 0, pb: 0 } }, defaults: {}, fields: [],
    render: (b, { project: p }) => { const e = embed(p.video); return `<div class="bw p-cover">${e ? `<div class="video" style="aspect-ratio:16/9"><iframe src="${esc(e)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(p.title)}"></iframe></div>` : media(p.cover, p.color, p.title, `project:${p.slug}:cover`)}</div>`; }
  },
  p_text: {
    label: 'Challenge · idea · result', group: 'Project', project: true, sdef: { desktop: { pt: 100, pb: 100 }, mobile: { pt: 60, pb: 60 } }, defaults: {}, fields: [],
    render: (b, { site, project: p }) => {
      const blk = (lk, k) => p[k] || EDIT ? `<div><h3${ea('site:labels.' + lk)}>${esc(L(site, lk))}</h3><p${ea(`project:${p.slug}:${k}`)}>${esc(p[k])}</p></div>` : '';
      return `<div class="bw"><div class="p-text">${blk('challenge', 'challenge')}${blk('idea', 'idea')}${blk('result', 'result')}</div></div>`;
    }
  },
  p_gallery: {
    label: 'Project images', group: 'Project', project: true, sdef: { desktop: { pt: 0, pb: 120 }, mobile: { pt: 0, pb: 70 } }, defaults: {}, fields: [],
    render: (b, { site, project: p }) => {
      const rows = rowsOf(p, site);
      if (!rows.length) return EDIT ? '<div class="bw"><p class="muted">Add images to this project in Projects.</p></div>' : '';
      return `<div class="bw p-gal">${rows.map((r) => `<div class="p-row c${esc(r.cols)}" ${r.ratio && r.ratio !== 'auto' ? `style="--r:${esc(r.ratio)}" data-r` : ''}>${(r.images || []).map((g) => `<img src="${esc(u(g))}" alt="${esc(p.title)}" loading="lazy">`).join('')}</div>`).join('')}</div>`;
    }
  },
  p_next: {
    label: 'Next project', group: 'Project', project: true, sdef: { desktop: { pt: 0, pb: 0 }, mobile: { pt: 0, pb: 0 } }, defaults: {}, fields: [],
    render: (b, { site, projects, project: p }) => {
      const i = projects.indexOf(p), next = projects[(i + 1) % projects.length];
      return next && next !== p ? `<a class="p-next" href="${projectUrl(next)}"><small${ea('site:labels.next_project')}>${esc(L(site, 'next_project'))}</small><b>${esc(next.title)} →</b></a>` : '';
    }
  },
  divider: { label: 'Line', group: 'Layout', sdef: { desktop: { pt: 20, pb: 20 }, mobile: { pt: 12, pb: 12 } }, defaults: {}, fields: [], render: () => '<div class="bw"><hr class="hr"></div>' },
  spacer: { label: 'Empty space', group: 'Layout', sdef: { desktop: { pt: 60, pb: 0 }, mobile: { pt: 30, pb: 0 } }, defaults: {}, fields: [], render: () => (EDIT ? '<div class="spacer-hint">empty space</div>' : '') }
};

/* ---------- widgets (inside custom sections) ---------- */
const ICONS = { check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>', dot: '<circle cx="12" cy="12" r="4" fill="currentColor"/>', play: '<path d="M8 5.5v13l10.5-6.5z"/>', pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>', mail: '<rect x="3" y="5.5" width="18" height="13" rx="1.5"/><path d="M3.5 7l8.5 6 8.5-6"/>', phone: '<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 005.5 5.5l1.5-2 4 1.5v3a2 2 0 01-2 2A16 16 0 014.5 5.5a2 2 0 012-2z"/>', pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0113 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', spark: '<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>', camera: '<rect x="3" y="7" width="18" height="12.5" rx="2"/><circle cx="12" cy="13" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.5 3.5 5.3 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.3-3.5-8.5s1-6 3.5-8.5z"/>', heart: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z"/>', bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>', eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>' };
const icon = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.check}</svg>`;

function formHTML(w) {
  const F = w.fields && w.fields.length ? w.fields : [{ name: 'name', label: 'Name', kind: 'text', req: true }, { name: 'email', label: 'Email', kind: 'email', req: true }, { name: 'message', label: 'Message', kind: 'textarea', req: true }];
  return `<form class="wform" data-form novalidate>${F.map((f, i) => {
    const n = esc(String(f.name || f.label || 'field' + i).replace(/[^\w-]/g, '_')), rq = f.req ? ' required' : '', lb = `${esc(f.label || f.name)}${f.req ? ' *' : ''}`;
    const inp = f.kind === 'textarea' ? `<textarea name="${n}"${rq}></textarea>` : f.kind === 'select' ? `<select name="${n}"${rq}><option value="">—</option>${String(f.options || '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => `<option>${esc(o)}</option>`).join('')}</select>` : `<input type="${['email', 'tel', 'text', 'url', 'number', 'date'].includes(f.kind) ? f.kind : 'text'}" name="${n}"${rq}>`;
    return `<label>${lb}${inp}</label>`;
  }).join('')}<input class="hp" type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true"><button class="wbtn solid" type="submit">${esc(w.button || 'Send message')}</button><p class="msg" role="status" data-ok="${esc(w.success || 'Thanks — I’ll get back to you soon.')}"></p></form>`;
}

function widget(w, ctx) {
  const id = esc(w.id); const E = (f) => ` data-edit="w:${id}:${f}"`; let h = '';
  switch (w.type) {
    case 'heading': { const tag = ['h1', 'h2', 'h3', 'h4', 'p'].includes(w.tag) ? w.tag : 'h2', inner = br(w.text); h = `<${tag} class="wh"${E('text')}>${w.link ? `<a href="${esc(url(w.link))}">${inner}</a>` : inner}</${tag}>`; break; }
    case 'text': h = `<div class="wt"${E('text')} data-rich>${mdBlocks(w.text)}</div>`; break;
    case 'image': { const img = w.src ? `<img src="${esc(u(w.src))}" alt="${esc(w.alt)}" loading="lazy"${ia(`w:${id}:src`)}>` : (EDIT ? `<div class="wph"${ia(`w:${id}:src`)}>Double-click to choose an image</div>` : ''); h = `<figure class="wimg">${w.link && w.src ? `<a href="${esc(url(w.link))}">${img}</a>` : img}${w.caption ? `<figcaption>${esc(w.caption)}</figcaption>` : ''}</figure>`; break; }
    case 'video': { const e = embed(w.url); h = e ? `<div class="wvid"><iframe src="${esc(e)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy" title="${esc(w.title || 'Video')}"></iframe></div>` : (w.url ? `<a class="wvid-link" href="${esc(url(w.url))}" ${ext}>▶ ${esc(w.title || 'Watch')}</a>` : (EDIT ? '<div class="wph">Paste a video link in the panel</div>' : '')); break; }
    case 'button': h = `<a class="wbtn ${['solid', 'outline', 'link'].includes(w.variant) ? w.variant : 'solid'}" href="${esc(url(w.link))}"${w.newTab ? ' ' + ext : ''}${E('label')}>${esc(w.label)}</a>`; break;
    case 'spacer': h = '<div class="wsp"></div>'; break;
    case 'divider': h = `<div class="wdiv"><hr style="${w.color ? `border-top-color:${esc(w.color)};` : ''}border-top-width:${+w.weight || 1}px;border-top-style:${['solid', 'dashed', 'dotted', 'double'].includes(w.lstyle) ? w.lstyle : 'solid'};width:${Math.min(100, +w.width || 100)}%;margin-inline:${w.align === 'center' ? 'auto' : w.align === 'right' ? 'auto 0' : '0'}"></div>`; break;
    case 'icons': h = `<ul class="wic${w.layout === 'inline' ? ' inline' : ''}"${w.icolor ? ` style="--ic:${esc(w.icolor)}"` : ''}>${(w.items || []).map((it) => `<li>${icon(it.icon)}<span>${it.link ? `<a href="${esc(url(it.link))}">${esc(it.text)}</a>` : esc(it.text)}</span></li>`).join('')}</ul>`; break;
    case 'counter': { const to = +w.to || 0, dc = (String(w.to || '').split('.')[1] || '').length; h = `<div class="wcount"><b data-to="${to}" data-dc="${dc}" data-pre="${esc(w.prefix)}" data-suf="${esc(w.suffix)}" data-dur="${+w.dur || 2}">${esc(w.prefix)}${(EDIT || reduce ? to : 0).toFixed(dc)}${esc(w.suffix)}</b>${w.label ? `<span>${esc(w.label)}</span>` : ''}</div>`; break; }
    case 'accordion': h = `<div class="wacc">${(w.items || []).map((it, i) => `<details${w.openFirst !== false && i === 0 ? ' open' : ''}><summary>${esc(it.q)}</summary><div class="ans">${mdBlocks(it.a)}</div></details>`).join('')}</div>`; break;
    case 'testimonial': h = `<figure class="wtst"><blockquote${E('quote')}>${br(w.quote)}</blockquote><figcaption>${w.photo ? `<img src="${esc(u(w.photo))}" alt="">` : ''}<div><b>${esc(w.name)}</b><small>${esc(w.role)}</small></div></figcaption></figure>`; break;
    case 'social': h = `<div class="wsoc${w.look === 'text' ? ' text' : ''}">${(w.items || []).map((x) => `<a href="${esc(url(x.url))}" ${ext}>${esc(x.label)} ↗</a>`).join('')}</div>`; break;
    case 'marquee': { const one = (w.items || []).filter(Boolean).map((t) => `<span>${esc(t)}</span><em>${esc(w.sep ?? '·')}</em>`).join(''); h = `<div class="wmq" style="--sp:${Math.max(5, +w.speed || 30)}s"><div>${one.repeat(4)}</div></div>`; break; }
    case 'map': h = w.q ? `<div class="wmap"><iframe src="https://www.google.com/maps?q=${encodeURIComponent(w.q)}&output=embed" loading="lazy" title="Map: ${esc(w.q)}" referrerpolicy="no-referrer-when-downgrade"></iframe></div>` : (EDIT ? '<div class="wph">Type an address in the panel</div>' : ''); break;
    case 'projects': {
      let list = (ctx.projects || []).filter((p) => !w.category || p.category === w.category).filter((p) => !w.featuredOnly || p.featured !== false).slice(0, +w.count || 6);
      h = `<div class="wproj">${list.map((p) => `<a href="${projectUrl(p)}"><div class="im" style="aspect-ratio:${esc(w.ratio || '16/10')}">${p.cover ? `<img src="${esc(u(p.cover))}" alt="" loading="lazy">` : `<div class="ph" style="--c:${esc(p.color)}"></div>`}</div><b>${esc(p.title)}</b><small>${esc(p.category)}</small></a>`).join('')}</div>`; break;
    }
    case 'form': h = formHTML(w); break;
    case 'html': h = `<div class="whtml">${String(w.code || '')}</div>`; break;
    case 'gallery': { const r = w.ratio && w.ratio !== 'auto' ? `aspect-ratio:${esc(w.ratio)}` : 'height:auto'; h = `<div class="wgal">${(w.images || []).filter((x) => x && x.src).map((x) => { const im = `<img src="${esc(u(x.src))}" alt="${esc(x.alt)}" loading="lazy" style="${r}">`; return x.link ? `<a href="${esc(url(x.link))}" ${ext}>${im}</a>` : `<span>${im}</span>`; }).join('') || (EDIT ? '<div class="wph">Add images in the panel</div>' : '')}</div>`; break; }
  }
  return `<div class="w w-${esc(w.type)}" data-w="${id}">${h}</div>`;
}
function customSection(b, ctx) {
  const Lt = b.layout || {}, W = (b.widgets || []).filter((w) => w && w.id);
  return `<div class="bw cin${Lt.width === 'full' ? ' full' : ''}"><div class="cgrid">${W.map((w) => widget(w, ctx)).join('')}</div>${!W.length && EDIT ? '<div class="cempty">Drag a widget here — or click a widget in the panel</div>' : ''}</div>`;
}

/* ---------- page structure ---------- */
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
  if (page === 'contact') return [B('contact_hero', { headline: site.contact?.headline || "Let's talk" }), B('contact_boxes', { location_text: site.contact?.location_text || '' })];
  if (page === 'project') return ['p_head', 'p_cover', 'p_text', 'p_gallery', 'p_next'].map((t) => B(t));
  return [];
}
const pageBlocks = (site, page, project) => project
  ? ((project.page && project.page.blocks) || defaultBlocks(site, 'project'))
  : ((site.pages && site.pages[page] && site.pages[page].blocks) || defaultBlocks(site, page));

/* ---------- styles → CSS ---------- */
const MQ = { t: '(max-width:1024px)', m: '(max-width:700px)' };
const HIDEQ = { d: '(min-width:1025px)', t: '(min-width:701px) and (max-width:1024px)', m: '(max-width:700px)' };
const WIDTH = { narrow: '820px', normal: '1344px', wide: '1640px', full: '100%' };
const cv = (v) => (/^[#\w(),.%\s/-]+$/.test(String(v)) ? String(v) : '');
const px = (v) => (v === '' || v == null || isNaN(+v) ? null : (+v) + 'px');
const stack = (f) => (FONTS[f] ? `'${f}', sans-serif` : '');
function selOf(k) {
  if (k === 'section.header') return '.nav';
  if (k === 'section.footer') return '.foot';
  if (k.startsWith('section.')) return `[data-block="${k.slice(8)}"][data-block]`;
  if (k.startsWith('w.')) return `[data-w="${k.slice(2)}"][data-w]`;
  if (k.startsWith('e.')) return `[data-e="${k.slice(2).replace(/"/g, '')}"][data-e]`;
  return '#none';
}
function decl(st, k) {
  const d = []; if (!st) return d;
  const sec = k.startsWith('section.');
  if (st.font && FONTS[st.font]) { useFont(st.font); d.push('font-family:' + stack(st.font)); }
  if (px(st.fs)) d.push('font-size:' + px(st.fs));
  if (st.weight) d.push('font-weight:' + (+st.weight || 400));
  if (st.lh) d.push('line-height:' + (+st.lh || 1));
  if (st.ls !== '' && st.ls != null && !isNaN(+st.ls)) d.push('letter-spacing:' + (+st.ls) + 'px');
  if (st.tt) d.push('text-transform:' + cv(st.tt));
  if (st.it) d.push('font-style:italic');
  if (st.deco) d.push('text-decoration:' + cv(st.deco));
  if (st.align) d.push(sec ? `--bal:${cv(st.align)};--ml:${st.align === 'left' ? 0 : 'auto'};--mr:${st.align === 'right' ? 0 : 'auto'}` : 'text-align:' + cv(st.align));
  if (st.color) d.push(sec ? '--btc:' + cv(st.color) : 'color:' + cv(st.color));
  if (st.head) d.push('--bhc:' + cv(st.head));
  if (st.cw) d.push('--bmw:' + (WIDTH[st.cw] || px(st.cw) || '1344px'));
  if (st.hsz && +st.hsz !== 100) d.push('--bsz:' + (+st.hsz / 100));
  if (st.w !== '' && st.w != null && !isNaN(+st.w)) d.push('width:' + (+st.w) + '%');
  if (px(st.maxw)) d.push('max-width:' + px(st.maxw));
  if (st.posy) d.push('top:0!important;bottom:0!important;display:grid!important;align-content:' + ({ top: 'start', middle: 'center', bottom: 'end' }[st.posy] || 'end') + '!important');
  if (st.posx) { const j = { left: 'start', center: 'center', right: 'end' }[st.posx] || 'start'; d.push(`justify-items:${j}!important;text-align:${cv(st.posx)}!important`); }
  if (st.ox !== '' && st.ox != null && !isNaN(+st.ox) || st.oy !== '' && st.oy != null && !isNaN(+st.oy)) d.push(`translate:${+st.ox || 0}px ${+st.oy || 0}px`);
  if (px(st.minh)) d.push('min-height:' + px(st.minh));
  ['mg', 'pd'].forEach((bx) => { const o = st[bx]; if (o && typeof o === 'object') ['t', 'r', 'b', 'l'].forEach((s, i) => { if (px(o[s])) d.push(`${bx === 'mg' ? 'margin' : 'padding'}-${['top', 'right', 'bottom', 'left'][i]}:${px(o[s])}`); }); });
  const bg = st.bg;
  if (bg && bg.type) {
    let v = '';
    if (bg.type === 'color' && bg.c) v = cv(bg.c);
    else if (bg.type === 'gradient' && bg.c && bg.c2) v = `linear-gradient(${+bg.a || 180}deg,${cv(bg.c)},${cv(bg.c2)})`;
    else if (bg.type === 'image' && bg.img) v = `url("${String(u(bg.img)).replace(/"/g, '')}") ${cv(bg.pos || 'center')}/${cv(bg.size || 'cover')} no-repeat`;
    if (v) d.push((sec ? '--bbg:' : 'background:') + (bg.ov && bg.type === 'image' ? `linear-gradient(${cv(bg.ov)},${cv(bg.ov)}),` : '') + v);
  }
  if (px(st.bw)) d.push(`border:${px(st.bw)} ${cv(st.bst || 'solid')} ${cv(st.bc || 'currentColor')}`);
  if (px(st.rad)) d.push('border-radius:' + px(st.rad) + ';overflow:hidden');
  if (st.sh && st.sh.c) d.push(`box-shadow:${+st.sh.x || 0}px ${+st.sh.y || 10}px ${+st.sh.b || 30}px ${cv(st.sh.c)}`);
  if (st.op !== '' && st.op != null && !isNaN(+st.op)) d.push('opacity:' + Math.max(0, Math.min(1, +st.op)));
  if (st.gap != null && st.gap !== '' && !isNaN(+st.gap)) d.push('--gap:' + (+st.gap) + 'px');
  if (st.css) d.push(String(st.css).replace(/[<>{}]/g, ''));
  return d;
}
const TYPO = /^(font-family|font-size|font-weight|line-height|letter-spacing|text-transform|font-style|text-decoration|color|text-align):/;
function rules(k, st) {
  const out = [], sel = selOf(k), d = decl(st, k);
  if (k.startsWith('w.')) {
    const ty = d.filter((v) => TYPO.test(v)), bx = d.filter((v) => !TYPO.test(v));
    if (st.align === 'center') out.push(`${sel} :is(.wt,.wform,.wsoc,.wic){margin-inline:auto;justify-content:center}`);
    if (st.align === 'right') out.push(`${sel} :is(.wt,.wform,.wsoc,.wic){margin-left:auto;justify-content:flex-end}`);
    if (ty.length) out.push(`${sel},${sel} :is(.wh,.wt,.wbtn,.wvid-link,figcaption,.wic li,.wcount b,.wacc summary,.wtst blockquote,.wsoc a,.wmq>div,.wproj b,.wform label){${ty.join(';')}}`);
    if (bx.length) out.push(`${sel}{${bx.join(';')}}`);
  } else if (d.length) out.push(`${sel}{${d.join(';')}}`);
  return out;
}
/* old per-device section styles (pt, pb, bg…) still work */
function legacyCSS(b) {
  const def = BLOCKS[b.type] || {}; let css = '';
  [['desktop', ''], ['tablet', `@media ${MQ.t}`], ['mobile', `@media ${MQ.m}`]].forEach(([d, mq]) => {
    const s = { ...((def.sdef || {})[d] || {}), ...(((b.style || {})[d]) || {}) }, v = [];
    if (s.pt !== undefined && s.pt !== '') v.push(`--pt:${+s.pt}px`);
    if (s.pb !== undefined && s.pb !== '') v.push(`--pb:${+s.pb}px`);
    if (s.bg) v.push(`--bbg:${cv(s.bg)}`); if (s.color) v.push(`--btc:${cv(s.color)}`); if (s.head) v.push(`--bhc:${cv(s.head)}`);
    if (s.size) v.push(`--bsz:${(+s.size) / 100}`);
    if (s.align) v.push(`--bal:${s.align}`, `--ml:${s.align === 'left' ? 0 : 'auto'}`, `--mr:${s.align === 'right' ? 0 : 'auto'}`);
    if (s.width) v.push(`--bmw:${WIDTH[s.width] || s.width}`);
    if (s.radius) v.push(`--brd:${+s.radius}px`);
    if (s.hide) v.push(EDIT ? 'opacity:.3' : 'display:none');
    if (v.length) { const r = `[data-block="${b.id}"]{${v.join(';')}}`; css += mq ? `${mq}{${r}}` : r; }
  });
  return css;
}
function buildCSS(site, blocks) {
  const ST = site.styles || {}, base = [], t = [], m = [], hid = [];
  blocks.forEach((b) => { if (b.type !== 'custom') base.push(legacyCSS(b)); else base.push(`[data-block="${b.id}"]{--pt:${EDIT ? 60 : 80}px;--pb:${EDIT ? 60 : 80}px}`, `@media ${MQ.m}{[data-block="${b.id}"]{--pt:50px;--pb:50px}}`); });
  for (const k in ST) {
    const st = ST[k]; if (!st) continue;
    base.push(...rules(k, st)); if (st.t) t.push(...rules(k, st.t)); if (st.m) m.push(...rules(k, st.m));
    if (st.hide) ['d', 't', 'm'].forEach((dv) => { if (st.hide[dv]) hid.push(`@media ${HIDEQ[dv]}{${selOf(k)}{${EDIT ? 'opacity:.3;outline:1px dashed #FF4A2E' : 'display:none!important'}}}`); });
  }
  const cl = (v) => Math.max(1, Math.min(6, +v || 1));
  blocks.forEach((b) => {
    if (b.type !== 'custom') return;
    const Lt = b.layout || {}, g = `[data-block="${b.id}"] .cgrid`, c = Lt.cols || {};
    base.push(`${g}{--c:${cl(c.d || 1)};${Lt.valign ? `--va:${cv(Lt.valign)};` : ''}${Lt.gap != null && Lt.gap !== '' ? `--gap:${+Lt.gap}px;` : ''}}`);
    if (Lt.maxw) base.push(`[data-block="${b.id}"] .cin{--bmw:${+Lt.maxw}px}`);
    if (c.t) t.push(`${g}{--c:${cl(c.t)}}`); m.push(`${g}{--c:${cl(c.m || 1)}}`);
    (b.widgets || []).forEach((w) => {
      if (!w) return; const s = `[data-w="${w.id}"]`, sp = w.span || {}, rs = w.rspan || {};
      if (sp.d) base.push(`${s}{grid-column:span ${cl(sp.d)}}`); if (sp.t) t.push(`${s}{grid-column:span ${cl(sp.t)}}`); m.push(`${s}{grid-column:span ${cl(sp.m || 1)}}`);
      if (rs.d) base.push(`${s}{grid-row:span ${cl(rs.d)}}`); if (rs.t) t.push(`${s}{grid-row:span ${cl(rs.t)}}`); if (rs.m) m.push(`${s}{grid-row:span ${cl(rs.m)}}`); else if (rs.d || rs.t) m.push(`${s}{grid-row:auto}`);
      const hh = w.h || {};
      if (w.type === 'map') { base.push(`${s} iframe{height:${+hh.d || 360}px}`); if (hh.t) t.push(`${s} iframe{height:${+hh.t}px}`); if (hh.m) m.push(`${s} iframe{height:${+hh.m}px}`); }
      if (w.type === 'spacer') { base.push(`${s} .wsp{height:${+hh.d || 40}px}`); if (hh.t) t.push(`${s} .wsp{height:${+hh.t}px}`); if (hh.m) m.push(`${s} .wsp{height:${+hh.m}px}`); }
      if (w.type === 'projects' || w.type === 'gallery') {
        const c2 = w.cols || {}, el = w.type === 'projects' ? '.wproj' : '.wgal';
        base.push(`${s} ${el}{grid-template-columns:repeat(${cl(c2.d || 3)},minmax(0,1fr));${w.type === 'gallery' ? `gap:${+w.gap >= 0 ? +w.gap : 12}px` : ''}}`);
        t.push(`${s} ${el}{grid-template-columns:repeat(${cl(c2.t || 2)},minmax(0,1fr))}`); m.push(`${s} ${el}{grid-template-columns:repeat(${cl(c2.m || 1)},minmax(0,1fr))}`);
      }
    });
  });
  return base.join('\n') + (t.length ? `\n@media ${MQ.t}{${t.join('\n')}}` : '') + (m.length ? `\n@media ${MQ.m}{${m.join('\n')}}` : '') + '\n' + hid.join('\n');
}

/* ---------- header, footer ---------- */
function nav(site, page) {
  const h = { ...HEADER, ...(site.header || {}) };
  const l = (href, key) => `<a href="${href}" class="${page === key ? 'on' : ''}"${ea('site:header.nav_' + key)}>${esc(h['nav_' + key])}</a>`;
  const text = h.logo_text || site.name;
  const brand = h.logo
    ? `<img src="${esc(u(h.logo))}" alt="${esc(text)}" style="height:${esc(h.logo_height)}px;width:auto"${ia('site:header.logo')}>`
    : `${h.show_icon ? '<i></i>' : ''}<span${ea(h.logo_text ? 'site:header.logo_text' : 'site:name')}>${esc(text)}</span>`;
  return `<header class="nav" data-zone="header"><div class="nav-in">
    <a class="logo" href="index.html">${brand}</a>
    <nav class="links">${l('index.html', 'home')}${l('work.html', 'work')}${l('about.html', 'about')}${l('contact.html', 'contact')}${h.show_button ? `<a class="nav-btn" href="contact.html"${ea('site:header.button_text')}>${esc(h.button_text)}</a>` : ''}</nav>
  </div></header>`;
}
function footer(site) {
  const H = { ...HEADER, ...(site.header || {}) }, f = site.footer || {};
  const words = (f.marquee || []).map((w) => `<span>${esc(w)}</span><em>↑</em>`).join('');
  const socials = (site.socials || []).map((s) => `<a href="${esc(url(s.url))}" ${ext}>${esc(s.label)}</a>`).join('');
  return `<footer class="foot" data-zone="footer">
    ${f.cta || EDIT ? `<div class="cta"><h2${ea('site:footer.cta')}>${esc(f.cta)}</h2><a class="btn" href="contact.html"><span${ea('site:labels.get_in_touch')}>${esc(L(site, 'get_in_touch'))}</span></a></div>` : ''}
    ${words ? `<div class="marq"><div class="track">${words}${words}${words}${words}</div></div>` : ''}
    <div class="tiles"><a href="work.html">${esc(H.nav_work)}</a><a href="about.html">${esc(H.nav_about)}</a><a href="contact.html">${esc(H.nav_contact)}</a></div>
    <div class="bottom"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><div>${socials}</div><span>${esc(site.location)}</span></div>
  </footer>`;
}

/* ---------- render ---------- */
let SITE = {}, PROJECTS = [], CUR = null, EDITING = null, HOLD = false;
const PAGE = document.body.dataset.page;

function renderSections(site, projects, page, project) {
  const blocks = pageBlocks(site, page, project).map((b) => ({ ...b, props: { ...((BLOCKS[b.type] || {}).defaults || {}), ...(b.props || {}) } }));
  const ctx = { site, projects, project };
  const html = blocks.map((b) => {
    const custom = b.type === 'custom', def = BLOCKS[b.type];
    if ((!def && !custom) || (b.hidden && !EDIT)) return '';
    const anchor = custom && b.anchor ? ` id="${esc(String(b.anchor).replace(/[^\w-]/g, ''))}"` : '';
    return `<section${anchor} class="blk blk-${esc(b.type)}${b.hidden ? ' is-hidden' : ''}" data-block="${esc(b.id)}">${custom ? customSection(b, ctx) : def.render(b, ctx)}</section>`;
  }).join('');
  return { html, blocks };
}

async function render() {
  if (EDITING) { HOLD = true; return; }
  const [site, projects] = await Promise.all([load('content/site.json'), load('content/projects.json')]);
  SITE = site; PROJECTS = projects;
  applyTheme(site);
  const m = site.meta || {};
  let project = null;
  if (PAGE === 'project') {
    const slug = new URLSearchParams(location.search).get('p');
    project = projects.find((p) => p.slug === slug) || projects[0] || null;
  }
  CUR = project;
  document.title = project ? `${project.title} — ${site.name}` : (m.title || `${site.name} — ${site.role}`);
  $('#nav').innerHTML = nav(site, PAGE === 'project' ? 'work' : PAGE);
  let blocks = [];
  if (PAGE === 'project' && !project) $('#app').innerHTML = '<section class="blk" style="--pt:140px;--pb:140px"><div class="bw"><h1 class="h1">Project not found</h1></div></section>';
  else { const r = renderSections(site, projects, PAGE, project); $('#app').innerHTML = r.html; blocks = r.blocks; }
  $('#foot').innerHTML = footer(site);
  let st = document.getElementById('dyn'); if (!st) { st = document.createElement('style'); st.id = 'dyn'; document.head.appendChild(st); }
  st.textContent = buildCSS(site, blocks);
  wire(site);
  if (EDIT && window.__ed) window.__ed.after();
}

/* counters, forms, animations, reveal */
const cio = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const b = e.target, to = +b.dataset.to, dc = +b.dataset.dc, dur = (+b.dataset.dur || 2) * 1000, t0 = performance.now();
  const f = (t) => { const k = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - k, 3)); b.textContent = b.dataset.pre + v.toFixed(dc) + b.dataset.suf; if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}), { threshold: 0.4 });
const aio = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); aio.unobserve(e.target); } }), { threshold: 0.12 });
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.06 });

let stkOn = false;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
function stackFx() {
  document.querySelectorAll('.fp').forEach((sec) => {
    const all = [...sec.querySelectorAll('.fp-sc')], on = all.filter((x) => !x.classList.contains('off')), fx = sec.dataset.fx, vh = innerHeight;
    sec.style.setProperty('--n', Math.max(1, on.length));
    const t = -sec.getBoundingClientRect().top / vh;
    on.forEach((sc, i) => {
      const n = sc.querySelector('.fp-n'); if (n) n.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(on.length).padStart(2, '0');
      sc.style.zIndex = i + 1;
      const inn = sc.querySelector('.fp-in');
      if (!i) { sc.style.clipPath = 'none'; sc.style.visibility = 'visible'; sc.style.opacity = 1; sc.style.transform = 'none'; inn.style.transform = 'none'; return; }
      const p = clamp01(t - (i - 1)), q = 1 - p;
      sc.style.visibility = p > 0 ? 'visible' : 'hidden';
      sc.style.clipPath = fx === 'wipe' ? `inset(${(q * 100).toFixed(2)}% 0 0 0)` : 'none';
      sc.style.transform = fx === 'slide' ? `translateY(${(q * 100).toFixed(2)}%)` : fx === 'zoom' ? `scale(${(1 + q * 0.08).toFixed(4)})` : 'none';
      sc.style.opacity = fx === 'fade' || fx === 'zoom' ? p.toFixed(3) : 1;
      inn.style.transform = fx === 'wipe' || fx === 'fade' ? `translateY(${(q * 7).toFixed(2)}vh)` : 'none';
    });
  });
}
function fpSoft() { document.querySelectorAll('.fp[data-bg=auto] img.fp-bg').forEach((im) => { const go = () => im.classList.toggle('soft', im.naturalHeight > im.naturalWidth * 0.95); if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true }); }); }
function wire(site) {
  if (document.querySelector('.fp')) { fpSoft(); stackFx(); if (!stkOn) { stkOn = true; let q = 0; const f = () => { if (!q) q = requestAnimationFrame(() => { q = 0; stackFx(); }); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); } }
  document.querySelectorAll('.filters button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.card').forEach((c) => { c.style.display = b.dataset.f === '*' || c.dataset.cat === b.dataset.f ? '' : 'none'; });
      document.querySelectorAll('.fp-sc').forEach((c) => c.classList.toggle('off', !(b.dataset.f === '*' || c.dataset.cat === b.dataset.f)));
      const fp = document.querySelector('.fp'); if (fp) { stackFx(); const y = fp.getBoundingClientRect().top + scrollY; if (scrollY > y) scrollTo({ top: y - 90 }); stackFx(); }
  }));
  if (!EDIT && !reduce) document.querySelectorAll('.wcount b[data-to]').forEach((b) => cio.observe(b));
  const ST = site.styles || {};
  for (const k in ST) {
    const a = ST[k] && ST[k].anim; if (!a || reduce) continue;
    document.querySelectorAll(selOf(k)).forEach((el) => { el.dataset.anim = a; if (EDIT) setTimeout(() => el.classList.add('in'), 60); else aio.observe(el); });
  }
  if (EDIT || reduce) return;
  document.querySelectorAll('#app .blk > .bw > *:not([data-anim]), #app .ab-hero h1, #app .tile, #app .card, .foot .cta').forEach((el) => { if (el.closest('[data-anim]')) return; el.classList.add('rv'); io.observe(el); });
}

document.addEventListener('submit', async (e) => {
  const f = e.target.closest && e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault(); if (EDIT) return;
  const msg = f.querySelector('.msg'), btn = f.querySelector('button[type=submit]'); msg.className = 'msg'; msg.textContent = '';
  if (!f.reportValidity()) return;
  const fd = new FormData(f); if (fd.get('botcheck')) { msg.className = 'msg ok'; msg.textContent = msg.dataset.ok; f.reset(); return; }
  fd.delete('botcheck');
  const data = Object.fromEntries(fd.entries()), cfg = SITE.form || {}, to = cfg.email || SITE.email || '', subject = cfg.subject || 'New message from your website';
  btn.disabled = true;
  try {
    let ok = false;
    if (cfg.key) { const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ access_key: cfg.key, subject, from_name: SITE.name || 'Website', ...data }) }); const j = await r.json().catch(() => ({})); ok = r.ok && j.success !== false; }
    else if (to) { const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ _subject: subject, _template: 'table', ...data }) }); const j = await r.json().catch(() => ({})); ok = r.ok && String(j.success) !== 'false'; }
    if (!ok) throw 0;
    msg.className = 'msg ok'; msg.textContent = msg.dataset.ok; f.reset();
  } catch (x) { msg.className = 'msg err'; msg.textContent = 'Couldn’t send right now — please email ' + to; }
  btn.disabled = false;
});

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

/* =====================================================================
   canvas editor — only inside /admin's preview
   ===================================================================== */
function editor() {
  document.documentElement.classList.add('editing');
  const host = window.parent.__pf;
  const mk = (c, h) => { const e = document.createElement('div'); e.className = c; if (h) e.innerHTML = h; document.body.appendChild(e); return e; };
  const hov = mk('ed-box', '<span class="ed-tag"></span>'), selB = mk('ed-box sel', '<span class="ed-tag"></span>'), secB = mk('ed-box sec', '<span class="ed-tag"></span>');
  const bar = mk('ed-bar'), addB = document.createElement('button'); addB.className = 'ed-add'; addB.title = 'Add a new section here'; addB.textContent = '+'; document.body.appendChild(addB);
  const drop = mk('ed-drop', '<span></span>');
  let SEL = null, hoverSec = null;
  const PICK = '[data-w],[data-e],[data-block],[data-zone]';
  const kindOf = (el) => el.dataset.w ? { kind: 'w', key: el.dataset.w } : el.dataset.e ? { kind: 'el', key: el.dataset.e } : el.dataset.block ? { kind: 'sec', key: el.dataset.block } : { kind: 'zone', key: el.dataset.zone };
  const nameOf = (s) => host.name(s);
  const find = (s) => s && document.querySelector(s.kind === 'w' ? `[data-w="${CSS.escape(s.key)}"]` : s.kind === 'el' ? `[data-e="${CSS.escape(s.key)}"]` : s.kind === 'sec' ? `[data-block="${CSS.escape(s.key)}"]` : `[data-zone="${CSS.escape(s.key)}"]`);
  function place(box, el, label) {
    if (!el) { box.style.display = 'none'; return; }
    const r = el.getBoundingClientRect(); if (!r.width && !r.height) { box.style.display = 'none'; return; }
    Object.assign(box.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    box.firstChild.textContent = label; box.firstChild.style.bottom = r.top < 22 ? 'auto' : '100%'; box.firstChild.style.top = r.top < 22 ? '0' : 'auto';
  }
  function secBar() {
    if (!hoverSec || !document.contains(hoverSec)) { hoverSec = null; bar.style.display = addB.style.display = 'none'; return; }
    const r = hoverSec.getBoundingClientRect(), id = hoverSec.dataset.block, custom = hoverSec.classList.contains('blk-custom');
    bar.innerHTML = `<b>${esc(nameOf({ kind: 'sec', key: id }))}</b><button data-a="up" title="Move up">↑</button><button data-a="down" title="Move down">↓</button><button data-a="dup" title="Duplicate">⧉</button><button data-a="hide" title="Hide / show">◐</button><button data-a="del" title="Delete">✕</button><button data-a="edit" title="Edit section">✎</button>`;
    Object.assign(bar.style, { display: 'block', left: (r.left + r.width / 2) + 'px', top: Math.max(0, r.top) + 'px' });
    Object.assign(addB.style, { display: 'block', left: (r.left + r.width / 2) + 'px', top: Math.min(innerHeight - 20, r.bottom) + 'px' });
    void custom;
  }
  function refresh() { place(selB, find(SEL), SEL ? nameOf(SEL) : ''); secBar(); place(secB, hoverSec, ''); }
  addEventListener('scroll', () => { hov.style.display = 'none'; refresh(); }, { passive: true });
  addEventListener('resize', refresh);
  document.addEventListener('mousemove', (e) => {
    if (e.target.closest('.ed-bar,.ed-add')) return;
    const el = e.target.closest(PICK);
    if (el && el !== EDITING) place(hov, el, nameOf(kindOf(el))); else hov.style.display = 'none';
    const s = e.target.closest('[data-block]'); if (s !== hoverSec) { hoverSec = s; refresh(); }
  });
  document.addEventListener('mouseleave', () => { hov.style.display = 'none'; });
  bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !hoverSec) return; e.stopPropagation(); const id = hoverSec.dataset.block; if (b.dataset.a === 'edit') host.select({ kind: 'sec', key: id }); else host.action(b.dataset.a, id); });
  addB.addEventListener('click', (e) => { e.stopPropagation(); if (hoverSec) host.action('add', hoverSec.dataset.block); });
  /* click = select; links never navigate here */
  document.addEventListener('click', (e) => {
    if (e.target.closest('.ed-bar,.ed-add')) return;
    if (EDITING && EDITING.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    const a = e.target.closest('a[href]');
    if (a && (e.ctrlKey || e.metaKey) && host.goto && host.goto(a.getAttribute('href'))) return;
    const el = e.target.closest(PICK); if (!el) return;
    SEL = kindOf(el); refresh(); host.select(SEL, PAGE === 'project' && CUR ? CUR.slug : null);
  }, true);
  /* double-click: type on the page, or pick an image */
  const html2md = (n) => { let o = ''; n.childNodes.forEach((c) => { if (c.nodeType === 3) { o += c.nodeValue; return; } if (c.nodeType !== 1) return; const t = c.tagName, i = html2md(c);
    if (t === 'B' || t === 'STRONG') o += i.trim() ? `**${i}**` : i; else if (t === 'I' || t === 'EM') o += i.trim() ? `*${i}*` : i; else if (t === 'A') o += `[${i}](${c.getAttribute('href') || ''})`; else if (t === 'BR') o += '\n';
    else if (t === 'P' || t === 'DIV') o += (o && !o.endsWith('\n\n') ? (o.endsWith('\n') ? '\n' : '\n\n') : '') + i; else o += i; }); return o; };
  document.addEventListener('dblclick', (e) => {
    const im = e.target.closest('[data-img]'); if (im) { e.preventDefault(); host.pickImage(im.dataset.img); return; }
    const el = e.target.closest('[data-e],[data-edit]'); if (!el || EDITING === el) return;
    if (el.hasAttribute('data-noedit')) { e.preventDefault(); return; }
    e.preventDefault(); EDITING = el;
    const rich = el.hasAttribute('data-rich'); el.contentEditable = rich ? 'true' : 'plaintext-only';
    const w = el.closest('[data-w]'); if (w) w.draggable = false;
    el.focus();
    const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (r) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    hov.style.display = 'none';
  });
  document.addEventListener('input', (e) => {
    if (!EDITING || !EDITING.contains(e.target)) return;
    const rich = EDITING.hasAttribute('data-rich');
    const v = rich ? html2md(EDITING).replace(/\n{3,}/g, '\n\n').trim() : EDITING.innerText.replace(/\n$/, '');
    host.text(EDITING.dataset.e || EDITING.dataset.edit, v); refresh();
  });
  document.addEventListener('paste', (e) => { if (EDITING && !EDITING.hasAttribute('data-rich')) { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); } });
  document.addEventListener('keydown', (e) => {
    if (EDITING && e.key === 'Escape') { e.preventDefault(); EDITING.blur(); }
    if (!EDITING && (e.metaKey || e.ctrlKey) && /^[zys]$/i.test(e.key)) { e.preventDefault(); host.key(e.key.toLowerCase(), e.shiftKey); }
    if (!EDITING && SEL && SEL.kind === 'w' && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); host.widget('del', SEL.key); }
  });
  document.addEventListener('focusout', (e) => {
    if (EDITING && e.target === EDITING) {
      EDITING.contentEditable = 'false'; const w = EDITING.closest('[data-w]'); EDITING = null; if (w) w.draggable = true;
      host.textDone(); if (HOLD) { HOLD = false; render(); }
    }
  });
  /* drag & drop: widgets from the panel, or widgets already on the page */
  let dropT = null;
  document.addEventListener('dragstart', (e) => { const w = e.target.closest && e.target.closest('[data-w]'); if (!w || EDITING) return; e.dataTransfer.setData('text/plain', 'move:' + w.dataset.w); e.dataTransfer.effectAllowed = 'move'; });
  function target(e) {
    const sec = e.target.closest && e.target.closest('#app > [data-block]'); if (!sec) return null;
    const r = sec.getBoundingClientRect();
    if (sec.classList.contains('blk-custom')) {
      const items = [...sec.querySelectorAll(':scope .cgrid > [data-w]')];
      let idx = items.length, ref = null, after = true;
      for (let i = 0; i < items.length; i++) { const b = items[i].getBoundingClientRect(); if (e.clientY < b.top + b.height / 2 && (e.clientY < b.top + b.height / 2 - 10 || e.clientX < b.left + b.width / 2)) { idx = i; ref = b; after = false; break; } }
      if (!ref && items.length) ref = items[items.length - 1].getBoundingClientRect();
      const bx = ref ? { l: ref.left, w: ref.width, t: after ? ref.bottom + 4 : ref.top - 4 } : { l: r.left + 20, w: r.width - 40, t: r.top + r.height / 2 };
      return { drop: { sec: sec.dataset.block, index: idx }, line: bx, label: 'Drop here' };
    }
    const before = e.clientY < r.top + r.height / 2;
    return { drop: { newSec: sec.dataset.block, pos: before ? 'before' : 'after' }, line: { l: r.left, w: r.width, t: before ? r.top + 2 : r.bottom - 2 }, label: before ? 'New section above' : 'New section below' };
  }
  document.addEventListener('dragover', (e) => {
    const t = target(e); if (!t) { drop.style.display = 'none'; dropT = null; return; }
    e.preventDefault(); dropT = t.drop;
    Object.assign(drop.style, { display: 'block', left: t.line.l + 'px', top: (t.line.t - 1.5) + 'px', width: t.line.w + 'px', height: '3px' }); drop.firstChild.textContent = t.label;
  });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) drop.style.display = 'none'; });
  document.addEventListener('drop', (e) => { drop.style.display = 'none'; const d = e.dataTransfer.getData('text/plain'); if (!dropT || !/^(new|move|tpl|preset):/.test(d)) return; e.preventDefault(); host.drop(d, dropT); dropT = null; });
  document.addEventListener('dragend', () => { drop.style.display = 'none'; });
  window.__ed = {
    after() { document.querySelectorAll('#app [data-w]').forEach((w) => (w.draggable = true)); requestAnimationFrame(refresh); },
    set(sel, goto) { SEL = sel; refresh(); if (goto) { const t = find(sel); if (t) { const r = t.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) t.scrollIntoView({ behavior: 'smooth', block: 'center' }); } } },
    blocks() { return [...document.querySelectorAll('#app > [data-block]')].map((s) => ({ id: s.dataset.block, els: [...s.querySelectorAll('[data-e]')].filter((x, i, a) => a.findIndex((y) => y.dataset.e === x.dataset.e) === i).map((x) => ({ path: x.dataset.e, text: x.hasAttribute('data-noedit') ? 'all projects' : x.innerText.trim().slice(0, 40) })) })); }
  };
  window.__pfRender = render;
}

window.PF = { BLOCKS, defaultBlocks, uid, THEME, HEADER, LABELS, FONTS, embed };

if (PAGE) {
  render().then(() => { if (EDIT) { editor(); window.__ed.after(); window.parent.__pf.ready(); } else cursorRing(); }).catch((e) => {
    $('#app').innerHTML = `<section class="blk" style="--pt:140px;--pb:140px"><div class="bw"><p class="sub">${esc(e.message)}</p></div></section>`;
  });
}
})();
