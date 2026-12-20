// Traçado dos desenhos técnicos em SVG, a partir das medidas reais de cada peça.
import { A, R_CRUZ, R_MANIVELA, R_ROLETE, cruz, rolete } from '../assets/desenhos.js';

const rad = (g) => (g * Math.PI) / 180;
const n = (v) => String(Math.round(v * 100) / 100);
const pt = (r, g) => `${n(r * Math.cos(rad(g)))} ${n(r * Math.sin(rad(g)))}`;

const MEIA_RANHURA = R_ROLETE + 0.5; // ajuste nominal, com a folga mínima de desenho
const R_EXTERIOR = R_CRUZ + 6; // a face útil vai até R_CRUZ; daí para fora é o chanfro de entrada
const CHANFRO = 6;
const RAIO_TRAVA = 138; // arco côncavo da cruz
const RAIO_DISCO = 136; // disco de bloqueio, com folga de funcionamento
const PINO = 11;

// Contorno da cruz, centrado em 0,0, com uma ranhura em 0 graus.
function contornoCruz() {
  const boca = MEIA_RANHURA + CHANFRO;
  const borda = Math.asin(boca / R_EXTERIOR) / rad(1);
  const trava = Math.acos((A * A + R_EXTERIOR ** 2 - RAIO_TRAVA ** 2) / (2 * A * R_EXTERIOR)) / rad(1);
  const fundo = A - R_MANIVELA - 1;
  const h = n(MEIA_RANHURA);
  const e = n(R_EXTERIOR);
  let d = '';
  for (let k = 0; k < 6; k++) {
    const g = k * 60;
    const lado = (s, r) => { const a = rad(g); return `${n(r * Math.cos(a) - s * Math.sin(a))} ${n(r * Math.sin(a) + s * Math.cos(a))}`; };
    const fora = R_EXTERIOR * Math.cos(rad(borda));
    d += `${k ? 'L' : 'M'}${lado(-boca, fora)}L${lado(-MEIA_RANHURA, R_CRUZ)}L${lado(-MEIA_RANHURA, fundo)}A${h} ${h} 0 0 0 ${lado(MEIA_RANHURA, fundo)}L${lado(MEIA_RANHURA, R_CRUZ)}L${lado(boca, fora)}`;
    d += `A${e} ${e} 0 0 1 ${pt(R_EXTERIOR, g + 30 - trava)}A${RAIO_TRAVA} ${RAIO_TRAVA} 0 0 0 ${pt(R_EXTERIOR, g + 30 + trava)}A${e} ${e} 0 0 1 ${pt(R_EXTERIOR, g + 60 - borda)}`;
  }
  return `${d}Z`;
}

// Disco de bloqueio: aberto do lado do pino, para deixar passar as pontas da cruz.
function contornoDisco() {
  const folga = R_EXTERIOR + 4;
  const g = Math.acos((A * A + RAIO_DISCO ** 2 - folga ** 2) / (2 * A * RAIO_DISCO)) / rad(1);
  return `M${pt(RAIO_DISCO, g)}A${RAIO_DISCO} ${RAIO_DISCO} 0 1 1 ${pt(RAIO_DISCO, -g)}A${n(folga)} ${n(folga)} 0 0 0 ${pt(RAIO_DISCO, g)}Z`;
}
export const contornos = { cruz: contornoCruz, disco: contornoDisco };

// Veio com chaveta: roda com a peça, em torno de um centro que não se move.
const veio = (r, c) => `<circle class="veio" r="${r}"/><path class="chaveta" d="M${-c} ${-r + c}V${-r - c}H${c}V${-r + c}Z"/>`;
const centro = (r) => `M${-r} 0H${r}M0 ${-r}V${r}`;

export function mecanismo(rotulo) {
  // O eixo entre centros tem a inclinação das letras do logótipo: 13,8 graus.
  const eixo = -90 + 13.8;
  const inicial = -180;
  const arco = R_CRUZ + 36;
  const O = [A * Math.cos(rad(eixo)), A * Math.sin(rad(eixo))];
  const R = R_MANIVELA;
  // Pontos do percurso do pino, medidos a partir do centro da manivela.
  const no = (g, r = R) => `${n(A + r * Math.cos(rad(g)))} ${n(r * Math.sin(rad(g)))}`;
  const rotuloEm = (x, y, texto) => `<text class="cota" x="${n(x)}" y="${n(y)}">${texto}</text>`;
  return `<svg class="mecanismo" data-mecanismo viewBox="-405 -652 800 1072" role="img" aria-label="${rotulo}">
<g data-pecas><g transform="rotate(${eixo})">
<path class="eixos" d="M${n(-R_CRUZ - 40)} 0H${n(A + R + 62)}M0 ${n(-R_CRUZ - 40)}V${n(R_CRUZ + 40)}M${A} ${-R - 50}V${R + 50}"/>
<path class="repouso" d="M${no(-120)}A${n(R)} ${n(R)} 0 1 1 ${no(120)}"/>
<g transform="translate(${A} 0) scale(-1 1)"><g data-manivela transform="rotate(${inicial})"><path class="braco" d="M0 -46L${n(R)} -37A37 37 0 0 1 ${n(R)} 37L0 46Z"/><path class="disco" d="${contornoDisco()}"/>${veio(34, 8)}</g></g>
<g data-cruz transform="rotate(${n(cruz(inicial))})"><path class="cruz" d="${contornoCruz()}"/><circle class="cubo" r="92"/>${veio(44, 10)}<path class="marca-roda" d="M90 52l26 15"/></g>
<path class="acionamento" d="M${no(120)}A${n(R)} ${n(R)} 0 0 1 ${no(240)}M${no(120, R - 13)}L${no(120, R + 13)}M${no(240, R - 13)}L${no(240, R + 13)}"/>
<g data-rolete transform="translate(${n(A + R)} 0) rotate(${n(rolete(inicial))})"><circle class="rolete" r="${R_ROLETE - 1}"/><path class="marca-rolete" d="M15 0H${R_ROLETE - 3}"/><circle class="pino" r="${PINO}"/><circle class="centro-pino" r="2.5"/></g>
<path class="centros" d="${centro(15)}"/><path class="centros" transform="translate(${A} 0)" d="${centro(13)}"/>
<path class="cotas" d="M${pt(arco, 120)}A${n(arco)} ${n(arco)} 0 0 1 ${pt(arco, 180)}M${pt(R_EXTERIOR + 8, 120)}L${pt(arco + 14, 120)}M${pt(R_EXTERIOR + 8, 180)}L${pt(arco + 14, 180)}"/>
</g></g>
${rotuloEm((arco + 30) * Math.cos(rad(150 + eixo)), (arco + 30) * Math.sin(rad(150 + eixo)), '60°')}
${rotuloEm(-204, -372, '120°')}
${rotuloEm(O[0] + (R + 46) * Math.cos(rad(-34)), O[1] + (R + 46) * Math.sin(rad(-34)), '240°')}
</svg>`;
}

// Gráfico verdadeiro do mecanismo: posição da cruz ao longo de seis voltas da manivela.
export function grafico(rotulo) {
  const L = 1200;
  const H = 300;
  const X = (v) => (v / 2160) * L;
  const Y = (g) => H - ((g + 30) / 360) * H;
  let d = `M0 ${n(Y(-30))}`;
  for (let k = 0; k < 6; k++) {
    const centro = k * 360 + 180;
    for (let f = -60; f <= 60; f += 4) d += `L${n(X(centro + f))} ${n(Y(cruz(k * 360 + f)))}`;
  }
  d += `L${L} ${n(Y(330))}`;
  const grelha = Array.from({ length: 7 }, (_, k) => `M${n(X(k * 360))} ${H}v12`).join('');
  return `<svg class="grafico" viewBox="0 -8 ${L} ${H + 24}" preserveAspectRatio="none" role="img" aria-label="${rotulo}"><path class="base" d="M0 ${H}H${L}${grelha}"/><path class="curva" d="${d}"/></svg>`;
}

// Vista explodida de uma aplicação. Cada placa tem 300 x 210 e é desenhada em projeção isométrica.
export function sistema(nomes, rotulo) {
  const c = Math.cos(rad(30));
  const s = 0.5;
  const P = (x, y, z = 0) => `${n((x - y) * c)} ${n((x + y) * s + z)}`;
  const [W, D, T] = [300, 210, 14];
  const iso = `matrix(${n(c)} ${s} ${n(-c)} ${s} 0 0)`;
  const linhas = (lista) => `<path class="t" d="${lista.join('')}"/>`;
  const conteudo = [
    // Ligações: fichas na periferia, unidas a um barramento
    `${linhas(['M30 105H270', 'M60 105V30', 'M120 105V30', 'M180 105V30', 'M240 105V30', 'M90 105V180', 'M150 105V180', 'M210 105V180'])}${[60, 120, 180, 240].map((x) => `<rect class="f" x="${x - 13}" y="17" width="26" height="26"/>`).join('')}${[90, 150, 210].map((x) => `<rect class="f" x="${x - 13}" y="167" width="26" height="26"/>`).join('')}`,
    // Dados: uma tabela com chave
    `<rect class="b" x="24" y="24" width="252" height="32"/><rect class="t" x="24" y="24" width="252" height="162"/>${linhas(['M24 56H276', 'M24 88H276', 'M24 121H276', 'M24 153H276', 'M78 24V186', 'M176 24V186'])}`,
    // Regras: entrada, decisão, dois resultados
    `${linhas(['M66 105H106', 'M190 105H212V52H226', 'M190 105H212V158H226'])}<rect class="f" x="22" y="84" width="44" height="42"/><path class="b" d="M148 63L190 105L148 147L106 105Z"/><rect class="f" x="226" y="32" width="50" height="40"/><rect class="f" x="226" y="138" width="50" height="40"/>`,
    // Interface: janela com menu, campos e ação
    `<rect class="t" x="20" y="20" width="260" height="170"/>${linhas(['M20 48H280', 'M92 48V190', 'M34 72H76', 'M34 92H70', 'M34 112H74', 'M112 78H262', 'M112 102H262', 'M112 126H200'])}<rect class="b" x="200" y="148" width="62" height="24"/>`,
  ];
  const placas = conteudo.map((dentro, i) => `<g class="camada c${i}">
<path class="lado" d="M${P(0, D)}L${P(W, D)}L${P(W, D, T)}L${P(0, D, T)}Z"/><path class="lado escura" d="M${P(W, D)}L${P(W, 0)}L${P(W, 0, T)}L${P(W, D, T)}Z"/>
<path class="face" d="M${P(0, 0)}L${P(W, 0)}L${P(W, D)}L${P(0, D)}Z"/><g transform="${iso}">${dentro}</g>
${i < 3 ? `<path class="uniao" d="M${P(W, 0)}v-118M${P(W, D)}v-118M${P(0, D)}v-118"/>` : ''}
<path class="guia" d="M${P(W, 0)}h44"/><text x="${n(W * c + 54)}" y="${n(W * s + 6)}">${nomes[i]}</text>
</g>`);
  return `<svg class="sistema" data-sistema="desenvolvimento" viewBox="-246 -6 746 690" role="img" aria-label="${rotulo}">
${placas.join('\n')}
</svg>`;
}
