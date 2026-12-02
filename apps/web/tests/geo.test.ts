// Contas do contorno desenhado no mapa (mesma conta do backend).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { areaHa, centro, contornoOk, perimetroM, pontoDentro, pontosFora } from '../src/lib/geo.ts';

type P = [number, number];
// quadrado de ~100 m x ~100 m perto de Petrolina (≈ 0,99 ha)
const QUADRADO: P[] = [[-9.39, -40.5], [-9.39, -40.4991], [-9.3909, -40.4991], [-9.3909, -40.5]];

test('área do quadrado de ~100 m em hectares', () => {
  assert.ok(Math.abs(areaHa(QUADRADO) - 0.99) < 0.02, String(areaHa(QUADRADO)));
  assert.equal(areaHa(QUADRADO.slice(0, 2)), 0);
  assert.equal(areaHa(null), 0);
  // a ordem dos pontos (horário ou anti-horário) não muda a área
  assert.ok(Math.abs(areaHa([...QUADRADO].reverse()) - areaHa(QUADRADO)) < 1e-9);
});

test('perímetro do quadrado ≈ 4 × 100 m', () => {
  assert.ok(Math.abs(perimetroM(QUADRADO) - 398) < 4, String(perimetroM(QUADRADO)));
});

test('centro do quadrado fica no meio', () => {
  const [lat, lon] = centro(QUADRADO);
  assert.ok(Math.abs(lat - -9.39045) < 1e-6 && Math.abs(lon - -40.49955) < 1e-6);
});

test('ponto dentro e fora do contorno', () => {
  assert.equal(pontoDentro([-9.3904, -40.4995], QUADRADO), true);
  assert.equal(pontoDentro([-9.3950, -40.4995], QUADRADO), false);
  const lote: P[] = [[-9.3902, -40.4998], [-9.3902, -40.4993], [-9.3907, -40.4993], [-9.3920, -40.4998]];
  assert.equal(pontosFora(lote, QUADRADO), 1);
  assert.equal(pontosFora(lote, null), 0);
});

test('contorno precisa de 3 pontos e área mínima', () => {
  assert.equal(contornoOk(QUADRADO), true);
  assert.equal(contornoOk(QUADRADO.slice(0, 2)), false);
  assert.equal(contornoOk([[-9.39, -40.5], [-9.39, -40.50001], [-9.39001, -40.5]]), false);
});
