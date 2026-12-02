// Produtores do Vale — mesmos dados da base (nome, e-mail, CPF/CNPJ, telefone, fazenda principal) cruzados com
// as propriedades e os lotes já existentes, para mostrar quanto cada produtor tem: fazendas, área, lotes, culturas
// e alertas ativos. Nada é gravado; só leitura.
//   Diretório: lista estilo CRM com filtros animados (GSAP Flip), completude do cadastro e ficha numa gaveta
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import type { AuthUser, Lote, Propriedade } from '@/lib/api';
import Gaveta from '@/components/ui/Gaveta';
import Selecao from '@/components/Selecao';
import { useAvisos } from '@/components/ui/avisosContexto';
import EmailDialogo from './EmailDialogo';
import '../leituras/leituras.css';
import './produtores.css';

gsap.registerPlugin(Flip);

export type Perfil = {
  u: AuthUser;
  tipo: 'PF' | 'PJ' | '—';
  fazendas: Propriedade[];
  lotes: Lote[];
  area: number;
  culturas: string[];
  alertas: number;
  completude: number;
  faltando: string[];
  cor: string;
};

const so = (s?: string) => (s || '').replace(/\D/g, '');
export function docFmt(s?: string) {
  const d = so(s);
  if (d.length === 11) return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (d.length === 14) return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return s || '—';
}
export function telFmt(s?: string) {
  const d = so(s);
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return s || '—';
}
const iniciais = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const CORES = ['#5b8c6e', '#5a7fa6', '#b8894a', '#a35d5d', '#7b6aa6', '#4f8f8f'];
const ha = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;

/** junta produtor + propriedades + lotes */
export function montarPerfis(us: AuthUser[], props: Propriedade[], lotes: Lote[]): Perfil[] {
  return us.map((u, k) => {
    const fazendas = props.filter((p) => p.usuario_id === u.id || (!!p.produtor && p.produtor === u.nome));
    const ids = new Set(fazendas.map((f) => f.id));
    const ls = lotes.filter((l) => (l.propriedade_id != null && ids.has(l.propriedade_id)) || fazendas.some((f) => f.nome === l.propriedade));
    const d = so(u.cpf_cnpj);
    const campos: [string, boolean][] = [['CPF/CNPJ', !!d], ['Telefone', !!so(u.telefone)], ['Fazenda', fazendas.length > 0 || !!u.propriedade], ['E-mail', !!u.email]];
    const faltando = campos.filter(([, ok]) => !ok).map(([n]) => n);
    return {
      u, fazendas, lotes: ls,
      tipo: d.length === 14 ? 'PJ' : d.length === 11 ? 'PF' : '—',
      area: fazendas.reduce((a, f) => a + Number(f.area_total || 0), 0),
      culturas: Array.from(new Set(ls.map((l) => l.cultura).filter((c) => c && c !== 'Não definida'))),
      alertas: ls.reduce((a, l) => a + (l.alertas_ativos_count ?? 0), 0),
      completude: Math.round(((campos.length - faltando.length) / campos.length) * 100),
      faltando,
      cor: CORES[k % CORES.length],
    };
  });
}

export function Avatar({ p, tam = 40 }: { p: Perfil; tam?: number }) {
  return <span className="hp-pr-av" style={{ width: tam, height: tam, background: p.cor, fontSize: tam * 0.38 }} aria-hidden="true">{iniciais(p.u.nome || '?')}</span>;
}
function Tipo({ t }: { t: Perfil['tipo'] }) {
  if (t === '—') return <span className="hp-selo hp-selo--cinza">Sem documento</span>;
  return <span className={`hp-selo hp-selo--${t === 'PJ' ? 'azul' : 'verde'}`}><span className="hp-ic" aria-hidden="true">{t === 'PJ' ? 'apartment' : 'person'}</span>{t === 'PJ' ? 'Empresa' : 'Pessoa física'}</span>;
}
/** anel de completude do cadastro */
function Anel({ v }: { v: number }) {
  const cor = v === 100 ? 'var(--hp-selo-verde)' : v >= 75 ? 'var(--hp-selo-ambar)' : 'var(--hp-selo-verm)';
  return (
    <span className="hp-pr-anel" title={`Cadastro ${v}% completo`}>
      <svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" className="fundo" /><circle cx="18" cy="18" r="15" pathLength={100} data-gsap="anel" style={{ stroke: cor, strokeDasharray: `${v} 100` }} /></svg>
      <em>{v}%</em>
    </span>
  );
}

// ---------- indicadores + filtros (comuns) ----------
export function Indicadores({ ps }: { ps: Perfil[] }) {
  const faz = ps.reduce((a, p) => a + p.fazendas.length, 0);
  const area = ps.reduce((a, p) => a + p.area, 0);
  const lotes = ps.reduce((a, p) => a + p.lotes.length, 0);
  const inc = ps.filter((p) => p.completude < 100).length;
  const itens = [
    { i: 'groups', tom: 'verde', r: 'Produtores', v: String(ps.length), pe: `${ps.filter((p) => p.tipo === 'PJ').length} empresas · ${ps.filter((p) => p.tipo === 'PF').length} pessoas físicas` },
    { i: 'home_work', tom: 'azul', r: 'Fazendas', v: String(faz), pe: `${ha(area)} no total` },
    { i: 'grid_view', tom: 'verde', r: 'Lotes monitorados', v: String(lotes), pe: `${ps.filter((p) => p.alertas > 0).length} produtor(es) com alerta ativo` },
    { i: 'contact_page', tom: inc ? 'ambar' : 'verde', r: 'Cadastros incompletos', v: String(inc), pe: inc ? 'faltam dados de contato ou documento' : 'todos completos' },
  ];
  return (
    <section className="hp-pr-kpis" aria-label="Resumo dos produtores">
      {itens.map((x) => (
        <div key={x.r} className="hp-pr-kpi" data-tom={x.tom}>
          <span className="hp-pr-kpi-cab"><span className="hp-ic" aria-hidden="true">{x.i}</span>{x.r}</span>
          <strong>{x.v}</strong><span className="hp-pr-kpi-pe">{x.pe}</span>
        </div>
      ))}
    </section>
  );
}

export type Filtro = 'todos' | 'PF' | 'PJ' | 'alerta' | 'incompleto';
export const FILTROS: { v: Filtro; r: string; i: string }[] = [
  { v: 'todos', r: 'Todos', i: 'apps' }, { v: 'PF', r: 'Pessoa física', i: 'person' }, { v: 'PJ', r: 'Empresa', i: 'apartment' },
  { v: 'alerta', r: 'Com alerta', i: 'warning' }, { v: 'incompleto', r: 'Cadastro incompleto', i: 'edit_note' },
];
export function aplicaFiltro(ps: Perfil[], f: Filtro, busca: string) {
  const b = busca.trim().toLowerCase(), bd = so(busca);
  return ps.filter((p) => (f === 'todos' || (f === 'PF' && p.tipo === 'PF') || (f === 'PJ' && p.tipo === 'PJ') || (f === 'alerta' && p.alertas > 0) || (f === 'incompleto' && p.completude < 100))
    && (!b || (p.u.nome || '').toLowerCase().includes(b) || (p.u.email || '').toLowerCase().includes(b) || (bd && so(p.u.cpf_cnpj).includes(bd)) || p.fazendas.some((x) => x.nome.toLowerCase().includes(b) || x.municipio.toLowerCase().includes(b))));
}
export function BarraFiltros({ ps, filtro, setFiltro, busca, setBusca }: { ps: Perfil[]; filtro: Filtro; setFiltro: (f: Filtro) => void; busca: string; setBusca: (s: string) => void }) {
  return (
    <div className="hp-pr-filtros">
      <label className="hp-pr-busca"><span className="hp-ic" aria-hidden="true">search</span>
        <input type="search" placeholder="Buscar por nome, e-mail, CPF/CNPJ, fazenda ou município..." value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produtor" />
      </label>
      <div className="hp-pr-chips" role="group" aria-label="Filtrar">
        {FILTROS.map((f) => (
          <button key={f.v} type="button" aria-pressed={filtro === f.v} onClick={() => setFiltro(f.v)}>
            <span className="hp-ic" aria-hidden="true">{f.i}</span>{f.r}<em>{aplicaFiltro(ps, f.v, '').length}</em>
          </button>
        ))}
      </div>
    </div>
  );
}

/** anima a reorganização da lista/grade quando o filtro muda (GSAP Flip) */
function useFlip(chave: string, ref: React.RefObject<HTMLElement | null>, seletor: string) {
  const estado = useRef<Flip.FlipState | null>(null);
  const ant = useRef(chave);
  if (ant.current !== chave && ref.current) { estado.current = Flip.getState(ref.current.querySelectorAll(seletor)); ant.current = chave; }
  useLayoutEffect(() => {
    if (!estado.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { estado.current = null; return; }
    Flip.from(estado.current, { duration: 0.5, ease: 'power2.inOut', absolute: true, stagger: 0.02,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.35 }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: 0.25 }) });
    estado.current = null;
  });
}

function Contatos({ p }: { p: Perfil }) {
  const { avisar } = useAvisos();
  const tel = so(p.u.telefone);
  const [email, setEmail] = useState(false);
  const copiar = () => { navigator.clipboard?.writeText(p.u.email).then(() => avisar({ tipo: 'sucesso', texto: 'E-mail copiado.' })).catch(() => undefined); };
  return (
    <span className="hp-pr-acoes">
      <button type="button" onClick={(e) => { e.stopPropagation(); copiar(); }} title="Copiar e-mail" aria-label={`Copiar e-mail de ${p.u.nome}`}><span className="hp-ic" aria-hidden="true">content_copy</span></button>
      <button type="button" onClick={(e) => { e.stopPropagation(); setEmail(true); }} title="Escrever e-mail" aria-label={`Escrever e-mail para ${p.u.nome}`}><span className="hp-ic" aria-hidden="true">mail</span></button>
      <EmailDialogo p={p} aberto={email} aoFechar={() => setEmail(false)} />
      {tel ? <a href={`https://wa.me/55${tel}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} title="Conversar no WhatsApp" aria-label={`WhatsApp de ${p.u.nome}`}><span className="hp-ic" aria-hidden="true">chat</span></a> : null}
    </span>
  );
}

/** ficha completa do produtor */
export function Ficha({ p, aoFechar }: { p: Perfil | null; aoFechar: () => void }) {
  return (
    <Gaveta aberta={!!p} titulo={p?.u.nome || 'Produtor'} aoFechar={aoFechar} largura={520}>
      {p ? (
        <div className="hp-pr-ficha">
          <div className="hp-pr-ficha-topo"><Avatar p={p} tam={56} /><div><b>{p.u.nome}</b><Tipo t={p.tipo} /></div><Anel v={p.completude} /></div>
          {p.faltando.length ? <p className="hp-pr-falta"><span className="hp-ic" aria-hidden="true">info</span>Falta no cadastro: {p.faltando.join(', ')}</p> : null}
          <dl className="hp-pr-dados">
            <div><dt>E-mail</dt><dd>{p.u.email}</dd></div>
            <div><dt>CPF / CNPJ</dt><dd>{docFmt(p.u.cpf_cnpj)}</dd></div>
            <div><dt>Telefone</dt><dd>{telFmt(p.u.telefone)}</dd></div>
            <div><dt>Fazenda principal</dt><dd>{p.u.propriedade || p.fazendas[0]?.nome || '—'}</dd></div>
          </dl>
          <div className="hp-pr-ficha-num"><span><strong>{p.fazendas.length}</strong>fazendas</span><span><strong>{ha(p.area)}</strong>área</span><span><strong>{p.lotes.length}</strong>lotes</span><span data-alerta={p.alertas > 0 || undefined}><strong>{p.alertas}</strong>alertas</span></div>
          <h3>Fazendas e lotes</h3>
          {p.fazendas.length === 0 ? <p className="hp-pr-vazio">Nenhuma fazenda vinculada a este produtor.</p> : p.fazendas.map((f) => (
            <section key={f.id} className="hp-pr-faz">
              <header><span className="hp-ic" aria-hidden="true">home_work</span><b>{f.nome}</b><small>{f.municipio} · {ha(Number(f.area_total || 0))}</small></header>
              <ul>{p.lotes.filter((l) => l.propriedade_id === f.id || l.propriedade === f.nome).map((l) => (
                <li key={l.id}><span>{l.nome || l.codigo}</span><small>{l.cultura}{l.variedade ? ` · ${l.variedade}` : ''}</small>{(l.alertas_ativos_count ?? 0) > 0 ? <span className="hp-selo hp-selo--verm">{l.alertas_ativos_count} alerta(s)</span> : <span className="hp-selo hp-selo--verde">Normal</span>}</li>
              ))}</ul>
            </section>
          ))}
          <div className="hp-pr-ficha-acoes"><Contatos p={p} /></div>
        </div>
      ) : null}
    </Gaveta>
  );
}

// ---------- diretório ----------
export function Diretorio({ ps, filtro, busca, aoAbrir }: { ps: Perfil[]; filtro: Filtro; busca: string; aoAbrir: (p: Perfil) => void }) {
  const [porPagina, setPorPagina] = useState(10);
  const [pagina, setPagina] = useState(0);
  const lista = useMemo(() => aplicaFiltro(ps, filtro, busca), [ps, filtro, busca]);
  const ref = useRef<HTMLUListElement>(null);
  useFlip(`${filtro}|${busca}`, ref, '[data-flip-id]');
  const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
  const atual = Math.min(pagina, paginas - 1);
  const vis = lista.slice(atual * porPagina, atual * porPagina + porPagina);
  return (
    <div className="hp-li-caixa hp-pr-dir">
      <div className="hp-pr-dir-cab" aria-hidden="true"><span>Produtor</span><span>Fazendas</span><span>Culturas</span><span>Situação</span><span>Cadastro</span><span>Contato</span></div>
      {vis.length === 0 ? <p className="hp-pr-vazio">Nenhum produtor encontrado com esse filtro.</p> : null}
      <ul ref={ref}>
        {vis.map((p) => (
          <li key={p.u.id} data-flip-id={p.u.id}>
            <button type="button" className="hp-pr-linha" onClick={() => aoAbrir(p)} aria-label={`Abrir ficha de ${p.u.nome}`}>
              <span className="hp-pr-quem"><Avatar p={p} /><span><b>{p.u.nome}</b><small>{p.u.email}</small></span></span>
              <span className="hp-pr-faz-col"><b>{p.fazendas.length ? `${p.fazendas.length} · ${ha(p.area)}` : '—'}</b><small>{Array.from(new Set(p.fazendas.map((f) => f.municipio))).join(', ') || p.u.propriedade || 'sem fazenda vinculada'}</small></span>
              <span className="hp-pr-cult">{p.culturas.slice(0, 2).map((c) => <i key={c}>{c}</i>)}{p.culturas.length > 2 ? <i>+{p.culturas.length - 2}</i> : null}{!p.culturas.length ? <small>—</small> : null}</span>
              <span>{p.alertas > 0 ? <span className="hp-selo hp-selo--verm"><span className="hp-ic" aria-hidden="true">warning</span>{p.alertas} alerta(s)</span> : <span className="hp-selo hp-selo--verde"><span className="hp-ic" aria-hidden="true">check_circle</span>Tudo certo</span>}</span>
              <span className="hp-pr-cad"><Anel v={p.completude} /><Tipo t={p.tipo} /></span>
            </button>
            <Contatos p={p} />
          </li>
        ))}
      </ul>
      <div className="hp-li-paginacao">
        <span>{lista.length ? `${atual * porPagina + 1}–${Math.min(lista.length, (atual + 1) * porPagina)} de ${lista.length}` : '0'} produtores</span>
        <span className="hp-li-porpag">Por página
          <Selecao variante="filtro" altura={34} ariaLabel="Produtores por página" value={String(porPagina)} onChange={(v) => { setPorPagina(Number(v)); setPagina(0); }} opcoes={[10, 25, 50].map((n) => ({ value: String(n), label: String(n) }))} />
        </span>
        <span className="hp-li-pag-bts">
          <button type="button" onClick={() => setPagina(atual - 1)} disabled={atual === 0} aria-label="Página anterior"><span className="hp-ic" aria-hidden="true">chevron_left</span></button>
          <b>{atual + 1} / {paginas}</b>
          <button type="button" onClick={() => setPagina(atual + 1)} disabled={atual >= paginas - 1} aria-label="Próxima página"><span className="hp-ic" aria-hidden="true">chevron_right</span></button>
        </span>
      </div>
    </div>
  );
}
