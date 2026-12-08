// Utilitários puros de apresentação e geometria do módulo de Data Science.
import type { PontoSerieDiariaIA } from './api';
import type { TipoSelo } from '../components/ui/SeloStatus';

export function seloClassificacaoColheita(
  classificacao: 'favoravel' | 'atencao' | 'desfavoravel',
): { tipo: TipoSelo; rotulo: string } {
  if (classificacao === 'favoravel') return { tipo: 'ativo', rotulo: 'Favorável' };
  if (classificacao === 'desfavoravel') return { tipo: 'critico', rotulo: 'Desfavorável' };
  return { tipo: 'atencao', rotulo: 'Atenção' };
}

export function seloCompatibilidadeExportacao(
  compatibilidade: 'favoravel' | 'atencao' | 'desfavoravel' | 'incompleta',
): { tipo: TipoSelo; rotulo: string } {
  if (compatibilidade === 'favoravel') return { tipo: 'ativo', rotulo: 'Favorável' };
  if (compatibilidade === 'desfavoravel') return { tipo: 'critico', rotulo: 'Desfavorável' };
  if (compatibilidade === 'incompleta') return { tipo: 'pendente', rotulo: 'Dados incompletos' };
  return { tipo: 'atencao', rotulo: 'Atenção' };
}

export function seloSeveridadeRisco(severidade: 'baixo' | 'medio' | 'alto'): { tipo: TipoSelo; rotulo: string } {
  if (severidade === 'alto') return { tipo: 'critico', rotulo: 'Risco alto' };
  if (severidade === 'medio') return { tipo: 'atencao', rotulo: 'Risco médio' };
  return { tipo: 'info', rotulo: 'Risco baixo' };
}

export function formatarNumero(valor: number | null | undefined, casas = 1, sufixo = ''): string {
  if (valor == null || Number.isNaN(valor)) return '—';
  return `${valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas })}${sufixo}`;
}

export function montarPontosGraficoSerie(serie: PontoSerieDiariaIA[]) {
  if (!serie.length) return null;

  const temps = serie.flatMap((p) => [p.temperatura_min, p.temperatura_max, p.temperatura_media]);
  const umids = serie.flatMap((p) => [p.umidade_min, p.umidade_max, p.umidade_media]);
  const tLo = Math.min(...temps) - 1.5;
  const tHi = Math.max(...temps) + 1.5;
  const uLo = Math.max(0, Math.min(...umids) - 5);
  const uHi = Math.min(100, Math.max(...umids) + 5);
  const spanT = Math.max(4, tHi - tLo);
  const spanU = Math.max(10, uHi - uLo);

  const n = serie.length;
  const x = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);
  const yT = (v: number) => (1 - (v - tLo) / spanT) * 100;
  const yU = (v: number) => (1 - (v - uLo) / spanU) * 100;

  const pathLinha = (coords: { x: number; y: number }[]) =>
    coords.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

  const pontosT = serie.map((p, i) => ({ x: x(i), y: yT(p.temperatura_media), p }));
  const pontosU = serie.map((p, i) => ({ x: x(i), y: yU(p.umidade_media), p }));

  return {
    tLo,
    tHi: tLo + spanT,
    uLo,
    uHi: uLo + spanU,
    pontosT,
    pontosU,
    linhaT: pathLinha(pontosT),
    linhaU: pathLinha(pontosU),
  };
}
