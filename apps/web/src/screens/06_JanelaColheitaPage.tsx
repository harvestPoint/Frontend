import Animado from '@/components/ui/Animado';
import { useState, useEffect } from 'react';
import { LinhaDoTempo, ResumoColheita } from './colheita/ColheitaCorpo';
import { listRecomendacoes, aceitarRecomendacao, rejeitarRecomendacao, gerarRecomendacoes, type Recomendacao } from '@/lib/api';

export default function JanelaColheitaPage() {
  const [recomendacoes, setRecomendacoes] = useState<Recomendacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [gerando, setGerando] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [error, setError] = useState('');

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const data = await listRecomendacoes();
      setRecomendacoes(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      const e = err as { message?: string };
      setError(e?.message || 'Falha ao carregar recomendações de colheita.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleGerar() {
    try {
      setGerando(true);
      await gerarRecomendacoes();
      await loadData();
    } catch {
      alert('Não foi possível gerar novas recomendações neste momento.');
    } finally {
      setGerando(false);
    }
  }

  async function handleAceitar(id: number) {
    try {
      setActionLoading(id);
      await aceitarRecomendacao(id);
      setRecomendacoes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'ACEITA' } : r))
      );
    } catch {
      alert('Erro ao aceitar recomendação.');
    } finally {
      setActionLoading(null);
    }
  }

  async function handleRejeitar(id: number) {
    try {
      setActionLoading(id);
      await rejeitarRecomendacao(id);
      setRecomendacoes((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: 'REJEITADA' } : r))
      );
    } catch {
      alert('Erro ao rejeitar recomendação.');
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) {
    return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando dados de colheita...</div>;
  }

  if (error) {
    return (
      <div style={{ padding: '20px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px', margin: '20px 0' }}>
        {error}
      </div>
    );
  }

  return (
    <Animado>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: '0', fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: '700', letterSpacing: '-.01em' }}>
            Janela de Colheita
          </h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>
            Previsão e janela ideal de safra calculadas pelo motor heurístico · {recomendacoes.length} recomendações
          </div>
        </div>
        <button
          type="button"
          onClick={handleGerar}
          disabled={gerando}
          style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: '600', border: 'none', cursor: gerando ? 'not-allowed' : 'pointer' }}
        >
          <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1' }}>
            {gerando ? 'autorenew' : 'psychology'}
          </span>
          {gerando ? 'Analisando...' : 'Recalcular Janelas'}
        </button>
      </div>

      {recomendacoes.length === 0 ? (
        <div style={{ background: 'var(--hp-surface)', border: '1px solid var(--hp-border)', borderRadius: '16px', padding: '40px', textAlign: 'center', color: 'var(--hp-text-2)' }}>
          <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '48px', color: 'var(--hp-text-3)', display: 'block', marginBottom: '8px' }}>
            psychology
          </span>
          <div style={{ fontSize: '16px', fontWeight: '600', color: 'var(--hp-text)' }}>Nenhuma recomendação disponível</div>
          <p style={{ fontSize: '13px', marginTop: '6px' }}>Clique em "Recalcular Janelas" ou envie novas leituras de sensores para gerar estimativas.</p>
        </div>
      ) : (
        <>
          <ResumoColheita recs={recomendacoes} />
          <LinhaDoTempo recs={recomendacoes} ocupado={actionLoading} aoAceitar={handleAceitar} aoRejeitar={handleRejeitar} />
        </>
      )}
    </Animado>
  );
}
