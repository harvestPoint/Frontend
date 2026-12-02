// "Fora da faixa" segue a faixa da cultura do lote, não um número fixo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { foraDaFaixa, situacaoTemperatura } from '../src/lib/faixa.ts';

const MANGA = { temperatura_min: 22, temperatura_max: 36, umidade_min: 40, umidade_max: 70 };
const UVA = { temperatura_min: 20, temperatura_max: 33, umidade_min: 45, umidade_max: 65 };

test('32,7 °C e 46 % é normal para a manga (antes aparecia "fora da faixa")', () => {
  assert.equal(foraDaFaixa(32.7, 46.2, MANGA), false);
  assert.equal(situacaoTemperatura(32.7, MANGA), 'dentro');
});

test('a mesma leitura passa do limite da uva quando a umidade sobe', () => {
  assert.equal(foraDaFaixa(32.7, 70, UVA), true);
  assert.equal(foraDaFaixa(34, 50, UVA), true);
  assert.equal(situacaoTemperatura(34, UVA), 'acima');
  assert.equal(situacaoTemperatura(18, UVA), 'abaixo');
});

test('lote sem cultura usa a faixa padrão', () => {
  assert.equal(foraDaFaixa(25, 60, null), false);
  assert.equal(foraDaFaixa(35, 60, undefined), true);
});
