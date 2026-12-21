// Public, read-only discovery surface for crawlers and AI agents: robots.txt, sitemap, llms.txt,
// Markdown homepage, JSON-LD, about/contact pages, an MCP server card and a tiny MCP endpoint.
// Nothing here exposes game data. Everything else stays behind the login (see auth.js).
// Optional env: SITE_URL, CONTACT_EMAIL, SAME_AS (comma-separated profile URLs).
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function createAgentReady({ publicDir, env = process.env, version = '1.0.0', isLoggedIn = () => false }) {
  const site = String(env.SITE_URL || 'https://gsena-portifolio.site').replace(/\/+$/, '');
  const email = (env.CONTACT_EMAIL || 'contato@juliapamplonaphoto.com').trim();
  const sameAs = String(env.SAME_AS || '').split(',').map((s) => s.trim()).filter((s) => /^https:\/\//.test(s));
  const name = 'Zone Table';
  const desc = 'Private multiplayer web table for a Mutant Year Zero tabletop RPG campaign: real-time map, dice, character sheets and a GM panel. Login required; invite-only.';

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'Organization', '@id': site + '/#org', name, url: site + '/', description: desc,
        ...(sameAs.length ? { sameAs } : {}),
        ...(email ? { email, contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email } } : {}) },
      { '@type': 'WebSite', '@id': site + '/#site', url: site + '/', name, inLanguage: ['pt-BR', 'en'], publisher: { '@id': site + '/#org' } },
      { '@type': 'WebApplication', name, url: site + '/', applicationCategory: 'GameApplication', operatingSystem: 'Any (web browser)',
        description: desc, isAccessibleForFree: false, publisher: { '@id': site + '/#org' } },
      { '@type': 'AboutPage', url: site + '/about.html', name: 'About ' + name },
      { '@type': 'ContactPage', url: site + '/contact.html', name: 'Contact' },
    ],
  };
  const jsonLdTag = `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>`;
  const headExtra = `
  <meta name="description" content="${esc(desc)}" />
  <link rel="canonical" href="${site}/" />
  <link rel="alternate" type="text/markdown" href="${site}/index.md" />
  <link rel="alternate" type="text/plain" href="${site}/llms.txt" title="llms.txt" />
  <meta property="og:title" content="${name}" />
  <meta property="og:description" content="${esc(desc)}" />
  ${jsonLdTag}
  <script>
    if (navigator.modelContext && navigator.modelContext.registerTool) {
      navigator.modelContext.registerTool({
        name: 'site_info',
        description: 'Describe this site: a private, login-protected Mutant Year Zero RPG table. Public pages and contact details.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
        execute: async () => ({ content: [{ type: 'text', text: ${JSON.stringify(desc + ' Pages: ' + site + '/about.html, ' + site + '/contact.html, ' + site + '/llms.txt')} }] }),
      });
    }
  </script>`;
  const footer = `<nav class="center" style="margin-top:1rem;font-size:.9rem" aria-label="Site info">
      <a href="/about.html">About</a> · <a href="/contact.html">Contact</a> · <a href="/terms.html">Terms</a>${email ? ` · <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}
    </nav>`;

  let loginHtml;
  const home = () => {
    if (!loginHtml) {
      loginHtml = fs.readFileSync(path.join(publicDir, 'login.html'), 'utf8')
        .replace('<title>Zone Table</title>', `<title>Zone Table — private Mutant Year Zero RPG table</title>${headExtra}`)
        .replace('</form>\n  </section>', `</form>\n    ${footer}\n  </section>`);
    }
    return loginHtml;
  };

  const md = `# ${name}

${desc}

This site is a private, unofficial fan project for one gaming group. The game itself is behind a login; there is no public data to crawl.

- [About](${site}/about.html)
- [Contact](${site}/contact.html)
- [Terms](${site}/terms.html)
- [llms.txt](${site}/llms.txt)
${email ? `- Email: [${email}](mailto:${email})\n` : ''}`;

  const llms = `# ${name}

> ${desc}

The game is behind a login and is not meant to be crawled. These are the public pages:

- [Home (Markdown)](${site}/index.md): what this site is
- [About](${site}/about.html): purpose and scope
- [Contact](${site}/contact.html): how to reach the owner
- [Terms](${site}/terms.html): terms of use
`;

  const page = (title, body) => `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)} — ${name}</title><meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${site}/${title.toLowerCase()}.html" /><link rel="stylesheet" href="/style.css" /></head>
<body><main class="screen" style="display:block;max-width:40rem;margin:2rem auto;padding:1rem"><h1>${esc(title)}</h1>${body}
<p><a href="/">← ${name}</a></p></main></body></html>`;
  const pages = {
    '/about.html': page('About', `<p>${esc(desc)}</p><p>Zone Table is an unofficial fan project made for a private group. It is not affiliated with the publisher of Mutant: Year Zero and contains no official rulebook text or art.</p>`),
    '/contact.html': page('Contact', email
      ? `<p>Email: <a href="mailto:${esc(email)}">${esc(email)}</a></p>`
      : '<p>This is a private table. To get access, ask the person who invited you.</p>'),
    '/terms.html': page('Terms', '<p>Access is by invitation only, for members of one gaming group. Do not share your login. The service is provided as is, without warranty, and may change or go offline at any time.</p>'),
  };

  const robots = `User-agent: *
Allow: /$
Allow: /about.html
Allow: /contact.html
Allow: /terms.html
Allow: /llms.txt
Allow: /index.md
Disallow: /api/
Disallow: /admin.html

Content-Signal: search=yes, ai-input=no, ai-train=no

Sitemap: ${site}/sitemap.xml
`;
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/about.html', '/contact.html', '/terms.html', '/llms.txt', '/index.md'].map((p) => `  <url><loc>${site}${p}</loc></url>`).join('\n')}
</urlset>
`;
  const card = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
    version: '1.0',
    protocolVersion: '2025-06-18',
    serverInfo: { name: 'zone-table', title: name, version },
    description: 'Read-only information about the Zone Table site. The game itself requires a login and is not exposed over MCP.',
    transport: { type: 'streamable-http', endpoint: site + '/mcp' },
    capabilities: { tools: { listChanged: false } },
    authentication: { required: false },
  };

  // Minimal stateless MCP endpoint (JSON-RPC over POST) with one read-only tool.
  const mcpTools = [{ name: 'site_info', description: 'Describe this site and list its public pages.', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } }];
  const parseJson = express.json({ limit: '10kb' });
  function mcp(req, res) {
    const m = req.body || {};
    const reply = (result) => res.json({ jsonrpc: '2.0', id: m.id ?? null, result });
    const fail = (code, message) => res.json({ jsonrpc: '2.0', id: m.id ?? null, error: { code, message } });
    if (m.id === undefined) return res.status(202).end(); // notification
    if (m.method === 'initialize') return reply({ protocolVersion: '2025-06-18', capabilities: { tools: { listChanged: false } }, serverInfo: card.serverInfo });
    if (m.method === 'ping') return reply({});
    if (m.method === 'tools/list') return reply({ tools: mcpTools });
    if (m.method === 'tools/call' && m.params?.name === 'site_info') return reply({ content: [{ type: 'text', text: md }] });
    return fail(-32601, 'Method not found');
  }

  const LINKS = `<${site}/llms.txt>; rel="describedby"; type="text/plain", <${site}/index.md>; rel="alternate"; type="text/markdown", <${site}/sitemap.xml>; rel="sitemap"; type="application/xml", </.well-known/mcp/server-card.json>; rel="mcp-server-card"`;
  const wantsMd = (req) => /text\/markdown/i.test(req.get('accept') || '') && !/text\/html[^,]*q=1|^text\/html/i.test(req.get('accept') || '');
  const cache = (res) => res.set('Cache-Control', 'public, max-age=300');

  function middleware(req, res, next) {
    const p = req.path;
    if (req.method === 'POST' && p === '/mcp') return parseJson(req, res, () => mcp(req, res));
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (p === '/' || p === '/login.html' || p === '/index.md') res.set('Link', LINKS);
    if (p === '/index.md' || ((p === '/' || p === '/login.html') && wantsMd(req))) return cache(res).type('text/markdown; charset=utf-8').send(md);
    if (p === '/' && !isLoggedIn(req) && !req.url.includes('?')) return cache(res).type('html').send(home());
    if (p === '/login.html') return cache(res).type('html').send(home());
    if (p === '/robots.txt') return cache(res).type('text/plain').send(robots);
    if (p === '/sitemap.xml') return cache(res).type('application/xml').send(sitemap);
    if (p === '/llms.txt') return cache(res).type('text/plain; charset=utf-8').send(llms);
    if (p === '/.well-known/mcp/server-card.json') return cache(res).json(card);
    if (pages[p]) return cache(res).type('html').send(pages[p]);
    // Logged-out visitors get a real 404 for paths that do not exist (instead of a blanket 401).
    if (!isLoggedIn(req) && !/^\/(api|socket\.io|shared|vendor|release\.json|health|auth|login)/.test(p)) {
      const f = path.join(publicDir, path.normalize(p));
      if (!f.startsWith(publicDir) || !fs.existsSync(f)) return res.status(404).type('text/plain').send('Not found');
    }
    next();
  }
  return { middleware, jsonld, md, robots, sitemap, llms, card };
}
