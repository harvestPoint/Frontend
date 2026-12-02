// Mercado & Preços: dólar oficial (Banco Central), preço médio de exportação
// (Comex Stat) e as cotações registradas no próprio sistema.
import { useState, useEffect } from 'react';
import { listMercado, type PrecoMercado, type CotacaoDolar, type PrecoExportacao } from '@/lib/api';
import Animado from '@/components/ui/Animado';
import { MercadoDestaque } from './mercado/MercadoCorpo';

export default function MercadoPage() {
  const [precos, setPrecos] = useState<PrecoMercado[]>([]);
  const [dolar, setDolar] = useState<CotacaoDolar | null>(null);
  const [exportacao, setExportacao] = useState<PrecoExportacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError('');
        const res = await listMercado();
        setPrecos(res.data ?? []);
        setDolar(res.dolar ?? null);
        setExportacao(res.exportacao ?? []);
      } catch (err: unknown) {
        const e = err as { message?: string };
        setError(e?.message || 'Falha ao carregar cotações de mercado.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando dados de mercado...</div>;
  if (error) return <div style={{ padding: '20px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px', margin: '20px 0' }}>{error}</div>;

  return (
    <Animado>
      <div>
        <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Mercado & Preços</h1>
        <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Dólar oficial (Banco Central), preço de exportação (Comex Stat) e cotações registradas</div>
      </div>
      <MercadoDestaque dolar={dolar} exportacao={exportacao} precos={precos} />
    </Animado>
  );
}
