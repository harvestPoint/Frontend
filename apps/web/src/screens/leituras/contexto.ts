// Junta sensor → lote → fazenda → produtor, para a tela de leituras dizer claramente "de quem é" cada leitura.
import type { Leitura, Lote, Propriedade, Sensor } from '@/lib/api';

export type Contexto = {
  codigo: string;
  sensorId?: number;
  loteId?: number;
  lote: string;
  cultura: string;
  fazenda: string;
  fazendaId?: number;
  produtor: string;
  municipio: string;
};

const nomeLote = (n?: string) => (!n ? '' : /^lote\b/i.test(n) ? n : `Lote ${n}`);

export function montarContexto(sensores: Sensor[], lotes: Lote[], props: Propriedade[], leituras: Leitura[]) {
  const porCodigo = new Map<string, Contexto>();
  const codigos = new Set([...sensores.map((s) => s.codigo), ...leituras.map((l) => l.sensor_codigo || '')].filter(Boolean));
  codigos.forEach((c) => {
    const s = sensores.find((x) => x.codigo === c);
    const l1 = leituras.find((x) => x.sensor_codigo === c);
    const loteId = s?.lote_id ?? l1?.lote_id;
    const lote = lotes.find((x) => x.id === loteId);
    const prop = props.find((p) => p.id === lote?.propriedade_id) ?? props.find((p) => p.nome === (lote?.propriedade || s?.propriedade || l1?.propriedade));
    const loteNome = lote?.nome || lote?.codigo || s?.lote_nome || l1?.lote_nome || '';
    porCodigo.set(c, {
      codigo: c,
      sensorId: s?.id ?? l1?.sensor_id,
      loteId,
      lote: nomeLote(loteNome.split(' - ')[0]) || 'Lote sem nome',
      cultura: lote?.cultura && lote.cultura !== 'Não definida' ? lote.cultura : l1?.cultura || '',
      fazenda: prop?.nome || lote?.propriedade || s?.propriedade || l1?.propriedade || 'Fazenda não informada',
      fazendaId: prop?.id,
      produtor: prop?.produtor || '',
      municipio: prop?.municipio || lote?.municipio || '',
    });
  });
  const ctx = (codigo: string): Contexto => porCodigo.get(codigo) ?? { codigo, lote: 'Lote sem nome', cultura: '', fazenda: 'Fazenda não informada', produtor: '', municipio: '' };
  return { ctx, codigos: Array.from(codigos) };
}
