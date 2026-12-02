// Tela de cadastro na direção A: perfil primeiro e, à esquerda, o passo a passo
// depois do cadastro e o "Tenha em mãos". Estilos em auth.css (iguais ao Login).
// O card não tem altura máxima nem rolagem própria: quem rola é a página.
import { useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { signup, readApiError } from '@/lib/api';
import Logo from '@/components/Logo';
import { LinksLegais } from './6_LegalPage';
import {
  validarConta,
  validarFazenda,
  fazendaParaApi,
  errosDoBackend,
  pegarLocalizacao,
  fazendaVazia,
  type Erros,
  type FazendaForm,
} from '@/lib/validacao';
import './auth.css';

/** Rótulo + caixa + mensagem de erro embaixo (ligada ao input por aria-describedby) */
function Campo(props: { id: string; label: string; erro?: string; icone?: string; children: ReactNode }) {
  return (
    <div>
      <label className="hp-auth-label" htmlFor={props.id}>{props.label}</label>
      <div className={`hp-auth-campo${props.erro ? ' erro' : ''}`}>
        {props.icone ? <span className="hp-auth-ic" aria-hidden="true">{props.icone}</span> : null}
        {props.children}
        {props.erro ? <span className="hp-auth-ic" aria-hidden="true">error</span> : null}
      </div>
      {props.erro ? <div id={`${props.id}-erro`} className="hp-auth-erro-campo">{props.erro}</div> : null}
    </div>
  );
}

// Lado esquerdo: o que acontece depois do cadastro e o que ter em mãos
const PASSOS: ReadonlyArray<readonly [string, string]> = [
  ['Crie a conta e a fazenda', 'Agora, neste formulário. A fazenda pode ficar para depois.'],
  ['Cadastre os lotes', 'Nome, área e a cultura de cada um (manga ou uva).'],
  ['Ligue o kit ESP32 no lote', 'Ele mede temperatura e umidade do ar a cada 15 segundos.'],
  ['Acompanhe os alertas', 'Fora da faixa da cultura, o painel avisa e mostra a janela de colheita.'],
];
const TENHA_EM_MAOS: ReadonlyArray<readonly [string, string]> = [
  ['mail', 'Um e-mail e uma senha de pelo menos 6 caracteres'],
  ['location_on', 'Município, área (ha) e a localização da fazenda (o GPS do celular preenche)'],
  ['key', 'Técnico de campo: o código de convite da coordenação'],
];

/** Props de acessibilidade do input conforme o erro do campo */
function a11y(id: string, erro?: string) {
  return { id, 'aria-invalid': erro ? true : undefined, 'aria-describedby': erro ? `${id}-erro` : undefined };
}

export default function SignupPage() {
  const navigate = useNavigate();
  const { user, ready, login } = useAuth();
  const [role, setRole] = useState<'proprietario' | 'tecnico'>('proprietario');
  const [cad, setCad] = useState({ nome: '', email: '', senha: '' });
  // Código combinado com a coordenação; só o técnico precisa
  const [convite, setConvite] = useState('');
  // Proprietário escolhe cadastrar a fazenda agora ou deixar para depois
  const [fazendaAgora, setFazendaAgora] = useState(true);
  const [fazenda, setFazenda] = useState<FazendaForm>(fazendaVazia);

  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState('');
  const [errosLista, setErrosLista] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [localizando, setLocalizando] = useState(false);

  const escolherPerfil = (r: 'proprietario' | 'tecnico') => {
    setRole(r);
    setErros({});
    setErroGeral('');
  };

  // Altera um campo da conta e apaga o erro daquele campo na hora
  const onCad = (campo: 'nome' | 'email' | 'senha') => (e: ChangeEvent<HTMLInputElement>) => {
    setCad((c) => ({ ...c, [campo]: e.target.value }));
    setErros((er) => ({ ...er, [campo]: '' }));
    setErroGeral('');
  };

  // Mesma ideia para os campos da fazenda
  const onFazenda = (campo: keyof FazendaForm, chaveErro: string) => (e: ChangeEvent<HTMLInputElement>) => {
    setFazenda((f) => ({ ...f, [campo]: e.target.value }));
    setErros((er) => ({ ...er, [chaveErro]: '' }));
    setErroGeral('');
  };

  const usarMinhaLocalizacao = async () => {
    setLocalizando(true);
    try {
      const pos = await pegarLocalizacao();
      setFazenda((f) => ({ ...f, ...pos }));
      setErros((er) => ({ ...er, fazenda_latitude: '', fazenda_longitude: '' }));
    } catch (err) {
      setErroGeral((err as Error).message);
    } finally {
      setLocalizando(false);
    }
  };

  const vaiCadastrarFazenda = role === 'proprietario' && fazendaAgora;

  const criarConta = async (e: FormEvent) => {
    e.preventDefault();
    if (enviando) return;
    setErroGeral('');
    setErrosLista([]);

    // 1) Validação no próprio navegador antes de chamar a API
    const novosErros: Erros = {
      ...validarConta(cad),
      ...(role === 'tecnico' && convite.trim() === '' ? { convite: 'Informe o código de convite' } : {}),
      ...(vaiCadastrarFazenda ? validarFazenda(fazenda) : {}),
    };
    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) {
      setErroGeral('Confira os campos destacados em vermelho:');
      setErrosLista(Object.values(novosErros));
      return;
    }

    // 2) Envio para a API do HarvestPoint
    setEnviando(true);
    try {
      const novo = await signup({
        nome: cad.nome.trim(),
        email: cad.email.trim(),
        senha: cad.senha,
        role,
        convite: role === 'tecnico' ? convite.trim() : undefined,
        fazenda: vaiCadastrarFazenda ? fazendaParaApi(fazenda) : undefined,
      });
      login(novo);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      // 3) Se o backend recusar, marca o campo exato com erro
      const apiErr = readApiError(err);
      const doBackend = errosDoBackend(apiErr.fields);
      setErros(doBackend);
      setErroGeral(apiErr.message || 'Não foi possível criar a conta');
      setErrosLista(Object.keys(doBackend).length > 0 ? Object.values(doBackend) : (apiErr.details ?? []));
      setEnviando(false);
    }
  };

  if (ready && user && !enviando) return <Navigate to="/dashboard" replace />;

  return (
    <div className="hp-auth hp-auth--signup hp-page-in">
      <div className="hp-auth-shell">
        <header className="hp-auth-top">
          <Link to="/" className="hp-auth-logo" aria-label="HarvestPoint: voltar para a página inicial">
            <Logo size={36} textColor="#FFFFFF" />
          </Link>
          <span className="hp-auth-topo-dir">
            <LinksLegais claro />
            <Link to="/login" className="hp-auth-topo-link">
              <span className="hp-auth-topo-pre">Já tem conta?</span> <b>Entrar</b>
            </Link>
          </span>
        </header>

        <main className="hp-auth-main hp-auth-main--topo">
          <section className="hp-auth-esq" aria-label="Como funciona depois do cadastro">
            <div className="hp-auth-sobrelinha">Comece pela próxima safra</div>
            <h1 className="hp-auth-h1">Crie sua conta.</h1>
            <p className="hp-auth-p">Em poucos minutos você cadastra a fazenda e começa a acompanhar cada lote.</p>

            <ol className="hp-auth-passos">
              {PASSOS.map(([titulo, texto], i) => (
                <li key={titulo} className={`hp-auth-passo${i === 0 ? ' agora' : ''}`}>
                  <span className="hp-auth-passo-n" aria-hidden="true">{i + 1}</span>
                  <div>
                    <b>{titulo}</b>
                    <span>{texto}</span>
                  </div>
                </li>
              ))}
            </ol>

            <div className="hp-auth-caixa">
              <div className="hp-auth-caixa-t">Tenha em mãos</div>
              <ul>
                {TENHA_EM_MAOS.map(([icone, texto]) => (
                  <li key={icone}><span className="hp-auth-ic" aria-hidden="true">{icone}</span>{texto}</li>
                ))}
              </ul>
            </div>
          </section>

          <form className="hp-auth-card" onSubmit={criarConta} noValidate aria-labelledby="cad-titulo">
            <h2 id="cad-titulo" className="hp-auth-card-titulo">Criar conta</h2>
            <p className="hp-auth-card-sub" id="cad-perfil">Primeiro, como você vai usar o HarvestPoint?</p>

            <div className="hp-auth-perfis" role="radiogroup" aria-labelledby="cad-perfil">
              {([
                ['proprietario', 'potted_plant', 'Proprietário', 'Gestor da fazenda'],
                ['tecnico', 'engineering', 'Técnico de campo', 'Com código de convite'],
              ] as const).map(([valor, icone, nome, desc]) => (
                <button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={role === valor}
                  className="hp-auth-perfil"
                  onClick={() => escolherPerfil(valor)}
                >
                  <span className="hp-auth-ic" aria-hidden="true">{icone}</span>
                  <span className="hp-auth-perfil-nome">{nome}</span>
                  <span className="hp-auth-perfil-desc">{desc}</span>
                </button>
              ))}
            </div>

            <Campo id="cad-nome" label="Nome completo" erro={erros.nome}>
              <input {...a11y('cad-nome', erros.nome)} type="text" autoComplete="name" placeholder="Seu nome" value={cad.nome} onChange={onCad('nome')} />
            </Campo>
            <div className="hp-auth-grade hp-auth-grade--conta">
              <Campo id="cad-email" label="E-mail" erro={erros.email} icone="mail">
                <input {...a11y('cad-email', erros.email)} type="email" autoComplete="email" placeholder="seu@email.com" value={cad.email} onChange={onCad('email')} />
              </Campo>
              <Campo id="cad-senha" label="Senha" erro={erros.senha} icone="lock">
                <input {...a11y('cad-senha', erros.senha)} type="password" autoComplete="new-password" placeholder="Mín. 6 caracteres" value={cad.senha} onChange={onCad('senha')} />
              </Campo>
            </div>

            {role === 'tecnico' ? (
              <div className="hp-auth-bloco">
                <Campo id="cad-convite" label="Código de convite" erro={erros.convite} icone="key">
                  <input
                    {...a11y('cad-convite', erros.convite)}
                    type="text"
                    autoComplete="off"
                    placeholder="Código recebido da coordenação"
                    value={convite}
                    onChange={(e) => {
                      setConvite(e.target.value);
                      setErros((er) => ({ ...er, convite: '' }));
                      setErroGeral('');
                    }}
                  />
                </Campo>
                <div className="hp-auth-dica">O técnico vê todas as propriedades, por isso o cadastro precisa do convite.</div>
              </div>
            ) : (
              <div className="hp-auth-bloco">
                <div className="hp-auth-bloco-topo">
                  <div className="hp-auth-secao" id="cad-fazenda">Sua fazenda</div>
                  <div className="hp-auth-alterna" role="group" aria-labelledby="cad-fazenda">
                    <button type="button" aria-pressed={fazendaAgora} onClick={() => setFazendaAgora(true)}>Cadastrar agora</button>
                    <button type="button" aria-pressed={!fazendaAgora} onClick={() => setFazendaAgora(false)}>Depois</button>
                  </div>
                </div>

                {fazendaAgora ? (
                  <>
                    <Campo id="faz-nome" label="Nome da fazenda" erro={erros.fazenda_nome} icone="cottage">
                      <input {...a11y('faz-nome', erros.fazenda_nome)} type="text" placeholder="Ex.: Fazenda Boa Vista" value={fazenda.nome} onChange={onFazenda('nome', 'fazenda_nome')} />
                    </Campo>
                    <div className="hp-auth-grade">
                      <Campo id="faz-municipio" label="Município" erro={erros.fazenda_municipio} icone="location_on">
                        <input {...a11y('faz-municipio', erros.fazenda_municipio)} type="text" placeholder="Petrolina - PE" value={fazenda.municipio} onChange={onFazenda('municipio', 'fazenda_municipio')} />
                      </Campo>
                      <Campo id="faz-area" label="Área (ha)" erro={erros.fazenda_area_total}>
                        <input {...a11y('faz-area', erros.fazenda_area_total)} type="text" inputMode="decimal" placeholder="120" value={fazenda.area} onChange={onFazenda('area', 'fazenda_area_total')} />
                      </Campo>
                    </div>
                    <div className="hp-auth-grade">
                      <Campo id="faz-lat" label="Latitude" erro={erros.fazenda_latitude}>
                        <input {...a11y('faz-lat', erros.fazenda_latitude)} type="text" inputMode="decimal" placeholder="-9.3891" value={fazenda.latitude} onChange={onFazenda('latitude', 'fazenda_latitude')} />
                      </Campo>
                      <Campo id="faz-lon" label="Longitude" erro={erros.fazenda_longitude}>
                        <input {...a11y('faz-lon', erros.fazenda_longitude)} type="text" inputMode="decimal" placeholder="-40.5027" value={fazenda.longitude} onChange={onFazenda('longitude', 'fazenda_longitude')} />
                      </Campo>
                    </div>
                    <button type="button" className="hp-auth-link-btn" onClick={usarMinhaLocalizacao} disabled={localizando} style={{ marginTop: '12px' }}>
                      <span className="hp-auth-ic" aria-hidden="true" style={{ fontSize: '18px', color: 'inherit' }}>my_location</span>
                      {localizando ? 'Buscando a localização…' : 'Usar minha localização (GPS)'}
                    </button>
                  </>
                ) : (
                  <div className="hp-auth-dica">
                    Sem problema: você pode adicionar a fazenda depois em <b>Perfil › Minhas fazendas</b>, com nome, município, área e coordenadas.
                  </div>
                )}
              </div>
            )}

            {erroGeral ? (
              <div className="hp-auth-alerta" role="alert">
                <div style={{ fontWeight: 700 }}>{erroGeral}</div>
                {errosLista.length > 0 ? (
                  <ul>
                    {errosLista.map((msg, idx) => <li key={idx}>{msg}</li>)}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <button type="submit" className="hp-auth-btn" disabled={enviando}>
              {enviando ? 'Criando conta…' : 'Criar conta'}
            </button>
            <p className="hp-auth-termos">Ao criar a conta, você concorda com os <Link to="/termos">Termos de Uso</Link> e a <Link to="/privacidade">Política de Privacidade</Link>.</p>

            <div className="hp-auth-rodape-card">
              Já tem uma conta? <Link to="/login">Entrar</Link>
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
