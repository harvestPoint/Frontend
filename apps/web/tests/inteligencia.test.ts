import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatarNumero,
  montarPontosGraficoSerie,
  seloClassificacaoColheita,
  seloCompatibilidadeExportacao,
  seloSeveridadeRisco,
} from '../src/lib/inteligencia.ts';

test('seloClassificacaoColheita mapeia favoravel, atencao e desfavoravel', () => {
  assert.deepEqual(seloClassificacaoColheita('favoravel'), { tipo: 'ativo', rotulo: 'Favorável' });
  assert.deepEqual(seloClassificacaoColheita('atencao'), { tipo: 'atencao', rotulo: 'Atenção' });
  assert.deepEqual(seloClassificacaoColheita('desfavoravel'), { tipo: 'critico', rotulo: 'Desfavorável' });
});

test('seloCompatibilidadeExportacao trata dados incompletos explicitamente', () => {
  assert.deepEqual(seloCompatibilidadeExportacao('incompleta'), { tipo: 'pendente', rotulo: 'Dados incompletos' });
  assert.deepEqual(seloCompatibilidadeExportacao('favoravel'), { tipo: 'ativo', rotulo: 'Favorável' });
});

test('seloSeveridadeRisco mapeia severidades corretamente', () => {
  assert.equal(seloSeveridadeRisco('alto').tipo, 'critico');
  assert.equal(seloSeveridadeRisco('medio').tipo, 'atencao');
  assert.equal(seloSeveridadeRisco('baixo').tipo, 'info');
});

test('formatarNumero trata null e formata em pt-BR', () => {
  assert.equal(formatarNumero(null, 1, ' °C'), '—');
  assert.equal(formatarNumero(28.5, 1, ' °C'), '28,5 °C');
});

test('montarPontosGraficoSerie gera coordenadas SVG e trata série vazia', () => {
  assert.equal(montarPontosGraficoSerie([]), null);
  const graf = montarPontosGraficoSerie([
    {
      dia: '2026-12-07',
      temperatura_media: 28,
      temperatura_min: 24,
      temperatura_max: 33,
      umidade_media: 55,
      umidade_min: 45,
      umidade_max: 65,
      amplitude_termica: 9,
      leituras: 10,
      atipico: false,
      motivos_atipicos: [],
    },
    {
      dia: '2026-12-08',
      temperatura_media: 31,
      temperatura_min: 25,
      temperatura_max: 38,
      umidade_media: 48,
      umidade_min: 35,
      umidade_max: 60,
      amplitude_termica: 13,
      leituras: 12,
      atipico: true,
      motivos_atipicos: ['Pico climático extremo registrado no dia'],
    },
  ]);
  assert.ok(graf);
  assert.equal(graf.pontosT.length, 2);
  assert.match(graf.linhaT, /^M0\.00,/);
  assert.match(graf.linhaU, /L100\.00,/);
});
