// Confirma a cinemática da cruz de Malta: node _src/tests/mecanismo.mjs
import { A, R_CRUZ, R_MANIVELA, R_ROLETE, cruz, rolete } from '../../assets/desenhos.js';

const falhas = [];
const ok = (c, nome, v = '') => { if (!c) falhas.push(`${nome} ${v}`); };
const G = Math.PI / 180;
const e = 1e-4;

for (const r of [-180, -100, -30, 0, 45, 200]) ok(Math.abs(cruz(r + 360) - cruz(r) - 60) < 1e-9, '360 graus de manivela dão 60 de cruz', r);
let movimento = 0;
for (let r = -180; r < 180; r += 0.01) if (Math.abs(cruz(r + 0.005) - cruz(r - 0.005)) > 1e-9) movimento += 0.01;
ok(Math.abs(movimento - 120) < 0.05, '120 graus de acionamento', movimento);
ok([-60, 60].every((r) => Math.abs((cruz(r + e) - cruz(r - e)) / (2 * e)) < 0.01), 'a cruz arranca e para com velocidade nula');

// Rolamento sem deslizamento: no ponto de contacto, rolete e face da ranhura têm a mesma velocidade.
const P = (r) => [A - R_MANIVELA * Math.cos(r * G), R_MANIVELA * Math.sin(r * G)];
const der = (f, r) => (f(r + e) - f(r - e)) / (2 * e * G);
let pior = 0;
for (let r = -59.5; r <= 59.5; r += 0.5) {
  const g = cruz(r) * G;
  const t = [Math.cos(g), Math.sin(g)];
  const N = [-t[1], t[0]]; // sentido em que a cruz é empurrada
  const p = P(r);
  const q = [p[0] + R_ROLETE * N[0], p[1] + R_ROLETE * N[1]];
  const wc = der(cruz, r) * G;
  const wr = der(rolete, r) * G;
  const vp = [der((k) => P(k)[0], r), der((k) => P(k)[1], r)];
  const vr = [vp[0] - wr * R_ROLETE * N[1], vp[1] + wr * R_ROLETE * N[0]];
  const vc = [-wc * q[1], wc * q[0]];
  pior = Math.max(pior, Math.hypot(vr[0] - vc[0], vr[1] - vc[1]));
}
ok(pior < 1e-2, 'rolamento sem deslizamento', pior);
for (const r of [-60, 60, 180, 300]) ok(Math.abs(rolete(r + e) - rolete(r - e)) < 0.01, 'orientação do rolete contínua', r);
ok(Math.abs(Math.hypot(...P(60)) - R_CRUZ) < 1e-9, 'o rolete entra e sai no limite da face útil');

console.log(falhas.length ? falhas.join('\n') : `OK  60 graus por volta, ${movimento.toFixed(1)} de acionamento, ${(360 - movimento).toFixed(1)} de repouso, deslizamento máximo ${pior.toExponential(1)}`);
process.exit(falhas.length ? 1 : 0);
