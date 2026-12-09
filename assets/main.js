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
const HEADER = { layout: 'split', logo: '', logo_height: '32', logo_text: '', show_icon: false, nav_home: 'Home', nav_work: 'Work', nav_about: 'About', nav_contact: 'Contact', show_button: false, button_text: "Let's talk" };
const THEME = { bg: '#101011', surface: '#1D1D1F', text: '#FBFBFB', headings: '#FBFBFB', muted: '#808187', accent: '#FBFBFB', line: '#2A2A2D', display_font: 'Inter', body_font: 'Satoshi', heading_size: 'normal' };
const lay = (site) => ({ project_columns: '1', cursor_ring: true, ...(site.layout || {}) });

const FONTS = {
  'Satoshi': 'fontshare:satoshi@300,400,500,700', 'General Sans': 'fontshare:general-sans@300,400,500,600,700', 'Clash Display': 'fontshare:clash-display@400,500,600,700', 'Cabinet Grotesk': 'fontshare:cabinet-grotesk@400,500,700,800',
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
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS[f].startsWith('fontshare:') ? 'https://api.fontshare.com/v2/css?f[]=' + FONTS[f].slice(10) + '&display=swap' : 'https://fonts.googleapis.com/css2?family=' + FONTS[f] + '&display=swap'; document.head.appendChild(l);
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
  ab_word: {
    label: 'About — your name huge + a short intro', group: 'About', sdef: { desktop: { pt: 30, pb: 70, width: 'full' }, mobile: { pt: 20, pb: 40 } },
    defaults: { word: 'Mohamed Mostafa', mark: '®', intro: '' },
    fields: [['word', 'text', 'Big name'], ['mark', 'text', 'Small mark (e.g. ®)'], ['intro', 'textarea', 'Intro under it']],
    render: (b) => `<div class="aw"><h1 class="nh-word aw-word"><span${ea(P(b, 'word'))}>${EDIT ? esc(b.props.word) : String(b.props.word || '').trim().split(/\s+/).map((x) => `<span class="nh-w">${esc(x)}</span>`).join(' ')}</span>${b.props.mark ? `<sup${ea(P(b, 'mark'))}>${esc(b.props.mark)}</sup>` : ''}</h1><p class="aw-intro"${ea(P(b, 'intro'))}>${esc(b.props.intro)}</p></div>`
  },
  img_wall: {
    label: 'Wall of pictures — columns that move as you scroll', group: 'About', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { images: [], cols: '4' },
    fields: [['images', 'images', 'Pictures (empty = from your projects)'], ['cols', 'select', 'Columns', ['3', '4', '5']]],
    render: (b, { site, projects }) => {
      let pool = (b.props.images || []).filter(Boolean);
      if (!pool.length) { const seen = new Set(); projects.forEach((p) => [p.cover, ...rowsOf(p, site).flatMap((r) => r.images || [])].forEach((g) => { if (g && !seen.has(g)) { seen.add(g); pool.push(g); } })); }
      const n = +b.props.cols || 4, per = Math.max(3, Math.ceil(pool.length / n)), cols = [];
      for (let c = 0; c < n; c++) { const l = []; for (let k = 0; k < per; k++) { const g = pool[(c + k * n) % Math.max(1, pool.length)]; if (g) l.push(g); } cols.push(l); }
      return `<div class="iw" style="--c:${n}">${cols.map((l, c) => `<div class="iw-col" data-v="${[-1, 0.6, -0.8, 0.9, -0.5][c] || 0.7}">${l.map((g) => `<span class="iw-i"><img src="${esc(u(g))}" alt="" loading="lazy"></span>`).join('')}</div>`).join('')}</div>`;
    }
  },
  label_text: {
    label: 'Label on the left, text on the right', group: 'About', sdef: { desktop: { pt: 130, pb: 0 }, mobile: { pt: 80, pb: 0 } },
    defaults: { label: 'About', items: [] },
    fields: [['label', 'text', 'Label'], ['items', 'items', 'Paragraphs', [['text', 'textarea', 'Paragraph']]]],
    render: (b) => `<div class="bw lt"><p class="sl-h"><i></i><span${ea(P(b, 'label'))}>${esc(b.props.label)}</span></p><div class="lt-body">${(b.props.items || []).map((x, i) => `<p${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p>`).join('')}</div></div>`
  },
  label_list: {
    label: 'Label on the left, a list in columns on the right', group: 'About', sdef: { desktop: { pt: 130, pb: 0 }, mobile: { pt: 80, pb: 0 } },
    defaults: { label: 'Services', items: [], logos: [] },
    fields: [['label', 'text', 'Label'], ['items', 'list', 'List'], ['logos', 'items', 'Brands row under it (optional)', [['name', 'text', 'Name'], ['logo', 'image', 'Logo (light version)']]]],
    render: (b) => {
      const it = b.props.items || [], half = Math.ceil(it.length / 2), lg = b.props.logos || [];
      return `<div class="bw lt"><p class="sl-h"><i></i><span${ea(P(b, 'label'))}>${esc(b.props.label)}</span></p><div class="ll">${[it.slice(0, half), it.slice(half)].map((col, c) => `<ul>${col.map((x, i) => `<li${ea(P(b, `items.${c * half + i}`))}>${esc(x)}</li>`).join('')}</ul>`).join('')}</div></div>${lg.length ? `<div class="bw ll-logos">${lg.map((c, i) => c.logo ? `<img src="${esc(u(c.logo))}" alt="${esc(c.name)}"${ia(P(b, `logos.${i}.logo`))}>` : `<span${ea(P(b, `logos.${i}.name`))}>${esc(c.name)}</span>`).join('')}</div>` : ''}`;
    }
  },
  label_rows: {
    label: 'Label on the left, rows on the right (experience)', group: 'About', sdef: { desktop: { pt: 130, pb: 0 }, mobile: { pt: 80, pb: 0 } },
    defaults: { label: 'Experience', items: [] },
    fields: [['label', 'text', 'Label'], ['items', 'items', 'Rows', [['company', 'text', 'Company'], ['role', 'text', 'Role'], ['place', 'text', 'Place'], ['years', 'text', 'Years']]]],
    render: (b) => `<div class="bw lt"><p class="sl-h"><i></i><span${ea(P(b, 'label'))}>${esc(b.props.label)}</span></p><ul class="lr">${(b.props.items || []).map((x, i) => `<li><b${ea(P(b, `items.${i}.company`))}>${esc(x.company)}</b><span${ea(P(b, `items.${i}.role`))}>${esc(x.role)}</span><span${ea(P(b, `items.${i}.place`))}>${esc(x.place)}</span><span${ea(P(b, `items.${i}.years`))}>${esc(x.years)}</span></li>`).join('')}</ul></div>`
  },
  stats_stagger: {
    label: 'Big numbers, staggered', group: 'About', sdef: { desktop: { pt: 130, pb: 0 }, mobile: { pt: 80, pb: 0 } },
    defaults: { items: [{ number: '10+', text: 'Years of designing brands, campaigns and type.' }] },
    fields: [['items', 'items', 'Numbers', [['number', 'text', 'Number'], ['text', 'textarea', 'Text beside it']]]],
    render: (b) => `<div class="bw ss">${(b.props.items || []).map((x, i) => `<div class="ss-i" style="--o:${[0, 1, 0, 1][i % 4]}"><b${ea(P(b, `items.${i}.number`))}>${esc(x.number)}</b><p${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p></div>`).join('')}</div>`
  },
  name_hero: {
    label: 'Opening — your name huge, with pictures in the middle', group: 'Home', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { word: 'Mohamed Mostafa', mark: '®', left: 'Senior graphic designer with over a decade of experience in branding, typography and visual design.', tag: 'Graphic designer', small: 'Branding · Visuals · Social media · Typography', images: [] },
    fields: [['word', 'text', 'Big name'], ['mark', 'text', 'Small mark after it (e.g. ®, or empty)'], ['left', 'textarea', 'Text bottom left'], ['tag', 'text', 'Label bottom right'], ['small', 'text', 'Small line under the label'], ['images', 'images', 'The 3 pictures (empty = from your featured projects)']],
    render: (b, { site, projects }) => {
      const w = b.props, pool = (w.images || []).map((g, i) => [g, P(b, 'images.' + i)]).filter((x) => x[0]);
      if (pool.length < 3) projects.filter((p) => p.featured !== false && p.cover).concat(projects.filter((p) => p.cover)).forEach((p) => { if (pool.length < 3 && !pool.some((x) => x[0] === p.cover)) pool.push([p.cover, 'project:' + p.slug + ':cover']); });
      const caps = pool.slice(0, 3).map(([g, path], i) => `<span class="nh-cap nh-c${i + 1}"><img src="${esc(u(g))}" alt=""${ia(path)}></span>`).join('');
      return `<div class="nh"><div class="nh-big"><h1 class="nh-word"><span${ea(P(b, 'word'))}>${EDIT ? esc(w.word) : String(w.word || '').trim().split(/\s+/).map((x) => `<span class="nh-w">${esc(x)}</span>`).join(' ')}</span>${w.mark ? `<sup${ea(P(b, 'mark'))}>${esc(w.mark)}</sup>` : ''}</h1><div class="nh-caps" aria-hidden="true">${caps}</div></div>
        <div class="nh-low"><p class="nh-left"${ea(P(b, 'left'))}>${esc(w.left)}</p><div class="nh-right"><p class="nh-tag"><i></i><span${ea(P(b, 'tag'))}>${esc(w.tag)}</span></p><p class="nh-small"${ea(P(b, 'small'))}>${esc(w.small)}</p></div></div></div>`;
    }
  },
  statement: {
    label: 'Big statement + two short paragraphs', group: 'Home', sdef: { desktop: { pt: 120, pb: 60 }, mobile: { pt: 70, pb: 40 } },
    defaults: { text: 'Senior graphic designer crafting brands with a story.', p1: '', p2: '' },
    fields: [['text', 'textarea', 'Big statement'], ['p1', 'textarea', 'Paragraph 1'], ['p2', 'textarea', 'Paragraph 2']],
    render: (b) => {
      const w = b.props, words = String(w.text || '').split(/\s+/).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(' ');
      return `<div class="bw st"><p class="st-big"${EDIT ? ea(P(b, 'text')) : ''}>${EDIT ? esc(w.text) : words}</p><div class="st-ps">${w.p1 || EDIT ? `<p${ea(P(b, 'p1'))}>${esc(w.p1)}</p>` : ''}${w.p2 || EDIT ? `<p${ea(P(b, 'p2'))}>${esc(w.p2)}</p>` : ''}</div></div>`;
    }
  },
  services_list: {
    label: 'Services — big list, a picture follows the mouse', group: 'Home', sdef: { desktop: { pt: 100, pb: 100 }, mobile: { pt: 60, pb: 60 } },
    defaults: { title: 'What I do', items: [{ title: 'Branding', text: 'Logos, colour and type that give a business one clear face.', category: 'Brand identity', image: '' }, { title: 'Visuals', text: 'Key visuals and campaigns that stop the scroll.', category: 'Campaign KV', image: '' }, { title: 'Social media', text: 'Feed systems and posts that stay on-brand at speed.', category: 'Social media', image: '' }, { title: 'Typography', text: 'Custom lettering and type for identities and campaigns.', category: 'Typography', image: '' }] },
    fields: [['title', 'text', 'Small title'], ['items', 'items', 'Services', [['title', 'text', 'Name'], ['text', 'textarea', 'One line about it'], ['category', 'text', 'Picture from this category'], ['image', 'image', 'Or pick a picture']]]],
    render: (b, { projects }) => {
      const it = b.props.items || [], pick = (x) => x.image || (projects.find((p) => p.category === x.category && p.cover) || {}).cover || '';
      return `<div class="bw sl"><p class="sl-h"><i></i><span${ea(P(b, 'title'))}>${esc(b.props.title)}</span></p><ul class="sl-list">${it.map((x, i) => { const g = pick(x); return `<li${g ? ` data-hov="${esc(u(g))}"` : ''}><span class="sl-n">(${String(i + 1).padStart(2, '0')})</span><h3${ea(P(b, `items.${i}.title`))}>${esc(x.title)}</h3><p${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p></li>`; }).join('')}</ul><span class="sl-float" aria-hidden="true"><img alt=""></span></div>`;
    }
  },
  services_grid: {
    label: 'Services in a lined grid', group: 'Home',
    defaults: { items: [{ title: 'Branding', text: 'Logos, colour and type that give a business one clear face.' }, { title: 'Visuals', text: 'Key visuals and campaigns that stop the scroll.' }, { title: 'Social media', text: 'Feed systems and posts that stay on-brand at speed.' }, { title: 'Typography', text: 'Custom lettering and type for identities and campaigns.' }] },
    fields: [['items', 'items', 'Services', [['title', 'text', 'Name'], ['text', 'textarea', 'One line about it']]]],
    render: (b) => `<div class="bw"><div class="sg" style="--c:${Math.max(1, (b.props.items || []).length)}">${(b.props.items || []).map((x, i) => `<div class="sg-i"><span class="sg-n">${String(i + 1).padStart(2, '0')}</span><h3${ea(P(b, `items.${i}.title`))}>${esc(x.title)}</h3><p${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p></div>`).join('')}</div></div>`
  },
  project_cards: {
    label: 'Our projects — big cards that stack as you scroll', group: 'Home',
    defaults: { a: 'our', b: 'projects', mark: '®', button: 'Start your project', link: 'contact.html', source: 'featured', picked: [], limit: '5', more_text: 'All work', more_link: 'work.html', layout: 'showcase', fp_fx: 'wipe', fp_bg: 'auto', fp_size: 'normal', inset: true, fp_show_title: true, fp_show_sub: true, fp_show_meta: true, fp_show_link: true, stk_counter: true, fp_title: 'normal', fp_dark: '', fp_blur: '', fp_card_radius: '0', fp_radius: '', fp_side: '' },
    fields: [['a', 'text', 'Title — before the picture'], ['b', 'text', 'Title — after the picture'], ['mark', 'text', 'Small mark (e.g. ®)'], ['button', 'text', 'Button text'], ['link', 'text', 'Button goes to'],
      ['source', 'select', 'Which projects', [['featured', 'Featured only'], ['all', 'All projects'], ['picked', 'Only the ones I pick']]], ['limit', 'select', 'How many (0 = all)', ['0', '3', '4', '5', '6', '8']], ['more_text', 'text', 'Link after the cards (empty = none)'], ['more_link', 'text', 'That link goes to'],
      ['layout', 'select', 'Layout', [['showcase', 'Like the Work page (one screen, the next wipes up)'], ['cards', 'Big cards that stack']]], ['inset', 'bool', 'Space at the sides (Work-page layout)'], ['picked', 'projects', 'Pick projects (when “Which projects” = Only the ones I pick)'],
      ['fp_fx', 'select', 'How the next project comes in', [['wipe', 'Wipe up (like a curtain)'], ['side', 'Slide sideways'], ['slide', 'Slide up'], ['fade', 'Fade'], ['zoom', 'Fade + zoom']]], ['fp_size', 'select', 'Image size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]],
      ['fp_show_title', 'bool', 'Show the project name'], ['fp_show_sub', 'bool', 'Show the subtitle'], ['fp_show_meta', 'bool', 'Show the bottom bar'], ['fp_show_link', 'bool', 'Show “View project”'], ['stk_counter', 'bool', 'Show the 01 / 05 counter'],
      ['fp_title', 'select', 'Name size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']]],
      ['fp_bg', 'select', 'Background', [['auto', 'Auto'], ['blur', 'Always blurred'], ['sharp', 'Always sharp'], ['color', 'Plain colour']]],
      ['fp_dark', 'select', 'Background darkness', [['', 'Default'], ['.8', 'Light'], ['.6', 'Medium'], ['.4', 'Dark'], ['.25', 'Very dark']]],
      ['fp_blur', 'select', 'Background blur', [['', 'Auto'], ['0', 'None'], ['8', 'A little'], ['16', 'Normal'], ['30', 'A lot']]],
      ['fp_card_radius', 'select', 'Picture corners', [['0', 'Square'], ['8', 'Small'], ['16', 'Medium'], ['28', 'Large']]],
      ['fp_radius', 'select', 'Frame corners', [['', 'Default'], ['0', 'Square'], ['10', 'Small'], ['20', 'Medium'], ['36', 'Large']]],
      ['fp_side', 'select', 'Space at the sides', [['', 'Default'], ['12', 'Small'], ['48', 'Medium'], ['96', 'Large']]]],
    render: (b, { site, projects }) => {
      const w = b.props; if (w.source === 'picked') projects = (w.picked || []).map((sl) => projects.find((p) => p.slug === sl)).filter(Boolean); let list = w.source === 'featured' ? projects.filter((p) => p.featured !== false) : projects.slice(); if (+w.limit) list = list.slice(0, +w.limit);
      const pill = (list.find((p) => p.cover) || {}).cover;
      const card = (p, i) => `<a class="pc" href="${projectUrl(p)}" style="--i:${i};z-index:${i + 1}"><div class="pc-in" style="background:${esc(p.color || '#1F2326')}">${p.cover ? `<img src="${esc(u(p.cover))}" alt="${esc(p.title)}"${i > 1 ? ' loading="lazy"' : ''}>` : ''}<div class="pc-txt"><h3>${esc(p.title)}</h3><ul>${[p.category, ...(p.tags || [])].filter(Boolean).slice(0, 3).map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div><span class="pc-go" aria-hidden="true">↗</span></div></a>`;
      return `<div class="bw pch"><h2 class="pch-t"><span${ea(P(b, 'a'))}>${esc(w.a)}</span>${pill ? `<span class="pch-pill"><img src="${esc(u(pill))}" alt=""></span>` : ''}<span${ea(P(b, 'b'))}>${esc(w.b)}</span>${w.mark ? `<sup>${esc(w.mark)}</sup>` : ''}</h2>${w.button ? `<a class="pch-btn" href="${esc(url(w.link || 'contact.html'))}"${ea(P(b, 'button'))}>${esc(w.button)}</a>` : ''}</div>
        ${w.layout === 'cards' ? `<div class="bw pcs">${list.map(card).join('')}</div>` : BLOCKS.work_grid.render({ id: b.id, props: { ...BLOCKS.work_grid.defaults, ...Object.fromEntries(Object.entries(w).filter(([k]) => k.startsWith('fp_') || k === 'stk_counter')), source: w.source, picked: w.picked || [], limit: w.limit, show_filters: false, layout: 'stack', fp_fx: w.fp_fx || 'wipe', fp_bg: w.fp_bg || 'auto', fp_size: w.fp_size || 'normal', stack_button: 'View project', more_text: '', inset: w.inset !== false } }, { site, projects })}${w.more_text ? `<div class="bw fp-more"><a href="${esc(url(w.more_link || 'work.html'))}"${ea(P(b, 'more_text'))}>${esc(w.more_text)} →</a></div>` : ''}`;
    }
  },
  plus_hero: {
    label: 'Opening — your name, then the first project grows to full screen', group: 'Home', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { first: 'Mohamed', last: 'Mostafa', line: 'Branding · Visuals · Social media · Typography', image: '', scroll_text: 'Scroll', cards: 'rows', card_images: [] },
    fields: [['first', 'text', 'Name — left of the picture'], ['last', 'text', 'Name — right of the picture'], ['line', 'text', 'Line under the name'],
      ['cards', 'select', 'Pictures above and below the name', [['rows', 'Two rows that glide slowly'], ['0', 'None']]], ['card_images', 'images', 'Pictures for the rows (empty = from your projects)'], ['image', 'image', 'Image that grows (empty = first featured project)'], ['scroll_text', 'text', 'Scroll hint']],
    render: (b, { site, projects }) => {
      const w = b.props, f = projects.find((p) => p.featured !== false && p.cover) || projects.find((p) => p.cover) || {}, img = w.image || f.cover;
      const nm = String(w.name || site.name || '').trim().split(/\s+/), first = w.first != null ? w.first : nm.slice(0, -1).join(' ') || nm[0] || '', last = w.last != null ? w.last : nm.length > 1 ? nm[nm.length - 1] : '';
      const pool = [], seen = new Set([img]); const add = (g) => { if (g && !seen.has(g)) { seen.add(g); pool.push(g); } };
      (w.card_images || []).forEach(add);
      if (!pool.length) { projects.forEach((p) => add(p.cover)); projects.forEach((p) => rowsOf(p, site).flatMap((r) => r.images || []).slice(0, 2).forEach(add)); }
      let cards = '';
      if (w.cards !== '0' && pool.length) {
        const half = [[], []]; pool.forEach((g, i) => half[i % 2].push(g)); if (!half[1].length) half[1] = half[0].slice();
        const strip = (list, k) => { let l = list.slice(); while (l.length < 7) l = l.concat(list); const one = l.map((g) => `<span class="hx-c"><img src="${esc(u(g))}" alt="" loading="lazy"></span>`).join(''); return `<div class="hx-strip hx-s${k}"><div class="hx-track">${one}${one}</div></div>`; };
        cards = strip(half[0], 1) + strip(half[1], 2);
      }
      return `<div class="hx"><div class="hx-st"><div class="hx-cards" aria-hidden="true">${cards}</div>
        ${img ? `<div class="hx-img"><img src="${esc(u(img))}" alt=""></div>` : '<div class="hx-img" style="background:#1F2326"></div>'}
        <div class="hx-txt"><h1 class="hx-row"><span class="hx-w hx-w1"${ea(P(b, 'first'))}>${esc(first)}</span><span class="hx-gap" aria-hidden="true"></span><span class="hx-w hx-w2"${ea(P(b, 'last'))}>${esc(last)}</span></h1>${w.line || EDIT ? `<p class="hx-line"${ea(P(b, 'line'))}>${esc(w.line)}</p>` : ''}</div>
        <div class="fp-m hx-m"><span${ea('site:location')}>${esc(site.location || '')}</span><span${ea(P(b, 'scroll_text'))}>${esc(w.scroll_text)} ↓</span><span>${site.available ? `<span class="dot"></span>${esc(L(site, 'available'))}` : ''}</span></div>
      </div></div>`;
    }
  },
  type_fill: {
    label: 'Big statement that lights up as you scroll', group: 'Home', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { text: 'Every brand has a story. I make people see it.', small: 'Branding · Visuals · Social media · Typography' },
    fields: [['text', 'textarea', 'The statement'], ['small', 'text', 'Small line under it']],
    render: (b) => {
      const words = String(b.props.text || '').split(/\s+/).filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(' ');
      return `<div class="tf"><div class="tf-st"><p class="tf-ar"${EDIT ? ea(P(b, 'text')) : ''}>${EDIT ? esc(b.props.text) : words}</p>${b.props.small || EDIT ? `<p class="tf-en"${ea(P(b, 'small'))}>${esc(b.props.small)}</p>` : ''}</div></div>`;
    }
  },
  disciplines: {
    label: 'What I do — scroll through your services', group: 'Home', sdef: { desktop: { pt: 0, pb: 0, width: 'full' }, mobile: { pt: 0, pb: 0 } },
    defaults: { eyebrow: 'What I do', items: [
      { title: 'Branding', text: 'Logos, colour and type that give a business one clear face.', category: 'Brand identity', image: '' },
      { title: 'Visuals', text: 'Key visuals and campaigns that stop the scroll.', category: 'Campaign KV', image: '' },
      { title: 'Social media', text: 'Feed systems and posts that stay on-brand at speed.', category: 'Social media', image: '' },
      { title: 'Typography', text: 'Custom lettering and type for identities and campaigns.', category: 'Typography', image: '' }] },
    fields: [['eyebrow', 'text', 'Small title'], ['items', 'items', 'Services', [['title', 'text', 'Name'], ['text', 'textarea', 'One line about it'], ['category', 'text', 'Show a project from this category'], ['image', 'image', 'Or pick an image']]]],
    render: (b, { site, projects }) => {
      const it = b.props.items || [], pad = (i) => String(i + 1).padStart(2, '0');
      const pick = (x) => { if (x.image) return x.image; const imgs = projects.filter((p) => p.category === x.category).flatMap((p) => { const r = rowsOf(p, site).flatMap((q) => q.images || []); return r.length ? r : p.cover ? [p.cover] : []; }); return imgs.length ? imgs[Math.floor(Math.random() * imgs.length)] : ''; };
      return `<div class="dc" style="--n:${Math.max(1, it.length)}"><div class="dc-st">
        <p class="dc-e"${ea(P(b, 'eyebrow'))}>${esc(b.props.eyebrow)}</p>
        <div class="dc-stage">${it.map((x, i) => { const g = pick(x); return `<div class="dc-it" style="${i ? 'opacity:0' : ''}"><div class="dc-row"><span class="dc-t"${ea(P(b, `items.${i}.title`))}>${esc(x.title)}</span><span class="dc-th">${g ? `<img src="${esc(u(g))}" alt=""${i ? ' loading="lazy"' : ''}>` : ''}</span>${x.text || EDIT ? `<p class="dc-x"${ea(P(b, `items.${i}.text`))}>${esc(x.text)}</p>` : ''}</div></div>`; }).join('')}</div>
        <div class="dc-foot"><span class="dc-c">01 / ${String(it.length).padStart(2, '0')}</span><div class="dc-bar"><i></i></div></div>
      </div></div>`;
    }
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
    defaults: { source: 'all', picked: [], limit: '0', more_text: '', more_link: 'work.html', fp_radius: '', fp_side: '', fp_dark: '', fp_blur: '', fp_card_radius: '0', fp_title: 'normal', fp_show_title: true, fp_show_sub: true, fp_show_meta: true, fp_show_link: true, layout: 'stack', fp_fx: 'wipe', fp_bg: 'auto', fp_size: 'normal', stk_counter: true, columns: '2', card_ratio: '16/9', card_style: 'card', show_filters: true, show_tags: true, stack_button: 'View project' },
    fields: [['source', 'select', 'Which projects', [['all', 'All projects'], ['featured', 'Featured only'], ['picked', 'Only the ones I pick']]], ['picked', 'projects', 'Pick projects (and their order)'], ['limit', 'select', 'How many (0 = all)', ['0', '3', '4', '5', '6', '8']],
      ['more_text', 'text', 'Link after the projects (empty = none), e.g. All work'], ['more_link', 'text', 'That link goes to'],
      ['layout', 'select', 'Layout', [['stack', 'Showcase — one screen, scroll brings the next project'], ['grid', 'Grid']]],
      ['fp_fx', 'select', 'How the next project comes in', [['wipe', 'Wipe up (like a curtain)'], ['side', 'Slide sideways (like a slider)'], ['slide', 'Slide up'], ['fade', 'Fade'], ['zoom', 'Fade + zoom']]],
      ['fp_bg', 'select', 'Background', [['auto', 'Auto — blurred for tall images, sharp for wide'], ['blur', 'Always blurred'], ['sharp', 'Always sharp (darkened)'], ['color', 'Plain colour (project colour)']]],
      ['fp_size', 'select', 'Image size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]],
      ['stk_counter', 'bool', 'Show the 01 / 09 counter'],
      ['fp_show_title', 'bool', 'Show the project name'], ['fp_show_sub', 'bool', 'Show the subtitle'], ['fp_show_meta', 'bool', 'Show the bottom bar'], ['fp_show_link', 'bool', 'Show “View project”'],
      ['fp_title', 'select', 'Name size', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'], ['xl', 'Extra large']]],
      ['fp_dark', 'select', 'Background darkness', [['', 'Default'], ['.8', 'Light'], ['.6', 'Medium'], ['.4', 'Dark'], ['.25', 'Very dark']]],
      ['fp_blur', 'select', 'Background blur', [['', 'Auto'], ['0', 'None'], ['8', 'A little'], ['16', 'Normal'], ['30', 'A lot']]],
      ['fp_card_radius', 'select', 'Picture corners', [['0', 'Square'], ['8', 'Small'], ['16', 'Medium'], ['28', 'Large']]],
      ['fp_radius', 'select', 'Frame corners (when there is space at the sides)', [['', 'Default'], ['0', 'Square'], ['10', 'Small'], ['20', 'Medium'], ['36', 'Large']]],
      ['fp_side', 'select', 'Space at the sides', [['', 'Default'], ['12', 'Small'], ['48', 'Medium'], ['96', 'Large']]],
      ['stack_button', 'text', 'Link text (empty = hide)'], ['columns', 'select', 'Per row (grid layout)', ['1', '2', '3']], ['card_ratio', 'select', 'Image shape', ['16/9', '4/3', '1/1', '4/5', '3/4']], ['card_style', 'select', 'Card style', ['card', 'plain']], ['show_filters', 'bool', 'Show category filter buttons'], ['show_tags', 'bool', 'Show tags under project names']],
    render: (b, { site, projects }) => {
      const w = b.props;
      if (w.source === 'featured') projects = projects.filter((p) => p.featured !== false);
      if (w.source === 'picked') projects = (w.picked || []).map((sl) => projects.find((p) => p.slug === sl)).filter(Boolean);
      if (+w.limit) projects = projects.slice(0, +w.limit);
      const cats = orderedCats(site, projects);
      const more = w.more_text ? `<div class="bw fp-more"><a href="${esc(url(w.more_link || 'work.html'))}"${ea(P(b, 'more_text'))}>${esc(w.more_text)} →</a></div>` : '';
      const card = (p) => `<a class="card" href="${projectUrl(p)}" data-cat="${esc(p.category)}">${media(p.cover, p.color, p.title)}<h3>${esc(p.title)}</h3>${w.show_tags && (p.tags || []).length ? `<div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</a>`;
      const filters = w.show_filters && cats.length > 1 ? `<div class="filters"><button class="on" data-f="*">${esc(L(site, 'all'))}</button>${cats.map((c) => `<button data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : '';
      if (w.layout !== 'grid') {
        useFont('Instrument Serif');
        const se = (k) => ` data-e="block:${esc(b.id)}:${k}" data-noedit`, n = projects.length, pad = (x) => String(x).padStart(2, '0');
        const scene = (p, i) => `<article class="fp-sc" data-cat="${esc(p.category)}" style="z-index:${i + 1}${i ? ';clip-path:inset(100% 0 0 0);visibility:hidden' : ''}">
          ${p.cover && w.fp_bg !== 'color' ? `<img class="fp-bg${w.fp_bg === 'blur' ? ' soft' : ''}" src="${esc(u(p.cover))}" alt=""${i > 1 ? ' loading="lazy"' : ''}${ia('project:' + p.slug + ':cover')}>` : `<div class="fp-bg" style="background:${esc(p.color || '#1F2326')};filter:none"></div>`}
          <div class="fp-in"${se('stk_box')}><h3 class="fp-t"><a href="${projectUrl(p)}"><span class="hl-a"${se('stk_title')}>${esc(p.title)}</span>${p.tagline ? `<span class="hl-b"${se('stk_sub')}>${esc(p.tagline)}</span>` : ''}</a></h3>
          <a class="fp-c" href="${projectUrl(p)}" style="--bgc:${esc(p.color || '#1F2326')}">${p.cover ? `<img src="${esc(u(p.cover))}" alt="${esc(p.title)}"${i > 1 ? ' loading="lazy"' : ''}${ia('project:' + p.slug + ':cover')}>` : '<span class="fp-ph"></span>'}</a></div>
          <div class="fp-m"${se('stk_meta')}><span>${esc(p.category || '')}</span>${w.stack_button ? `<a href="${projectUrl(p)}"${se('stk_btn')}>${esc(w.stack_button)} →</a>` : '<span></span>'}${w.stk_counter !== false ? `<span class="fp-n"${se('stk_count')}>${pad(i + 1)} / ${pad(n)}</span>` : '<span></span>'}</div></article>`;
        return `${filters ? `<div class="bw">${filters}</div>` : ''}<section class="fp${w.inset ? ' inset' : ''}${w.fp_show_title === false ? ' no-title' : ''}${w.fp_show_sub === false ? ' no-sub' : ''}${w.fp_show_meta === false ? ' no-meta' : ''}${w.fp_show_link === false ? ' no-link' : ''}" data-fx="${esc(w.fp_fx || 'wipe')}" data-bg="${esc(w.fp_bg || 'auto')}" data-size="${esc(w.fp_size || 'normal')}" data-ts="${esc(w.fp_title || 'normal')}" style="--n:${n}${w.fp_dark ? ';--br:' + (+w.fp_dark) : ''}${w.fp_blur !== '' && w.fp_blur != null ? ';--bl:' + (+w.fp_blur) + 'px' : ''};--cr:${+w.fp_card_radius || 0}px${w.fp_radius !== '' && w.fp_radius != null ? ';--fr:' + (+w.fp_radius) + 'px' : ''}${w.fp_side ? ';--fs:' + (+w.fp_side) + 'px' : ''}"><div class="fp-st">${projects.map(scene).join('')}</div></section>${more}`;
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
  const B = (type, props = {}, style) => ({ id: uid(), type, props: { ...JSON.parse(JSON.stringify(BLOCKS[type].defaults)), ...Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) }, ...(style ? { style } : {}) });
  const a = site.about || {}, sl = site.slider || {}, w = site.work || {}, t = site.testimonial || {};
  if (page === 'home') return [
    B('name_hero', { word: site.name || 'Mohamed Mostafa', left: site.about?.intro ? String(site.about.intro).replace(/^I'm [^,]+, an? /i, '').replace(/^./, (c) => c.toUpperCase()) : undefined, tag: site.role || 'Graphic designer' }),
    B('statement', { text: site.home?.headline || 'Senior graphic designer crafting brands with a story.', p1: (site.about?.points || [])[0]?.text || '', p2: (site.about?.points || [])[1]?.text || '' }),
    B('services_list'),
    B('project_cards'),
    B('slider', { ...sl }),
    ...(t.quote ? [{ ...B('quote', { quote: t.quote, author: t.author, role: t.role, photo: t.photo }), hidden: !t.show }] : [])
  ];
  if (page === 'work') return [
    B('hero', { headline: w.headline || 'Selected work', subline: w.subline || '' }),
    B('work_grid', { columns: w.columns || site.layout?.work_columns || '2', card_ratio: w.card_ratio || '16/9', card_style: w.card_style || 'card', show_filters: w.show_filters !== false, show_tags: w.show_tags !== false })
  ];
  if (page === 'about') {
    const ex = a.experience || [], places = [...new Set(ex.map((x) => x.place).filter(Boolean))];
    return [
      B('ab_word', { word: site.name || 'Mohamed Mostafa', intro: a.intro || '' }),
      B('img_wall'),
      B('label_text', { label: 'About', items: a.points || [] }),
      B('label_list', { label: 'What I do', items: a.skills || [], logos: a.clients || [] }),
      B('label_rows', { label: a.experience_title || 'Experience', items: ex }),
      B('stats_stagger', { items: [{ number: '10+', text: 'Years of designing brands, campaigns, social media and type.' }, ...(ex.length ? [{ number: String(ex.length), text: 'Companies and agencies I’ve designed for.' }] : []), ...(places.length ? [{ number: String(places.length), text: 'Countries my work has shipped in — ' + places.join(', ') + '.' }] : [])] })
    ];
  }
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
/* any element on the page: "<root>|<steps>" where root is sec:<id>, zone:header or zone:footer */
function xSel(key) {
  const [root, steps] = String(key).split('|'), r = root.startsWith('sec:') ? `[data-block="${root.slice(4).replace(/"/g, '')}"]` : root === 'zone:header' ? '.nav' : root === 'zone:footer' ? '.foot' : '#none';
  return steps ? `${r} > ${steps.replace(/[^\w\s>:().-]/g, '')}` : r;
}
function selOf(k) {
  if (k === 'section.header') return '.nav';
  if (k === 'section.footer') return '.foot';
  if (k.startsWith('section.')) return `[data-block="${k.slice(8)}"][data-block]`;
  if (k.startsWith('w.')) return `[data-w="${k.slice(2)}"][data-w]`;
  if (k.startsWith('e.')) return `[data-e="${k.slice(2).replace(/"/g, '')}"][data-e]`;
  if (k.startsWith('x.')) return xSel(k.slice(2));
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
  if (st.fit) d.push('object-fit:' + cv(st.fit));
  if (st.opos) d.push('object-position:' + cv(st.opos));
  if (px(st.h)) d.push('height:' + px(st.h));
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
    if (st.hide) ['d', 't', 'm'].forEach((dv) => { if (st.hide[dv]) hid.push(EDIT ? `@media ${HIDEQ[dv]}{html:not(.show-hidden) ${selOf(k)}{display:none!important}html.show-hidden ${selOf(k)}{opacity:.3;outline:1px dashed #FF4A2E}}` : `@media ${HIDEQ[dv]}{${selOf(k)}{display:none!important}}`); });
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
  if (h.layout === 'split' && !h.logo) {
    const r = (href, key) => `<a href="${href}" class="${page === key ? 'on' : ''}"><span class="roll" data-t="${esc(h['nav_' + key])}"><span${ea('site:header.nav_' + key)}>${esc(h['nav_' + key])}</span></span></a>`;
    return `<header class="nav nav-split" data-zone="header"><div class="nav-in">
    <nav class="links ls-l">${r('index.html', 'home')}${r('work.html', 'work')}</nav>
    <a class="brandbox cube" href="index.html" aria-label="${esc(text)}"><span class="cb-in"><span class="cb-f"${ea(h.logo_text ? 'site:header.logo_text' : 'site:name')}>${esc(text)}</span><span class="cb-b" aria-hidden="true">${esc(text)}</span></span></a>
    <nav class="links ls-r">${r('about.html', 'about')}${r('contact.html', 'contact')}${h.show_button ? `<a class="nav-btn" href="contact.html"${ea('site:header.button_text')}>${esc(h.button_text)}</a>` : ''}</nav>
  </div></header>`;
  }
  return `<header class="nav" data-zone="header"><div class="nav-in">
    <a class="logo" href="index.html">${brand}</a>
    <nav class="links">${l('index.html', 'home')}${l('work.html', 'work')}${l('about.html', 'about')}${l('contact.html', 'contact')}${h.show_button ? `<a class="nav-btn" href="contact.html"${ea('site:header.button_text')}>${esc(h.button_text)}</a>` : ''}</nav>
  </div></header>`;
}
function footer(site) {
  const H = { ...HEADER, ...(site.header || {}) }, f = site.footer || {};
  const words = (f.marquee || []).map((w) => `<span>${esc(w)}</span><em>↑</em>`).join('');
  const socials = (site.socials || []).map((s) => `<a href="${esc(url(s.url))}" ${ext}>${esc(s.label)}</a>`).join('');
  if ((f.style || 'big') === 'big') {
    const nav = [['index.html', H.nav_home], ['work.html', H.nav_work], ['about.html', H.nav_about], ['contact.html', H.nav_contact]].map(([h, t]) => `<a href="${h}"><span class="roll" data-t="${esc(t)}"><span>${esc(t)}</span></span></a>`).join('');
    const soc = (site.socials || []).map((s) => `<a href="${esc(url(s.url))}" ${ext}><span class="roll" data-t="${esc(s.label)}"><span>${esc(s.label)}</span></span><i>↗</i></a>`).join('');
    const info = [['Email', site.email ? `<a href="mailto:${esc(site.email)}"${ea('site:email')}>${esc(site.email)}</a>` : ''], ['Phone', site.phone ? `<a href="tel:${esc(String(site.phone).replace(/\s/g, ''))}"${ea('site:phone')}>${esc(site.phone)}</a>` : ''], ['Based in', site.location ? `<span${ea('site:location')}>${esc(site.location)}</span>` : '']].filter((x) => x[1]);
    const word = f.big_name != null && f.big_name !== '' ? f.big_name : site.name;
    return `<footer class="foot foot-big" data-zone="footer"><div class="fb-in">
      <div class="fb-top"><div class="fb-cta"><p class="fb-lab"><i></i>${esc(H.nav_contact)}</p>${f.cta || EDIT ? `<h2${ea('site:footer.cta')}>${esc(f.cta)}</h2>` : ''}<a class="pch-btn" href="contact.html"><span${ea('site:labels.get_in_touch')}>${esc(L(site, 'get_in_touch'))}</span></a></div>
        <div class="fb-info">${info.map(([k, v]) => `<div><p class="fb-k">${k}</p><p class="fb-v">${v}</p></div>`).join('')}</div></div>
      <div class="fb-mid"><nav class="fb-nav">${nav}</nav><div class="fb-soc">${soc}</div></div>
      <div class="fb-bot"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><a href="#" onclick="scrollTo({top:0,behavior:'smooth'});return false">Back to top ↑</a></div>
    </div><div class="fb-word" aria-hidden="true"><span>${esc(word)}</span></div></footer>`;
  }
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

/* sites saved before the new design: bring them to it once (only pages that were never changed from the old defaults) */
const OLD_PAGES = { home: 'hero,projects,slider', about: 'about_hero,text,points,experience,clients' };
function migrate(site) {
  if ((+site.design || 0) >= 3) return site;
  site.theme = { ...(site.theme || {}), ...Object.fromEntries(['bg', 'surface', 'text', 'headings', 'muted', 'accent', 'line', 'display_font', 'body_font'].map((k) => [k, THEME[k]])) };
  site.header = { ...(site.header || {}), layout: 'split', show_icon: false };
  site.footer = { ...(site.footer || {}), style: 'big' };
  if (site.pages) Object.keys(OLD_PAGES).forEach((k) => { const pg = site.pages[k]; if (pg && (pg.blocks || []).filter((b) => !b.hidden || true).map((b) => b.type).join(',').replace(/,quote$/, '') === OLD_PAGES[k]) delete site.pages[k]; });
  site.design = 3;
  return site;
}
async function render() {
  if (EDITING) { HOLD = true; return; }
  const [site0, projects] = await Promise.all([load('content/site.json'), load('content/projects.json')]);
  const site = migrate(site0);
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
    const t = (-sec.getBoundingClientRect().top - (sec.__off || 0)) / vh;
    on.forEach((sc, i) => {
      const n = sc.querySelector('.fp-n'); if (n) n.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(on.length).padStart(2, '0');
      sc.style.zIndex = i + 1;
      const inn = sc.querySelector('.fp-in'), bg = sc.querySelector('.fp-bg'), m = sc.querySelector('.fp-m');
      if (fx === 'side') {
        const d = i - clamp01(t / Math.max(1, on.length - 1)) * (on.length - 1), a = Math.abs(d), e = d * Math.abs(d) ** 0.15;
        sc.style.clipPath = 'none'; sc.style.visibility = d > -1 && d < 1 ? 'visible' : 'hidden'; sc.style.zIndex = i + 1;
        sc.style.opacity = (d > 0 ? 1 - d * d * (3 - 2 * d) : 1).toFixed(3); sc.style.transform = 'none';
        if (bg) bg.style.translate = `${(e * 6).toFixed(2)}% 0`;
        const k = clamp01(a * 1.7); inn.style.transform = `translateX(${(e * 34).toFixed(2)}vw)`; inn.style.opacity = (1 - k * k * (3 - 2 * k)).toFixed(3); if (m) m.style.opacity = clamp01(1 - a * 2.4).toFixed(3);
        return;
      }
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
function homeFx() {
  const vh = innerHeight;
  document.querySelectorAll('.nh').forEach((sec) => { const r = sec.getBoundingClientRect(), p = clamp01(-r.top / (sec.offsetHeight || 1)); sec.style.setProperty('--s', p.toFixed(4)); });
  document.querySelectorAll('.st-big').forEach((el) => {
    const ws = el.querySelectorAll('span'); if (!ws.length) return; const r = el.getBoundingClientRect(), p = clamp01((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    ws.forEach((w, i) => (w.style.opacity = (0.18 + 0.82 * clamp01(p * ws.length * 1.15 - i)).toFixed(3)));
  });
  document.querySelectorAll('.iw').forEach((w) => { const r = w.getBoundingClientRect(), p = (vh - r.top) / (vh + r.height); w.querySelectorAll('.iw-col').forEach((c) => (c.style.transform = `translateY(${((p - 0.5) * +c.dataset.v * -28).toFixed(2)}vh)`)); });
  document.querySelectorAll('.pcs').forEach((box) => {
    const cs = box.querySelectorAll('.pc');
    cs.forEach((c, i) => { const nx = cs[i + 1]; let k = 0; if (nx) { const a = c.getBoundingClientRect(), b2 = nx.getBoundingClientRect(); k = clamp01(1 - (b2.top - a.top) / (a.height || 1)); } c.style.setProperty('--k', k.toFixed(3)); });
  });
  document.querySelectorAll('.hx').forEach((sec) => {
    const r = sec.getBoundingClientRect(), p = clamp01(-r.top / (sec.offsetHeight - vh || 1)), e = p * p * (3 - 2 * p), W = innerWidth;
    const w0 = Math.min(W * (W < 700 ? 0.56 : 0.24), 380), h0 = w0 * 0.68, w = w0 + (W - w0) * e, h = h0 + (vh - h0) * e;
    sec.style.setProperty('--w0', w0.toFixed(1) + 'px'); sec.style.setProperty('--h0', h0.toFixed(1) + 'px');
    sec.style.setProperty('--it', ((vh - h) / 2).toFixed(1) + 'px'); sec.style.setProperty('--il', ((W - w) / 2).toFixed(1) + 'px');
    sec.style.setProperty('--ir', (10 * (1 - e)).toFixed(1) + 'px'); sec.style.setProperty('--p', e.toFixed(4));
    const fp = sec.__fp; if (fp) { const o = clamp01((p - 0.6) / 0.38); fp.style.opacity = o.toFixed(3); fp.style.pointerEvents = o < 0.9 ? 'none' : ''; }
  });
  document.querySelectorAll('.tf').forEach((sec) => {
    const ws = sec.querySelectorAll('.tf-ar span'); if (!ws.length) return;
    const r = sec.getBoundingClientRect(), p = clamp01((-r.top + vh * 0.35) / (sec.offsetHeight - vh * 0.6));
    ws.forEach((w, i) => w.style.opacity = (0.14 + 0.86 * clamp01(p * ws.length - i)).toFixed(3));
    const en = sec.querySelector('.tf-en'); if (en) en.style.opacity = clamp01(p * 1.3 - 0.3).toFixed(3);
  });
  document.querySelectorAll('.dc').forEach((sec) => {
    const its = sec.querySelectorAll('.dc-it'), n = its.length; if (!n) return;
    const r = sec.getBoundingClientRect(), p = clamp01(-r.top / (sec.offsetHeight - vh || 1)), t = p * (n - 1), sm = (x) => x * x * (3 - 2 * x);
    its.forEach((it, i) => {
      const d = i - t, a = Math.min(1, Math.abs(d)), e = Math.sign(d) * sm(a);
      it.style.opacity = (1 - sm(Math.min(1, a * 1.6))).toFixed(3); it.style.transform = `translateX(${(e * 38).toFixed(2)}vw)`; it.style.visibility = a < 1 ? 'visible' : 'hidden';
      const th = it.querySelector('.dc-th'); if (th) th.style.transform = `translateX(${(e * 22).toFixed(2)}vw) rotate(calc(var(--rot, -6deg) + ${(e * 8).toFixed(2)}deg))`;
    });
    const c = sec.querySelector('.dc-c'); if (c) c.textContent = String(Math.round(t) + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
    const bar = sec.querySelector('.dc-bar i'); if (bar) bar.style.transform = `scaleX(${p.toFixed(4)})`;
  });
}
/* fit each "What I do" line (name + picture + text) inside the screen, so long names shrink instead of running off */
function fitHx() {
  document.querySelectorAll('.hx-row').forEach((row) => {
    const ws = row.querySelectorAll('.hx-w'); ws.forEach((x) => (x.style.fontSize = ''));
    if (innerWidth < 700) return;
    const W = row.parentElement.clientWidth * 0.94, g = parseFloat(getComputedStyle(row).columnGap) || 0, gap = row.querySelector('.hx-gap').offsetWidth, half = (W - gap) / 2 - g - 48, big = Math.max(...[...ws].map((x) => x.scrollWidth));
    if (big > half) { const fs = parseFloat(getComputedStyle(ws[0]).fontSize), tw = big, rest = 0, over = big; const W2 = half; ws.forEach((x) => (x.style.fontSize = Math.max(28, fs * Math.max(0.3, W2 / tw)) + 'px')); }
  });
}
/* when the opening is followed by the projects showcase, overlap them so the zoom lands straight on the first project */
function linkHx() {
  document.querySelectorAll('.hx').forEach((hx) => {
    const blk = hx.closest('[data-block]'), next = blk && blk.nextElementSibling, fp = next && next.querySelector('.fp');
    if (hx.__fp && hx.__fp !== fp) { const o = hx.__fp; o.style.marginTop = o.style.opacity = o.style.pointerEvents = ''; o.style.removeProperty('--off'); o.__off = 0; }
    hx.__fp = fp || null; if (!fp) return;
    fp.style.marginTop = '0px'; fp.style.position = 'relative'; fp.style.zIndex = 3;
    const gap = fp.getBoundingClientRect().top - hx.getBoundingClientRect().bottom, off = Math.max(0, hx.offsetHeight - innerHeight);
    fp.__off = off; fp.style.setProperty('--off', off + 'px');
    fp.style.marginTop = -(hx.offsetHeight + gap) + 'px';
  });
}
function fitNh() {
  document.querySelectorAll('.fb-word span').forEach((sp) => { sp.style.fontSize = '100px'; const W = sp.parentElement.clientWidth * 0.98, cur = sp.getBoundingClientRect().width; sp.style.fontSize = Math.max(32, 100 * W / (cur || 1)) + 'px'; });
  document.querySelectorAll('.nh-word').forEach((h) => {
    h.style.fontSize = '100px'; const W = h.parentElement.clientWidth * (innerWidth < 700 ? 0.92 : 0.97), ws = h.querySelectorAll('.nh-w');
    const cur = innerWidth < 700 && ws.length ? Math.max(...[...ws].map((x) => x.getBoundingClientRect().width)) + (h.querySelector('sup') ? h.querySelector('sup').getBoundingClientRect().width : 0) : h.getBoundingClientRect().width;
    h.style.fontSize = Math.max(32, Math.min(600, 100 * W / (cur || 1))) + 'px';
  });
}
function fitDc() {
  fitHx(); linkHx(); fitNh();
  document.querySelectorAll('.dc-stage').forEach((st) => {
    const W = st.clientWidth * 0.96;
    st.querySelectorAll('.dc-row').forEach((row) => {
      const t = row.querySelector('.dc-t'); if (!t) return;
      t.style.fontSize = ''; if (getComputedStyle(row).flexDirection === 'column') return;
      const tr = row.parentElement.style.transform; row.parentElement.style.transform = 'none';
      const over = row.scrollWidth;
      if (over > W) { const fs = parseFloat(getComputedStyle(t).fontSize), tw = t.scrollWidth, rest = over - tw; t.style.fontSize = Math.max(28, fs * Math.max(0.3, (W - rest) / tw)) + 'px'; }
      row.parentElement.style.transform = tr;
    });
  });
}
function fpSoft() { document.querySelectorAll('.fp[data-bg=auto] img.fp-bg').forEach((im) => { const go = () => im.classList.toggle('soft', im.naturalHeight > im.naturalWidth * 0.95); if (im.complete && im.naturalWidth) go(); else im.addEventListener('load', go, { once: true }); }); }
function wire(site) {
  document.querySelectorAll('.sl').forEach((box) => {
    if (box.dataset.slw || !matchMedia('(pointer:fine)').matches) return; box.dataset.slw = 1;
    const fl = box.querySelector('.sl-float'), im = fl.querySelector('img'); let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
    const loop = () => { x += (tx - x) * 0.18; y += (ty - y) * 0.18; fl.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.5 ? requestAnimationFrame(loop) : 0; };
    box.addEventListener('mousemove', (e) => { const r = box.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!raf) raf = requestAnimationFrame(loop); });
    box.querySelectorAll('li').forEach((li) => { li.addEventListener('mouseenter', (e) => { if (!li.dataset.hov) return; const r = box.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!fl.classList.contains('on')) { x = tx; y = ty; fl.style.translate = `${x}px ${y}px`; } if (im.getAttribute('src') !== li.dataset.hov) im.src = li.dataset.hov; fl.classList.add('on'); }); li.addEventListener('mouseleave', () => fl.classList.remove('on')); });
  });
  const nh = document.querySelector('.nh');
  if (nh && !nh.dataset.mm && matchMedia('(pointer:fine)').matches) { nh.dataset.mm = 1; let mq = 0; nh.addEventListener('mousemove', (e) => { if (mq) return; mq = requestAnimationFrame(() => { mq = 0; nh.style.setProperty('--mx', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3)); nh.style.setProperty('--my', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3)); }); }); nh.addEventListener('mouseleave', () => { nh.style.setProperty('--mx', 0); nh.style.setProperty('--my', 0); }); }
  const hst = document.querySelector('.hx-st');
  if (hst && !hst.dataset.mm && matchMedia('(pointer:fine)').matches) { hst.dataset.mm = 1; let mq = 0; hst.addEventListener('mousemove', (e) => { if (mq) return; mq = requestAnimationFrame(() => { mq = 0; hst.style.setProperty('--mx', ((e.clientX / innerWidth - 0.5) * 2).toFixed(3)); hst.style.setProperty('--my', ((e.clientY / innerHeight - 0.5) * 2).toFixed(3)); }); }); }
  if (document.querySelector('.fp,.hx,.tf,.dc,.nh,.st-big,.pcs,.sl,.fb-word,.iw,.aw')) { fpSoft(); fitDc(); stackFx(); homeFx(); if (document.fonts) document.fonts.ready.then(() => { fitDc(); homeFx(); }); if (!stkOn) { stkOn = true; let q = 0; const f = () => { if (!q) q = requestAnimationFrame(() => { q = 0; stackFx(); homeFx(); }); }; addEventListener('scroll', f, { passive: true }); addEventListener('resize', () => { fitDc(); f(); }); } }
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
  const SKIP = /^(HTML|BODY|MAIN|SCRIPT|STYLE|BR)$/;
  /* the exact thing under the mouse: a named element if there is one, otherwise any element inside a section */
  function deep(t) {
    if (t.tagName === 'IMG' && !t.closest('[data-w]')) return xOf(t);
    const named = t.closest('[data-w],[data-e]');
    if (named) return null;
    let el = t; if (el.tagName === 'I' && !el.textContent.trim() && el.parentElement && !el.parentElement.matches('[data-block],[data-zone]')) el = el.parentElement;
    return xOf(el);
  }
  function xOf(el) {
    const root = el.closest('[data-block],[data-zone]');
    if (!root || el === root || SKIP.test(el.tagName) || el.closest('.ed-box,.ed-bar,.ed-add,.ed-drop,.ed-menu')) return null;
    const steps = []; let n = el;
    while (n && n !== root) { const i = [...n.parentElement.children].indexOf(n) + 1; steps.unshift(`${n.tagName.toLowerCase()}:nth-child(${i})`); n = n.parentElement; }
    if (!n || steps.length > 9) return null;
    const rk = root.dataset.block ? 'sec:' + root.dataset.block : 'zone:' + root.dataset.zone;
    const im = el.closest('[data-img]'), txt = (el.tagName === 'IMG' ? '' : el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 30);
    const grp = el.children.length > 0 && /^(DIV|UL|OL|NAV|SECTION|ARTICLE|FIGURE)$/.test(el.tagName);
    const kindName = grp ? 'Group' : /^H\d$/.test(el.tagName) ? 'Heading' : el.tagName === 'IMG' ? 'Picture' : el.tagName === 'A' ? 'Link' : el.tagName === 'P' ? 'Text' : el.tagName === 'LI' ? 'List item' : txt ? 'Text' : 'Box';
    return { kind: 'x', key: rk + '|' + steps.join(' > '), label: kindName + (txt && !grp ? ' · ' + txt : ''), img: im ? im.dataset.img : '', el };
  }
  const nameOf = (s) => s.kind === 'x' ? s.label : host.name(s);
  const find = (s) => s && (s.kind === 'x' ? document.querySelector(xSel(s.key)) : document.querySelector(s.kind === 'w' ? `[data-w="${CSS.escape(s.key)}"]` : s.kind === 'el' ? `[data-e="${CSS.escape(s.key)}"]` : s.kind === 'sec' ? `[data-block="${CSS.escape(s.key)}"]` : `[data-zone="${CSS.escape(s.key)}"]`));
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
    const dx = deep(e.target), el = e.target.closest(PICK);
    if (dx) place(hov, dx.el, dx.label); else if (el && el !== EDITING) place(hov, el, nameOf(kindOf(el))); else hov.style.display = 'none';
    const s = e.target.closest('[data-block]'); if (s !== hoverSec) { hoverSec = s; refresh(); }
  });
  document.addEventListener('mouseleave', () => { hov.style.display = 'none'; });
  bar.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !hoverSec) return; e.stopPropagation(); const id = hoverSec.dataset.block; if (b.dataset.a === 'edit') host.select({ kind: 'sec', key: id }); else host.action(b.dataset.a, id); });
  addB.addEventListener('click', (e) => { e.stopPropagation(); if (hoverSec) host.action('add', hoverSec.dataset.block); });
  /* click = select; links never navigate here */
  document.addEventListener('click', (e) => {
    if (e.target.closest('.ed-bar,.ed-add,.ed-menu')) return;
    if (EDITING && EDITING.contains(e.target)) return;
    e.preventDefault(); e.stopPropagation();
    const a = e.target.closest('a[href]');
    if (a && (e.ctrlKey || e.metaKey) && host.goto && host.goto(a.getAttribute('href'))) return;
    const dx = deep(e.target);
    if (dx) { SEL = { kind: 'x', key: dx.key, label: dx.label, img: dx.img }; refresh(); host.select(SEL, PAGE === 'project' && CUR ? CUR.slug : null); return; }
    const el = e.target.closest(PICK); if (!el) return;
    SEL = kindOf(el); refresh(); host.select(SEL, PAGE === 'project' && CUR ? CUR.slug : null);
  }, true);
  /* right-click: the layers under the mouse + quick actions */
  const menu = mk('ed-menu'); menu.style.display = 'none';
  const closeMenu = () => (menu.style.display = 'none');
  document.addEventListener('contextmenu', (e) => {
    if (e.target.closest('.ed-menu')) return;
    e.preventDefault(); const layers = []; let n = e.target;
    while (n && n !== document.body) {
      let sl = null;
      if (n.dataset && (n.dataset.w || n.dataset.e || n.dataset.block || n.dataset.zone)) sl = kindOf(n); else { const x = xOf(n); if (x) sl = { kind: 'x', key: x.key, label: x.label, img: x.img }; }
      if (sl && !layers.some((l) => l.sel.kind === sl.kind && l.sel.key === sl.key)) layers.push({ sel: sl, el: n });
      if (n.dataset && (n.dataset.block || n.dataset.zone)) break; n = n.parentElement;
    }
    if (!layers.length) return;
    const sec = e.target.closest('[data-block]'), top = layers[0];
    menu.innerHTML = `<p>Layers</p>${layers.map((l, i) => `<button data-i="${i}" style="padding-left:${10 + Math.min(i, 6) * 0}px">${'›'.repeat(0)}${esc(nameOf(l.sel))}</button>`).join('')}<hr><button data-a="hide">Hide this</button>${top.sel.kind === 'x' || top.sel.kind === 'el' ? '<button data-a="remove" class="dg">Delete this</button>' : top.sel.kind === 'w' ? '<button data-a="wdel" class="dg">Delete this</button>' : ''}<button data-a="copy">Copy style</button><button data-a="paste">Paste style</button>${sec ? `<hr><button data-a="up">Move section up</button><button data-a="down">Move section down</button><button data-a="dup">Duplicate section</button><button data-a="shide">Hide section</button><button data-a="del" class="dg">Delete section</button>` : ''}`;
    menu.style.display = 'block'; const mw = menu.offsetWidth, mh = menu.offsetHeight;
    Object.assign(menu.style, { left: Math.min(e.clientX, innerWidth - mw - 8) + 'px', top: Math.min(e.clientY, innerHeight - mh - 8) + 'px' });
    menu.onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); closeMenu();
      if (b.dataset.i) { const l = layers[+b.dataset.i]; SEL = l.sel; refresh(); host.select(SEL, PAGE === 'project' && CUR ? CUR.slug : null); return; }
      const a = b.dataset.a;
      if (a === 'hide') host.hide(top.sel); else if (a === 'remove') host.remove(top.sel); else if (a === 'wdel') host.widget('del', top.sel.key); else if (a === 'copy') host.copyStyle(top.sel); else if (a === 'paste') host.pasteStyle(top.sel);
      else if (sec) host.action(a === 'shide' ? 'hide' : a, sec.dataset.block);
    };
  }, true);
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('.ed-menu')) closeMenu(); }, true);
  addEventListener('scroll', closeMenu, { passive: true });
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
    else if (!EDITING && SEL && (SEL.kind === 'x' || SEL.kind === 'el') && (e.key === 'Delete' || e.key === 'Backspace')) { e.preventDefault(); host.remove(SEL); }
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

window.PF = { BLOCKS, defaultBlocks, uid, THEME, HEADER, LABELS, FONTS, embed, migrate };

if (PAGE) {
  render().then(() => { if (EDIT) { editor(); window.__ed.after(); window.parent.__pf.ready(); } else cursorRing(); }).catch((e) => {
    $('#app').innerHTML = `<section class="blk" style="--pt:140px;--pb:140px"><div class="bw"><p class="sub">${esc(e.message)}</p></div></section>`;
  });
}
})();
