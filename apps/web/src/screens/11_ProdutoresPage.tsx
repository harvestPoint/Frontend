// Produtores: diretório dos produtores cruzado com as fazendas e os lotes já cadastrados.
import { useEffect, useMemo, useState } from 'react';
import { listLotes, listPropriedades, listUsuarios, type AuthUser, type Lote, type Propriedade } from '@/lib/api';
import Animado from '@/components/ui/Animado';
import { BarraFiltros, Diretorio, Ficha, Indicadores, montarPerfis, type Filtro, type Perfil } from './produtores/ProdutoresCorpo';

export default function ProdutoresPage() {
  const [usuarios, setUsuarios] = useState<AuthUser[]>([]);
  const [props, setProps] = useState<Propriedade[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [aberto, setAberto] = useState<Perfil | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const data = await listUsuarios('PRODUTOR');
        setUsuarios(Array.isArray(data) ? data : []);
        // fazendas e lotes só enriquecem a tela: se falharem, a lista continua
        const [p, l] = await Promise.allSettled([listPropriedades(), listLotes()]);
        if (p.status === 'fulfilled') setProps(Array.isArray(p.value) ? p.value : []);
        if (l.status === 'fulfilled') setLotes(Array.isArray(l.value) ? l.value : []);
      } catch (err: unknown) {
        setError((err as { message?: string })?.message || 'Falha ao carregar produtores.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const ps = useMemo(() => montarPerfis(usuarios, props, lotes), [usuarios, props, lotes]);

  if (loading) return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando produtores...</div>;

  return (
    <Animado>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: 700, letterSpacing: '-.01em' }}>Produtores</h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>Produtores e cooperativas agrícolas cadastradas · {usuarios.length} produtores</div>
        </div>
      </div>
      {error ? <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px' }}>{error}</div> : null}
      <Indicadores ps={ps} />
      <BarraFiltros ps={ps} filtro={filtro} setFiltro={setFiltro} busca={busca} setBusca={setBusca} />
      <Diretorio ps={ps} filtro={filtro} busca={busca} aoAbrir={setAberto} />
      <Ficha p={aberto} aoFechar={() => setAberto(null)} />
    </Animado>
  );
}
