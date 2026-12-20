// Movimento dos dois desenhos técnicos. O gerador usa as mesmas funções para traçar o estado inicial.

// Cruz de Malta de seis posições. Unidades do desenho; ângulos em graus.
// Raio da manivela = metade da distância entre centros, para o rolete entrar e sair na
// direção da ranhura, sem choque: 120 graus de acionamento e 240 de repouso por volta.
export const A = 400;
export const R_MANIVELA = A * Math.sin(Math.PI / 6);
export const R_CRUZ = A * Math.cos(Math.PI / 6);
export const R_ROLETE = 26;
const GRAU = Math.PI / 180;

// Separa a rotação acumulada em passos completos e ângulo f, de -180 a 180.
// f = 0 quando o pino está alinhado entre os dois eixos. Contacto entre -60 e 60.
function fase(rotacao) {
  const passos = Math.floor((rotacao + 180) / 360);
  return { passos, f: rotacao - passos * 360 };
}

// Centro do pino visto do eixo da cruz: distância e direção.
function pino(f) {
  const x = A - R_MANIVELA * Math.cos(f * GRAU);
  const y = R_MANIVELA * Math.sin(f * GRAU);
  return { rho: Math.hypot(x, y), beta: Math.atan2(y, x) / GRAU };
}

// Posição da cruz para uma rotação da manivela. Fora do contacto, o disco mantém-na parada.
export function cruz(rotacao) {
  const { passos, f } = fase(rotacao);
  return passos * 60 + (Math.abs(f) < 60 ? pino(f).beta : Math.sign(f) * 30);
}

// Orientação do rolete.
// Em contacto: rola sem deslizar na face da ranhura que empurra a cruz, com carga resistente
// constante. A velocidade do rolete no ponto de contacto iguala a da face, o que dá
// w_rolete = w_cruz + (d rho / dt) / raio. Integrado: ângulo da cruz + percurso / raio.
// Fora de contacto: nada o faz rodar sobre o pino, e acompanha a manivela.
export function rolete(rotacao) {
  const { passos, f } = fase(rotacao);
  let g;
  if (Math.abs(f) < 60) { const c = pino(f); g = c.beta + (c.rho - R_CRUZ) / R_ROLETE / GRAU; }
  else g = Math.sign(f) * 30 - (f - Math.sign(f) * 60);
  return passos * -180 + g;
}

if (typeof document !== 'undefined') {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)');

  const mecanismo = document.querySelector('[data-mecanismo]');
  const avancar = document.querySelector('[data-avancar]');
  if (mecanismo && avancar) {
    const manivela = mecanismo.querySelector('[data-manivela]');
    const roda = mecanismo.querySelector('[data-cruz]');
    const rolo = mecanismo.querySelector('[data-rolete]');
    const VELOCIDADE = 150; // graus por segundo, constante durante todo o contacto
    const ACELERACAO = 125; // arranque e paragem dentro do repouso da cruz
    let rotacao = -180;
    let destino = -180;
    let velocidade = 0;
    let anterior = 0;
    let quadro = 0;
    const colocar = () => {
      const f = rotacao * GRAU;
      manivela.setAttribute('transform', `rotate(${rotacao.toFixed(2)})`);
      roda.setAttribute('transform', `rotate(${cruz(rotacao).toFixed(3)})`);
      rolo.setAttribute('transform', `translate(${(A - R_MANIVELA * Math.cos(f)).toFixed(2)} ${(R_MANIVELA * Math.sin(f)).toFixed(2)}) rotate(${rolete(rotacao).toFixed(2)})`);
    };
    const andar = (agora) => {
      const dt = Math.min(0.05, (agora - anterior) / 1000);
      anterior = agora;
      const falta = destino - rotacao;
      velocidade = Math.min(VELOCIDADE, velocidade + ACELERACAO * dt, Math.sqrt(2 * ACELERACAO * falta));
      rotacao = Math.min(destino, rotacao + Math.max(velocidade, 2) * dt);
      if (destino - rotacao < 0.05) { rotacao = destino; velocidade = 0; quadro = 0; } else quadro = requestAnimationFrame(andar);
      colocar();
    };
    const passo = () => {
      // Um ciclo em curso e, no máximo, outro em espera: os cliques a mais não se acumulam.
      if (destino - rotacao > 360) return;
      destino += 360;
      if (calmo.matches) { cancelAnimationFrame(quadro); quadro = 0; velocidade = 0; rotacao = destino; colocar(); return; }
      if (!quadro) { anterior = performance.now(); quadro = requestAnimationFrame(andar); }
    };
    avancar.hidden = false;
    avancar.addEventListener('click', passo);
    // A cruz e a manivela também respondem diretamente a clique, toque, Enter e espaço.
    const pecas = mecanismo.querySelector('[data-pecas]');
    mecanismo.setAttribute('role', 'group');
    pecas.setAttribute('role', 'button');
    pecas.setAttribute('tabindex', '0');
    pecas.setAttribute('aria-label', avancar.textContent);
    pecas.addEventListener('click', passo);
    pecas.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) passo();
    });
    // Um único passo ao abrir a página mostra como funciona. Depois fica parado.
    if (!calmo.matches) setTimeout(() => { if (destino === -180) passo(); }, 900);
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
