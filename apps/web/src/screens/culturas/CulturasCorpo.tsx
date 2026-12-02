// Culturas — mesmos dados e ações da base (nome, ciclo, faixas de temperatura e umidade; criar/editar/excluir),
// cruzados com os lotes (área, dia do ciclo, última leitura) e com um guia de fenologia por espécie.
//   Herbário: catálogo de cartões com anel do ciclo; clicar abre a ficha completa ao lado
import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Cultura } from '@/lib/api';
import { BarraFaixa } from './FormCultura';
import { separarNome, type FichaCultura } from './dados';
import { guiaDe, MESES, type Guia } from './fenologia';
import './culturas.css';

const ha = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;
const n1 = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const dataBr = (d: Date) => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
const ICONE: Record<string, string> = { manga: 'nutrition', uva: 'grain' };
const icone = (nome: string) => ICONE[separarNome(nome).especie.toLowerCase()] ?? 'eco';

type Acoes = { aoEditar: (c: Cultura) => void; aoExcluir: (c: Cultura) => void };

/** fases ajustadas ao ciclo cadastrado (a duração de cada fase é proporcional à do guia) */
export function fasesDoCiclo(g: Guia, ciclo: number) {
  const total = g.fases.reduce((a, f) => a + f.dias, 0) || 1;
  let ini = 0;
  return g.fases.map((f) => { const d = (f.dias / total) * ciclo; const r = { ...f, ini, fim: ini + d }; ini += d; return r; });
}
const faseNoDia = (fases: ReturnType<typeof fasesDoCiclo>, dia: number) => fases.find((f) => dia >= f.ini && dia < f.fim) ?? fases[fases.length - 1];

/** anel do ciclo: cada fase é um arco; os lotes aparecem como pontos no dia em que estão */
export function AnelCiclo({ f, tam = 132 }: { f: FichaCultura; tam?: number }) {
  const g = guiaDe(f.c.nome);
  const ciclo = Math.max(1, f.c.ciclo_medio_dias);
  const fases = fasesDoCiclo(g, ciclo);
  const R = 42;
  return (
    <div className="hp-cu-anel" style={{ width: tam, height: tam }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r={R} className="fundo" />
        {fases.map((fa) => (
          <circle key={fa.nome} cx="50" cy="50" r={R} pathLength={100} data-gsap="anel" className="arco"
            style={{ stroke: fa.cor, strokeDasharray: `${Math.max(0.6, ((fa.fim - fa.ini) / ciclo) * 100 - 0.8)} 100`, strokeDashoffset: -((fa.ini / ciclo) * 100) }}>
            <title>{`${fa.nome}: dia ${Math.round(fa.ini)} a ${Math.round(fa.fim)}`}</title>
          </circle>
        ))}
        {f.lotes.filter((l) => l.dia != null).map((l) => {
          const a = ((Math.min(l.dia!, ciclo) / ciclo) * 2 * Math.PI) - Math.PI / 2;
          return <circle key={l.lote.id} cx={50 + R * Math.cos(a)} cy={50 + R * Math.sin(a)} r="4.2" className="lote" data-alerta={(l.lote.alertas_ativos_count ?? 0) > 0 || undefined}><title>{`${l.lote.nome || l.lote.codigo}: dia ${l.dia}`}</title></circle>;
        })}
      </svg>
      <span className="hp-cu-anel-meio"><strong>{ciclo}</strong><small>dias de ciclo</small></span>
    </div>
  );
}

function Selos({ f }: { f: FichaCultura }) {
  return (
    <span className="hp-cu-selos">
      <span className="hp-selo hp-selo--cinza"><span className="hp-ic" aria-hidden="true">grid_view</span>{f.lotes.length} {f.lotes.length === 1 ? 'lote' : 'lotes'}</span>
      {f.comLeitura ? <span className={`hp-selo hp-selo--${f.dentro === f.comLeitura ? 'verde' : 'ambar'}`}><span className="hp-ic" aria-hidden="true">{f.dentro === f.comLeitura ? 'check_circle' : 'warning'}</span>{f.dentro}/{f.comLeitura} na faixa</span> : null}
    </span>
  );
}

/** ficha completa (painel de detalhe da proposta A) */
export function Ficha({ f, aoEditar, aoExcluir }: { f: FichaCultura } & Acoes) {
  const g = guiaDe(f.c.nome);
  const { especie, variedade } = separarNome(f.c.nome);
  const fases = fasesDoCiclo(g, Math.max(1, f.c.ciclo_medio_dias));
  const [aba, setAba] = useState<'visao' | 'clima' | 'fases' | 'lotes'>('visao');
  return (
    <section className="hp-cu-ficha" aria-label={`Ficha de ${f.c.nome}`}>
      <header className="hp-cu-ficha-cab">
        <span className="hp-cu-ic hp-cu-ic--g"><span className="hp-ic" aria-hidden="true">{icone(f.c.nome)}</span></span>
        <span><small>{especie}{g.cientifico ? ` · ${g.cientifico}` : ''}</small><h2>{variedade || especie}</h2></span>
        <span className="hp-cu-acoes">
          <button type="button" onClick={() => aoEditar(f.c)} aria-label={`Editar ${f.c.nome}`} title="Editar"><span className="hp-ic" aria-hidden="true">edit</span></button>
          <button type="button" className="perigo" onClick={() => aoExcluir(f.c)} aria-label={`Excluir ${f.c.nome}`} title="Excluir"><span className="hp-ic" aria-hidden="true">delete</span></button>
        </span>
      </header>
      <div className="hp-cu-abas" role="tablist" aria-label="Seções da ficha">
        {([['visao', 'Visão geral'], ['clima', 'Clima ideal'], ['fases', 'Fases do ciclo'], ['lotes', `Lotes (${f.lotes.length})`]] as const).map(([k, r]) => (
          <button key={k} type="button" role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>{r}</button>
        ))}
      </div>

      {aba === 'visao' ? (
        <div className="hp-cu-sec" key="visao">
          <div className="hp-cu-visao">
            <AnelCiclo f={f} tam={156} />
            <div className="hp-cu-nums">
              <span><small>Área plantada</small><strong>{ha(f.area)}</strong></span>
              <span><small>Lotes na faixa ideal</small><strong>{f.comLeitura ? `${f.dentro} de ${f.comLeitura}` : '—'}</strong></span>
              <span><small>Próxima colheita</small><strong>{f.proxColheita?.colheita ? dataBr(f.proxColheita.colheita) : '—'}</strong><em>{f.proxColheita ? f.proxColheita.lote.nome || f.proxColheita.lote.codigo : ''}</em></span>
              <span><small>Alertas ativos</small><strong data-ruim={f.alertas > 0 || undefined}>{f.alertas}</strong></span>
            </div>
          </div>
          {g.resumo ? <p className="hp-cu-resumo">{g.resumo}</p> : null}
          <Calendario g={g} />
        </div>
      ) : null}

      {aba === 'clima' ? (
        <div className="hp-cu-sec" key="clima">
          <div className="hp-cu-clima">
            <div><b><span className="hp-ic" aria-hidden="true">thermostat</span>Temperatura do ar</b><BarraFaixa min={f.c.temperatura_min} max={f.c.temperatura_max} escala={[0, 45]} unidade="°C" cor="var(--hp-temp)" atual={f.tempMedia} /><small>{f.tempMedia != null ? `Média dos lotes agora: ${n1(f.tempMedia)} °C` : 'Sem leitura dos lotes'}</small></div>
            <div><b><span className="hp-ic" aria-hidden="true">humidity_percentage</span>Umidade relativa</b><BarraFaixa min={f.c.umidade_min} max={f.c.umidade_max} escala={[0, 100]} unidade="%" cor="var(--hp-precip)" atual={f.umidMedia} /><small>{f.umidMedia != null ? `Média dos lotes agora: ${n1(f.umidMedia)} %` : 'Sem leitura dos lotes'}</small></div>
          </div>
          {g.riscos.length ? (
            <>
              <h3>Riscos ligados ao clima</h3>
              <ul className="hp-cu-riscos">{g.riscos.map((r) => <li key={r.nome}><span className="hp-ic" aria-hidden="true">{r.icone}</span><span><b>{r.nome}</b><small>{r.quando}</small></span></li>)}</ul>
            </>
          ) : null}
        </div>
      ) : null}

      {aba === 'fases' ? (
        <div className="hp-cu-sec" key="fases">
          <ol className="hp-cu-fases">
            {fases.map((fa) => {
              const aqui = f.lotes.filter((l) => l.dia != null && faseNoDia(fases, Math.min(l.dia!, f.c.ciclo_medio_dias - 0.01)).nome === fa.nome);
              return (
                <li key={fa.nome} style={{ '--cor': fa.cor } as CSSProperties}>
                  <i aria-hidden="true" />
                  <span><b>{fa.nome}</b><small>dia {Math.round(fa.ini)}–{Math.round(fa.fim)} · ≈ {Math.round(fa.fim - fa.ini)} dias</small>{fa.dica ? <em>{fa.dica}</em> : null}</span>
                  {aqui.length ? <span className="hp-cu-fase-lotes">{aqui.map((l) => <Link key={l.lote.id} to={`/lotes/${l.lote.id}`}>{l.lote.nome || l.lote.codigo}</Link>)}</span> : null}
                </li>
              );
            })}
          </ol>
          <small className="hp-cu-nota">Duração de cada fase proporcional ao ciclo cadastrado ({f.c.ciclo_medio_dias} dias), com base no guia técnico da espécie.</small>
        </div>
      ) : null}

      {aba === 'lotes' ? (
        <div className="hp-cu-sec" key="lotes">
          {f.lotes.length === 0 ? <p className="hp-cu-vazio">Nenhum lote usa esta cultura ainda.</p> : (
            <ul className="hp-cu-lotes">{f.lotes.map((l) => (
              <li key={l.lote.id}>
                <Link to={`/lotes/${l.lote.id}`}>
                  <b>{l.lote.nome || l.lote.codigo}</b>
                  <small>{l.lote.propriedade} · {ha(Number(l.lote.area_ha || l.lote.area || 0))}</small>
                  <span>{l.dia != null ? `dia ${l.dia}` : 'sem plantio'}</span>
                  <span>{l.temp != null ? `${n1(l.temp)} °C · ${n1(l.umid ?? 0)} %` : 'sem leitura'}</span>
                  {l.dentro == null ? <span className="hp-selo hp-selo--cinza">—</span> : l.dentro ? <span className="hp-selo hp-selo--verde">Na faixa</span> : <span className="hp-selo hp-selo--ambar">Fora da faixa</span>}
                </Link>
              </li>
            ))}</ul>
          )}
        </div>
      ) : null}
    </section>
  );
}

/** calendário de 12 meses com colheita e exportação no Vale */
export function Calendario({ g }: { g: Guia }) {
  if (!g.colheita.length && !g.exportacao.length) return null;
  return (
    <div className="hp-cu-cal" aria-label="Calendário no Vale do São Francisco">
      <div className="hp-cu-cal-meses">{MESES.map((m) => <span key={m}>{m}</span>)}</div>
      <div className="hp-cu-cal-linha"><b>Colheita</b>{MESES.map((m, k) => <i key={m} data-on={g.colheita.includes(k + 1) || undefined} className="col" />)}</div>
      <div className="hp-cu-cal-linha"><b>Exportação</b>{MESES.map((m, k) => <i key={m} data-on={g.exportacao.includes(k + 1) || undefined} className="exp" />)}</div>
    </div>
  );
}

// ---------- A: Herbário ----------
export function Herbario({ fs, ...a }: { fs: FichaCultura[] } & Acoes) {
  const [sel, setSel] = useState<number | null>(null);
  const atual = fs.find((x) => x.c.id === sel) ?? fs[0];
  if (!fs.length) return <p className="hp-cu-vazio">Nenhuma cultura encontrada.</p>;
  return (
    <div className="hp-cu-a">
      <div className="hp-cu-grade" role="list">
        {fs.map((f) => {
          const { especie, variedade } = separarNome(f.c.nome);
          return (
            <button key={f.c.id} type="button" role="listitem" className="hp-cu-cartao" aria-pressed={atual?.c.id === f.c.id} onClick={() => setSel(f.c.id)}>
              <span className="hp-cu-cartao-topo"><span className="hp-cu-ic"><span className="hp-ic" aria-hidden="true">{icone(f.c.nome)}</span></span><span><small>{especie}</small><b>{variedade || especie}</b></span></span>
              <AnelCiclo f={f} tam={104} />
              <Selos f={f} />
              <span className="hp-cu-mini">
                <span><span className="hp-ic" aria-hidden="true">thermostat</span>{n1(f.c.temperatura_min)}–{n1(f.c.temperatura_max)} °C</span>
                <span><span className="hp-ic" aria-hidden="true">humidity_percentage</span>{n1(f.c.umidade_min)}–{n1(f.c.umidade_max)} %</span>
              </span>
            </button>
          );
        })}
      </div>
      {atual ? <Ficha key={atual.c.id} f={atual} {...a} /> : null}
    </div>
  );
}
