// "Esqueci minha senha" e "Criar nova senha" — mesmo visual do login (auth.css).
// O pedido sempre responde igual (não revela se o e-mail tem conta). O link vale 30 min e só uma vez.
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { pedirRedefinicaoSenha, redefinirSenha, readApiError } from '@/lib/api';
import Logo from '@/components/Logo';
import { LinksLegais } from './6_LegalPage';
import './auth.css';

function Moldura({ titulo, sub, children }: { titulo: string; sub: string; children: ReactNode }) {
  return (
    <div className="hp-auth hp-auth--login hp-page-in">
      <div className="hp-auth-shell">
        <header className="hp-auth-top">
          <Link to="/" className="hp-auth-logo" aria-label="HarvestPoint: voltar para a página inicial"><Logo size={36} textColor="#FFFFFF" /></Link>
          <span className="hp-auth-topo-dir"><LinksLegais claro /><Link to="/login" className="hp-auth-topo-link"><b>Entrar</b></Link></span>
        </header>
        <main className="hp-auth-main hp-auth-main--centro">
          <section className="hp-auth-card" aria-labelledby="senha-titulo">
            <h2 id="senha-titulo" className="hp-auth-card-titulo">{titulo}</h2>
            <p className="hp-auth-card-sub">{sub}</p>
            {children}
          </section>
        </main>
        <footer className="hp-auth-foot"><span>© 2026 HarvestPoint · Vale do São Francisco</span><LinksLegais claro /></footer>
      </div>
    </div>
  );
}

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState<{ msg: string; dev?: string } | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErro('Digite um e-mail válido.'); return; }
    setEnviando(true); setErro('');
    try {
      const r = await pedirRedefinicaoSenha(email.trim());
      setOk({ msg: r.message, dev: r.link_dev });
    } catch (err) { setErro(readApiError(err).message || 'Não foi possível enviar agora. Tente de novo.'); }
    finally { setEnviando(false); }
  };

  return (
    <Moldura titulo="Esqueceu a senha?" sub="Digite o e-mail da sua conta. Enviamos um link para você criar uma senha nova.">
      {ok ? (
        <>
          <div className="hp-auth-ok" role="status"><span className="hp-auth-ic" aria-hidden="true">mark_email_read</span>{ok.msg}</div>
          {ok.dev ? <p className="hp-auth-dev">Modo de desenvolvimento (sem servidor de e-mail): <a href={ok.dev}>abrir o link de redefinição</a></p> : null}
          <div className="hp-auth-rodape-card"><Link to="/login">Voltar para o login</Link></div>
        </>
      ) : (
        <form onSubmit={enviar} noValidate>
          <label className="hp-auth-label" htmlFor="esq-email">E-mail</label>
          <div className="hp-auth-campo"><span className="hp-auth-ic" aria-hidden="true">mail</span>
            <input id="esq-email" type="email" autoComplete="email" placeholder="seu@email.com" value={email} onChange={(e) => { setEmail(e.target.value); setErro(''); }} />
          </div>
          {erro ? <div className="hp-auth-alerta" role="alert">{erro}</div> : null}
          <button type="submit" className="hp-auth-btn" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar link'}{enviando ? null : <span className="hp-auth-ic" aria-hidden="true">send</span>}</button>
          <div className="hp-auth-rodape-card">Lembrou a senha? <Link to="/login">Entrar</Link></div>
        </form>
      )}
    </Moldura>
  );
}

export function RedefinirSenhaPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [senha, setSenha] = useState('');
  const [conf, setConf] = useState('');
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [ok, setOk] = useState('');

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (senha.length < 6) { setErro('A senha precisa ter pelo menos 6 caracteres.'); return; }
    if (senha !== conf) { setErro('As duas senhas não são iguais.'); return; }
    setEnviando(true); setErro('');
    try { const r = await redefinirSenha(token, senha); setOk(r.message); setTimeout(() => navigate('/login', { replace: true }), 2500); }
    catch (err) { setErro(readApiError(err).message || 'Não foi possível trocar a senha.'); }
    finally { setEnviando(false); }
  };

  if (!token) {
    return <Moldura titulo="Link inválido" sub="Este endereço não tem o código de redefinição."><div className="hp-auth-rodape-card"><Link to="/esqueci-senha">Pedir um novo link</Link></div></Moldura>;
  }
  return (
    <Moldura titulo="Crie uma nova senha" sub="Use pelo menos 6 caracteres. Depois, entre com a senha nova.">
      {ok ? <div className="hp-auth-ok" role="status"><span className="hp-auth-ic" aria-hidden="true">check_circle</span>{ok}</div> : (
        <form onSubmit={enviar} noValidate>
          <label className="hp-auth-label" htmlFor="nova-senha">Nova senha</label>
          <div className="hp-auth-campo"><span className="hp-auth-ic" aria-hidden="true">lock</span>
            <input id="nova-senha" type={ver ? 'text' : 'password'} autoComplete="new-password" value={senha} onChange={(e) => { setSenha(e.target.value); setErro(''); }} />
            <button type="button" className="hp-auth-olho" onClick={() => setVer((v) => !v)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'} aria-pressed={ver}><span className="hp-auth-ic" aria-hidden="true" style={{ color: 'inherit' }}>{ver ? 'visibility_off' : 'visibility'}</span></button>
          </div>
          <label className="hp-auth-label" htmlFor="conf-senha">Repita a nova senha</label>
          <div className="hp-auth-campo"><span className="hp-auth-ic" aria-hidden="true">lock</span>
            <input id="conf-senha" type={ver ? 'text' : 'password'} autoComplete="new-password" value={conf} onChange={(e) => { setConf(e.target.value); setErro(''); }} />
          </div>
          {erro ? <div className="hp-auth-alerta" role="alert">{erro} {/expirou|usado/.test(erro) ? <Link to="/esqueci-senha">Pedir novo link</Link> : null}</div> : null}
          <button type="submit" className="hp-auth-btn" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar nova senha'}</button>
        </form>
      )}
    </Moldura>
  );
}
