// Modelos de página. Cada função devolve HTML; nenhum texto visível é escrito aqui.

import { documents } from '../assets/demo.js';

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Apóstrofo tipográfico e espaço inseparável antes da pontuação dupla em francês.
export const typeset = (s, lang) => {
  let t = String(s).replace(/'/g, '’');
  if (lang === 'fr') t = t.replace(/ ([:;?!])/g, '\u00a0$1');
  return escape(t);
};

export function layout(c, page) {
  const { site, lang, t, u, projects } = c;
  const x = (s) => typeset(s, lang);
  const abs = (p) => site.url + p;
  const alternates = site.languages.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(page.paths[l])}">`).join('\n');
  const home = site.routes.home[lang];
  const isHome = page.id === 'home';
  const anchor = (id) => (isHome ? `#${id}` : `${u(home)}#${id}`);
  const jsonld = isHome ? `\n<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: 'APL Consulting', url: site.url + '/', inLanguage: Object.values(site.locales) })}</script>` : '';
  return `<!doctype html>
<html lang="${site.locales[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${x(page.title)}</title>
<meta name="description" content="${x(page.description)}">
${page.noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${abs(page.paths[lang])}">
${alternates}
<link rel="alternate" hreflang="x-default" href="${abs(page.paths[site.languages[0]])}">
<meta name="theme-color" content="#131619">
<meta property="og:type" content="website">
<meta property="og:site_name" content="APL Consulting">
<meta property="og:locale" content="${{ fr: 'fr_FR', pt: 'pt_PT', en: 'en_GB' }[lang]}">
<meta property="og:title" content="${x(page.title)}">
<meta property="og:description" content="${x(page.description)}">
<meta property="og:url" content="${abs(page.paths[lang])}">
<meta property="og:image" content="${abs('/assets/og.jpg')}">
<meta property="og:image:width" content="1024">
<meta property="og:image:height" content="538">
<meta property="og:image:alt" content="APL Consulting">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${u('/favicon.ico')}" sizes="48x48">
<link rel="apple-touch-icon" href="${u('/assets/apple-touch-icon.png')}">
<link rel="preload" href="${u('/assets/sofia-sans-extra-condensed.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${u('/assets/sofia-sans.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${u('/assets/site.css')}?v=${c.version}">
<script src="${u('/assets/site.js')}?v=${c.version}" defer></script>${isHome ? `\n<script type="module" src="${u('/assets/demo.js')}?v=${c.version}"></script>` : ''}${jsonld}
</head>
<body>
<a class="saltar" href="#conteudo">${x(t.nav.skip)}</a>
<header class="lado escuro">
<a class="marca" href="${u(home)}" aria-label="${x(t.nav.homeLink)}"><img src="${u('/assets/logo.webp')}" width="148" height="80" alt=""></a>
<nav class="menu" aria-label="${x(t.nav.label)}">
<a href="${anchor('demo')}">${x(t.nav.demo)}</a>
<a href="${anchor('skills')}">${x(t.nav.skills)}</a>
${projects.length ? `<a href="${u(site.routes.projects[lang])}">${x(t.nav.projects)}</a>\n` : ''}<a href="${anchor('about')}">${x(t.nav.about)}</a>
<a href="${anchor('contact')}">${x(t.nav.contact)}</a>
</nav>
<nav class="idiomas" aria-label="${x(t.nav.languages)}">
${site.languages.map((l) => `<a href="${u(page.paths[l])}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ''} aria-label="${{ fr: 'FR, français', pt: 'PT, português', en: 'EN, English' }[l]}">${l.toUpperCase()}</a>`).join('\n')}
</nav>
</header>
<div class="folha">
<main id="conteudo" tabindex="-1">
${page.body}
</main>
<footer>
<div class="rodape wrap">
<p>APL Consulting</p>
<nav aria-label="${x(t.nav.legalNav)}"><ul>
${['legal', 'privacy', 'terms'].map((k) => `<li><a href="${u(site.routes[k][lang])}"${page.id === k ? ' aria-current="page"' : ''}>${x(t[k].title)}</a></li>`).join('\n')}
</ul></nav>
</div>
</footer>
</div>${page.dialog ?? ''}
</body>
</html>
`;
}

const COPY_ICON = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6h10v10H6z"/><path d="M12 3.5V2H2v10h1.5"/></svg>';
const copyButton = (t, x, cls) => `<button type="button" class="botao ${cls}" data-copiar data-ok="${x(t.copy.ok)}" data-falha="${x(t.copy.fail)}" hidden>${COPY_ICON}${x(t.copy.button)}</button>`;

const projectList = (c, list, level) => `<ul class="lista">
${list.map((p) => `<li><h${level}><a href="${c.u(c.projectPath(p, c.lang))}">${typeset(p.title[c.lang], c.lang)}</a></h${level}><p>${typeset(p.summary[c.lang], c.lang)}</p></li>`).join('\n')}
</ul>`;

export function home(c) {
  const { t, lang, site, projects } = c;
  const x = (s) => typeset(s, lang);
  const h = t.home;
  const mail = `href="mailto:${site.email}" data-mail`;
  const d = h.demo;
  const start = { qty: 12, product: 0, day: 1 };
  const doc = documents(d, start);
  const out = (k, tag = 'span', cls = '') => `<${tag}${cls ? ` class="${cls}"` : ''} data-campo="${k}">${x(doc[k])}</${tag}>`;
  const select = (name, label, options, chosen) => `<select name="${name}" aria-label="${x(label)}" autocomplete="off" disabled>${options.map((o, i) => `<option${i === chosen ? ' selected' : ''}>${x(o)}</option>`).join('')}</select>`;
  // Os dados levam já a tipografia do idioma, para o texto não mudar ao iniciar.
  const data = JSON.stringify(d).replace(/'/g, '’').replace(/</g, '\\u003c');
  return {
    title: h.title,
    description: h.description,
    body: `<section class="abertura" id="demo"><div class="wrap">
<h1>${h.h1.map((s) => `<span>${x(s)}</span>`).join(' ')}</h1>
<form class="frase" data-demo>${x(d.parts[0])} <input type="number" aria-label="${x(d.labels[0])}" name="qty" min="1" max="999" value="${start.qty}" inputmode="numeric" autocomplete="off" disabled> ${select('product', d.labels[1], d.products.map((p) => p.many), start.product)} ${x(d.parts[1])} ${select('day', d.labels[2], d.days, start.day)}</form>
<p class="ajuda">${x(d.intro)}</p>
</div></section>
<div class="wrap">
<div class="documentos">
<section><h2>${x(d.sheet.title)}</h2>
<table><thead><tr>${d.sheet.cols.map((k) => `<th scope="col">${x(k)}</th>`).join('')}</tr></thead><tbody>
<tr><td>${x(d.products[1].many)}</td><td>4</td><td>${x(d.days[0])}</td></tr>
<tr><td>${x(d.products[2].many)}</td><td>2</td><td>${x(d.days[0])}</td></tr>
<tr class="nova"><td>${out('folha-produto')}</td><td>${out('folha-qtd')}</td><td>${out('folha-dia')}</td></tr>
</tbody></table></section>
<section><h2>${x(d.stock.title)}</h2>${out('stock-num', 'span', 'numero')}<p>${out('stock-nota')}</p></section>
<section><h2>${x(d.note.title)}</h2><div class="guia">${out('guia-num', 'span', 'numero')}<p><strong>${out('guia-produto')}</strong>${out('guia-dia')}</p></div></section>
<section><h2>${x(d.message.title)}</h2><p class="carta" aria-live="polite">${out('mensagem')}</p></section>
</div>
<p class="nota">${x(d.disclaimer)}</p>
</div>
<script type="application/json" id="demo-dados">${data}</script>
<section class="verbos wrap" id="skills">
<h2>${x(h.skills.title)}</h2>
<ul>
${h.skills.items.map((s) => `<li><h3>${x(s.title)}</h3><p>${x(s.text)}</p></li>`).join('\n')}
</ul>
</section>
${projects.length ? `<section class="projetos wrap" id="projects">
<h2>${x(t.projects.title)}</h2>
${projectList(c, projects.slice(0, 3), 3)}${projects.length > 3 ? `\n<p><a href="${c.u(site.routes.projects[lang])}">${x(t.projects.all)}</a></p>` : ''}
</section>
` : ''}<section class="sobre" id="about"><div class="wrap">
<h2>${x(h.about.title)}</h2>
<p>${x(h.about.text)}</p>
</div></section>
<section class="contacto" id="contact"><div class="wrap" data-contacto>
<h2>${x(h.contact.title)}</h2>
<p class="texto">${x(h.contact.text)}</p>
<span class="endereco">${site.email}</span>
<div class="acoes"><a class="botao botao-branco" ${mail}>${x(t.copy.write)}</a>${copyButton(t, x, 'botao-linha')}</div>
<p class="estado" role="status"></p>
</div></section>`,
    dialog: `
<dialog data-email data-contacto aria-labelledby="dialogo-titulo">
<h2 id="dialogo-titulo">${x(t.copy.dialogTitle)}</h2>
<p>${x(t.copy.dialogText)}</p>
<span class="endereco">${site.email}</span>
<form method="dialog" class="acoes">${copyButton(t, x, 'botao-azul')}<button class="botao botao-linha">${x(t.copy.close)}</button></form>
<p class="estado" role="status"></p>
</dialog>`,
  };
}

// Páginas legais. {campo} vem de legal-data.json; sem valor confirmado aparece assinalado.
export function textPage(c, id) {
  const { t, lang, site, legal } = c;
  const x = (s) => typeset(s, lang);
  const fill = (s) => x(s)
    .replace(/\[([^\]]+)\]\((https:[^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\{(\w+)\}/g, (_, k) => {
      if (k === 'email') return `<a href="mailto:${site.email}">${site.email}</a>`;
      const v = legal[k];
      if (v === undefined) throw new Error(`Campo legal desconhecido: ${k}`);
      if (v === null) return `<mark class="pendente">${x(t.pending)}</mark>`;
      return x(typeof v === 'object' ? v[lang] : v);
    });
  const applies = ([, v]) => { const m = /^\{(\w+)\}$/.exec(v); return !m || legal[m[1]] !== false; };
  const doc = t[id];
  // A identificação do editor depende do regime escolhido em legal-data.json.
  const sections = doc.sections.map((s) => {
    const m = s.modes?.[legal.mode ?? 'pending'] ?? {};
    const text = [...(s.text ?? []), ...(m.text ?? [])];
    return { title: s.title, text: text.length ? text : undefined, rows: [...(s.rows ?? []), ...(m.rows ?? [])].filter(applies) };
  }).filter((s) => s.text || s.rows.length);
  return {
    title: `${doc.title} | APL Consulting`,
    description: doc.description,
    body: `<div class="faixa"><div class="titulo wrap"><h1>${x(doc.title)}</h1></div></div>
<div class="corpo wrap">
${sections.map((s) => `<section class="eixo">
<h2 class="a">${x(s.title)}</h2>
<div class="b">${(s.text ?? []).map((p) => `<p>${fill(p)}</p>`).join('\n')}${s.rows.length ? `<dl class="ficha">
${s.rows.map(([k, v]) => `<dt>${x(k)}</dt><dd>${fill(v)}</dd>`).join('\n')}
</dl>` : ''}</div>
</section>`).join('\n')}
</div>`,
  };
}

export function projectIndex(c) {
  const { t, lang, projects } = c;
  return {
    title: t.projects.pageTitle,
    description: t.projects.description,
    body: `<div class="faixa"><div class="titulo wrap"><h1>${typeset(t.projects.title, lang)}</h1></div></div>
<div class="corpo wrap"><div class="b">${projectList(c, projects, 2)}</div></div>`,
  };
}

export function projectPage(c, p) {
  const { t, lang, u } = c;
  const x = (s) => typeset(s, lang);
  const f = t.projects;
  const rows = [[f.year, p.year], [f.technologies, p.technologies?.join(', ')]].filter(([, v]) => v);
  const parts = ['context', 'work', 'result'].filter((k) => p[k]);
  return {
    title: `${p.title[lang]} | APL Consulting`,
    description: p.summary[lang],
    body: `<div class="faixa"><div class="titulo wrap"><h1>${x(p.title[lang])}</h1><p>${x(p.summary[lang])}</p></div></div>
<article class="corpo wrap">
${p.image ? `<figure><img src="${u(p.image.src)}" width="${p.image.width}" height="${p.image.height}" alt="${x(p.image.alt[lang])}"></figure>\n` : ''}<section class="eixo"><h2 class="a">${x(f.types[p.type])}</h2>${rows.length ? `<dl class="ficha b">${rows.map(([k, v]) => `<dt>${x(k)}</dt><dd>${x(v)}</dd>`).join('')}</dl>` : ''}</section>
${parts.map((k) => `<section class="eixo"><h2 class="a">${x(f[k])}</h2><div class="b">${[].concat(p[k][lang]).map((s) => `<p>${x(s)}</p>`).join('')}</div></section>`).join('\n')}
${p.link ? `<section class="eixo"><p class="b"><a href="${p.link}">${x(f.link)}</a></p></section>` : ''}
</article>`,
  };
}

export function notFound(c) {
  const { u, site } = c;
  const rows = [
    ['fr', 'Cette page n’existe pas.', 'Aller à l’accueil'],
    ['pt', 'Esta página não existe.', 'Ir para a página inicial'],
    ['en', 'This page does not exist.', 'Go to the home page'],
  ];
  return `<!doctype html>
<html lang="fr-FR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>404 | APL Consulting</title>
<meta name="robots" content="noindex">
<link rel="icon" href="${u('/favicon.ico')}" sizes="48x48">
<link rel="stylesheet" href="${u('/assets/site.css')}?v=${c.version}">
</head>
<body>
<main class="wrap titulo escuro" style="max-width:none;min-height:100vh;grid-column:1/-1">
<img src="${u('/assets/logo.webp')}" width="148" height="80" alt="APL Consulting">
<h1>404</h1>
<ul class="lista">
${rows.map(([l, a, b]) => `<li lang="${l}"><p>${a} <a href="${u(site.routes.home[l])}">${b}</a></p></li>`).join('\n')}
</ul>
</main>
</body>
</html>
`;
}
