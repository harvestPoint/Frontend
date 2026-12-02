// apps/web/src/layouts/parts/Sidebar.tsx
import { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { iniciais, listSensores, type Sensor } from '@/lib/api';

import Logo from '@/components/Logo';

interface NavItemProps {
  to: string;
  icon: string;
  label: string;
  badge?: number;
  aoNavegar?: () => void;
}

function NavItem({ to, icon, label, badge, aoNavegar }: NavItemProps) {
  return (
    <NavLink
      to={to}
      onClick={aoNavegar}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        height: 'clamp(30px, 4.3vh, 40px)',
        padding: '0 12px',
        borderRadius: '10px',
        fontSize: '13px',
        fontWeight: 600,
        cursor: 'pointer',
        textDecoration: 'none',
        color: isActive ? 'var(--hp-accent)' : 'var(--hp-text)',
        background: isActive ? 'var(--hp-accent-soft)' : 'transparent',
        boxShadow: isActive ? 'inset 3px 0 0 var(--hp-accent)' : 'none',
      })}
    >
      <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '20px', lineHeight: 1, color: 'inherit' }}>
        {icon}
      </span>
      <span style={{ flex: 1 }}>{label}</span>
      {typeof badge === 'number' && badge > 0 && (
        <span
          style={{
            minWidth: '20px',
            height: '20px',
            borderRadius: '12px',
            background: 'var(--hp-critico)',
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 6px',
          }}
        >
          {badge}
        </span>
      )}
    </NavLink>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ fontSize: '11px', lineHeight: '14px', fontWeight: 700, letterSpacing: '.08em', color: 'var(--hp-text-3)', padding: 'clamp(6px, 1.2vh, 12px) 12px clamp(2px, .5vh, 6px)' }}>
      {children}
    </div>
  );
}

interface SidebarProps {
  alertasPendentes?: number;
  /** No celular, fecha o menu ao escolher um destino */
  aoNavegar?: () => void;
}

export default function Sidebar({ alertasPendentes = 0, aoNavegar }: SidebarProps) {
  const { user, isTecnico } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sensoresCount, setSensoresCount] = useState<number | null>(null);

  useEffect(() => {
    listSensores()
      .then((data) => {
        const ativos = Array.isArray(data) ? data.filter((s: Sensor) => s.status === 'ATIVO').length : 0;
        setSensoresCount(ativos);
      })
      .catch(() => setSensoresCount(null));
  }, [location.pathname]);

  // Se o usuário está navegando na página de alertas, esconde a contagem de notificação fantasma
  const badgeAlertas = location.pathname === '/alertas' ? undefined : (alertasPendentes > 0 ? alertasPendentes : undefined);

  return (
    <nav className="hp-shell-lado" data-shell="menu" aria-label="Menu principal">
      <div style={{ height: '64px', flexShrink: 0, padding: '0 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Emblema à esquerda; nome e subtítulo empilhados e alinhados à direita dele */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <Logo size={36} showText={false} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '18px', fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1 }}>
              <span style={{ color: 'var(--hp-logo-harvest)' }}>Harvest</span>
              <span style={{ color: 'var(--hp-logo-point)' }}>Point</span>
            </div>
            <div style={{ fontSize: '11.5px', lineHeight: '15px', color: 'var(--hp-text-2)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.propriedade || 'Vale do São Francisco'}
            </div>
          </div>
        </div>
      </div>

      <div className="hp-shell-nav" style={{ flex: 1, minHeight: 0, padding: '2px 12px 6px', overflowY: 'auto', overscrollBehavior: 'contain' }}>
        <GroupLabel>VISÃO GERAL</GroupLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <NavItem to="/" icon="dashboard" label="Dashboard" aoNavegar={aoNavegar} />
          <NavItem to="/alertas" icon="warning" label="Alertas" aoNavegar={aoNavegar} badge={badgeAlertas} />
        </div>

        <GroupLabel>OPERAÇÃO</GroupLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <NavItem to="/lotes" icon="grid_view" label="Lotes" aoNavegar={aoNavegar} />
          <NavItem to="/leituras" icon="sensors" label="Leituras IoT" aoNavegar={aoNavegar} />
        </div>

        <GroupLabel>INTELIGÊNCIA</GroupLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <NavItem to="/inteligencia/colheita" icon="event_available" label="Janela de colheita" aoNavegar={aoNavegar} />
          <NavItem to="/inteligencia/exportacao" icon="public" label="Janela de exportação" aoNavegar={aoNavegar} />
        </div>

        <GroupLabel>MERCADO &amp; LOGÍSTICA</GroupLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <NavItem to="/mercado" icon="payments" label="Mercado" aoNavegar={aoNavegar} />
          <NavItem to="/logistica" icon="local_shipping" label="Logística" aoNavegar={aoNavegar} />
        </div>

        {isTecnico && (
          <>
            <GroupLabel>CADASTROS</GroupLabel>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <NavItem to="/cadastros/produtores" icon="groups" label="Produtores" aoNavegar={aoNavegar} />
              <NavItem to="/cadastros/propriedades" icon="location_on" label="Propriedades" aoNavegar={aoNavegar} />
              <NavItem to="/cadastros/culturas" icon="potted_plant" label="Culturas" aoNavegar={aoNavegar} />
              <NavItem to="/cadastros/sensores" icon="memory" label="Sensores" aoNavegar={aoNavegar} />
            </div>
          </>
        )}
      </div>

      <div style={{ flexShrink: 0, borderTop: '1px solid var(--hp-border)', padding: '12px 16px' }}>
        <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: sensoresCount && sensoresCount > 0 ? 'var(--hp-accent)' : 'var(--hp-atencao)', display: 'inline-block' }} />
          {sensoresCount != null ? `${sensoresCount} sensor(es) on-line` : 'Rede ESP-32'}
        </div>
        <button
          type="button"
          style={{ width: '100%', border: 0, background: 'transparent', padding: 0, textAlign: 'left', color: 'var(--hp-text)', display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', cursor: 'pointer' }}
          onClick={() => { aoNavegar?.(); navigate('/conta'); }}
        >
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--hp-accent)', color: '#FFFFFF', fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {iniciais(user?.nome)}
          </div>
          <div>
            <div style={{ fontSize: '13px', lineHeight: '16px', fontWeight: 600 }}>{user?.nome ?? 'Convidado'}</div>
            <div style={{ fontSize: '12px', color: 'var(--hp-text-2)' }}>{isTecnico ? 'Técnico de campo' : 'Produtor'}</div>
          </div>
        </button>
      </div>
    </nav>
  );
}
