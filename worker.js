// Portfolio editor backend (Cloudflare Worker).
// Serves the site as usual and adds a small private API for the editor at /admin:
//   POST /api/login    { user, pass }  -> { token }
//   GET  /api/content                  -> { site, projects }
//   POST /api/publish  { site, projects, files: { "images/x.jpg": base64 } }
//   GET  /api/history                  -> { versions: [{ sha, date, message }] }
//   GET  /api/version?sha=…            -> { site, projects } as they were in that version
// Secrets (Cloudflare → this Worker → Settings → Variables and Secrets):
//   ADMIN_USER, ADMIN_PASS, GITHUB_TOKEN   (GITHUB_REPO is set in wrangler.jsonc)

const enc = new TextEncoder();

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

function safeEqual(a, b) {
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

async function sign(env, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_USER + '|' + env.ADMIN_PASS + '|' + env.GITHUB_TOKEN), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
  return btoa(String.fromCharCode(...sig)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function makeToken(env) {
  const exp = String(Date.now() + 7 * 24 * 60 * 60 * 1000); // signed in for 7 days
  return exp + '.' + (await sign(env, exp));
}

async function validToken(env, token) {
  const [exp, sig] = String(token || '').split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await sign(env, exp));
}

async function gh(env, path, opts = {}) {
  const r = await fetch('https://api.github.com/repos/' + env.GITHUB_REPO + path, {
    method: opts.method || 'GET',
    body: opts.body,
    headers: {
      Authorization: 'Bearer ' + env.GITHUB_TOKEN,
      Accept: opts.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'User-Agent': 'portfolio-editor',
      ...(opts.body ? { 'Content-Type': 'application/json' } : {})
    }
  });
  if (!r.ok) throw new Error('GitHub ' + r.status + ': ' + (await r.text()).slice(0, 200));
  return opts.raw ? r.text() : r.json();
}

const b64 = (str) => { let bin = ''; enc.encode(str).forEach((b) => (bin += String.fromCharCode(b))); return btoa(bin); };

async function publish(env, { site, projects, files = {} }) {
  if (!site || typeof site !== 'object' || !Array.isArray(projects)) throw new Error('Nothing to publish');
  const repo = await gh(env, '');
  const branch = repo.default_branch;
  const ref = await gh(env, '/git/ref/heads/' + branch);
  const base = await gh(env, '/git/commits/' + ref.object.sha);
  const tree = [];
  for (const [path, data] of Object.entries(files)) {
    if (!/^images\/[\w؀-ۿ.-]+\.(jpe?g|png|webp|gif|svg)$/i.test(path)) throw new Error('Not allowed: ' + path);
    const blob = await gh(env, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: data, encoding: 'base64' }) });
    tree.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  for (const [path, obj] of [['content/site.json', site], ['content/projects.json', projects]]) {
    const blob = await gh(env, '/git/blobs', { method: 'POST', body: JSON.stringify({ content: b64(JSON.stringify(obj, null, 2) + '\n'), encoding: 'base64' }) });
    tree.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const t = await gh(env, '/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree }) });
  const c = await gh(env, '/git/commits', { method: 'POST', body: JSON.stringify({ message: 'Update portfolio content', tree: t.sha, parents: [ref.object.sha] }) });
  await gh(env, '/git/refs/heads/' + branch, { method: 'PATCH', body: JSON.stringify({ sha: c.sha }) });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    try {
      const missing = ['ADMIN_USER', 'ADMIN_PASS', 'GITHUB_TOKEN', 'GITHUB_REPO'].filter((k) => !env[k]);
      if (missing.length) return json({ error: 'Add these secrets in Cloudflare first: ' + missing.join(', ') }, 500);

      if (url.pathname === '/api/login' && request.method === 'POST') {
        const { user, pass } = await request.json();
        if (safeEqual(user || '', env.ADMIN_USER) && safeEqual(pass || '', env.ADMIN_PASS)) return json({ token: await makeToken(env) });
        await new Promise((r) => setTimeout(r, 1500)); // slow down guessing
        return json({ error: 'Wrong username or password' }, 401);
      }

      const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
      if (!(await validToken(env, token))) return json({ error: 'Please sign in again' }, 401);

      if (url.pathname === '/api/content' && request.method === 'GET') {
        const repo = await gh(env, '');
        const ref = '?ref=' + repo.default_branch;
        const [site, projects] = await Promise.all([
          gh(env, '/contents/content/site.json' + ref, { raw: true }),
          gh(env, '/contents/content/projects.json' + ref, { raw: true })
        ]);
        return json({ site: JSON.parse(site), projects: JSON.parse(projects) });
      }

      if (url.pathname === '/api/history' && request.method === 'GET') {
        const commits = await gh(env, '/commits?path=content/site.json&per_page=30');
        return json({ versions: commits.map((c) => ({ sha: c.sha, date: c.commit.author.date, message: c.commit.message.split('\n')[0] })) });
      }

      if (url.pathname === '/api/version' && request.method === 'GET') {
        const sha = url.searchParams.get('sha') || '';
        if (!/^[0-9a-f]{7,40}$/i.test(sha)) return json({ error: 'Bad version' }, 400);
        const [site, projects] = await Promise.all([
          gh(env, '/contents/content/site.json?ref=' + sha, { raw: true }),
          gh(env, '/contents/content/projects.json?ref=' + sha, { raw: true })
        ]);
        return json({ site: JSON.parse(site), projects: JSON.parse(projects) });
      }

      if (url.pathname === '/api/publish' && request.method === 'POST') {
        await publish(env, await request.json());
        return json({ ok: true });
      }

      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: e.message }, 500);
    }
  }
};
