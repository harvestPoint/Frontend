// Contas com contornos desenhados no mapa (pontos [latitude, longitude]).
// Projeção local equiretangular: erro desprezível no tamanho de uma fazenda. A mesma conta roda no backend.
import type { Ponto } from './api';

const RAIO_TERRA_M = 6371008.8;
const RAD = Math.PI / 180;

/** converte para metros (x leste, y norte) em volta da latitude de referência */
function plano(pontos: Ponto[]) {
  const lat0 = (pontos.reduce((a, p) => a + p[0], 0) / pontos.length) * RAD;
  return pontos.map(([lat, lon]) => [lon * RAD * Math.cos(lat0) * RAIO_TERRA_M, lat * RAD * RAIO_TERRA_M] as const);
}

/** área do polígono em hectares (0 com menos de 3 pontos) */
export function areaHa(pontos: Ponto[] | null | undefined): number {
  if (!pontos || pontos.length < 3) return 0;
  const xy = plano(pontos);
  let soma = 0;
  xy.forEach(([x1, y1], i) => { const [x2, y2] = xy[(i + 1) % xy.length]; soma += x1 * y2 - x2 * y1; });
  return Math.abs(soma) / 2 / 10000;
}

/** perímetro em metros (polígono fechado) */
export function perimetroM(pontos: Ponto[] | null | undefined): number {
  if (!pontos || pontos.length < 2) return 0;
  const xy = plano(pontos);
  let soma = 0;
  xy.forEach(([x1, y1], i) => { if (i === xy.length - 1 && pontos.length < 3) return; const [x2, y2] = xy[(i + 1) % xy.length]; soma += Math.hypot(x2 - x1, y2 - y1); });
  return soma;
}

/** centro de massa do polígono (cai na média dos pontos se a área for zero) */
export function centro(pontos: Ponto[]): Ponto {
  const media: Ponto = [pontos.reduce((a, p) => a + p[0], 0) / pontos.length, pontos.reduce((a, p) => a + p[1], 0) / pontos.length];
  if (pontos.length < 3) return media;
  let a = 0, cx = 0, cy = 0;
  pontos.forEach(([y1, x1], i) => {
    const [y2, x2] = pontos[(i + 1) % pontos.length];
    const f = x1 * y2 - x2 * y1;
    a += f; cx += (x1 + x2) * f; cy += (y1 + y2) * f;
  });
  if (Math.abs(a) < 1e-14) return media;
  return [cy / (3 * a), cx / (3 * a)];
}

/** ponto dentro do polígono (raio cruzando as bordas) */
export function pontoDentro([lat, lon]: Ponto, poligono: Ponto[]): boolean {
  let dentro = false;
  for (let i = 0, j = poligono.length - 1; i < poligono.length; j = i++) {
    const [yi, xi] = poligono[i], [yj, xj] = poligono[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** quantos pontos de `forma` ficam fora de `limite` */
export function pontosFora(forma: Ponto[], limite: Ponto[] | null | undefined): number {
  if (!limite || limite.length < 3) return 0;
  return forma.filter((p) => !pontoDentro(p, limite)).length;
}

/** contorno válido para salvar (3+ pontos e área acima de 0,01 ha) */
export function contornoOk(pontos: Ponto[] | null | undefined): pontos is Ponto[] {
  return !!pontos && pontos.length >= 3 && areaHa(pontos) >= 0.01;
}
