// Testes da lógica pura do frontend (sem navegador e sem dependência nova):
// rodam com o executor de testes do próprio Node (`npm test`), que já entende TypeScript.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarConta, validarFazenda, paraNumero, fazendaVazia } from '../src/lib/validacao.ts';
import { avaliar, quando } from '../src/screens/sensores/saude.ts';

const fazenda = (o: Partial<typeof fazendaVazia>) => ({ ...fazendaVazia, nome: 'Sítio Bom', municipio: 'Petrolina - PE', area: '10', ...o });

test('paraNumero aceita vírgula e trata vazio como inválido', () => {
  assert.equal(paraNumero('-9,38'), -9.38);
  assert.ok(Number.isNaN(paraNumero('  ')));
});

test('validarConta: senha curta, senha longa demais e e-mail inválido', () => {
  assert.ok(validarConta({ nome: 'Ana Souza', email: 'ana@x.com', senha: '123' }).senha);
  assert.ok(validarConta({ nome: 'Ana Souza', email: 'ana@x.com', senha: 'a'.repeat(73) }).senha);
  assert.ok(validarConta({ nome: 'Ana Souza', email: 'ana@', senha: 'segura123' }).email);
  assert.deepEqual(validarConta({ nome: 'Ana Souza', email: 'ana@x.com', senha: 'segura123' }), {});
});

test('validarFazenda: ponto dentro do Brasil passa', () => {
  assert.deepEqual(validarFazenda(fazenda({ latitude: '-9.3891', longitude: '-40.5027' })), {});
});

test('validarFazenda: fora do Brasil é recusado', () => {
  const e = validarFazenda(fazenda({ latitude: '48.85', longitude: '2.35' })); // Paris
  assert.ok(e.fazenda_latitude || e.fazenda_longitude);
});

test('validarFazenda: latitude e longitude trocadas são detectadas', () => {
  const e = validarFazenda(fazenda({ latitude: '-40.5027', longitude: '-9.3891' }));
  assert.match(e.fazenda_latitude ?? '', /trocadas/);
});

test('validarFazenda: 0,0 (pino não marcado) é recusado', () => {
  // longitude 0 fica fora do Brasil, então o erro aparece na longitude
  assert.ok(Object.keys(validarFazenda(fazenda({ latitude: '0', longitude: '0' }))).length > 0);
});

test('quando() escreve tempo relativo', () => {
  assert.equal(quando(null), 'nunca');
  assert.equal(quando(0.5), 'agora');
  assert.equal(quando(30), 'há 30 min');
  assert.equal(quando(180), 'há 3 h');
});

// sensor que envia a cada 10 min; o estado depende de quanto tempo passou desde a última leitura
function leituras(ultimaHaMin: number, n = 8) {
  return Array.from({ length: n }, (_, k) => ({
    id: k, sensor_id: 1, temperatura: 25 + k * 0.1, umidade: 50 + k,
    data_hora: new Date(Date.now() - (ultimaHaMin + k * 10) * 60000).toISOString(),
  }));
}
const sensor = { id: 1, codigo: 'ESP32-T', status: 'ATIVO', lote_id: 1 };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const estado = (ls: any[]) => avaliar([sensor as any], [], [], { 1: ls })[0].conexao;

test('avaliar: estado da conexão pelo ritmo do sensor', () => {
  assert.equal(estado(leituras(5)), 'aovivo');     // ≤ 2×10 min
  assert.equal(estado(leituras(25)), 'atrasado');  // entre 2× e 3×
  assert.equal(estado(leituras(120)), 'semsinal'); // > 3×
  assert.equal(estado([]), 'nunca');
});

test('avaliar: leituras idênticas seguidas indicam sensor travado', () => {
  const iguais = leituras(5).map((l) => ({ ...l, temperatura: 30, umidade: 40 }));
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = avaliar([sensor as any], [], [], { 1: iguais })[0];
  assert.ok(r.diags.some((d) => /travado/.test(d.texto)));
});

test('avaliar: valor impossível vira diagnóstico de erro', () => {
  const ls = leituras(5); ls[0] = { ...ls[0], umidade: 140 };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const r = avaliar([sensor as any], [], [], { 1: ls })[0];
  assert.ok(r.diags.some((d) => d.tipo === 'erro' && /impossível/.test(d.texto)));
});
