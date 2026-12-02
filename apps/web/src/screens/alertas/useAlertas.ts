// Lógica da tela de Alertas: carrega da API, separa Em aberto × Resolvidos, filtra (busca e prioridade),
// resolve com ação + descrição (popup de confirmação) e calcula o resumo.
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { listAlertas, reabrirAlerta, resolverAlerta, type Alerta, type ResolucaoAlerta } from '@/lib/api';
import { useAvisos } from '@/components/ui/avisosContexto';

/** Ordem da entrada em sequência (data-anima + --i) */
export const ordem = (i: number) => ({ '--i': i }) as CSSProperties;

// ---------- Prioridade (4 níveis) ----------
export type Prioridade = 'critica' | 'alta' | 'media' | 'baixa';
export const PRIORIDADES: { id: Prioridade; rotulo: string; icone: string; dica: string }[] = [
  { id: 'critica', rotulo: 'Crítica', icone: 'error', dica: 'Agir agora' },
  { id: 'alta', rotulo: 'Alta', icone: 'priority_high', dica: 'Agir hoje' },
  { id: 'media', rotulo: 'Média', icone: 'info', dica: 'Acompanhar' },
  { id: 'baixa', rotulo: 'Baixa', icone: 'low_priority', dica: 'Verificar quando possível' },
];
export const PRIO = Object.fromEntries(PRIORIDADES.map((p) => [p.id, p])) as Record<Prioridade, (typeof PRIORIDADES)[number]>;

// Estresse hídrico = crítica · calor/umidade alta = alta · frio/umidade baixa = média · sensor/leitura = baixa
export function prioridadeDe(tipo: string): Prioridade {
  const t = (tipo || '').toUpperCase();
  if (t.includes('ESTRESSE') || t.includes('CRITICO')) return 'critica';
  if (t.includes('ALTA')) return 'alta';
  if (t.includes('BAIXA') || t.includes('ATENCAO')) return 'media';
  return 'baixa';
}

// ---------- Texto do alerta ----------
// "ESTRESSE_HIDRICO" → "Estresse hídrico"
const ACENTOS: Record<string, string> = { HIDRICO: 'hídrico', TEMPERATURA: 'temperatura', UMIDADE: 'umidade', LEITURA: 'leitura' };
export function nomeTipo(tipo: string) {
  const p = (tipo || 'Alerta').split('_').map((x) => ACENTOS[x] ?? x.toLowerCase());
  return p.join(' ').replace(/^./, (c) => c.toUpperCase());
}

const O_QUE_FAZER: Record<string, string> = {
  ESTRESSE_HIDRICO: 'Verifique a irrigação do lote.',
  UMIDADE_BAIXA: 'Acompanhe a irrigação nas próximas horas.',
  UMIDADE_ALTA: 'Risco de fungos: reforce a inspeção das folhas.',
  TEMPERATURA_ALTA: 'Avalie irrigação e sombreamento nas horas quentes.',
  TEMPERATURA_BAIXA: 'Acompanhe as próximas leituras da madrugada.',
  LEITURA_ATRASADA: 'Confira energia e Wi-Fi do sensor.',
};
const num = (v: number, casas = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas });

/** Reescreve a mensagem do sensor em algo curto: valor medido, desvio do limite e o que fazer. */
export function resumoAlerta(a: Alerta): { titulo: string; leitura: string | null; valor: string | null; desvio: string | null; acao: string } {
  const m = a.mensagem || '';
  const medida = m.match(/(Temperatura|Umidade) de ([\d.,]+)\s*(°C|%)/i);
  const limite = m.match(/\(([\d.,]+)\s*(°C|%)\)/);
  let valor: string | null = null;
  let desvio: string | null = null;
  if (medida) {
    const v = Number(medida[2].replace(',', '.'));
    const un = medida[3];
    valor = `${medida[1].toLowerCase() === 'umidade' ? 'Umidade' : 'Temperatura'} em ${num(v)}${un}`;
    if (limite) {
      const l = Number(limite[1].replace(',', '.'));
      const dif = Math.abs(v - l);
      const unDif = un === '%' ? (dif <= 1.05 ? ' pt' : ' pts') : un;
      desvio = `${num(dif)}${unDif} ${v < l ? 'abaixo do mínimo' : 'acima do máximo'} (${num(l)}${un})`;
    }
  }
  return {
    titulo: nomeTipo(a.tipo),
    valor,
    desvio,
    leitura: valor ? (desvio ? `${valor} — ${desvio}` : valor) : null,
    acao: O_QUE_FAZER[(a.tipo || '').toUpperCase()] ?? (valor ? '' : m),
  };
}

export function quando(iso: string) {
  const d = new Date(iso);
  const min = Math.round((Date.now() - d.getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `há ${min} min`;
  if (min < 60 * 24) return `há ${Math.round(min / 60)} h`;
  return `há ${Math.round(min / 1440)} d`;
}

/** "Hoje", "Ontem" ou "seg., 23/11" — cabeçalho dos dias no histórico */
export function nomeDia(iso: string) {
  const d = new Date(iso); d.setHours(0, 0, 0, 0);
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const dias = Math.round((hoje.getTime() - d.getTime()) / 864e5);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return d.toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
}

// ---------- Resolução ----------
export const ACOES_RESOLUCAO: { id: string; rotulo: string; icone: string }[] = [
  { id: 'IRRIGACAO', rotulo: 'Irrigação acionada / ajustada', icone: 'water_drop' },
  { id: 'MANEJO', rotulo: 'Manejo no campo (sombreamento, poda…)', icone: 'agriculture' },
  { id: 'SENSOR', rotulo: 'Sensor verificado ou reposicionado', icone: 'sensors' },
  { id: 'NORMALIZOU', rotulo: 'Voltou ao normal sozinho', icone: 'trending_flat' },
  { id: 'FALSO_ALARME', rotulo: 'Falso alarme', icone: 'notifications_off' },
  { id: 'OUTRO', rotulo: 'Outro', icone: 'more_horiz' },
];
export const ROTULO_ACAO = Object.fromEntries(ACOES_RESOLUCAO.map((a) => [a.id, a])) as Record<string, (typeof ACOES_RESOLUCAO)[number]>;

export type FiltroPrio = 'TODAS' | 'CRITICA' | 'ALTA' | 'MEDIA' | 'BAIXA';
export type Aba = 'ABERTO' | 'RESOLVIDO';

export function useAlertas() {
  const { avisar } = useAvisos();
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [resolvendo, setResolvendo] = useState<number[]>([]);
  const [busca, setBusca] = useState('');
  const [filtroPrio, setFiltroPrio] = useState<FiltroPrio>('TODAS');
  const [aba, setAba] = useState<Aba>('ABERTO');

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');
      const res = await listAlertas();
      setAlertas(Array.isArray(res) ? res : (res as { data: Alerta[] }).data ?? []);
    } catch (e: unknown) {
      const err = e as { response?: { data?: { message?: string; error?: string } }; message?: string };
      setErro(err?.response?.data?.message || err?.response?.data?.error || err?.message || 'Erro ao buscar alertas');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // Reabre (desfaz o resolvido) um ou vários
  const reabrir = useCallback(async (ids: number[]) => {
    setResolvendo((r) => [...r, ...ids]);
    const ok: number[] = [];
    for (const id of ids) {
      try { await reabrirAlerta(id); ok.push(id); } catch { /* conta como falha abaixo */ }
    }
    setAlertas((prev) => prev.map((a) => (ok.includes(a.id)
      ? { ...a, resolvido: false, resolvido_em: null, resolucao_acao: null, resolucao_descricao: null, resolvido_por: null }
      : a)));
    setResolvendo((r) => r.filter((x) => !ids.includes(x)));
    if (ok.length === ids.length) avisar({ tipo: 'atencao', texto: ids.length === 1 ? 'Alerta reaberto: voltou para Em aberto.' : `${ids.length} alertas reabertos.` });
    else avisar({ tipo: 'erro', texto: `Não foi possível reabrir ${ids.length - ok.length} alerta(s).` });
  }, [avisar]);

  // Resolve um ou vários com a mesma ação/descrição. O aviso traz "Desfazer" (reabre na hora).
  const resolver = useCallback(async (ids: number[], dados: ResolucaoAlerta) => {
    setResolvendo((r) => [...r, ...ids]);
    const ok: Alerta[] = [];
    for (const id of ids) {
      try { ok.push(await resolverAlerta(id, dados)); } catch { /* conta como falha abaixo */ }
    }
    const agora = new Date().toISOString();
    setAlertas((prev) => prev.map((a) => {
      const novo = ok.find((x) => x?.id === a.id);
      // usa o que o backend devolveu; se ele ainda não guardar a resolução, mantém o que foi digitado
      return novo ? {
        ...a, ...novo, resolvido: true,
        resolvido_em: novo.resolvido_em ?? agora,
        resolucao_acao: novo.resolucao_acao ?? dados.acao,
        resolucao_descricao: novo.resolucao_descricao ?? dados.descricao,
      } : a;
    }));
    setResolvendo((r) => r.filter((x) => !ids.includes(x)));
    const feitos = ok.map((a) => a.id);
    if (ok.length === ids.length) {
      avisar({
        tipo: 'sucesso',
        texto: ids.length === 1 ? 'Alerta marcado como resolvido.' : `${ids.length} alertas marcados como resolvidos.`,
        acao: { rotulo: 'Desfazer', aoClicar: () => { reabrir(feitos); } },
      });
    } else avisar({ tipo: 'erro', texto: `Não foi possível resolver ${ids.length - ok.length} alerta(s). Tente de novo.` });
    return ok.length === ids.length;
  }, [avisar, reabrir]);

  // busca + prioridade valem para as duas abas
  const passaFiltros = useCallback((a: Alerta) => {
    const q = busca.trim().toLowerCase();
    const okBusca = !q || [a.mensagem, a.lote_nome, a.sensor_codigo, a.tipo, nomeTipo(a.tipo), a.resolucao_descricao].some((v) => (v || '').toLowerCase().includes(q));
    const okPrio = filtroPrio === 'TODAS' || prioridadeDe(a.tipo) === filtroPrio.toLowerCase();
    return okBusca && okPrio;
  }, [busca, filtroPrio]);

  const porData = (x: Alerta, y: Alerta) => new Date(y.data_hora).getTime() - new Date(x.data_hora).getTime();
  const abertos = useMemo(() => alertas.filter((a) => !a.resolvido && passaFiltros(a)).sort(porData), [alertas, passaFiltros]);
  const resolvidos = useMemo(() => alertas.filter((a) => a.resolvido && passaFiltros(a))
    .sort((x, y) => new Date(y.resolvido_em || y.data_hora).getTime() - new Date(x.resolvido_em || x.data_hora).getTime()), [alertas, passaFiltros]);

  const resumo = useMemo(() => {
    const ab = alertas.filter((a) => !a.resolvido);
    const ultimo = [...alertas].sort(porData)[0];
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const porDia = Array.from({ length: 7 }, (_, i) => {
      const ini = hoje.getTime() - (6 - i) * 864e5;
      return alertas.filter((a) => { const t = new Date(a.data_hora).getTime(); return t >= ini && t < ini + 864e5; }).length;
    });
    const porPrio = Object.fromEntries(PRIORIDADES.map((p) => [p.id, ab.filter((a) => prioridadeDe(a.tipo) === p.id).length])) as Record<Prioridade, number>;
    return { abertos: ab.length, criticos: porPrio.critica, porPrio, resolvidos: alertas.length - ab.length, ultimo, porDia };
  }, [alertas]);

  const limparFiltros = () => { setBusca(''); setFiltroPrio('TODAS'); };
  const temFiltro = !!busca.trim() || filtroPrio !== 'TODAS';

  return {
    alertas, abertos, resolvidos, resumo, carregando, erro, resolvendo, resolver, reabrir, carregar,
    busca, setBusca, filtroPrio, setFiltroPrio, aba, setAba, limparFiltros, temFiltro,
  };
}
export type EstadoAlertas = ReturnType<typeof useAlertas>;
