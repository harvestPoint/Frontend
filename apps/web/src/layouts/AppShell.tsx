import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import CarregandoTela from '@/components/ui/CarregandoTela';
import Sidebar from './parts/Sidebar';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useProperty } from '@/contexts/PropertyContext';
import { iniciais } from '@/lib/api';
import { Suspense, useEffect, useRef, useState } from 'react';
import { listAlertas } from '@/lib/api';
import './shell.css';
import PainelNotificacoes from '@/components/notificacoes/PainelNotificacoes';
import { useNotificacoes } from '@/components/notificacoes/notificacoes';

const CRUMBS: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/alertas': 'Alertas',
  '/notificacoes': 'Notificações',
  '/lotes': 'Lotes / Talhões',
  '/leituras': 'Leituras IoT',
  '/inteligencia/colheita': 'Janela de Colheita',
  '/inteligencia/exportacao': 'Janela de Exportação',
  '/mercado': 'Mercado & Preços',
  '/logistica': 'Planejamento de embarque',
  '/conta': 'Minha conta',
  '/cadastros/produtores': 'Produtores',
  '/cadastros/propriedades': 'Propriedades',
  '/cadastros/culturas': 'Culturas',
  '/cadastros/sensores': 'Sensores',
};

export default function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { propriedades, selectedId, selected, setSelectedId } = useProperty();
  const [propMenuOpen, setPropMenuOpen] = useState(false);
  const [pendentes, setPendentes] = useState(0);
  const notif = useNotificacoes(user?.id, `${pathname}|${selectedId}`);
  // Menu lateral no celular/tablet (< 1024 px); no desktop a barra fica sempre visível
  const [menuAberto, setMenuAberto] = useState(false);
  const botaoMenu = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    listAlertas({ resolvido: false })
      .then((r) => setPendentes(r.pendentes))
      .catch(() => setPendentes(0));
  }, [pathname, selectedId]);

  // Esc fecha o menu e devolve o foco ao botão
  useEffect(() => {
    if (!menuAberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuAberto(false);
        botaoMenu.current?.focus();
      }
    };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [menuAberto]);

  const crumb = pathname.startsWith('/lotes/') ? 'Lote' : pathname.startsWith('/cadastros/propriedades/') ? 'Propriedade' : CRUMBS[pathname] ?? '';

  return (
    <div className="hp-shell" data-menu={menuAberto ? 'aberto' : 'fechado'}>
      <Sidebar alertasPendentes={pendentes} aoNavegar={() => setMenuAberto(false)} />
      <div className="hp-shell-veu" aria-hidden="true" onClick={() => setMenuAberto(false)} />
      <div className="hp-shell-coluna">
        <header className="hp-shell-topo">
          <button
            ref={botaoMenu}
            type="button"
            className="hp-shell-abrir"
            data-shell="abrir-menu"
            aria-label="Abrir menu"
            aria-expanded={menuAberto}
            onClick={() => setMenuAberto((v) => !v)}
          >
            <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '24px', lineHeight: 1 }}>menu</span>
          </button>
          <div className="hp-shell-crumb">Início › {crumb}</div>
          <div className="hp-shell-acoes">
            <PainelNotificacoes itens={notif.itens} lidas={notif.lidas} naoLidas={notif.naoLidas} marcar={notif.marcar} />

            <div style={{ position: 'relative', minWidth: 0 }}>
              <button type="button" className="hp-shell-prop" aria-haspopup="listbox" aria-expanded={propMenuOpen} onClick={() => setPropMenuOpen((v) => !v)}>
                <span>{selected?.nome || 'Todas as propriedades'}</span>
                <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: 1, color: 'var(--hp-text-2)' }}>expand_more</span>
              </button>
              {propMenuOpen && (
                <div role="listbox" aria-label="Propriedade" style={{ position: 'absolute', top: '42px', right: 0, width: '240px', maxWidth: 'calc(100vw - 32px)', background: 'var(--hp-elevated)', border: '1px solid var(--hp-border)', borderRadius: '12px', boxShadow: 'var(--hp-sombra-2)', padding: '6px', zIndex: 40 }}>
                  {propriedades.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="option"
                      aria-selected={p.id === selectedId}
                      style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, padding: '10px 12px', borderRadius: '8px', fontSize: '13px', color: 'var(--hp-text)', cursor: 'pointer', background: p.id === selectedId ? 'var(--hp-accent-soft)' : 'transparent' }}
                      onClick={() => { setSelectedId(p.id); setPropMenuOpen(false); }}
                    >
                      {p.nome}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className="hp-shell-icone" title="Modo noturno" aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema escuro'} onClick={toggleTheme}>
              <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '20px', lineHeight: 1 }}>{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
            </button>

            <button
              type="button"
              aria-label="Abrir perfil"
              style={{ width: '36px', height: '36px', flexShrink: 0, border: 0, borderRadius: '50%', background: 'var(--hp-acao)', color: 'var(--hp-acao-texto)', fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              onClick={() => navigate('/conta')}
            >
              {iniciais(user?.nome)}
            </button>
          </div>
        </header>

        <main className="hp-shell-conteudo">
          <Suspense fallback={<CarregandoTela />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}
