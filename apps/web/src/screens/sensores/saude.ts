// "Saúde" de cada sensor calculada a partir das leituras que ele já enviou (só leitura, nada é gravado):
// estado de conexão, disponibilidade nos últimos 7 dias em blocos de 6 h, intervalo médio entre envios e
// diagnósticos simples (valor travado, valor impossível). Limites em LIMITES, com as fontes ao lado.
import type { Leitura, Lote, Propriedade, Sensor } from '@/lib/api';

export const LIMITES = {
  // estado pelo intervalo normal de envio de cada sensor (N): até 2×N = ao vivo, até 3×N = atrasado, depois = sem sinal
  // (3 envios perdidos = offline, como no Esper: https://www.esper.io/blog/esper-feature-spotlight-last-seen)
  intervaloPadraoMin: 15, // quando ainda não dá para medir o intervalo
  minimoMin: 10,          // nunca considerar atrasado antes de 10 min (ThingsBoard usa 10 min por padrão)
  blocoH: 6,            // cada barrinha de disponibilidade = 6 h
  dias: 7,
  travadoSeguidas: 6,   // 6 leituras seguidas com o mesmo valor = sensor possivelmente travado
};

export type Conexao = 'aovivo' | 'atrasado' | 'semsinal' | 'nunca';
export type Diag = { tipo: 'ok' | 'atencao' | 'erro'; texto: string; icone: string };
export type SaudeSensor = {
  s: Sensor;
  lote?: Lote;
  fazenda: string;
  produtor: string;
  conexao: Conexao;
  minDesde: number | null;
  blocos: number[];          // nº de leituras por bloco (mais antigo → mais novo)
  disponibilidade: number;   // % de blocos com pelo menos 1 leitura
  intervaloMin: number | null;
  leituras: Leitura[];       // mais novas primeiro
  diags: Diag[];
};

export const ROTULO_CONEXAO: Record<Conexao, string> = { aovivo: 'Ao vivo', atrasado: 'Atrasado', semsinal: 'Sem sinal', nunca: 'Nunca enviou' };

export function quando(min: number | null) {
  if (min == null) return 'nunca';
  if (min < 1) return 'agora';
  if (min < 60) return `há ${Math.round(min)} min`;
  if (min < 1440) return `há ${Math.round(min / 60)} h`;
  return `há ${Math.round(min / 1440)} d`;
}

export function avaliar(sensores: Sensor[], lotes: Lote[], props: Propriedade[], porSensor: Record<number, Leitura[]>): SaudeSensor[] {
  const agora = Date.now();
  const nBlocos = (LIMITES.dias * 24) / LIMITES.blocoH;
  const inicio = agora - nBlocos * LIMITES.blocoH * 3600e3;
  return sensores.map((s) => {
    const ls = [...(porSensor[s.id] ?? [])].sort((a, b) => b.data_hora.localeCompare(a.data_hora));
    const ultima = s.ultima_leitura_em ?? ls[0]?.data_hora ?? null;
    const minDesde = ultima ? (agora - new Date(ultima).getTime()) / 60000 : null;
    const blocos = Array.from({ length: nBlocos }, () => 0);
    ls.forEach((l) => { const t = new Date(l.data_hora).getTime(); if (t >= inicio) blocos[Math.min(nBlocos - 1, Math.floor((t - inicio) / (LIMITES.blocoH * 3600e3)))]++; });
    const tempos = ls.slice(0, 50).map((l) => new Date(l.data_hora).getTime());
    const difs = tempos.slice(1).map((t, k) => (tempos[k] - t) / 60000).filter((d) => d > 0);
    const intervaloMin = difs.length ? difs.sort((a, b) => a - b)[Math.floor(difs.length / 2)] : null; // mediana
    const N = Math.max(intervaloMin ?? LIMITES.intervaloPadraoMin, LIMITES.minimoMin / 2);
    const conexao: Conexao = minDesde == null ? 'nunca' : minDesde <= Math.max(2 * N, LIMITES.minimoMin) ? 'aovivo' : minDesde <= Math.max(3 * N, LIMITES.minimoMin * 1.5) ? 'atrasado' : 'semsinal';

    const diags: Diag[] = [];
    if (conexao === 'nunca') diags.push({ tipo: 'atencao', texto: 'Ainda não enviou nenhuma leitura. Confira o código cadastrado no firmware e o Wi-Fi.', icone: 'sensors_off' });
    else if (conexao === 'semsinal') diags.push({ tipo: 'erro', texto: `Sem leitura ${quando(minDesde)}. Verifique energia e Wi-Fi do ESP-32.`, icone: 'wifi_off' });
    else if (conexao === 'atrasado') diags.push({ tipo: 'atencao', texto: `Última leitura ${quando(minDesde)}: mais tempo que o normal.`, icone: 'schedule' });
    const impossivel = ls.slice(0, 50).find((l) => l.umidade > 100 || l.umidade < 0 || l.temperatura < -40 || l.temperatura > 80);
    if (impossivel) diags.push({ tipo: 'erro', texto: `Leitura impossível recebida (${impossivel.temperatura} °C, ${impossivel.umidade} %). Pode ser falha no sensor ou no cabo.`, icone: 'error' });
    const seguidas = ls.slice(0, LIMITES.travadoSeguidas);
    if (seguidas.length === LIMITES.travadoSeguidas && seguidas.every((l) => l.temperatura === seguidas[0].temperatura && l.umidade === seguidas[0].umidade))
      diags.push({ tipo: 'atencao', texto: `As últimas ${LIMITES.travadoSeguidas} leituras são idênticas: o sensor pode estar travado.`, icone: 'pause_circle' });
    const sts = (s.status || '').toUpperCase();
    if (sts === 'MANUTENCAO') diags.push({ tipo: 'atencao', texto: 'Marcado como em manutenção.', icone: 'build' });
    if (sts === 'INATIVO') diags.push({ tipo: 'atencao', texto: 'Marcado como inativo: leituras não são esperadas.', icone: 'block' });
    if ((s.alertas_pendentes_count ?? 0) > 0) diags.push({ tipo: 'atencao', texto: `${s.alertas_pendentes_count} alerta(s) de clima pendente(s) neste lote.`, icone: 'warning' });
    if (!diags.length) diags.push({ tipo: 'ok', texto: 'Funcionando normalmente.', icone: 'check_circle' });

    const lote = lotes.find((l) => l.id === s.lote_id);
    const prop = props.find((p) => p.id === lote?.propriedade_id) ?? props.find((p) => p.nome === (lote?.propriedade || s.propriedade));
    return {
      s, lote,
      fazenda: prop?.nome || lote?.propriedade || s.propriedade || 'Fazenda não informada',
      produtor: prop?.produtor || '',
      conexao, minDesde, blocos,
      disponibilidade: Math.round((blocos.filter((b) => b > 0).length / nBlocos) * 100),
      intervaloMin, leituras: ls, diags,
    };
  });
}
