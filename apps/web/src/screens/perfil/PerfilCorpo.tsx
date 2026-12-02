// Perfil — peças comuns às duas propostas: completude do perfil (anel + checklist com atalhos),
// números do usuário, atividade recente (alertas que ele resolveu) e lista de fazendas com satélite.
//   A · Caderno do produtor: capa com avatar, números, atividade e completude; dados e fazendas embaixo
//   B · Console de conta: navegação lateral por seções (Conta, Fazendas, Atividade, Aparência, Sessão)
import { Link } from 'react-router-dom';
import type { Alerta, Propriedade } from '@/lib/api';
import { dentroDoBrasil } from '@/components/mapaCamadas';
import { Satelite } from '../propriedades/PropriedadesCorpo';
import './perfil.css';

export type Item = { ok: boolean; texto: string; acao?: { rotulo: string; para?: string; aoClicar?: () => void } };
const ha = (n: number) => `${n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ha`;
const num = (v: unknown) => (v == null || String(v).trim() === '' ? NaN : Number(v));

/** máscara de telefone BR: (87) 99123-4567 / (87) 3861-1234 */
export function mascaraTel(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function itensCompletude(dados: { nome: string; telefone: string; email: string }, props: Propriedade[], aoAdicionar: () => void): Item[] {
  const semCoord = props.filter((p) => !dentroDoBrasil(num(p.latitude), num(p.longitude)));
  return [
    { ok: dados.nome.trim().split(/\s+/).length >= 2, texto: 'Nome completo (nome e sobrenome)' },
    { ok: dados.telefone.replace(/\D/g, '').length >= 10, texto: 'Telefone com DDD' },
    { ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim()), texto: 'E-mail válido' },
    { ok: props.length > 0, texto: 'Pelo menos uma fazenda cadastrada', acao: props.length ? undefined : { rotulo: 'Adicionar', aoClicar: aoAdicionar } },
    { ok: props.length > 0 && semCoord.length === 0, texto: semCoord.length ? `${semCoord.length} fazenda(s) com localização errada ou vazia` : 'Localização das fazendas no mapa', acao: semCoord.length ? { rotulo: 'Corrigir', para: `/cadastros/propriedades?editar=${semCoord[0].id}` } : undefined },
  ];
}

export function AnelCompletude({ itens, tam = 120 }: { itens: Item[]; tam?: number }) {
  const pct = Math.round((itens.filter((i) => i.ok).length / itens.length) * 100);
  const cor = pct === 100 ? 'var(--hp-selo-verde)' : pct >= 60 ? 'var(--hp-selo-ambar)' : 'var(--hp-selo-verm)';
  return (
    <span className="hp-pf-anel" style={{ width: tam, height: tam }}>
      <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" className="fundo" /><circle cx="50" cy="50" r="44" pathLength={100} data-gsap="anel" style={{ stroke: cor, strokeDasharray: `${pct} 100` }} /></svg>
      <span><strong>{pct}%</strong><small>completo</small></span>
    </span>
  );
}

export function Checklist({ itens }: { itens: Item[] }) {
  return (
    <ul className="hp-pf-check">
      {itens.map((i) => (
        <li key={i.texto} data-ok={i.ok || undefined}>
          <span className="hp-ic" aria-hidden="true">{i.ok ? 'check_circle' : 'radio_button_unchecked'}</span>
          <span>{i.texto}</span>
          {i.acao ? (i.acao.para ? <Link to={i.acao.para}>{i.acao.rotulo}</Link> : <button type="button" onClick={i.acao.aoClicar}>{i.acao.rotulo}</button>) : null}
        </li>
      ))}
    </ul>
  );
}

export function Numeros({ props, lotes, resolvidos }: { props: Propriedade[]; lotes: number; resolvidos: number }) {
  const area = props.reduce((a, p) => a + Number(p.area_total || 0), 0);
  const itens = [
    { i: 'home_work', r: 'Fazendas', v: String(props.length) },
    { i: 'square_foot', r: 'Área total', v: ha(area) },
    { i: 'grid_view', r: 'Lotes', v: String(lotes) },
    { i: 'task_alt', r: 'Alertas que você resolveu', v: String(resolvidos) },
  ];
  return (
    <div className="hp-pf-nums">
      {itens.map((x) => <span key={x.r}><span className="hp-ic" aria-hidden="true">{x.i}</span><strong>{x.v}</strong><small>{x.r}</small></span>)}
    </div>
  );
}

const quando = (iso?: string | null) => {
  if (!iso) return '';
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  return m < 60 ? `há ${Math.max(1, m)} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
};
const ACAO: Record<string, string> = { IRRIGACAO: 'Irrigação ajustada', MANEJO: 'Manejo no campo', SENSOR: 'Sensor verificado', NORMALIZOU: 'Normalizou sozinho', FALSO_ALARME: 'Falso alarme', OUTRO: 'Outra ação' };

export function Atividade({ alertas }: { alertas: Alerta[] }) {
  if (!alertas.length) return <p className="hp-pf-vazio">Nenhuma atividade sua registrada ainda. Quando você resolver um alerta, ele aparece aqui.</p>;
  return (
    <ol className="hp-pf-ativ">
      {alertas.slice(0, 6).map((a) => (
        <li key={a.id}>
          <span className="hp-pf-ativ-ic"><span className="hp-ic" aria-hidden="true">task_alt</span></span>
          <span><b>Resolveu: {a.mensagem}</b><small>{a.lote_nome || 'Lote'}{a.propriedade ? ` · ${a.propriedade}` : ''} · {ACAO[(a.resolucao_acao || '').toUpperCase()] ?? a.resolucao_acao ?? 'resolvido'}</small></span>
          <em>{quando(a.resolvido_em)}</em>
        </li>
      ))}
    </ol>
  );
}

export function ListaFazendas({ props, isTecnico }: { props: Propriedade[]; isTecnico: boolean }) {
  if (!props.length) return <p className="hp-pf-vazio">Nenhuma fazenda ainda. Use “Adicionar fazenda”.</p>;
  return (
    <ul className="hp-pf-faz">
      {props.map((p) => {
        const lat = num(p.latitude), lon = num(p.longitude), ok = dentroDoBrasil(lat, lon);
        return (
          <li key={p.id}>
            <Link to={`/cadastros/propriedades/${p.id}`} className="hp-pf-faz-foto" aria-label={`Ver ${p.nome}`}><Satelite lat={lat} lon={lon} raio={0.01} larg={320} alt={200} /></Link>
            <span className="hp-pf-faz-txt">
              <Link to={`/cadastros/propriedades/${p.id}`}><b>{p.nome}</b></Link>
              <small>{p.municipio} · {ha(Number(p.area_total || 0))}{isTecnico && p.produtor ? ` · ${p.produtor}` : ''}</small>
              {ok ? <small className="hp-pf-ok"><span className="hp-ic" aria-hidden="true">location_on</span>{lat.toFixed(4)}, {lon.toFixed(4)}</small>
                : <Link className="hp-pf-ruim" to={`/cadastros/propriedades?editar=${p.id}`}><span className="hp-ic" aria-hidden="true">wrong_location</span>Localização errada · corrigir</Link>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
