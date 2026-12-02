// Página da central de notificações: tudo que pede atenção, agrupado por dia, com filtros por tipo.
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import Animado from '@/components/ui/Animado';
import Botao from '@/components/ui/Botao';
import { useNotificacoes, type Notif, type TipoNotif } from '@/components/notificacoes/notificacoes';
import { ItemNotif } from '@/components/notificacoes/PainelNotificacoes';
import '@/components/notificacoes/notificacoes.css';

const FILTROS: { v: 'todas' | 'novas' | TipoNotif; r: string; i: string }[] = [
  { v: 'todas', r: 'Todas', i: 'inbox' }, { v: 'novas', r: 'Não lidas', i: 'mark_email_unread' },
  { v: 'alerta', r: 'Alertas', i: 'warning' }, { v: 'colheita', r: 'Colheita', i: 'event_available' }, { v: 'sensor', r: 'Sensores', i: 'sensors' },
];
const diaRot = (iso: string) => {
  const d = new Date(iso); d.setHours(0, 0, 0, 0); const h = new Date(); h.setHours(0, 0, 0, 0);
  const k = Math.round((h.getTime() - d.getTime()) / 864e5);
  return k <= 0 ? 'Hoje' : k === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
};

export default function NotificacoesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { itens, lidas, naoLidas, marcar, carregando } = useNotificacoes(user?.id);
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]['v']>('todas');
  const vis = itens.filter((n) => filtro === 'todas' || (filtro === 'novas' ? !lidas.has(n.id) : n.tipo === filtro));
  const grupos = useMemo(() => { const m = new Map<string, Notif[]>(); vis.forEach((n) => { const k = diaRot(n.quando); m.set(k, [...(m.get(k) ?? []), n]); }); return [...m.entries()]; }, [vis]);
  const conta = (v: (typeof FILTROS)[number]['v']) => itens.filter((n) => v === 'todas' || (v === 'novas' ? !lidas.has(n.id) : n.tipo === v)).length;

  return (
    <Animado chave={carregando}>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Notificações</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Alertas novos, janelas de colheita e sensores que pedem atenção · {naoLidas} não lidas</div>
        </div>
        <Botao variante="secundario" icone="done_all" disabled={!naoLidas} onClick={() => marcar(itens.map((n) => n.id))}>Marcar todas como lidas</Botao>
      </div>
      <div className="hp-ntp-filtros" role="group" aria-label="Filtrar notificações">
        {FILTROS.map((f) => <button key={f.v} type="button" aria-pressed={filtro === f.v} onClick={() => setFiltro(f.v)}><span className="hp-ic" aria-hidden="true" style={{ fontSize: 16 }}>{f.i}</span>{f.r}<em>{conta(f.v)}</em></button>)}
      </div>
      <section className="hp-ntp-caixa" aria-label="Lista de notificações">
        {carregando ? <p className="hp-nt-vazio">Carregando...</p> : grupos.length === 0 ? (
          <p className="hp-nt-vazio"><span className="hp-ic" aria-hidden="true">notifications_off</span>Nada por aqui.</p>
        ) : grupos.map(([dia, ns]) => (
          <div key={dia}>
            <h2 className="hp-ntp-dia">{dia}</h2>
            <ul className="hp-nt-lista">{ns.map((n) => <ItemNotif key={n.id} n={n} lida={lidas.has(n.id)} aoAbrir={(x) => { marcar([x.id]); navigate(x.link); }} />)}</ul>
          </div>
        ))}
      </section>
    </Animado>
  );
}
