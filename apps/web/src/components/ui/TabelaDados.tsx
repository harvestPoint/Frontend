// Tabela de dados da base de componentes. Cabeçalho ordenável com aria-sort,
// linhas de altura fixa por densidade (40/48/64), estados carregando/erro/vazio,
// e abaixo de 768 px vira lista empilhada quando a tela passa `modoLista`
// (em vez de obrigar rolagem lateral no celular).
import { Fragment, useSyncExternalStore, type ReactNode } from 'react';
import EstadoVazio from './EstadoVazio';
import Esqueleto from './Esqueleto';
import './ui.css';

export type ColunaTabela<T> = {
  chave: string;
  rotulo: string;
  largura?: string;
  alinhar?: 'esq' | 'dir';
  ordenavel?: boolean;
  render: (linha: T) => ReactNode;
};

type Props<T> = {
  colunas: ColunaTabela<T>[];
  linhas: T[];
  chaveLinha: (linha: T) => string;
  ordem?: { chave: string; dir: 'asc' | 'desc' };
  aoOrdenar?: (chave: string) => void;
  carregando?: boolean;
  erro?: string;
  vazio?: ReactNode;
  aoAbrirLinha?: (linha: T) => void;
  densidade?: 40 | 48 | 64;
  modoLista?: (linha: T) => ReactNode;
  /** Nome da tabela para leitores de tela */
  legenda?: string;
};

const CONSULTA = '(max-width: 767px)';
const assinar = (cb: () => void) => {
  const mq = window.matchMedia(CONSULTA);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const estreita = () => window.matchMedia(CONSULTA).matches;

export default function TabelaDados<T>({ colunas, linhas, chaveLinha, ordem, aoOrdenar, carregando = false, erro, vazio, aoAbrirLinha, densidade = 48, modoLista, legenda }: Props<T>) {
  const telaEstreita = useSyncExternalStore(assinar, estreita, () => false);

  if (carregando) {
    return (
      <div className="hp-tabela-caixa" aria-busy="true" aria-label={legenda ? `${legenda}: carregando` : 'Carregando'}>
        <div style={{ padding: 'var(--hp-esp-4)' }}><Esqueleto linhas={5} altura={18} /></div>
      </div>
    );
  }
  if (erro) {
    return (
      <div className="hp-tabela-caixa">
        <EstadoVazio tipo="erro" icone="cloud_off" titulo="Não foi possível carregar" texto={erro} />
      </div>
    );
  }
  if (linhas.length === 0) {
    return <div className="hp-tabela-caixa">{vazio ?? <EstadoVazio icone="inbox" titulo="Nada por aqui ainda" />}</div>;
  }

  if (telaEstreita && modoLista) {
    return (
      <div className="hp-tabela-caixa">
        <div role="list" aria-label={legenda} className="hp-tabela-lista">
          {/* modoLista devolve um item de lista (ItemLista já é role=listitem) */}
          {linhas.map((l) => <Fragment key={chaveLinha(l)}>{modoLista(l)}</Fragment>)}
        </div>
      </div>
    );
  }

  return (
    <div className="hp-tabela-caixa">
      <div className="hp-tabela-rolagem">
        <table className="hp-tabela">
          {legenda ? <caption className="hp-sr">{legenda}</caption> : null}
          <thead>
            <tr>
              {colunas.map((c) => {
                const ativa = ordem?.chave === c.chave;
                const sort = c.ordenavel ? (ativa ? (ordem!.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined;
                return (
                  <th key={c.chave} scope="col" aria-sort={sort} style={{ width: c.largura, textAlign: c.alinhar === 'dir' ? 'right' : 'left' }}>
                    {c.ordenavel && aoOrdenar ? (
                      <button type="button" className="hp-tabela-ordena" onClick={() => aoOrdenar(c.chave)}>
                        {c.rotulo}
                        <span className="hp-ic" aria-hidden="true">{ativa ? (ordem!.dir === 'asc' ? 'arrow_upward' : 'arrow_downward') : 'unfold_more'}</span>
                      </button>
                    ) : (
                      c.rotulo
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {linhas.map((l) => (
              <tr
                key={chaveLinha(l)}
                style={{ height: `${densidade}px` }}
                className={aoAbrirLinha ? 'clicavel' : undefined}
                onClick={aoAbrirLinha ? (e) => { if (!(e.target as HTMLElement).closest('a, button, input')) aoAbrirLinha(l); } : undefined}
              >
                {colunas.map((c) => (
                  <td key={c.chave} style={{ textAlign: c.alinhar === 'dir' ? 'right' : 'left' }}>{c.render(l)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
