#!/usr/bin/env node
// Gera o site estático. Sem dependências: basta Node 20 ou superior.
//
//   node _src/build.mjs              gera as páginas na raiz do repositório
//   node _src/build.mjs --check      confirma que as páginas geradas estão atualizadas
//   node _src/build.mjs --release    falha enquanto houver informação legal por confirmar
//   node _src/build.mjs --out DIR    gera uma cópia completa noutra pasta
//   node _src/build.mjs --relative   ligações relativas, para pré-visualizar sem servidor (com --out)
//   node _src/build.mjs --projects DIR   lê os projetos de outra pasta (usado nos testes)

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, posix, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as tpl from './templates.mjs';

const SRC = dirname(fileURLToPath(import.meta.url));
const ROOT = dirname(SRC);
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const value = (n) => (flag(n) ? args[args.indexOf(n) + 1] : undefined);
const OUT = value('--out') ? resolve(value('--out')) : ROOT;
const relative = flag('--relative');
const fail = (list) => { console.error(list.map((m) => `ERRO  ${m}`).join('\n')); process.exit(1); };
if (relative && OUT === ROOT) fail(['--relative só pode ser usado com --out']);

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const site = json(join(SRC, 'site.json'));
const legal = json(join(SRC, 'content/legal-data.json'));
const texts = Object.fromEntries(site.languages.map((l) => [l, json(join(SRC, `content/${l}.json`))]));
const errors = [];

// 1. As três línguas têm exatamente a mesma estrutura.
const shape = (o, p = '') => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => shape(v, `${p}.${k}`)) : [p]);
const reference = shape(texts[site.languages[0]]).join('\n');
for (const l of site.languages) if (shape(texts[l]).join('\n') !== reference) errors.push(`content/${l}.json não tem a mesma estrutura que ${site.languages[0]}.json`);

// 2. Projetos: só entram os publicados, completos e com autorização registada.
const projectsDir = value('--projects') ? resolve(value('--projects')) : join(SRC, 'content/projects');
const projects = readdirSync(projectsDir).filter((f) => f.endsWith('.json')).sort()
  .map((f) => ({ file: f, ...json(join(projectsDir, f)) }))
  .filter((p) => p.published === true);
for (const p of projects) {
  const e = (m) => errors.push(`projects/${p.file}: ${m}`);
  for (const k of ['title', 'summary', 'context', 'work']) for (const l of site.languages) if (!p[k]?.[l]?.length) e(`falta ${k}.${l}`);
  if (p.result) for (const l of site.languages) if (!p.result[l]?.length) e(`falta result.${l}`);
  if (!/^[a-z0-9-]+$/.test(p.slug ?? '')) e('slug em falta ou inválido');
  if (!['project', 'application', 'case-study'].includes(p.type)) e('type tem de ser project, application ou case-study');
  if (!p.verified?.by || !p.verified?.date) e('falta verified.by e verified.date (quem confirmou os factos e quando)');
  if (p.rightsConfirmed !== true) e('rightsConfirmed tem de ser true (direito de mostrar o projeto, incluindo autorização de terceiros)');
  if (p.link && !p.link.startsWith('https://')) e('link tem de começar por https://');
  // Capturas de ecrã: ficheiro existente, medidas, texto alternativo e revisão de dados confidenciais.
  for (const [i, img] of (p.images ?? []).entries()) {
    if (!img.src?.startsWith('/assets/projetos/') || !(existsSync(join(ROOT, img.src)) || existsSync(join(projectsDir, img.src)))) e(`images[${i}]: o ficheiro tem de existir em /assets/projetos/`);
    if (!(img.width > 0 && img.height > 0)) e(`images[${i}]: faltam width e height`);
    for (const l of site.languages) { if (!img.alt?.[l]) e(`images[${i}]: falta alt.${l}`); if (img.caption && !img.caption[l]) e(`images[${i}]: falta caption.${l}`); }
  }
  if (p.images?.length && p.imagesReviewed !== true) e('imagesReviewed tem de ser true (sem dados pessoais, de clientes ou de terceiros visíveis)');
}
if (new Set(projects.map((p) => p.slug)).size !== projects.length) errors.push('há projetos com o mesmo slug');
projects.sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
if (errors.length) fail(errors);

// 3. Páginas.
const version = createHash('sha256').update(readFileSync(join(ROOT, 'assets/site.css'))).update(readFileSync(join(ROOT, 'assets/site.js'))).update(readFileSync(join(ROOT, 'assets/desenhos.js'))).digest('hex').slice(0, 8);
const projectPath = (p, l) => `${site.routes.projects[l]}${p.slug}/`;
// Dados exigidos em cada regime de identificação do editor.
const legalModes = { identified: ['name', 'address', 'phone', 'hostPhone'], anonymous: ['name'] }; // LCEN 1-1, II: só nome e morada do alojamento; o telefone (1-1, I, 4°) só é exigido no regime identified
if (legal.mode !== null && !legalModes[legal.mode]) fail(["legal-data.json: mode tem de ser 'identified', 'anonymous' ou null"]);
const legalPending = ['mode', ...(legalModes[legal.mode] ?? []), 'controller', 'legalBasis', 'retention', 'mailProvider', 'intermediary', 'contentOwner'].filter((k) => legal[k] === null);
// O repositório é público: dados pessoais só com autorização registada.
const personal = ['name', 'address', 'phone', 'controller'].filter((k) => legal[k]);
if (personal.length && legal.personalDataAuthorized !== true) fail([`legal-data.json: ${personal.join(', ')} preenchido sem personalDataAuthorized: true`]);
if (legal.mode === 'identified') for (const k of legalModes.identified) if (legal[k] === false) legalPending.push(k);
if (legal.mode === 'anonymous' && legal.hostInformed !== true) legalPending.push('hostInformed');
if (legal.controller === false) legalPending.push('controller');
const files = new Map();
const fileOf = (path) => `${path.slice(1)}index.html`;
const context = (lang, path) => ({
  site, lang, t: texts[lang], legal, projects, version, projectPath,
  u: (target) => {
    if (!relative) return target;
    const r = posix.relative(path, target.endsWith('/') ? `${target}index.html` : target);
    return r || 'index.html';
  },
});
const add = (id, paths, render, extra = {}) => {
  for (const lang of site.languages) {
    const c = context(lang, paths[lang]);
    files.set(fileOf(paths[lang]), tpl.layout(c, { id, paths, ...extra, ...render(c) }));
  }
};
const indexed = [];
add('home', site.routes.home, tpl.home); indexed.push(site.routes.home);
for (const id of ['legal', 'privacy', 'terms']) {
  add(id, site.routes[id], (c) => tpl.textPage(c, id), { noindex: legalPending.length > 0 });
  if (!legalPending.length) indexed.push(site.routes[id]);
}
if (projects.length) {
  add('projects', site.routes.projects, tpl.projectIndex); indexed.push(site.routes.projects);
  for (const p of projects) {
    const paths = Object.fromEntries(site.languages.map((l) => [l, projectPath(p, l)]));
    add(`project-${p.slug}`, paths, (c) => tpl.projectPage(c, p)); indexed.push(paths);
  }
}
files.set('404.html', tpl.notFound(context('fr', '/')));
files.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${indexed.flatMap((paths) => site.languages.map((l) => `<url><loc>${site.url}${paths[l]}</loc>${[...site.languages.map((k) => [k, paths[k]]), ['x-default', paths[site.languages[0]]]].map(([k, v]) => `<xhtml:link rel="alternate" hreflang="${k}" href="${site.url}${v}"/>`).join('')}</url>`)).join('\n')}
</urlset>
`);

// 4. Verificações sobre o HTML gerado.
const known = (path) => { const f = decodeURI(path.split(/[?#]/)[0]).slice(1); return files.has(f === '' || f.endsWith('/') ? `${f}index.html` : f) || existsSync(join(ROOT, f)) || existsSync(join(projectsDir, f)); };
for (const [name, html] of files) {
  if (!name.endsWith('.html')) continue;
  const e = (m) => errors.push(`${name}: ${m}`);
  if (/[\u2013\u2014]/.test(html)) e('contém travessão');
  if (/\p{Extended_Pictographic}/u.test(html.replace(/[©®]/g, ''))) e('contém emoji');
  if ((html.match(/<h1[ >]/g) ?? []).length !== 1) e('tem de ter um único h1');
  if (/undefined|\[object/.test(html)) e('contém um valor indefinido');
  // Termos incompatíveis com o enquadramento do site (site.json, forbidden).
  const visible = html.replace(/[’]/g, "'").toLowerCase();
  for (const w of site.forbidden) if (new RegExp(`(^|[^\\p{L}])${w.toLowerCase().replace(/[/]/g, '\\/')}([^\\p{L}]|$)`, 'u').test(visible)) e(`termo não permitido "${w}"`);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, href] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (href.startsWith('#') && !ids.has(href.slice(1))) e(`âncora inexistente ${href}`);
    if (!relative && href.startsWith('/') && !known(href)) e(`ligação quebrada ${href}`);
    if (href.startsWith('http:')) e(`ligação sem https ${href}`);
  }
}
if (flag('--release') && legalPending.length) errors.push(`informação legal por confirmar em content/legal-data.json: ${legalPending.join(', ')}`);
if (errors.length) fail(errors);

// 5. Escrita. A lista de ficheiros gerados permite apagar páginas que deixaram de existir.
const manifest = join(SRC, 'generated.txt');
const listing = [...files.keys()].sort().join('\n') + '\n';
if (flag('--check')) {
  const stale = [...files].filter(([f, body]) => !existsSync(join(ROOT, f)) || readFileSync(join(ROOT, f), 'utf8') !== body).map(([f]) => f);
  if (stale.length || !existsSync(manifest) || readFileSync(manifest, 'utf8') !== listing) fail([`páginas desatualizadas: ${stale.join(', ') || 'generated.txt'}. Executar node _src/build.mjs`]);
  console.log(`OK  ${files.size} ficheiros atualizados`);
} else {
  if (OUT === ROOT && existsSync(manifest)) {
    for (const f of readFileSync(manifest, 'utf8').split('\n').filter(Boolean)) {
      const target = resolve(ROOT, f);
      if (!files.has(f) && target.startsWith(ROOT + sep) && /\.(html|txt|xml)$/.test(f)) rmSync(target, { force: true });
    }
  }
  for (const [f, body] of files) { mkdirSync(dirname(join(OUT, f)), { recursive: true }); writeFileSync(join(OUT, f), body); }
  if (OUT === ROOT) writeFileSync(manifest, listing);
  else { cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true }); if (existsSync(join(projectsDir, 'assets'))) cpSync(join(projectsDir, 'assets'), join(OUT, 'assets'), { recursive: true }); for (const f of ['favicon.ico', 'logo-apl-branco.png', 'CNAME']) cpSync(join(ROOT, f), join(OUT, f)); }
  console.log(`OK  ${files.size} ficheiros gerados${projects.length ? `, ${projects.length} projeto(s)` : ', sem projetos publicados'}`);
}
if (legalPending.length) console.log(`AVISO  ${legalPending.length} campos legais por confirmar. O site não deve ser publicado.`);
