// Janela de Exportação: em quais meses o Brasil mais exporta manga e uva
// (dados oficiais do Comex Stat, via nosso backend) e se a colheita dos seus lotes
// cai nesses meses.
import { useEffect, useState } from 'react';
import { fetchExportacao, readApiError, type ExportacaoProduto, type JanelaExportacao } from '@/lib/api';
import Animado from '@/components/ui/Animado';
import { Indicadores, PainelExportacao } from './exportacao/ExportacaoCorpo';

export default function JanelaExportacaoPage() {
  const [produtos, setProdutos] = useState<ExportacaoProduto[]>([]);
  const [janelas, setJanelas] = useState<JanelaExportacao[]>([]);
  const [ativo, setAtivo] = useState(0); // índice do produto na aba (0 = Manga, 1 = Uva)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchExportacao()
      .then((res) => { setProdutos(res.data); setJanelas(res.minhas_janelas); })
      .catch((err) => setError(readApiError(err).message || 'Falha ao carregar dados de exportação.'))
      .finally(() => setLoading(false));
  }, []);

  const produto = produtos[ativo];

  return (
    <>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Janela de Exportação</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Meses de maior exportação brasileira e o encaixe da sua colheita · Fonte: Comex Stat (MDIC)</div>
        </div>
        {produtos.length > 0 ? (
          <div className="hp-ex-abas" role="tablist" aria-label="Produto">
            {produtos.map((p, i) => <button key={p.produto} type="button" role="tab" aria-selected={i === ativo} onClick={() => setAtivo(i)}>{p.produto}</button>)}
          </div>
        ) : null}
      </div>

      {loading ? <div style={{ fontSize: '14px', color: 'var(--hp-text-2)' }}>Consultando o Comex Stat...</div> : null}
      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}

      {produto?.erro ? (
        <div className="hp-ex-card" style={{ color: 'var(--hp-critico)' }}>{produto.erro}</div>
      ) : produto ? (
        <Animado chave={ativo}>
          <Indicadores produto={produto} janelas={janelas} />
          <PainelExportacao produto={produto} janelas={janelas} />
        </Animado>
      ) : null}
    </>
  );
}
