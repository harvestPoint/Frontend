// Histórico organizado por dia (Hoje, Ontem, seg., 23/11…). Mesmas colunas da base
// (prioridade, mensagem, lote, tipo do banco, data/hora, ações). Na aba Resolvidos, a última coluna
// mostra como foi resolvido. No celular vira lista empilhada.
import { useState, useSyncExternalStore } from 'react';
import type { Alerta } from '@/lib/api';
import Botao from '@/components/ui/Botao';
import EstadoVazio from '@/components/ui/EstadoVazio';
import Esqueleto from '@/components/ui/Esqueleto';
import SeloStatus from '@/components/ui/SeloStatus';
import { type EstadoAlertas, ROTULO_ACAO, nomeDia, prioridadeDe, quando } from './useAlertas';
import { ChipLote, SeloPrioridade, TextoAlerta } from './Pecas';

// até 1100 px (tablet e notebook pequeno, com o menu ao lado) a tabela de 6 colunas não cabe: usa a lista em cartões
const CONSULTA = '(max-width: 1100px)';
const assinar = (cb: () => void) => { const mq = window.matchMedia(CONSULTA); mq.addEventListener('change', cb); return () => mq.removeEventListener('change', cb); };
const estreita = () => window.matchMedia(CONSULTA).matches;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

type Props = {
  e: EstadoAlertas;
  linhas: Alerta[];
  modo: 'aberto' | 'resolvido';
  aoAbrir: (a: Alerta) => void;
  aoResolver: (a: Alerta[]) => void;
  legenda: string;
};

const POR_PAGINA = 20;

export default function HistoricoAlertas({ e, linhas: todas, modo, aoAbrir, aoResolver, legenda }: Props) {
  const celular = useSyncExternalStore(assinar, estreita, () => false);
  // mostra os mais recentes primeiro e carrega mais sob demanda (lista longa fica organizada)
  const [limite, setLimite] = useState(POR_PAGINA);
  const linhas = todas.slice(0, limite);
  const restantes = todas.length - linhas.length;
  const maisBotao = restantes > 0 ? (
    <div className="hp-al-mais">
      <span>Mostrando {linhas.length} de {todas.length}</span>
      <Botao tamanho="p" variante="secundario" iconeDireita="expand_more" onClick={() => setLimite((l) => l + POR_PAGINA)}>
        Mostrar mais {Math.min(POR_PAGINA, restantes)}
      </Botao>
    </div>
  ) : null;
  const dataDe = (a: Alerta) => (modo === 'resolvido' ? a.resolvido_em || a.data_hora : a.data_hora);

  if (e.carregando) return <div className="hp-tabela-caixa" aria-busy="true" aria-label={`${legenda}: carregando`}><div style={{ padding: 16 }}><Esqueleto linhas={5} altura={18} /></div></div>;
  if (e.erro) return <div className="hp-tabela-caixa"><EstadoVazio tipo="erro" icone="cloud_off" titulo="Não foi possível carregar" texto={e.erro} acao={<Botao onClick={e.carregar}>Tentar de novo</Botao>} /></div>;
  if (linhas.length === 0) {
    return (
      <div className="hp-tabela-caixa">
        {e.temFiltro
          ? <EstadoVazio tipo="sem-resultado" icone="filter_alt_off" titulo="Nenhum alerta com esses filtros" texto="Tente outra busca ou limpe os filtros." acao={<Botao onClick={e.limparFiltros}>Limpar filtros</Botao>} />
          : modo === 'aberto'
            ? <EstadoVazio icone="verified" titulo="Tudo certo no campo" texto="Nenhum alerta em aberto. Quando um sensor sair da faixa ideal, ele aparece aqui." />
            : <EstadoVazio icone="history" titulo="Nenhum alerta resolvido ainda" />}
      </div>
    );
  }

  // agrupa por dia (já vem ordenado do mais recente)
  const dias: { nome: string; itens: Alerta[] }[] = [];
  for (const a of linhas) {
    const nome = nomeDia(dataDe(a));
    const d = dias[dias.length - 1];
    if (d && d.nome === nome) d.itens.push(a); else dias.push({ nome, itens: [a] });
  }

  const acaoDe = (a: Alerta) => (modo === 'aberto'
    ? <Botao tamanho="p" icone="task_alt" carregando={e.resolvendo.includes(a.id)} onClick={() => aoResolver([a])}>Resolver</Botao>
    : <Resolucao a={a} e={e} />);

  if (celular) {
    return (
      <div className="hp-tabela-caixa">
        <div role="list" aria-label={legenda} className="hp-al-lista">
          {dias.map((d) => (
            <div key={d.nome} role="presentation">
              <div className="hp-al-dia" role="presentation">{d.nome}<span>{d.itens.length}</span></div>
              {d.itens.map((a) => (
                <div key={a.id} role="listitem" className="hp-al-item">
                  <button type="button" className="hp-al-item-corpo" onClick={() => aoAbrir(a)}>
                    <span className="hp-al-item-topo"><SeloPrioridade prioridade={prioridadeDe(a.tipo)} /><span className="hp-al-hora">{hora(dataDe(a))}</span></span>
                    <TextoAlerta alerta={a} compacto />
                    <span className="hp-al-mono">{a.tipo}</span>
                  </button>
                  <div className="hp-al-item-pe"><ChipLote alerta={a} />{acaoDe(a)}</div>
                </div>
              ))}
            </div>
          ))}
        </div>
        {maisBotao}
      </div>
    );
  }

  return (
    <div className="hp-tabela-caixa">
      <div className="hp-tabela-rolagem">
        <table className="hp-tabela hp-al-tabela" data-modo={modo}>
          <caption className="hp-sr">{legenda}</caption>
          <thead>
            <tr>
              <th scope="col">Prioridade</th>
              <th scope="col">Mensagem do alerta</th>
              <th scope="col">Lote</th>
              <th scope="col">Tipo (banco)</th>
              <th scope="col">{modo === 'resolvido' ? 'Resolvido às' : 'Data / hora'}</th>
              <th scope="col" className={modo === 'aberto' ? 'hp-al-th-acao' : undefined}>{modo === 'resolvido' ? 'Como foi resolvido' : 'Ações'}</th>
            </tr>
          </thead>
          {dias.map((d) => (
            <tbody key={d.nome}>
              <tr className="hp-al-dia-linha"><th colSpan={6} scope="rowgroup"><span className="hp-al-dia">{d.nome}<span>{d.itens.length}</span></span></th></tr>
              {d.itens.map((a) => (
                <tr key={a.id} className="clicavel" data-alerta={a.id} onClick={(ev) => { if (!(ev.target as HTMLElement).closest('a, button, input')) aoAbrir(a); }}>
                  <td><SeloPrioridade prioridade={prioridadeDe(a.tipo)} /></td>
                  <td><TextoAlerta alerta={a} compacto={modo === 'resolvido'} /></td>
                  <td><ChipLote alerta={a} /></td>
                  <td><span className="hp-al-mono">{a.tipo || '—'}</span></td>
                  <td><span className="hp-al-data">{hora(dataDe(a))}<small>{quando(dataDe(a))}</small></span></td>
                  <td className={modo === 'aberto' ? 'hp-al-td-acao' : undefined}>{acaoDe(a)}</td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
      {maisBotao}
    </div>
  );
}

function Resolucao({ a, e }: { a: Alerta; e: EstadoAlertas }) {
  const acao = a.resolucao_acao ? ROTULO_ACAO[a.resolucao_acao] : null;
  return (
    <span className="hp-al-resolucao">
      <span className="hp-al-resolucao-txt">
        <span className="hp-al-ok"><SeloStatus tipo="resolvido">{acao ? acao.rotulo.split(' (')[0].split(' /')[0] : 'Resolvido'}</SeloStatus></span>
        {a.resolucao_descricao ? <small title={a.resolucao_descricao}>{a.resolucao_descricao}</small> : <small className="vazio">Sem descrição</small>}
      </span>
      <Botao tamanho="p" variante="fantasma" icone="undo" carregando={e.resolvendo.includes(a.id)} onClick={() => e.reabrir([a.id])} aria-label="Reabrir alerta (desfazer resolvido)">Reabrir</Botao>
    </span>
  );
}
