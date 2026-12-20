// Movimento dos dois desenhos técnicos. O gerador usa as mesmas funções para traçar o estado inicial.

// Cruz de Malta de seis posições: raio da manivela = metade da distância entre centros.
export const A = 400;
export const R_MANIVELA = A * Math.sin(Math.PI / 6);
export const R_CRUZ = A * Math.cos(Math.PI / 6);

// Posição da cruz (graus) para uma rotação da manivela (graus). Em repouso a 180, 540, 900...
export function cruz(rotacao) {
  const volta = Math.floor(rotacao / 360);
  const f = rotacao - volta * 360 - 360 * (rotacao - volta * 360 > 180 ? 1 : 0);
  const passos = volta + (rotacao - volta * 360 > 180 ? 1 : 0);
  let dentro = f < 0 ? -30 : 30;
  if (Math.abs(f) < 60) {
    const r = (f * Math.PI) / 180;
    dentro = (Math.atan2(R_MANIVELA * Math.sin(r), A - R_MANIVELA * Math.cos(r)) * 180) / Math.PI;
  }
  return passos * 60 + dentro;
}

if (typeof document !== 'undefined') {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  const mecanismo = document.querySelector('[data-mecanismo]');
  const avancar = document.querySelector('[data-avancar]');
  if (mecanismo && avancar) {
    const manivela = mecanismo.querySelector('[data-manivela]');
    const roda = mecanismo.querySelector('[data-cruz]');
    let rotacao = 180;
    let destino = 180;
    let quadro = 0;
    const colocar = () => {
      manivela.setAttribute('transform', `rotate(${rotacao.toFixed(2)})`);
      roda.setAttribute('transform', `rotate(${cruz(rotacao).toFixed(3)})`);
    };
    const passo = () => {
      destino += 360;
      if (calmo.matches) { rotacao = destino; colocar(); return; }
      cancelAnimationFrame(quadro);
      const de = rotacao;
      const ate = destino;
      const duracao = 2400 * ((ate - de) / 360) ** 0.5;
      const inicio = performance.now();
      const andar = (agora) => {
        const p = Math.min(1, (agora - inicio) / duracao);
        rotacao = de + (ate - de) * (0.5 - Math.cos(Math.PI * p) / 2);
        colocar();
        if (p < 1) quadro = requestAnimationFrame(andar);
      };
      quadro = requestAnimationFrame(andar);
    };
    avancar.hidden = false;
    avancar.addEventListener('click', passo);
    // Um único passo ao abrir a página mostra como funciona. Depois fica parado.
    if (!calmo.matches) setTimeout(() => { if (destino === 180) passo(); }, 900);
  }

  const sistema = document.querySelector('[data-sistema]');
  const botoes = [...document.querySelectorAll('[data-estado]')];
  if (sistema && botoes.length) {
    let escolhido = false;
    const mostrar = (nome) => {
      sistema.dataset.sistema = nome;
      for (const b of botoes) b.setAttribute('aria-pressed', String(b.dataset.estado === nome));
    };
    for (const b of botoes) {
      b.disabled = false;
      b.addEventListener('click', () => { escolhido = true; mostrar(b.dataset.estado); });
    }
    // Ao entrar no ecrã, o bloco abre-se uma vez nas suas quatro camadas.
    if (!calmo.matches && 'IntersectionObserver' in window) {
      mostrar('analise');
      const visto = new IntersectionObserver((entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        visto.disconnect();
        setTimeout(() => { if (!escolhido) mostrar('desenvolvimento'); }, 900);
      }, { threshold: 0.55 });
      visto.observe(sistema);
    }
  }
}
