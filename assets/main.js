/* Portfolio site — renders every page from content/site.json and content/projects.json.
   Edit content with Pages CMS (https://app.pagescms.org); no code changes needed. */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel) => document.querySelector(sel);

// When shown inside the admin editor, read the unsaved draft instead of the published files.
function draft() { try { return window.parent !== window && window.parent.__DRAFT ? window.parent.__DRAFT : null; } catch (e) { return null; } }
const u = (s) => { const d = draft(); return (d && d.blobs && d.blobs[s]) || s; };

async function load(path) {
  const d = draft();
  if (d && d[path]) return JSON.parse(JSON.stringify(d[path]));
  const r = await fetch(path + '?v=' + Date.now());
  if (!r.ok) throw new Error('Could not load ' + path);
  return r.json();
}

function media(src, color, label) {
  return src
    ? `<div class="media"><img src="${esc(u(src))}" alt="${esc(label)}" loading="lazy"></div>`
    : `<div class="media"><div class="ph" style="--c:${esc(color || '#1F2326')}">${esc(label || 'Image')}</div></div>`;
}

// layout settings (Site texts → Layout); defaults keep the original look
const lay = (site) => ({ home_columns: '2', work_columns: '2', project_columns: '1', cursor_ring: true, ...(site.layout || {}) });
// project images as rows of 1–4 columns; older projects only have a flat gallery
const rowsOf = (p, site) => (p.rows && p.rows.length ? p.rows : (p.gallery || []).length ? [{ cols: lay(site).project_columns, ratio: 'auto', images: p.gallery }] : [])
  .filter((r) => (r.images || []).length);

// home slider settings (Site texts → Home slider)
const SLIDER_DEFAULT = { show: true, title: 'Social media & typography', mode: 'categories', categories: ['Social media', 'Typography'], images: [], speed: 'normal' };
function sliderItems(site, projects) {
  const s = { ...SLIDER_DEFAULT, ...(site.slider || {}) };
  if (!s.show) return { s, items: [] };
  if (s.mode === 'manual') return { s, items: (s.images || []).map((img) => ({ img, href: (projects.find((p) => (p.gallery || []).includes(img)) || {}).slug })) };
  const cats = s.categories || [];
  const items = [];
  projects.filter((p) => cats.includes(p.category)).forEach((p) => {
    const imgs = rowsOf(p, site).flatMap((r) => r.images || []);
    (imgs.length ? imgs : p.cover ? [p.cover] : []).forEach((img) => items.push({ img, href: p.slug }));
  });
  return { s, items };
}

function slider(site, projects) {
  const { s, items } = sliderItems(site, projects);
  if (!items.length) return '';
  let loop = [...items];
  while (loop.length < 10) loop = loop.concat(items);
  const per = { slow: 6, normal: 4, fast: 2.5 }[s.speed] || 4;
  const card = (it) => `<a class="sl-item" ${it.href ? `href="project.html?p=${encodeURIComponent(it.href)}"` : ''}><img src="${esc(u(it.img))}" alt="" loading="lazy"></a>`;
  return `<section class="slider">
    ${s.title ? `<div class="sl-head"><h2 class="rv">${esc(s.title)}</h2></div>` : ''}
    <div class="sl-view"><div class="sl-track" style="--dur:${Math.round(loop.length * per)}s">${loop.map(card).join('')}${loop.map(card).join('')}</div></div>
  </section>`;
}

const projectUrl = (p) => `project.html?p=${encodeURIComponent(p.slug || '')}`;

function nav(site, page) {
  const l = (href, key, text) => `<a href="${href}" class="${page === key ? 'on' : ''}">${text}</a>`;
  return `<header class="nav"><div class="nav-in">
    <a class="logo" href="index.html"><i></i>${esc(site.name)}</a>
    <nav class="links">${l('index.html', 'home', 'Home')}${l('work.html', 'work', 'Work')}${l('about.html', 'about', 'About')}${l('contact.html', 'contact', 'Contact')}</nav>
  </div></header>`;
}

function footer(site) {
  const words = (site.footer?.marquee || []).map((w) => `<span>${esc(w)}</span><em>↑</em>`).join('');
  const socials = (site.socials || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('');
  return `<footer class="foot">
    <div class="cta rv"><h2>${esc(site.footer?.cta)}</h2><a class="btn" href="contact.html">Get in touch</a></div>
    <div class="marq"><div class="track">${words}${words}${words}${words}</div></div>
    <div class="tiles"><a href="work.html">Work</a><a href="about.html">About</a><a href="contact.html">Contact</a></div>
    <div class="bottom"><span>© ${new Date().getFullYear()} ${esc(site.name)}</span><div>${socials}</div><span>${esc(site.location)}</span></div>
  </footer>`;
}

/* ---------- pages ---------- */

function home(site, projects) {
  const list = projects.filter((p) => p.featured !== false);
  const tile = (p) => `<a class="tile rv" href="${projectUrl(p)}">
      ${media(p.cover, p.color, p.title)}
      <div class="cap"><b>${esc(p.title)}</b><span>${esc(p.category)}</span></div></a>`;
  const t = site.testimonial || {};
  return `
  <section class="hero wrap">
    <h1 class="h1 rv">${esc(site.home?.headline)}</h1>
    <p class="sub rv">${esc(site.home?.subline)}</p>
    <div class="meta">${site.available ? '<span><span class="dot"></span>Available for work</span>' : '<span></span>'}<span style="color:var(--muted)">${esc(site.location)}</span></div>
  </section>
  <section class="wall c${esc(lay(site).home_columns)}">${list.map(tile).join('')}</section>
  ${slider(site, projects)}
  ${t.show ? `<section class="quote wrap rv">
    <div class="ava">${t.photo ? `<img src="${esc(u(t.photo))}" alt="${esc(t.author)}">` : ''}</div>
    <p>“${esc(t.quote)}”</p><small>${esc(t.author)}${t.role ? ', ' + esc(t.role) : ''}</small>
  </section>` : ''}`;
}

function work(site, projects) {
  const w = { columns: lay(site).work_columns, card_ratio: '16/9', card_style: 'card', show_filters: true, show_tags: true, ...(site.work || {}) };
  const used = [...new Set(projects.map((p) => p.category).filter(Boolean))];
  const cats = [...(site.categories || []).filter((c) => used.includes(c)), ...used.filter((c) => !(site.categories || []).includes(c))];
  const card = (p) => `<a class="card rv" href="${projectUrl(p)}" data-cat="${esc(p.category)}">
      ${media(p.cover, p.color, p.title)}
      <h2>${esc(p.title)}</h2>
      ${w.show_tags && (p.tags || []).length ? `<div class="tags">${p.tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}</a>`;
  return `
  <section class="hero wrap"><h1 class="h1 rv">${esc(w.headline)}</h1><p class="sub rv">${esc(w.subline)}</p></section>
  <section class="wrap">
    ${w.show_filters && cats.length > 1 ? `<div class="filters"><button class="on" data-f="*">All</button>${cats.map((c) => `<button data-f="${esc(c)}">${esc(c)}</button>`).join('')}</div>` : ''}
    <div class="grid c${esc(w.columns)} ${w.card_style === 'plain' ? 'plain' : ''}" style="--cr:${esc(w.card_ratio)}">${projects.map(card).join('')}</div>
  </section>`;
}

function about(site, projects) {
  const a = site.about || {};
  return `
  <section class="ab-hero">
    <div class="stripe"></div>
    <div class="por">${media(a.portrait, '#2A2E30', 'Your portrait')}</div>
    <h1>${esc(a.headline)}</h1>
  </section>
  <section class="wrap">
    <p class="intro rv">${esc(a.intro)}</p>
    <div class="points">${(a.points || []).map((pt, i) => `<div class="point rv"><b>${String(i + 1).padStart(2, '0')}</b><p>${esc(pt.text)}</p></div>`).join('')}</div>
  </section>
  ${(a.experience || []).length ? `<section class="wrap xp">
    <h2 class="rv">${esc(a.experience_title || 'Experience')}</h2>
    <div>${a.experience.map((x) => `<div class="xp-row rv"><b>${esc(x.company)}</b><span>${esc(x.role)}</span><span>${esc(x.place)}</span><span>${esc(x.years)}</span></div>`).join('')}</div>
    ${(a.skills || []).length ? `<div class="skills rv">${a.skills.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : ''}
  </section>` : ''}
  ${(a.clients || []).length ? `<section class="clients wrap">
    <h2 class="rv">${esc(a.clients_title)}</h2>
    <div class="logos">${a.clients.map((c) => c.logo ? `<img src="${esc(u(c.logo))}" alt="${esc(c.name)}">` : `<span>${esc(c.name)}</span>`).join('')}</div>
  </section>` : ''}`;
}

function contact(site) {
  const socials = (site.socials || []).map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join('<br>');
  return `
  <section class="c-hero wrap"><h1 class="rv">${esc(site.contact?.headline)}</h1><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></section>
  <section class="wrap"><div class="boxes">
    <div class="box rv"><h3>Contact info</h3><p>${esc(site.phone)}<br><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p></div>
    <div class="box rv"><h3>Location</h3><p>${esc(site.contact?.location_text || site.location)}</p></div>
    <div class="box rv"><h3>Social</h3><p>${socials}</p></div>
  </div></section>`;
}

function project(site, projects) {
  const slug = new URLSearchParams(location.search).get('p');
  const i = Math.max(0, projects.findIndex((p) => p.slug === slug));
  const p = projects[i];
  if (!p) return `<section class="hero wrap"><h1 class="h1">Project not found</h1><p class="sub"><a href="work.html">Back to work →</a></p></section>`;
  document.title = `${p.title} — ${site.name}`;
  const next = projects[(i + 1) % projects.length];
  const block = (title, text) => text ? `<div class="rv"><h3>${title}</h3><p>${esc(text)}</p></div>` : '';
  return `
  <section class="p-head wrap">
    <a class="back" href="work.html">← All work</a>
    <h1 class="rv">${esc(p.title)}</h1>
    ${p.summary ? `<p class="sub rv" style="text-align:left;max-width:720px">${esc(p.summary)}</p>` : ''}
    <div class="p-info">
      ${p.client ? `<div><small>Client</small>${esc(p.client)}</div>` : ''}
      ${p.category ? `<div><small>Category</small>${esc(p.category)}</div>` : ''}
      ${(p.tags || []).length ? `<div><small>Services</small>${p.tags.map(esc).join(', ')}</div>` : ''}
      ${p.year ? `<div><small>Year</small>${esc(p.year)}</div>` : ''}
    </div>
  </section>
  <section class="p-cover wrap rv">${media(p.cover, p.color, p.title)}</section>
  <section class="wrap"><div class="p-text">${block('The challenge', p.challenge)}${block('The idea', p.idea)}${block('The result', p.result)}</div></section>
  ${rowsOf(p, site).length ? `<section class="wrap p-gal">${rowsOf(p, site).map((r) => `<div class="p-row c${esc(r.cols)}" ${r.ratio && r.ratio !== 'auto' ? `style="--r:${esc(r.ratio)}" data-r` : ''}>${(r.images || []).map((g) => `<img class="rv" src="${esc(u(g))}" alt="${esc(p.title)}" loading="lazy">`).join('')}</div>`).join('')}</section>` : ''}
  ${next && next !== p ? `<a class="p-next wrap" href="${projectUrl(next)}"><small>Next project</small><b>${esc(next.title)} →</b></a>` : ''}`;
}

/* ---------- boot ---------- */

const PAGES = { home, work, about, contact, project };
let SITE = {};

(async function () {
  const page = document.body.dataset.page;
  try {
    const [site, projects] = await Promise.all([load('content/site.json'), load('content/projects.json')]);
    SITE = site;
    if (page !== 'project') document.title = `${site.name} — ${site.role}`;
    $('#nav').innerHTML = nav(site, page === 'project' ? 'work' : page);
    $('#app').innerHTML = PAGES[page](site, projects);
    $('#foot').innerHTML = footer(site);
  } catch (e) {
    $('#app').innerHTML = `<section class="hero wrap"><p class="sub">${esc(e.message)}</p></section>`;
    return;
  }

  // filters on work page
  document.querySelectorAll('.filters button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach((x) => x.classList.toggle('on', x === b));
    document.querySelectorAll('.card').forEach((c) => { c.style.display = b.dataset.f === '*' || c.dataset.cat === b.dataset.f ? '' : 'none'; });
  }));

  // soft ring that follows the mouse and grows over clickable things
  if (lay(SITE).cursor_ring !== false && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const ring = document.createElement('div'); ring.className = 'cur'; document.body.appendChild(ring);
    let x = -100, y = -100, rx = x, ry = y;
    addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; ring.classList.add('on'); }, { passive: true });
    document.addEventListener('mouseleave', () => ring.classList.remove('on'));
    document.addEventListener('mouseover', (e) => ring.classList.toggle('big', !!e.target.closest('a,button,.tile,.sl-item,.card,label')));
    document.addEventListener('mousedown', () => ring.classList.add('press'));
    document.addEventListener('mouseup', () => ring.classList.remove('press'));
    (function loop() { rx += (x - rx) * 0.22; ry += (y - ry) * 0.22; ring.style.transform = `translate(${rx}px, ${ry}px)`; requestAnimationFrame(loop); })();
  }

  // reveal on scroll
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
  document.querySelectorAll('.rv').forEach((el) => io.observe(el));

})();
