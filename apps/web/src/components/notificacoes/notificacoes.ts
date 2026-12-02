// Central de notificações: junta, numa lista só, o que merece atenção do usuário — vindo dos dados que o
// sistema já tem (sem backend novo): alertas novos, janelas de colheita para decidir ou chegando,
// sensores sem sinal e janelas de exportação. "Lida" fica guardada neste navegador, por usuário.
import { useCallback, useEffect, useState } from 'react';
import { listAlertas, listRecomendacoes, listSensores, type Alerta, type Recomendacao, type Sensor } from '@/lib/api';

export type TipoNotif = 'alerta' | 'colheita' | 'sensor';
export type Notif = { id: string; tipo: TipoNotif; titulo: string; texto: string; quando: string; link: string; icone: string; tom: 'verm' | 'ambar' | 'verde' | 'azul' };

const DIA = 864e5;
const chaveLidas = (uid?: number) => `harvestpoint:notif-lidas:${uid ?? 'anon'}`;
function lerLidas(uid?: number): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(chaveLidas(uid)) || '[]')); } catch { return new Set(); }
}
function gravarLidas(uid: number | undefined, s: Set<string>) {
  try { localStorage.setItem(chaveLidas(uid), JSON.stringify([...s].slice(-500))); } catch { /* navegador sem armazenamento: só não lembra */ }
  window.dispatchEvent(new CustomEvent('hp-notif-lidas', { detail: [...s] }));
}

export function montarNotificacoes(alertas: Alerta[], recs: Recomendacao[], sensores: Sensor[]): Notif[] {
  const hoje = Date.now();
  const lista: Notif[] = [];
  alertas.filter((a) => !a.resolvido).forEach((a) => lista.push({
    id: `alerta-${a.id}`, tipo: 'alerta', icone: 'warning', tom: (a.severidade || '').toUpperCase() === 'ALTA' || (a.severidade || '').toUpperCase() === 'CRITICA' ? 'verm' : 'ambar',
    titulo: a.mensagem, texto: `${a.lote_nome || 'Lote'}${a.propriedade ? ` · ${a.propriedade}` : ''}`, quando: a.data_hora, link: '/alertas',
  }));
  recs.forEach((r) => {
    const st = (r.status || '').toUpperCase();
    const ini = new Date(`${r.data_inicio.slice(0, 10)}T12:00:00`).getTime();
    const dias = Math.ceil((ini - hoje) / DIA);
    const lote = r.lote_nome ? (/^lote\b/i.test(r.lote_nome) ? r.lote_nome : `Lote ${r.lote_nome}`) : `Lote ${r.lote_id}`;
    if (st === 'PENDENTE') lista.push({ id: `rec-${r.id}`, tipo: 'colheita', icone: 'event_available', tom: 'azul', titulo: `Nova janela de colheita para ${lote}`, texto: `${r.cultura || ''} · aceite ou rejeite a recomendação`, quando: r.data_inicio, link: '/inteligencia/colheita' });
    else if (st === 'ACEITA' && dias >= 0 && dias <= 7) lista.push({ id: `rec-perto-${r.id}`, tipo: 'colheita', icone: 'agriculture', tom: 'verde', titulo: `Colheita de ${lote} ${dias === 0 ? 'começa hoje' : `em ${dias} ${dias === 1 ? 'dia' : 'dias'}`}`, texto: `${r.cultura || ''} · janela aceita`, quando: new Date(hoje).toISOString(), link: '/inteligencia/colheita' });
  });
  sensores.forEach((s) => {
    const ult = s.ultima_leitura_em ? new Date(s.ultima_leitura_em).getTime() : null;
    if ((s.status || '').toUpperCase() === 'ATIVO' && (ult == null || hoje - ult > 6 * 3600e3)) {
      lista.push({ id: `sensor-${s.id}-${ult ? Math.floor(ult / DIA) : 'nunca'}`, tipo: 'sensor', icone: 'wifi_off', tom: 'ambar', titulo: `Sensor ${s.codigo} sem sinal`, texto: `${s.lote_nome || 'Lote'} · ${ult ? `última leitura há ${Math.round((hoje - ult) / 3600e3)} h` : 'nunca enviou leitura'}`, quando: s.ultima_leitura_em || new Date(hoje).toISOString(), link: '/cadastros/sensores' });
    }
  });
  return lista.sort((a, b) => b.quando.localeCompare(a.quando));
}

/** carrega as notificações e controla lidas/não lidas */
export function useNotificacoes(uid?: number, recarregar?: unknown) {
  const [itens, setItens] = useState<Notif[]>([]);
  const [lidas, setLidas] = useState<Set<string>>(() => lerLidas(uid));
  const [carregando, setCarregando] = useState(true);
  useEffect(() => {
    setLidas(lerLidas(uid));
    // o sino do topo e a página /notificacoes ficam em sincronia
    const sync = (e: Event) => setLidas(new Set((e as CustomEvent<string[]>).detail));
    window.addEventListener('hp-notif-lidas', sync);
    return () => window.removeEventListener('hp-notif-lidas', sync);
  }, [uid]);
  useEffect(() => {
    let vivo = true;
    Promise.allSettled([listAlertas({ resolvido: false }), listRecomendacoes(), listSensores()]).then(([a, r, s]) => {
      if (!vivo) return;
      const al = a.status === 'fulfilled' && Array.isArray(a.value?.data) ? a.value.data : [];
      setItens(montarNotificacoes(al, r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : [], s.status === 'fulfilled' && Array.isArray(s.value) ? s.value : []));
      setCarregando(false);
    });
    return () => { vivo = false; };
  }, [uid, recarregar]);
  const marcar = useCallback((ids: string[]) => { const n = lerLidas(uid); ids.forEach((i) => n.add(i)); gravarLidas(uid, n); setLidas(n); }, [uid]);
  const naoLidas = itens.filter((i) => !lidas.has(i.id)).length;
  return { itens, lidas, naoLidas, marcar, carregando };
}

export function tempoRel(iso: string) {
  const d = Date.now() - new Date(iso).getTime();
  if (d < 0) { const dias = Math.ceil(-d / DIA); return dias <= 1 ? 'começa amanhã' : `começa em ${dias} dias`; }
  const m = Math.round(d / 60000);
  if (m < 1) return 'agora';
  if (m < 60) return `há ${m} min`;
  if (m < 1440) return `há ${Math.round(m / 60)} h`;
  return `há ${Math.round(m / 1440)} d`;
}
