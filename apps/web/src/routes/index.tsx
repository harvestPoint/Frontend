// apps/web/src/routes/index.tsx

import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import RequireAuth from './RequireAuth';
import AppShell from '@/layouts/AppShell';

import LandingPage from '@/screens-public/1_LandingPage';
import LoginPage from '@/screens-public/2_LoginPage';
import SignupPage from '@/screens-public/3_SignupPage';
import EsqueciSenhaPage, { RedefinirSenhaPage } from '@/screens-public/4_EsqueciSenhaPage';
import LegalPage from '@/screens-public/6_LegalPage';


// Telas internas carregadas sob demanda (cada uma vira um arquivo próprio): o site abre mais rápido e o
// mapa (Leaflet) só baixa quando alguém entra em Propriedades. Depois que a página abre, as outras telas
// são pré-carregadas em segundo plano, então trocar de tela continua instantâneo.
const telas = {
  DashboardPage: () => import('@/screens/01_DashboardPage'),
  AlertasPage: () => import('@/screens/03_AlertasPage'),
  LotesPage: () => import('@/screens/04_LotesPage'),
  LoteDetalhePage: () => import('@/screens/05_LoteDetalhePage'),
  LeiturasPage: () => import('@/screens/02_LeiturasPage'),
  JanelaColheitaPage: () => import('@/screens/06_JanelaColheitaPage'),
  JanelaExportacaoPage: () => import('@/screens/07_JanelaExportacaoPage'),
  MercadoPage: () => import('@/screens/08_MercadoPage'),
  LogisticaPage: () => import('@/screens/09_LogisticaPage'),
  PerfilPage: () => import('@/screens/10_PerfilPage'),
  NotificacoesPage: () => import('@/screens/15b_NotificacoesPage'),
  ProdutoresPage: () => import('@/screens/11_ProdutoresPage'),
  PropriedadesPage: () => import('@/screens/12_PropriedadesPage'),
  PropriedadeDetalhePage: () => import('@/screens/12b_PropriedadeDetalhePage'),
  CulturasPage: () => import('@/screens/13_CulturasPage'),
  SensoresPage: () => import('@/screens/14_SensoresPage'),
};
const DashboardPage = lazy(telas.DashboardPage);
const AlertasPage = lazy(telas.AlertasPage);
const LotesPage = lazy(telas.LotesPage);
const LoteDetalhePage = lazy(telas.LoteDetalhePage);
const LeiturasPage = lazy(telas.LeiturasPage);
const JanelaColheitaPage = lazy(telas.JanelaColheitaPage);
const JanelaExportacaoPage = lazy(telas.JanelaExportacaoPage);
const MercadoPage = lazy(telas.MercadoPage);
const LogisticaPage = lazy(telas.LogisticaPage);
const PerfilPage = lazy(telas.PerfilPage);
const NotificacoesPage = lazy(telas.NotificacoesPage);
const ProdutoresPage = lazy(telas.ProdutoresPage);
const PropriedadesPage = lazy(telas.PropriedadesPage);
const PropriedadeDetalhePage = lazy(telas.PropriedadeDetalhePage);
const CulturasPage = lazy(telas.CulturasPage);
const SensoresPage = lazy(telas.SensoresPage);
if (typeof window !== 'undefined') {
  const preCarregar = () => Object.values(telas).forEach((carregar) => { void carregar().catch(() => undefined); });
  const ocioso = (window as Window & { requestIdleCallback?: (f: () => void) => void }).requestIdleCallback;
  window.addEventListener('load', () => (ocioso ? ocioso(preCarregar) : setTimeout(preCarregar, 1500)), { once: true });
}

// Galeria de componentes: só existe em desenvolvimento (fora do build de produção)
const GaleriaComponentes = import.meta.env.DEV ? lazy(() => import('@/screens-dev/GaleriaComponentes')) : null;

/** Raiz pública: mostra a landing pra quem não está logado e manda quem já
 * está logado direto pro Dashboard — os dois "moram" na mesma rota "/". */
function RootGate() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return user ? <Navigate to="/dashboard" replace /> : <LandingPage />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootGate />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/criar-conta" element={<SignupPage />} />
      <Route path="/esqueci-senha" element={<EsqueciSenhaPage />} />
      <Route path="/redefinir-senha" element={<RedefinirSenhaPage />} />
      <Route path="/termos" element={<LegalPage />} />
      <Route path="/privacidade" element={<LegalPage />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/alertas" element={<AlertasPage />} />
        <Route path="/lotes" element={<LotesPage />} />
        <Route path="/lotes/:id" element={<LoteDetalhePage />} />
        <Route path="/leituras" element={<LeiturasPage />} />
        <Route path="/inteligencia/colheita" element={<JanelaColheitaPage />} />
        <Route path="/inteligencia/exportacao" element={<JanelaExportacaoPage />} />
        <Route path="/mercado" element={<MercadoPage />} />
        <Route path="/logistica" element={<LogisticaPage />} />
        <Route path="/conta" element={<PerfilPage />} />
        <Route path="/notificacoes" element={<NotificacoesPage />} />
        <Route path="/cadastros/produtores" element={<ProdutoresPage />} />
        <Route path="/cadastros/propriedades" element={<PropriedadesPage />} />
        <Route path="/cadastros/propriedades/:id" element={<PropriedadeDetalhePage />} />
        <Route path="/cadastros/culturas" element={<CulturasPage />} />
        <Route path="/cadastros/sensores" element={<SensoresPage />} />
      </Route>

      {GaleriaComponentes ? (
        <Route path="/dev/componentes" element={<Suspense fallback={null}><GaleriaComponentes /></Suspense>} />
      ) : null}

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

