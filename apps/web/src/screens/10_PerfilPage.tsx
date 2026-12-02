// Tela de Perfil: dados da conta (editáveis), fazendas do usuário e preferências.
// O proprietário que deixou a fazenda "para depois" no cadastro adiciona ela aqui.
import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProperty } from '@/contexts/PropertyContext';
import { useTheme } from '@/contexts/ThemeContext';
import { updateUsuario, createPropriedade, fetchMe, readApiError, iniciais, listLotes, listAlertas, pedirRedefinicaoSenha, type Alerta } from '@/lib/api';
import MapaFazenda from '@/components/MapaFazenda';
import { dentroDoBrasil } from '@/components/mapaCamadas';
import Animado from '@/components/ui/Animado';
import Botao from '@/components/ui/Botao';
import Gaveta from '@/components/ui/Gaveta';
import LimiteErro from '@/components/ui/LimiteErro';
import MapaEscolher from '@/components/MapaEscolher';
import { Atividade, Checklist, ListaFazendas, itensCompletude, mascaraTel } from './perfil/PerfilCorpo';
import './propriedades/propriedades.css';
import {
  validarFazenda,
  fazendaParaApi,
  errosDoBackend,
  pegarLocalizacao,
  fazendaVazia,
  type Erros,
  type FazendaForm,
} from '@/lib/validacao';

const docMascarado = (v: string) => { const d = v.replace(/\D/g, ''); return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : d.length === 14 ? `${d.slice(0, 2)}.${d.slice(2, 5)}.***/****-${d.slice(12)}` : v; };

export default function PerfilPage() {
  const [aba, setAba] = useState<'visao' | 'dados' | 'fazendas' | 'seguranca'>('visao');
  const [senhaMsg, setSenhaMsg] = useState('');
  const [senhaLink, setSenhaLink] = useState('');
  const navigate = useNavigate();
  const { user, isTecnico, logout, login } = useAuth();
  const { propriedades, reload, setSelectedId } = useProperty();
  const { theme, toggleTheme } = useTheme();

  // ---------- Dados pessoais ----------
  const original = { nome: user?.nome ?? '', telefone: user?.telefone ?? '', email: user?.email ?? '' };
  const [dados, setDados] = useState(original);
  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState('');

  // Quando o usuário termina de carregar (ou muda), preenche o formulário
  useEffect(() => {
    setDados({ nome: user?.nome ?? '', telefone: user?.telefone ?? '', email: user?.email ?? '' });
  }, [user?.id, user?.nome, user?.telefone, user?.email]);

  const mudou = dados.nome !== original.nome || dados.telefone !== original.telefone || dados.email !== original.email;

  const onDado = (campo: 'nome' | 'telefone' | 'email') => (e: ChangeEvent<HTMLInputElement>) => {
    setDados((d) => ({ ...d, [campo]: e.target.value }));
    setErros((er) => ({ ...er, [campo]: '' }));
    setMensagem('');
  };

  const salvarDados = async () => {
    const novos: Erros = {};
    if (dados.nome.trim().length < 3) novos.nome = 'Informe seu nome completo';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) novos.email = 'E-mail inválido';
    if (dados.telefone.replace(/\D/g, '').length < 10) novos.telefone = 'Telefone com DDD, ex.: (87) 99123-4567';
    setErros(novos);
    if (Object.keys(novos).length > 0) return;

    setSalvando(true);
    try {
      const atualizado = await updateUsuario('me', {
        nome: dados.nome.trim(),
        telefone: dados.telefone.trim(),
        email: dados.email.trim(),
      });
      login(atualizado); // atualiza o usuário no contexto (menu lateral, cabeçalho...)
      setMensagem('Dados salvos.');
    } catch (err) {
      const apiErr = readApiError(err);
      setErros(errosDoBackend(apiErr.fields));
      setMensagem(apiErr.message || 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  // ---------- Fazendas ----------
  const [formAberto, setFormAberto] = useState(false);
  const [fazenda, setFazenda] = useState<FazendaForm>(fazendaVazia);
  const [errosFazenda, setErrosFazenda] = useState<Erros>({});
  const [salvandoFazenda, setSalvandoFazenda] = useState(false);
  const [msgFazenda, setMsgFazenda] = useState('');

  const onFazenda = (campo: keyof FazendaForm, chaveErro: string) => (e: ChangeEvent<HTMLInputElement>) => {
    setFazenda((f) => ({ ...f, [campo]: e.target.value }));
    setErrosFazenda((er) => ({ ...er, [chaveErro]: '' }));
  };

  const usarLocalizacao = async () => {
    try {
      const pos = await pegarLocalizacao();
      setFazenda((f) => ({ ...f, ...pos }));
    } catch (err) {
      setMsgFazenda((err as Error).message);
    }
  };

  const salvarFazenda = async () => {
    const novos = validarFazenda(fazenda);
    setErrosFazenda(novos);
    if (Object.keys(novos).length > 0) return;

    setSalvandoFazenda(true);
    try {
      const criada = await createPropriedade(fazendaParaApi(fazenda));
      await reload(); // recarrega a lista do seletor de propriedades
      setSelectedId(criada.id); // já deixa a nova selecionada
      login(await fetchMe()); // atualiza o nome da fazenda que aparece no menu
      setFazenda(fazendaVazia);
      setFormAberto(false);
      setMsgFazenda(`Fazenda "${criada.nome}" cadastrada.`);
    } catch (err) {
      const apiErr = readApiError(err);
      // o backend devolve "nome", "municipio"...; no formulário as chaves começam com "fazenda_"
      const doBack = errosDoBackend(apiErr.fields);
      const comPrefixo: Erros = {};
      Object.entries(doBack).forEach(([k, v]) => {
        comPrefixo[`fazenda_${k}`] = v;
      });
      setErrosFazenda(comPrefixo);
      setMsgFazenda(apiErr.message || 'Não foi possível cadastrar a fazenda.');
    } finally {
      setSalvandoFazenda(false);
    }
  };

  const sair = async () => {
    await logout();
    navigate('/login');
  };


  // ---------- dados extras (números e atividade) ----------
  const [nLotes, setNLotes] = useState(0);
  const [meusAlertas, setMeusAlertas] = useState<Alerta[]>([]);
  useEffect(() => {
    listLotes().then((l) => setNLotes(Array.isArray(l) ? l.length : 0)).catch(() => undefined);
    listAlertas({ resolvido: true }).then((a) => {
      const meus = (Array.isArray(a?.data) ? a.data : []).filter((x) => x.resolvido_por && user?.nome && x.resolvido_por === user.nome);
      setMeusAlertas(meus.sort((p, q) => (q.resolvido_em || '').localeCompare(p.resolvido_em || '')));
    }).catch(() => undefined);
  }, [user?.nome]);

  // avisa ao sair da página com alterações não salvas
  useEffect(() => {
    if (!mudou) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [mudou]);

  const itens = itensCompletude(dados, propriedades, () => setFormAberto(true));
  const papel = isTecnico ? 'Técnico de campo' : 'Proprietário';

  const formDados = (
    <section className="hp-pf-card" aria-label="Dados pessoais">
            <div className="hp-pf-campos">
        <label data-erro={!!erros.nome || undefined}><span>Nome completo</span><input value={dados.nome} onChange={onDado('nome')} autoComplete="name" />{erros.nome ? <small>{erros.nome}</small> : null}</label>
        <label data-erro={!!erros.telefone || undefined}><span>Telefone (WhatsApp)</span><input value={dados.telefone} inputMode="tel" autoComplete="tel" placeholder="(87) 99123-4567"
          onChange={(e) => { setDados((d) => ({ ...d, telefone: mascaraTel(e.target.value) })); setErros((er) => ({ ...er, telefone: '' })); setMensagem(''); }} />{erros.telefone ? <small>{erros.telefone}</small> : null}</label>
        <label data-erro={!!erros.email || undefined} className="largo"><span>E-mail</span><input type="email" value={dados.email} onChange={onDado('email')} autoComplete="email" />
          {erros.email ? <small>{erros.email}</small> : dados.email !== original.email ? <small className="hp-pf-aviso">Atenção: o e-mail é o seu login. Depois de salvar, entre com o novo e-mail.</small> : null}</label>
      </div>
      <footer className="hp-pf-card-pe">
        <span>{mensagem ? <b className={Object.keys(erros).some((k) => erros[k]) ? 'erro' : 'ok'}>{mensagem}</b> : mudou ? <b className="pendente">Alterações não salvas</b> : 'Tudo salvo'}</span>
        <Botao variante="fantasma" disabled={!mudou || salvando} onClick={() => { setDados(original); setErros({}); setMensagem(''); }}>Desfazer</Botao>
        <Botao variante="primario" icone="check" disabled={!mudou} carregando={salvando} onClick={() => void salvarDados()}>Salvar alterações</Botao>
      </footer>
    </section>
  );

  const fazendas = (
    <section className="hp-pf-card" aria-label="Fazendas">
      <header className="hp-pf-card-cab"><small>{propriedades.length} {propriedades.length === 1 ? 'cadastrada' : 'cadastradas'}</small>
        <span className="hp-pf-acoes">
          {isTecnico ? <Botao variante="secundario" icone="settings" onClick={() => navigate('/cadastros/propriedades')}>Gerenciar</Botao> : null}
          <Botao variante="primario" icone="add" onClick={() => setFormAberto(true)}>Adicionar fazenda</Botao>
        </span>
      </header>
      {msgFazenda ? <p className="hp-pf-msg">{msgFazenda}</p> : null}
      <ListaFazendas props={propriedades} isTecnico={!!isTecnico} />
    </section>
  );

  const sessao = (
    <section className="hp-pf-card hp-pf-perigo" aria-label="Sessão">
            <div className="hp-pf-sessao"><span><b>Sair desta conta</b><small>Encerra o acesso neste navegador.</small></span><Botao variante="perigo" icone="logout" onClick={() => void sair()}>Sair</Botao></div>
    </section>
  );

  const formFazenda = (
    <Gaveta aberta={formAberto} titulo="Adicionar fazenda" aoFechar={() => setFormAberto(false)} largura={520}
      rodape={<><Botao variante="fantasma" onClick={() => setFormAberto(false)}>Cancelar</Botao><Botao variante="primario" icone="check" carregando={salvandoFazenda} onClick={() => void salvarFazenda()}>Salvar fazenda</Botao></>}>
      <div className="hp-pf-campos">
        <label data-erro={!!errosFazenda.fazenda_nome || undefined} className="largo"><span>Nome da fazenda</span><input value={fazenda.nome} onChange={onFazenda('nome', 'fazenda_nome')} placeholder="Ex.: Fazenda Boa Vista" />{errosFazenda.fazenda_nome ? <small>{errosFazenda.fazenda_nome}</small> : null}</label>
        <label data-erro={!!errosFazenda.fazenda_municipio || undefined}><span>Município</span><input value={fazenda.municipio} onChange={onFazenda('municipio', 'fazenda_municipio')} placeholder="Petrolina - PE" />{errosFazenda.fazenda_municipio ? <small>{errosFazenda.fazenda_municipio}</small> : null}</label>
        <label data-erro={!!errosFazenda.fazenda_area_total || undefined}><span>Área (ha)</span><input value={fazenda.area} onChange={onFazenda('area', 'fazenda_area_total')} inputMode="decimal" placeholder="120" />{errosFazenda.fazenda_area_total ? <small>{errosFazenda.fazenda_area_total}</small> : null}</label>
        <label data-erro={!!errosFazenda.fazenda_latitude || undefined}><span>Latitude</span><input value={fazenda.latitude} onChange={onFazenda('latitude', 'fazenda_latitude')} inputMode="decimal" placeholder="-9.3891" />{errosFazenda.fazenda_latitude ? <small>{errosFazenda.fazenda_latitude}</small> : null}</label>
        <label data-erro={!!errosFazenda.fazenda_longitude || undefined}><span>Longitude</span><input value={fazenda.longitude} onChange={onFazenda('longitude', 'fazenda_longitude')} inputMode="decimal" placeholder="-40.5027" />{errosFazenda.fazenda_longitude ? <small>{errosFazenda.fazenda_longitude}</small> : null}</label>
        <div className="largo"><Botao tamanho="p" variante="secundario" icone="my_location" onClick={() => void usarLocalizacao()}>Usar minha localização</Botao></div>
        <div className="largo">
          <LimiteErro titulo="Não foi possível carregar o mapa." altura={300}>
            <MapaEscolher lat={Number(fazenda.latitude)} lon={Number(fazenda.longitude)} municipio={fazenda.municipio}
              aoMunicipio={(m) => setFazenda((f) => ({ ...f, municipio: m }))}
              aoEscolher={(la, lo) => setFazenda((f) => ({ ...f, latitude: la.toFixed(6), longitude: lo.toFixed(6) }))} />
          </LimiteErro>
        </div>
        {msgFazenda ? <p className="hp-pf-msg largo">{msgFazenda}</p> : null}
      </div>
    </Gaveta>
  );

  const area = propriedades.reduce((t, x) => t + Number(x.area_total || 0), 0);
  const pct = Math.round(((itens.length - itens.filter((i) => !i.ok).length) / itens.length) * 100);
  const pontos = propriedades.filter((x) => dentroDoBrasil(Number(x.latitude), Number(x.longitude)))
    .map((x) => ({ id: x.id, nome: x.nome, lat: Number(x.latitude), lon: Number(x.longitude), areaHa: Number(x.area_total || 0), legenda: `${x.municipio} · ${Number(x.area_total || 0).toLocaleString('pt-BR')} ha` }));

  const pedirTrocaSenha = async () => {
    if (!user?.email) return;
    setSenhaMsg('Enviando...');
    try { const r = await pedirRedefinicaoSenha(user.email); setSenhaMsg(r.link_dev ? `${r.message} (desenvolvimento: link abaixo)` : r.message); setSenhaLink(r.link_dev || ''); }
    catch (err) { setSenhaMsg(readApiError(err).message || 'Não foi possível enviar agora.'); }
  };

  return (
    <Animado chave={aba}>
      <div className="hp-pg">
        <div className="hp-pg-titulo">
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Minha conta</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>{isTecnico ? 'Seus dados e as propriedades que você acompanha' : 'Seus dados, suas fazendas e a segurança da conta'}</div>
        </div>

        <aside className="hp-pg-id" aria-label="Identificação">
          <div className="hp-pg-id-topo">
            <span className="hp-pf-av hp-pg-av">{iniciais(user?.nome || '')}</span>
            <h2>{user?.nome}</h2>
            <span className="hp-pg-papel"><span className="hp-ic" aria-hidden="true">{isTecnico ? 'engineering' : 'agriculture'}</span>{papel}</span>
          </div>
          <dl className="hp-pg-id-dados">
            <div><dt><span className="hp-ic" aria-hidden="true">mail</span>E-mail</dt><dd>{user?.email || '—'}</dd></div>
            <div><dt><span className="hp-ic" aria-hidden="true">call</span>Telefone</dt><dd>{user?.telefone || '—'}</dd></div>
            <div><dt><span className="hp-ic" aria-hidden="true">badge</span>{(user?.cpf_cnpj || '').replace(/\D/g, '').length > 11 ? 'CNPJ' : 'CPF'}</dt><dd>{user?.cpf_cnpj ? docMascarado(user.cpf_cnpj) : '—'}</dd></div>
            <div><dt><span className="hp-ic" aria-hidden="true">home_work</span>{isTecnico ? 'Acompanha' : 'Fazendas'}</dt><dd>{propriedades.length} · {area.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha</dd></div>
          </dl>
          <div className="hp-pg-comp">
            <div className="hp-pg-comp-cab"><span>Perfil {pct}% completo</span>{pct < 100 ? <button type="button" onClick={() => setAba('dados')}>Completar</button> : <span className="hp-ic" aria-hidden="true">verified</span>}</div>
            <i><b data-gsap="faixa" style={{ width: `${pct}%` }} /></i>
            {pct < 100 ? <small>Falta: {itens.filter((x) => !x.ok).map((x) => x.texto.toLowerCase()).join(', ')}</small> : null}
          </div>
          <div className="hp-pg-id-pe">
            <button type="button" className="hp-pg-tema" onClick={toggleTheme}><span className="hp-ic" aria-hidden="true">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>{theme === 'dark' ? 'Tema claro' : 'Tema escuro'}</button>
            <button type="button" className="hp-pg-sair" onClick={() => void sair()}><span className="hp-ic" aria-hidden="true">logout</span>Sair</button>
          </div>
        </aside>

        <nav className="hp-pg-abas" role="tablist" aria-label="Seções da conta">
          {([['visao', 'Visão geral', 'space_dashboard'], ['dados', 'Dados pessoais', 'person'], ['fazendas', isTecnico ? 'Propriedades' : 'Fazendas', 'home_work'], ['seguranca', 'Segurança e privacidade', 'shield_lock']] as const).map(([k, r, i]) => (
            <button key={k} type="button" role="tab" aria-selected={aba === k} onClick={() => setAba(k)}><span className="hp-ic" aria-hidden="true">{i}</span>{r}</button>
          ))}
        </nav>

        <div className="hp-pg-corpo">

          {aba === 'visao' ? (<>
            <section className="hp-pf-card hp-pg-mapa" aria-label="Mapa das fazendas">
              <header className="hp-pf-card-cab"><h2>{isTecnico ? 'Propriedades no mapa' : 'Suas fazendas no mapa'}</h2><button type="button" className="hp-pg-link" onClick={() => setAba('fazendas')}>Ver lista</button></header>
              {pontos.length ? <LimiteErro titulo="Não foi possível carregar o mapa." altura={280}><MapaFazenda pontos={pontos} altura={280} aoClicar={(id) => navigate(`/cadastros/propriedades/${id}`)} /></LimiteErro>
                : <p className="hp-pf-vazio">Nenhuma fazenda com localização. <button type="button" className="hp-pg-link" onClick={() => setFormAberto(true)}>Adicionar fazenda</button></p>}
            </section>
            <dl className="hp-pf-stats hp-pg-stats">
              <div><dt>Fazendas</dt><dd>{propriedades.length}</dd></div>
              <div><dt>Área total</dt><dd>{area.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} <small>ha</small></dd></div>
              <div><dt>Lotes monitorados</dt><dd>{nLotes}</dd></div>
              <div><dt>Alertas que você resolveu</dt><dd>{meusAlertas.length}</dd></div>
            </dl>
            <section className="hp-pf-card" aria-label="Atividade recente"><header className="hp-pf-card-cab"><h2>Atividade recente</h2><small>alertas resolvidos por você</small></header><Atividade alertas={meusAlertas} /></section>
          </>) : null}

          {aba === 'dados' ? (<>
            {itens.some((x) => !x.ok) ? <section className="hp-pf-card"><header className="hp-pf-card-cab"><h2>Complete seu perfil</h2><small>dados completos melhoram os alertas e o contato da equipe</small></header><Checklist itens={itens} /></section> : null}
            {formDados}
          </>) : null}

          {aba === 'fazendas' ? fazendas : null}

          {aba === 'seguranca' ? (<>
            <section className="hp-pf-card" aria-label="Senha">
              <header className="hp-pf-card-cab"><h2>Senha</h2><small>enviamos um link para o seu e-mail; ele vale 30 minutos</small></header>
              <div className="hp-pf-sessao"><span><b>Alterar senha</b><small>{senhaMsg || `O link vai para ${user?.email ?? 'o seu e-mail'}.`}</small>{senhaLink ? <a className="hp-pg-link" href={senhaLink}>Abrir link de redefinição</a> : null}</span><Botao variante="secundario" icone="key" onClick={() => void pedirTrocaSenha()}>Enviar link</Botao></div>
            </section>
            <section className="hp-pf-card" aria-label="Privacidade">
              <header className="hp-pf-card-cab"><h2>Privacidade e termos</h2><small>Lei Geral de Proteção de Dados (LGPD)</small></header>
              <ul className="hp-pg-docs">
                <li><span className="hp-ic" aria-hidden="true">description</span><span><b>Termos de Uso</b><small>Regras de uso do HarvestPoint e limites das recomendações.</small></span><Link to="/termos">Ler</Link></li>
                <li><span className="hp-ic" aria-hidden="true">policy</span><span><b>Política de Privacidade</b><small>Quais dados guardamos, para quê, e seus direitos (art. 18).</small></span><Link to="/privacidade">Ler</Link></li>
                <li><span className="hp-ic" aria-hidden="true">mail</span><span><b>Pedir acesso, correção ou exclusão dos dados</b><small>Escreva para a equipe responsável pelo projeto.</small></span><Link to="/privacidade#direitos">Como pedir</Link></li>
              </ul>
            </section>
            {sessao}
          </>) : null}
        </div>
      </div>
      {formFazenda}
    </Animado>
  );
}
