// Logística de Exportação: por onde e como a manga e a uva saem do Brasil.
// Dados oficiais do Comex Stat (via de transporte e porto/aeroporto de saída), via nosso backend.
import { useEffect, useState } from 'react';
import { fetchLogistica, readApiError, type LogisticaProduto } from '@/lib/api';
import Animado from '@/components/ui/Animado';
import { Comparar, LogisticaFluxo } from './logistica/LogisticaCorpo';

export default function LogisticaPage() {
  const [produtos, setProdutos] = useState<LogisticaProduto[]>([]);
  const [ativo, setAtivo] = useState(0);
  const [comparar, setComparar] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchLogistica()
      .then(setProdutos)
      .catch((err) => setError(readApiError(err).message || 'Falha ao carregar dados de logística.'))
      .finally(() => setLoading(false));
  }, []);

  const p = produtos[ativo];

  return (
    <>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Logística de Exportação</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Modal de transporte e local de saída das exportações brasileiras · Fonte: Comex Stat (MDIC)</div>
        </div>
        {produtos.length > 1 ? (
          <div className="hp-lgx-topo-acoes">
            <button type="button" className="hp-lgx-comparar-bt" aria-pressed={comparar} onClick={() => setComparar((v) => !v)}>
              <span className="hp-ic" aria-hidden="true">compare_arrows</span>{comparar ? 'Ver um produto' : `Comparar ${produtos.map((x) => x.produto).join(' × ')}`}
            </button>
            {!comparar ? (
              <div className="hp-lgx-abas" role="tablist" aria-label="Produto">
                {produtos.map((x, i) => <button key={x.produto} type="button" role="tab" aria-selected={i === ativo} onClick={() => setAtivo(i)}>{x.produto}</button>)}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {loading ? <div style={{ fontSize: '14px', color: 'var(--hp-text-2)' }}>Consultando o Comex Stat...</div> : null}
      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}

      {produtos.length > 0 ? (
        <Animado chave={comparar ? 'comparar' : ativo}>
          {comparar ? <Comparar produtos={produtos} /> : p?.erro ? <div className="hp-lgx-card hp-lgx-erro">{p.erro}</div> : p ? <LogisticaFluxo p={p} /> : null}
        </Animado>
      ) : null}
    </>
  );
}
