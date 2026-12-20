#!/usr/bin/env python3
"""Valida o site num Chrome real. Requer: pip install playwright.

    python3 _src/tests/browser.py [--axe caminho/axe.min.js] [--shots PASTA]

Gera uma cópia temporária com projetos de teste (que nunca entram no site) e
verifica larguras, teclado, idiomas, contacto, acessibilidade, SEO e consola.
"""
import argparse, functools, http.server, json, pathlib, re, subprocess, sys, tempfile, threading
import xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
WIDTHS = [320, 360, 390, 430, 480, 600, 639, 640, 768, 799, 800, 999, 1000, 1024, 1280, 1440, 1920]
EMAIL = 'contact@apl-consulting.com'
ap = argparse.ArgumentParser()
ap.add_argument('--axe'); ap.add_argument('--shots'); ap.add_argument('--chrome', default=None)
a = ap.parse_args()
fails, passed = [], []
def check(ok, name, detail=''):
    (passed if ok else fails).append(name if ok else f'{name}: {detail}')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def send_error(self, code, *r):
        f = pathlib.Path(self.directory, '404.html')
        if code == 404 and f.exists():
            b = f.read_bytes(); self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        else: super().send_error(code, *r)

def serve(d):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(d)))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return f'http://localhost:{s.server_port}'

def build(out, *extra):
    r = subprocess.run(['node', str(ROOT / '_src/build.mjs'), '--out', str(out), *extra], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr

tmp = pathlib.Path(tempfile.mkdtemp())
tri = lambda s: {'fr': s, 'pt': s, 'en': s}
fixture = {'published': True, 'slug': 'teste', 'type': 'application', 'year': 2026, 'title': tri('Projeto de teste'), 'summary': tri('Resumo de teste.'),
           'context': tri('Texto.'), 'work': tri(['Um.', 'Dois.']), 'technologies': ['C#'], 'rightsConfirmed': True, 'verified': {'by': 'teste', 'date': '2026-01-01'}}
for name, change in {'ok': {}, 'rascunho': {'published': False}, 'sem-autorizacao': {'rightsConfirmed': False}, 'sem-verificacao': {'verified': None}, 'sem-revisao': {'images': [{'src': '/assets/logo.webp', 'width': 1, 'height': 1, 'alt': tri('x')}]}}.items():
    d = tmp / f'p-{name}'; d.mkdir(); (d / 'teste.json').write_text(json.dumps({**fixture, **change}))
code, log = build(tmp / 'site'); check(code == 0, 'gera sem projetos', log)
check(not (tmp / 'site/projets').exists() and 'projets' not in (tmp / 'site/index.html').read_text(), 'sem projetos não há página nem ligação')
code, log = build(tmp / 'com', '--projects', str(tmp / 'p-ok')); check(code == 0 and (tmp / 'com/pt/projetos/teste/index.html').exists(), 'projeto completo gera páginas', log)
code, _ = build(tmp / 'x1', '--projects', str(tmp / 'p-rascunho')); check(code == 0 and not (tmp / 'x1/projets').exists(), 'rascunho não é publicado')
check(build(tmp / 'x2', '--projects', str(tmp / 'p-sem-autorizacao'))[0] != 0, 'projeto sem direitos confirmados é recusado')
check(build(tmp / 'x3', '--projects', str(tmp / 'p-sem-verificacao'))[0] != 0, 'projeto sem verificação é recusado')

check(build(tmp / 'x4', '--projects', str(tmp / 'p-sem-revisao'))[0] != 0, 'capturas não revistas são recusadas')

site = json.loads((ROOT / '_src/site.json').read_text())
R = site['routes']; pages = [R[k][l] for k in ('home', 'legal', 'privacy', 'terms') for l in site['languages']]
base, withp = serve(tmp / 'site'), serve(tmp / 'com')
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9', 'x': 'http://www.w3.org/1999/xhtml'}
sm = ET.parse(tmp / 'site/sitemap.xml'); locs = [u.text for u in sm.findall('.//s:loc', ns)]
check(len(locs) == len(set(locs)) and all((tmp / 'site' / l.replace(site['url'] + '/', '') / 'index.html').exists() for l in locs), 'sitemap só tem páginas existentes', locs)
check(f"Sitemap: {site['url']}/sitemap.xml" in (tmp / 'site/robots.txt').read_text(), 'robots.txt aponta para o sitemap')

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=a.chrome, args=['--no-sandbox'])
    ctx = b.new_context(permissions=['clipboard-read', 'clipboard-write'], reduced_motion='reduce')
    pg = ctx.new_page(); noise = []
    pg.on('console', lambda m: noise.append(f'{m.type} {m.text}')); pg.on('pageerror', lambda e: noise.append(f'erro {e}'))
    pg.on('requestfailed', lambda r: None if r.url.startswith('mailto:') else noise.append(f'falhou {r.url}'))
    external = set(); pg.on('request', lambda r: None if r.url.startswith(('http://localhost', 'mailto:', 'data:')) else external.add(r.url))
    OVER = '''() => { const w = document.documentElement.clientWidth;
      const out = [...document.querySelectorAll('body *')].filter(e => e.checkVisibility() && !e.matches('.saltar,svg *')).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > w + 1 || r.left < -1 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.matches('svg'))) });
      return [document.documentElement.scrollWidth - w, out.slice(0, 4).map(e => e.tagName + '.' + e.className + ' ' + e.textContent.trim().slice(0, 30))] }'''
    bad = []
    for origin, paths in ((base, pages + ['/nao-existe']), (withp, ['/', '/pt/projetos/', '/pt/projetos/teste/'])):
        for path in paths:
            pg.goto(origin + path); pg.evaluate('document.fonts.ready')
            for w in WIDTHS:
                pg.set_viewport_size({'width': w, 'height': 900}); d, out = pg.evaluate(OVER)
                if d > 0 or out: bad.append((path, w, d, out))
    check(not bad, f'sem deslocamento horizontal nem texto cortado, {len(WIDTHS)} larguras de 320 a 1920', bad[:6])
    noise[:] = [n for n in noise if '404' not in n]
    pg.set_viewport_size({'width': 640, 'height': 450})
    seen = {'title': {}, 'desc': {}}
    for k in ('home', 'legal', 'privacy', 'terms'):
        for l in site['languages']:
            path = R[k][l]; pg.goto(base + path)
            m = pg.evaluate('''() => ({lang: document.documentElement.lang, title: document.title, desc: document.querySelector('meta[name=description]').content, canon: document.querySelector('link[rel=canonical]').href,
              alt: Object.fromEntries([...document.querySelectorAll('link[hreflang]')].map(e => [e.hreflang, e.href])), cur: document.querySelector('.idiomas [aria-current]').textContent,
              heads: [...document.querySelectorAll('main :is(h1,h2,h3)')].map(h => +h.tagName[1]), robots: document.querySelector('meta[name=robots]')?.content ?? ''})''')
            check(m['lang'] == site['locales'][l] and m['cur'] == l.upper(), f'idioma {path}', m)
            check(m['canon'] == site['url'] + path, f'canonical {path}', m['canon'])
            check(m['alt'] == {**{x: site['url'] + R[k][x] for x in site['languages']}, 'x-default': site['url'] + R[k]['fr']}, f'hreflang {path}', m['alt'])
            check(m['heads'][0] == 1 and all(y - x <= 1 for x, y in zip(m['heads'], m['heads'][1:])), f'ordem dos títulos {path}', m['heads'])
            check(50 <= len(m['desc']) <= 170, f'descrição {path}', len(m['desc']))
            check(m['title'] not in seen['title'], f'título único {path}', m['title']); seen['title'][m['title']] = path
            check(((site['url'] + path) in locs) != (m['robots'] == 'noindex'), f'noindex e sitemap coerentes {path}')
            hrefs = pg.eval_on_selector_all('a[href]', 'e => e.map(x => x.href)')
            for h in set(hrefs):
                if h.startswith(base): check(ctx.request.get(h.split('#')[0]).status == 200, f'ligação {path} {h}')
                elif h.startswith('mailto:'): check(h == f'mailto:{EMAIL}', f'mailto {path}', h)
            for target in site['languages']:
                pg.goto(base + path); pg.click(f'.idiomas a[hreflang={target}]'); check(pg.url == base + R[k][target], f'mudar de {path} para {target}', pg.url)
    # O axe não decide textos junto de SVG: mede-se a cor contra o fundo opaco mais próximo.
    RATIO = '''s => { const e = document.querySelector(s), c = v => v.match(/[\\d.]+/g).map(Number), l = v => { const [r, g, b] = c(v).map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b };
      let p = e, bg; do { bg = getComputedStyle(p).backgroundColor; p = p.parentElement } while (p && c(bg)[3] === 0); if (c(bg)[3] === 0) bg = 'rgb(255,255,255)';
      const st = getComputedStyle(e), a = l(e instanceof SVGElement ? st.fill : st.color), b = l(bg); return [s, (Math.max(a, b) + .05) / (Math.min(a, b) + .05)] }'''
    if a.axe:
        src = pathlib.Path(a.axe).read_text()
        for w in (360, 1440):
            pg.set_viewport_size({'width': w, 'height': 900})
            for origin, path in [(base, x) for x in pages + ['/nao-existe']] + [(withp, x) for x in ('/', '/pt/projetos/', '/pt/projetos/teste/')]:
                pg.goto(origin + path); pg.evaluate(src); res = pg.evaluate('axe.run()')
                check(not res['violations'], f'axe {path} a {w}', [(v['id'], [n['target'] for n in v['nodes']][:3]) for v in res['violations']])
                und = [n for v in res['incomplete'] if v['id'] == 'color-contrast' for n in v['nodes']]
                low = [x for x in (pg.evaluate(RATIO, n['target'][0]) for n in und) if x[1] < 4.5]
                check(not low, f'contraste dos textos sobrepostos a desenhos {path} a {w}', low[:3])
        pg.goto(base + '/pt/'); pg.evaluate("document.querySelector('dialog').showModal()"); pg.evaluate(src)
        check(not pg.evaluate('axe.run("dialog")')['violations'], 'axe no diálogo')
    noise[:] = [n for n in noise if '404' not in n]
    # Teclado
    for w in (360, 1440):
        pg.set_viewport_size({'width': w, 'height': 900}); pg.goto(base + '/pt/')
        n = pg.evaluate("[...document.querySelectorAll('a[href],button,[role=button]')].filter(e => e.checkVisibility()).length"); order = []
        for _ in range(n):
            pg.keyboard.press('Tab')
            order.append(pg.evaluate('''() => { const e = document.activeElement, s = getComputedStyle(e.ownerSVGElement ?? e), r = e.getBoundingClientRect(); return [e.textContent.trim() || e.ariaLabel, s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2, r.top >= -1 && r.bottom <= innerHeight + 1, r.height] }'''))
        check(len({i for i, o in enumerate(order) if o[0]}) == n and order[0][0] == 'Saltar para o conteúdo', f'Tab percorre os {n} controlos a {w}', order)
        check(all(o[1] for o in order), f'foco visível a {w}', [o for o in order if not o[1]])
        check(all(o[2] for o in order), f'foco dentro do ecrã a {w}', [o for o in order if not o[2]])
        check(all(o[3] >= 24 for o in order), f'alvos de toque a {w}', [o for o in order if o[3] < 24])
    pg.goto(base + '/pt/'); pg.keyboard.press('Tab'); pg.keyboard.press('Enter'); check(pg.evaluate('document.activeElement.id') == 'conteudo', 'saltar para o conteúdo')
    # Desenhos
    ang = lambda g: round(g.evaluate("parseFloat(document.querySelector('[data-cruz]').getAttribute('transform').slice(7))"), 1)
    pg.goto(base + '/pt/'); seq = [ang(pg)]
    for _ in range(3): pg.click('[data-avancar]'); seq.append(ang(pg))
    check(seq == [-30, 30, 90, 150], 'cada passo avança exatamente 60 graus', seq)
    r = subprocess.run(['node', str(ROOT / '_src/tests/mecanismo.mjs')], capture_output=True, text=True); check(r.returncode == 0, 'cinemática da cruz de Malta', r.stdout + r.stderr)
    for s in ('analise', 'manutencao', 'desenvolvimento'):
        pg.focus(f'[data-estado={s}]'); pg.keyboard.press('Enter')
        check(pg.get_attribute('[data-sistema]', 'data-sistema') == s and pg.eval_on_selector_all('[aria-pressed=true]', 'e => e.map(x => x.dataset.estado)') == [s], f'desenho muda para {s}')
    mv = b.new_context(viewport={'width': 1440, 'height': 900}).new_page(); mv.goto(base + '/pt/'); mv.wait_for_timeout(5600)
    check(ang(mv) == 30, 'o mecanismo dá um só passo ao abrir e para', ang(mv)); mv.wait_for_timeout(1500); check(ang(mv) == 30, 'sem movimento contínuo')
    # Interação direta: cruz, manivela, teclado, toque e cliques sucessivos
    def em(g, s, toque=False):
        r = g.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] }", s); (g.touchscreen.tap if toque else g.mouse.click)(*r)
    parado = lambda g, v: (g.wait_for_timeout(300), g.wait_for_function("v => Math.abs(parseFloat(document.querySelector('[data-cruz]').getAttribute('transform').slice(7)) - v) < .01", arg=v, timeout=12000), g.wait_for_timeout(2500), ang(g))[-1]
    check(mv.evaluate("getComputedStyle(document.querySelector('[data-cruz]')).cursor") == 'pointer' and mv.evaluate("getComputedStyle(document.querySelector('.mecanismo')).cursor") != 'pointer', 'cursor muda só sobre as peças')
    em(mv, '[data-cruz] .marca-roda'); check(parado(mv, 90) == 90, 'clique na cruz: um ciclo', ang(mv))
    em(mv, '[data-manivela] .veio'); check(parado(mv, 150) == 150, 'clique na manivela: um ciclo', ang(mv))
    for _ in range(6): em(mv, '[data-manivela] .veio')
    check(parado(mv, 270) == 270, 'seis cliques seguidos: um ciclo e outro em espera', ang(mv))
    mv.focus('[data-pecas]'); mv.keyboard.press('Enter'); check(parado(mv, 330) == 330, 'Enter: um ciclo', ang(mv))
    y = mv.evaluate('scrollY'); mv.keyboard.press(' '); check(parado(mv, 390) == 390 and mv.evaluate('scrollY') == y, 'espaço: um ciclo, sem deslocar a página', ang(mv))
    tc = b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True).new_page(); tc.goto(base + '/pt/'); parado(tc, 30); tc.evaluate("document.querySelector('.mecanismo').scrollIntoView({block: 'center', behavior: 'instant'})")
    em(tc, '[data-cruz] .marca-roda', True); check(parado(tc, 90) == 90, 'toque no telemóvel: um ciclo', ang(tc)); tc.close()
    pg.goto(base + '/pt/'); em(pg, '[data-manivela] .veio'); check(ang(pg) == 30, 'movimento reduzido: o ciclo conclui-se sem animação', ang(pg))
    mv.close()
    # Contacto
    for l in site['languages']:
        t = json.loads((ROOT / f'_src/content/{l}.json').read_text())['copy']; norm = lambda s: s.replace('’', "'").replace('\u00a0', ' ')
        pg.goto(base + R['home'][l]); pg.evaluate("navigator.clipboard.writeText('')")
        pg.focus('#contact [data-copiar]'); pg.keyboard.press('Enter'); pg.wait_for_function("document.querySelector('#contact .estado').textContent")
        check(pg.evaluate('navigator.clipboard.readText()') == EMAIL, f'copia o endereço ({l})'); check(norm(pg.inner_text('#contact .estado')) == t['ok'], f'confirma a cópia ({l})')
        pg.evaluate("void (navigator.clipboard.writeText = () => Promise.reject(new Error('x')))"); pg.click('#contact [data-copiar]'); pg.wait_for_timeout(50)
        check(pg.evaluate('getSelection().toString().trim()') == EMAIL and norm(pg.inner_text('#contact .estado')) == t['fail'], f'sem permissão, seleciona o endereço ({l})')
        pg.goto(base + R['home'][l]); pg.evaluate("document.querySelectorAll('a[data-mail]').forEach(e => e.addEventListener('click', v => v.preventDefault()))")
        pg.click('#contact a[data-mail]'); pg.wait_for_selector('dialog[open]', timeout=3000)
        pg.evaluate("navigator.clipboard.writeText('')"); pg.click('dialog [data-copiar]'); pg.wait_for_function("document.querySelector('dialog .estado').textContent")
        check(pg.evaluate('navigator.clipboard.readText()') == EMAIL, f'copia a partir do diálogo ({l})')
        pg.keyboard.press('Escape'); check(not pg.evaluate("document.querySelector('dialog').open") and pg.evaluate("document.activeElement.matches('#contact a[data-mail]')"), f'Escape fecha e devolve o foco ({l})')
    pg.click('#contact a[data-mail]'); pg.evaluate("dispatchEvent(new Event('blur'))"); pg.wait_for_timeout(1500); check(not pg.evaluate("document.querySelector('dialog').open"), 'não aparece quando o email abriu')
    check(not noise, 'consola sem erros', noise[:5]); check(not external, 'nenhum pedido a terceiros', external); check(not ctx.cookies(), 'nenhum cookie')
    nojs = b.new_context(java_script_enabled=False).new_page(); nojs.goto(base + '/'); check(nojs.is_visible('#contact .endereco') and not nojs.is_visible('#contact [data-copiar]'), 'sem JavaScript o endereço continua visível')
    # Desempenho numa ligação móvel lenta
    pf = b.new_context(viewport={'width': 390, 'height': 844}).new_page(); cdp = pf.context.new_cdp_session(pf); cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 150, 'downloadThroughput': 1.6e6 / 8, 'uploadThroughput': 750e3 / 8}); cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    pf.add_init_script("window.m={lcp:0,cls:0};new PerformanceObserver(l=>l.getEntries().forEach(e=>m.lcp=e.startTime)).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>l.getEntries().forEach(e=>m.cls+=e.value)).observe({type:'layout-shift',buffered:true})")
    pf.goto(base + '/', wait_until='load'); pf.wait_for_timeout(1500)
    m = pf.evaluate("({...window.m, kb: Math.round(performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation')).reduce((s, e) => s + e.transferSize, 0) / 1024), n: performance.getEntriesByType('resource').length + 1})")
    print('Desempenho (1,6 Mbps, 150 ms, CPU 4x):', m); check(m['lcp'] < 2500 and m['cls'] < 0.1 and m['kb'] < 250, 'desempenho', m)
    if a.shots:
        d = pathlib.Path(a.shots); d.mkdir(parents=True, exist_ok=True)
        for n, o, path, w in [('pt-1440', base, '/pt/', 1440), ('fr-390', base, '/', 390), ('en-320', base, '/en/', 320), ('fr-1920', base, '/', 1920), ('pt-800', base, '/pt/', 800), ('legal', base, '/mentions-legales/', 1440), ('privacidade-390', base, '/pt/privacidade/', 390), ('projeto-teste', withp, '/pt/projetos/teste/', 1280), ('404', base, '/x', 1280)]:
            pg.set_viewport_size({'width': w, 'height': 900}); pg.goto(o + path); pg.evaluate('document.fonts.ready'); pg.wait_for_timeout(150); pg.screenshot(path=str(d / f'{n}.png'), full_page=True)
    b.close()
print(f'{len(passed)} verificações passaram, {len(fails)} falharam')
print('\n'.join('FALHA  ' + f for f in fails)); sys.exit(bool(fails))
