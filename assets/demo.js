// Demonstração da página inicial: uma encomenda escrita uma vez atualiza quatro documentos.
// O gerador usa a mesma função para escrever o estado inicial no HTML.
export function documents(d, { qty, product, day }) {
  const p = d.products[product];
  const goods = qty === 1 ? p.one : p.many;
  const left = p.stock - qty;
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  return {
    'folha-produto': p.many, 'folha-qtd': String(qty), 'folha-dia': d.days[day],
    'stock-num': String(Math.max(left, 0)),
    'stock-nota': left >= 0 ? fill(d.stock.enough, { before: p.stock, qty }) : fill(d.stock.missing, { n: -left }),
    'guia-num': String(qty), 'guia-produto': goods, 'guia-dia': fill(d.note.when, { day: d.days[day] }),
    mensagem: fill(d.message.text, { goods: `${qty} ${goods}`, day: d.days[day] }),
  };
}

if (typeof document !== 'undefined') {
  const form = document.querySelector('[data-demo]');
  if (form) {
    const data = JSON.parse(document.getElementById('demo-dados').textContent);
    const { qty, product, day } = form.elements;
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      const n = Math.trunc(Number(qty.value));
      if (!(n >= 1 && n <= 999)) return;
      for (const [key, text] of Object.entries(documents(data, { qty: n, product: product.selectedIndex, day: day.selectedIndex }))) {
        const el = document.querySelector(`[data-campo="${key}"]`);
        if (el.textContent === text) continue;
        el.textContent = text;
        // Assinala só o que mudou.
        if (!still.matches) el.animate([{ backgroundColor: '#a9d3f5' }, { backgroundColor: 'transparent' }], { duration: 900, easing: 'ease-out' });
      }
    };
    for (const el of [qty, product, day]) el.disabled = false;
    form.addEventListener('input', update);
    form.addEventListener('submit', (e) => e.preventDefault());
    qty.addEventListener('change', () => { qty.value = Math.min(999, Math.max(1, Math.trunc(Number(qty.value)) || 1)); update(); });
    update();
  }
}
