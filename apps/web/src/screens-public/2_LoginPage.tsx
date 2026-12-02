// Tela de login na direção A (continuação da landing): mesma foto e topo
// transparente, cartão à direita. Estilos em auth.css, compartilhados com o Cadastro. O perfil (proprietário/técnico) vem da conta no
// backend, por isso não há mais seletor de perfil aqui.
import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { login as loginRequest, readApiError } from '@/lib/api';
import Logo from '@/components/Logo';
import { LinksLegais } from './6_LegalPage';
import './auth.css';

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, ready, login } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [showSenha, setShowSenha] = useState(false);

  const handleEntrar = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    if (!email.trim() || !senha) {
      setErro('Informe o e-mail e a senha.');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const u = await loginRequest({ email: email.trim(), senha });
      login(u);
      // replace: o "voltar" do navegador não cai de novo no login
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErro(readApiError(err).message || 'Não foi possível entrar');
      setEnviando(false);
    }
  };

  // Quem já está logado não precisa ver o login
  if (ready && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="hp-auth hp-auth--login hp-page-in">
      <div className="hp-auth-shell">
        <header className="hp-auth-top">
          <Link to="/" className="hp-auth-logo" aria-label="HarvestPoint: voltar para a página inicial">
            <Logo size={36} textColor="#FFFFFF" />
          </Link>
          <span className="hp-auth-topo-dir">
            <LinksLegais claro />
            <Link to="/criar-conta" className="hp-auth-topo-link">
              <span className="hp-auth-topo-pre">Ainda não tem conta?</span> <b>Criar conta</b>
            </Link>
          </span>
        </header>

        <main className="hp-auth-main">
          <section className="hp-auth-esq" aria-label="Sobre o HarvestPoint">
            <div className="hp-auth-sobrelinha">Manga e uva · Vale do São Francisco</div>
            <h1 className="hp-auth-h1">Bem-vindo de volta.</h1>
            <p className="hp-auth-p">Veja como estão seus lotes agora: leituras do sensor, alertas e a janela de colheita.</p>
            <ul className="hp-auth-itens">
              <li><span className="hp-auth-ic" aria-hidden="true">sensors</span>Leitura do lote a cada 15 segundos</li>
              <li><span className="hp-auth-ic" aria-hidden="true">notifications_active</span>Alertas pela faixa da cultura</li>
              <li><span className="hp-auth-ic" aria-hidden="true">event_available</span>Janela de colheita × exportação</li>
            </ul>
          </section>

          <form className="hp-auth-card" onSubmit={handleEntrar} noValidate aria-labelledby="login-titulo">
            <h2 id="login-titulo" className="hp-auth-card-titulo">Entrar</h2>
            <p className="hp-auth-card-sub">Acesse sua conta do HarvestPoint.</p>

            <label className="hp-auth-label" htmlFor="login-email">E-mail</label>
            <div className="hp-auth-campo">
              <span className="hp-auth-ic" aria-hidden="true">mail</span>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErro(''); }}
              />
            </div>

            <label className="hp-auth-label" htmlFor="login-senha">Senha</label>
            <div className="hp-auth-campo">
              <span className="hp-auth-ic" aria-hidden="true">lock</span>
              <input
                id="login-senha"
                type={showSenha ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={senha}
                onChange={(e) => { setSenha(e.target.value); setErro(''); }}
              />
              <button
                type="button"
                className="hp-auth-olho"
                onClick={() => setShowSenha((v) => !v)}
                aria-label={showSenha ? 'Esconder senha' : 'Mostrar senha'}
                aria-pressed={showSenha}
              >
                <span className="hp-auth-ic" aria-hidden="true" style={{ color: 'inherit' }}>
                  {showSenha ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>

            {erro ? (
              <div className="hp-auth-alerta" role="alert">{erro}</div>
            ) : null}

            <button type="submit" className="hp-auth-btn" disabled={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
              {enviando ? null : <span className="hp-auth-ic" aria-hidden="true">arrow_forward</span>}
            </button>

            <Link to="/esqueci-senha" className="hp-auth-esqueci-baixo">Esqueci minha senha</Link>

            <div className="hp-auth-rodape-card">
              Não tem uma conta? <Link to="/criar-conta">Criar conta</Link>
            </div>
          </form>
        </main>

        <footer className="hp-auth-foot">
          <span>© 2026 HarvestPoint · Vale do São Francisco</span>
          <LinksLegais claro />
        </footer>
      </div>
    </div>
  );
}
