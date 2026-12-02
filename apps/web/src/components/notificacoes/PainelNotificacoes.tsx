// Painel que abre no sino do topo: últimas notificações, abas Todas/Não lidas, "marcar todas como lidas"
// e atalho para a página completa (/notificacoes). Fecha com Esc ou clique fora.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tempoRel, type Notif } from './notificacoes';
import './notificacoes.css';

export function ItemNotif({ n, lida, aoAbrir }: { n: Notif; lida: boolean; aoAbrir: (n: Notif) => void }) {
  return (
    <li>
      <button type="button" className="hp-nt-item" data-lida={lida || undefined} onClick={() => aoAbrir(n)}>
        <span className="hp-nt-ic" data-tom={n.tom}><span className="hp-ic" aria-hidden="true">{n.icone}</span></span>
        <span className="hp-nt-txt"><b>{n.titulo}</b><small>{n.texto}</small><em>{tempoRel(n.quando)}</em></span>
        {!lida ? <i className="hp-nt-ponto" aria-label="não lida" /> : null}
      </button>
    </li>
  );
}

export default function PainelNotificacoes({ itens, lidas, naoLidas, marcar }: { itens: Notif[]; lidas: Set<string>; naoLidas: number; marcar: (ids: string[]) => void }) {
  const [aberto, setAberto] = useState(false);
  const [aba, setAba] = useState<'todas' | 'novas'>('todas');
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);

  const vis = (aba === 'novas' ? itens.filter((n) => !lidas.has(n.id)) : itens).slice(0, 8);
  const abrir = (n: Notif) => { marcar([n.id]); setAberto(false); navigate(n.link); };

  return (
    <div className="hp-nt" ref={ref}>
      <button type="button" className="hp-shell-icone" aria-haspopup="dialog" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} aria-label={naoLidas ? `Notificações: ${naoLidas} não lidas` : 'Notificações'}>
        <span className="hp-ic" aria-hidden="true" style={{ fontSize: 20 }}>notifications</span>
        {naoLidas > 0 ? <span className="hp-nt-badge">{naoLidas > 9 ? '9+' : naoLidas}</span> : null}
      </button>
      {aberto ? (
        <div className="hp-nt-painel" role="dialog" aria-label="Notificações">
          <header>
            <b>Notificações</b>
            {naoLidas ? <button type="button" className="hp-nt-link" onClick={() => marcar(itens.map((n) => n.id))}>Marcar todas como lidas</button> : null}
          </header>
          <div className="hp-nt-abas" role="tablist">
            <button type="button" role="tab" aria-selected={aba === 'todas'} onClick={() => setAba('todas')}>Todas</button>
            <button type="button" role="tab" aria-selected={aba === 'novas'} onClick={() => setAba('novas')}>Não lidas{naoLidas ? ` (${naoLidas})` : ''}</button>
          </div>
          {vis.length === 0 ? (
            <p className="hp-nt-vazio"><span className="hp-ic" aria-hidden="true">notifications_off</span>{aba === 'novas' ? 'Tudo lido por aqui.' : 'Nenhuma notificação no momento.'}</p>
          ) : <ul className="hp-nt-lista">{vis.map((n) => <ItemNotif key={n.id} n={n} lida={lidas.has(n.id)} aoAbrir={abrir} />)}</ul>}
          <footer><button type="button" className="hp-nt-link" onClick={() => { setAberto(false); navigate('/notificacoes'); }}>Ver todas as notificações</button></footer>
        </div>
      ) : null}
    </div>
  );
}
