// Gerado a partir do design aprovado no Claude Design (HarvestPoint.dc.html)
// e adaptado para React + TypeScript + Tailwind pelo pipeline de migração.
import Animado from '@/components/ui/Animado';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import LotesVazioState from '@/components/LotesVazioState';
import Dialogo from '@/components/ui/Dialogo';
import Botao from '@/components/ui/Botao';
import { useAvisos } from '@/components/ui/avisosContexto';
import { LotesCartoes, LotesResumo, LotesTabela } from './lotes/LotesListagem';
import { useProperty } from '@/contexts/PropertyContext';
import Selecao from '@/components/Selecao';
import {
  createLote,
  deleteLote,
  listCulturas,
  listLotes,
  readApiError,
  statusLoteLabel,
  STATUS_LOTE,
  updateLote,
  type Cultura,
  type Lote,
} from '@/lib/api';

// "variedade" saiu do formulário: o banco não tem coluna para ela e o valor
// digitado era descartado (depois de salvar, a tela mostrava o nome da cultura).
type FormState = {
  codigo: string;
  propriedade_id: string;
  cultura: string;
  area_ha: string;
  data_plantio: string;
  sensor_vinculado: string;
  status: string;
};

const emptyForm = (propriedadeId: number | null | undefined): FormState => ({
  codigo: '',
  propriedade_id: propriedadeId ? String(propriedadeId) : '',
  cultura: '',
  area_ha: '',
  data_plantio: '',
  sensor_vinculado: '',
  status: 'ATIVO',
});

const iconBtn: React.CSSProperties = {
  fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1', color: 'var(--hp-text-2)',
  cursor: 'pointer', border: 'none', background: 'transparent', padding: '6px', borderRadius: '8px',
};


export default function LotesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { propriedades, selectedId } = useProperty();
  const { avisar } = useAvisos();
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [culturas, setCulturas] = useState<Cultura[]>([]);
  const [busca, setBusca] = useState('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Lote | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(selectedId));
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const load = useCallback(async () => {
    setCarregando(true);
    try {
      setLotes(await listLotes());
    } catch (err) {
      setErro(readApiError(err).message || 'Não foi possível carregar os lotes');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void load();
    listCulturas().then(setCulturas).catch(() => setCulturas([]));
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setErro('');
    setForm(emptyForm(selectedId ?? propriedades[0]?.id));
    setDrawerOpen(true);
  };

  const openEdit = useCallback((lote: Lote) => {
    setEditing(lote);
    setErro('');
    setForm({
      codigo: lote.codigo,
      propriedade_id: lote.propriedade_id ? String(lote.propriedade_id) : '',
      // sem cultura o backend manda "Não definida"; isso não pode virar cultura nova
      cultura: lote.cultura_id ? lote.cultura : '',
      area_ha: String(lote.area_ha ?? ''),
      data_plantio: lote.data_plantio || '',
      sensor_vinculado: lote.sensor_vinculado || '',
      status: STATUS_LOTE[(lote.status || '').toUpperCase()] ? (lote.status || '').toUpperCase() : 'ATIVO',
    });
    setDrawerOpen(true);
  }, []);

  // O botão "Editar" do detalhe do lote chega aqui como /lotes?editar=ID
  const editarId = searchParams.get('editar');
  useEffect(() => {
    if (!editarId || lotes.length === 0) return;
    const alvo = lotes.find((l) => String(l.id) === editarId);
    if (alvo) openEdit(alvo);
    setSearchParams({}, { replace: true });
  }, [editarId, lotes, openEdit, setSearchParams]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditing(null);
  };

  const onField = (key: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (salvando) return; // evita envio duplicado (duplo clique ou Enter repetido)
    setErro('');
    const parsedArea = Number(String(form.area_ha).replace(',', '.'));
    if (!form.codigo.trim()) return setErro('Informe o código do lote.');
    if (!form.propriedade_id) return setErro('Escolha a propriedade do lote.');
    if (!(parsedArea > 0)) return setErro('Informe uma área maior que zero, em hectares.');
    const payload = {
      codigo: form.codigo.trim(),
      propriedade_id: Number(form.propriedade_id),
      cultura: form.cultura,
      area_ha: parsedArea,
      data_plantio: form.data_plantio || null,
      sensor_vinculado: form.sensor_vinculado.trim() || null,
      status: form.status,
    };
    setSalvando(true);
    try {
      if (editing) await updateLote(editing.id, payload);
      else await createLote(payload);
      closeDrawer();
      await load();
    } catch (err) {
      const apiErr = readApiError(err);
      setErro(apiErr.details?.join(' ') || apiErr.message || 'Não foi possível salvar o lote');
    } finally {
      setSalvando(false);
    }
  };

  // Excluir: abre o popup de confirmação do sistema (antes era a caixinha do navegador)
  const [paraExcluir, setParaExcluir] = useState<Lote | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const excluir = (lote: Lote) => setParaExcluir(lote);
  const confirmarExclusao = async () => {
    if (!paraExcluir) return;
    setExcluindo(true);
    try {
      await deleteLote(paraExcluir.id);
      avisar({ tipo: 'sucesso', texto: `${paraExcluir.codigo} foi excluído.` });
      setParaExcluir(null);
      await load();
    } catch (err) {
      avisar({ tipo: 'erro', texto: readApiError(err).message || 'Não foi possível excluir o lote.' });
    } finally {
      setExcluindo(false);
    }
  };

  const [filtroPropriedade, setFiltroPropriedade] = useState('TODAS');
  // Padrão: lotes em andamento (finalizado some da lista; aparece escolhendo Finalizado ou Todos)
  const [filtroStatus, setFiltroStatus] = useState('EM_ANDAMENTO');
  const [compacto, setCompacto] = useState(false);
  const acoesLote = { aoVer: (l: Lote) => navigate(`/lotes/${l.id}`), aoEditar: openEdit, aoExcluir: excluir };

  const propriedadesDisponiveis = useMemo(() => {
    return Array.from(new Set(lotes.map((l) => l.propriedade).filter(Boolean)));
  }, [lotes]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return lotes.filter((l) => {
      const matchBusca =
        !q ||
        [l.codigo, l.cultura, l.propriedade]
          .filter(Boolean)
          .some((v) => v.toLowerCase().includes(q));

      const matchProp =
        filtroPropriedade === 'TODAS' ||
        l.propriedade === filtroPropriedade;

      const matchStatus =
        filtroStatus === 'TODOS' ||
        (filtroStatus === 'EM_ANDAMENTO' ? (l.status || '').toUpperCase() !== 'FINALIZADO' : (l.status || '').toUpperCase() === filtroStatus);

      return matchBusca && matchProp && matchStatus;
    });
  }, [lotes, busca, filtroPropriedade, filtroStatus]);

  const exportarLotes = () => {
    const headers = ['Código', 'Propriedade', 'Cultura', 'Área (ha)', 'Plantio', 'Status'];
    const rows = filtrados.map((l) => [
      `"${l.codigo}"`,
      `"${l.propriedade}"`,
      `"${l.cultura}"`,
      `"${l.area_ha}"`,
      `"${l.data_plantio || ''}"`,
      `"${statusLoteLabel(l.status)}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `lotes_harvestpoint_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const inputBox: React.CSSProperties = {
    height: '44px',
    border: '1px solid var(--hp-input-border)',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    padding: '0 12px',
    fontSize: '14px',
    width: '100%',
    background: 'transparent',
    color: 'var(--hp-text)',
    outline: 'none',
  };

  if (!carregando && lotes.length === 0 && !drawerOpen) {
    return <LotesVazioState onNovoLote={openCreate} />;
  }

  return (
    <Animado chave={carregando}>
      <div style={{ display: 'flex', gap: '24px', alignItems: 'flex-start' }}>
        <div className="hp-lt" style={{ flex: '1', minWidth: '0', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '24px' }}>
            <div>
              <h1 style={{ margin: '0', fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: '700', letterSpacing: '-.01em' }}>
                Lotes / Talhões
              </h1>
              <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>
                Divisão produtiva por propriedade · {lotes.length} registro{lotes.length === 1 ? '' : 's'}
              </div>
            </div>
            <button type="button" style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', border: 'none', borderRadius: '12px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }} onClick={openCreate}>
              <span aria-hidden="true" style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1' }}>
                add
              </span>
              Novo lote
            </button>
          </div>
          <LotesResumo lotes={lotes} culturas={culturas} />
          {erro && !drawerOpen ? (
            <div style={{ fontSize: '13px', color: 'var(--hp-critico)' }}>{erro}</div>
          ) : null}
          <div style={{ minHeight: '64px', background: 'var(--hp-surface)', border: '1px solid var(--hp-border)', borderRadius: '16px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px 12px', padding: '10px 16px' }}>
            <div style={{ flex: '1 1 260px', minWidth: '0', height: '44px', border: '1px solid var(--hp-input-border)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px' }}>
              <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1', color: 'var(--hp-text-3)' }}>
                search
              </span>
              <input
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por código, cultura ou variedade"
                style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', fontSize: '14px', color: 'var(--hp-text)' }}
              />
            </div>
            <Selecao
              variante="filtro"
              ariaLabel="Filtrar por propriedade"
              value={filtroPropriedade}
              onChange={setFiltroPropriedade}
              opcoes={[{ value: 'TODAS', label: 'Todas as Propriedades' }, ...propriedadesDisponiveis.map((p) => ({ value: p, label: p }))]}
            />
            <Selecao
              variante="filtro"
              ariaLabel="Filtrar por status"
              value={filtroStatus}
              onChange={setFiltroStatus}
              opcoes={[{ value: 'EM_ANDAMENTO', label: 'Em andamento' }, { value: 'TODOS', label: 'Todos os Status' }, ...Object.entries(STATUS_LOTE).map(([valor, rotulo]) => ({ value: valor, label: rotulo }))]}
            />
            <div style={{ width: '1px', height: '28px', background: 'var(--hp-border)' }} />
            <button
              type="button"
              title={compacto ? 'Ver em cartões' : 'Ver em lista'}
              aria-label={compacto ? 'Ver em cartões' : 'Ver em lista'}
              aria-pressed={compacto}
              style={{ ...iconBtn, fontSize: '20px', color: compacto ? 'var(--hp-accent)' : 'var(--hp-text-2)', background: compacto ? 'var(--hp-accent-soft)' : 'transparent' }}
              onClick={() => setCompacto((c) => !c)}
            >
              {compacto ? 'grid_view' : 'view_list'}
            </button>
            <button
              type="button"
              title="Exportar lotes (CSV)"
              aria-label="Exportar lotes (CSV)"
              style={{ ...iconBtn, fontSize: '20px' }}
              onClick={exportarLotes}
            >
              download
            </button>
          </div>
          {/* Padrão: cartões por talhão. O botão de visualização alterna para a lista (tabela). */}
          {compacto
            ? <LotesTabela filtrados={filtrados} total={lotes.length} culturas={culturas} compacto={false} acoes={acoesLote} />
            : <LotesCartoes filtrados={filtrados} total={lotes.length} culturas={culturas} acoes={acoesLote} />}
        </div>
        {Boolean(drawerOpen) && (
          <React.Fragment>
            {/* Véu: a gaveta abre por cima da lista, que mantém a largura inteira */}
            <div aria-hidden="true" onClick={closeDrawer} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,12,8,.42)' }} />
            <form
              onSubmit={(e) => void salvar(e)}
              onKeyDown={(e) => { if (e.key === 'Escape' && !e.nativeEvent.defaultPrevented) closeDrawer(); }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="lote-form-titulo"
              style={{ position: 'fixed', top: '12px', right: '12px', bottom: '12px', zIndex: 61, width: 'min(480px, calc(100vw - 24px))', background: 'var(--hp-surface)', border: '1px solid var(--hp-border)', borderRadius: '16px', boxShadow: '-12px 0 48px rgba(0,0,0,.28)', display: 'flex', flexDirection: 'column' }}
            >
              <div style={{ padding: '20px', borderBottom: '1px solid var(--hp-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h2 id="lote-form-titulo" style={{ margin: 0, fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '20px', lineHeight: '28px', fontWeight: '700' }}>
                  {editing ? 'Editar lote' : 'Novo lote'}
                </h2>
                <button type="button" style={{ ...iconBtn, fontSize: '20px' }} onClick={closeDrawer} aria-label="Fechar formulário">
                  close
                </button>
              </div>
              <div style={{ flex: '1', minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: '20px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {erro ? <div role="alert" style={{ fontSize: '13px', color: 'var(--hp-critico)' }}>{erro}</div> : null}
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.08em', color: 'var(--hp-text-3)', marginBottom: '12px' }}>
                    IDENTIFICAÇÃO
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div>
                      <label htmlFor="lote-codigo" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        Código do lote
                      </label>
                      <input id="lote-codigo" style={inputBox} placeholder="Ex.: Lote D4" value={form.codigo} onChange={onField('codigo')} />
                    </div>
                    <div>
                      <label htmlFor="lote-propriedade" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        Propriedade
                      </label>
                      {/* Lista em vez de texto livre: antes um erro de digitação criava uma propriedade nova
                          e, na edição, a troca de propriedade nem era gravada. */}
                      <Selecao
                        id="lote-propriedade"
                        value={String(form.propriedade_id)}
                        onChange={(v) => setForm((f) => ({ ...f, propriedade_id: v }))}
                        placeholder="Escolha a propriedade"
                        opcoes={propriedades.map((p) => ({ value: String(p.id), label: p.nome }))}
                      />
                    </div>
                    <div>
                      <label htmlFor="lote-cultura" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        Cultura
                      </label>
                      <Selecao
                        id="lote-cultura"
                        value={form.cultura}
                        onChange={(v) => setForm((f) => ({ ...f, cultura: v }))}
                        opcoes={[
                          { value: '', label: 'Sem cultura definida' },
                          ...(form.cultura && !culturas.some((c) => c.nome === form.cultura) ? [{ value: form.cultura, label: form.cultura }] : []),
                          ...culturas.map((c) => ({ value: c.nome, label: c.nome })),
                        ]}
                      />
                    </div>
                  </div>
                </div>
                <div style={{ height: '1px', background: 'var(--hp-border)' }} />
                <div>
                  <div style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.08em', color: 'var(--hp-text-3)', marginBottom: '12px' }}>
                    PLANTIO
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                      <div>
                        <label htmlFor="lote-area" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                          Área (ha)
                        </label>
                        <input id="lote-area" style={inputBox} inputMode="decimal" placeholder="0,0" value={form.area_ha} onChange={onField('area_ha')} />
                      </div>
                      <div>
                        <label htmlFor="lote-plantio" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                          Data de plantio
                        </label>
                        <input id="lote-plantio" type="date" style={inputBox} value={form.data_plantio} onChange={onField('data_plantio')} />
                      </div>
                    </div>
                    <div>
                      <label htmlFor="lote-sensor" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        Sensor vinculado
                      </label>
                      <input id="lote-sensor" style={inputBox} placeholder="Ex.: 24:6F:28:AB:CD:01" value={form.sensor_vinculado} onChange={onField('sensor_vinculado')} />
                      <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '6px' }}>
                        Código do ESP32. Para tirar ou trocar um sensor de lote, use Cadastros › Sensores.
                      </div>
                    </div>
                    <div>
                      <label htmlFor="lote-status" style={{ display: 'block', fontSize: '13px', fontWeight: '600', marginBottom: '6px' }}>
                        Status
                      </label>
                      <Selecao
                        id="lote-status"
                        value={form.status}
                        onChange={(v) => setForm((f) => ({ ...f, status: v }))}
                        opcoes={Object.entries(STATUS_LOTE).map(([valor, rotulo]) => ({ value: valor, label: rotulo }))}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div style={{ padding: '16px 20px', borderTop: '1px solid var(--hp-border)', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', border: '1px solid var(--hp-input-border)', background: 'transparent', color: 'var(--hp-text)', borderRadius: '12px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }} onClick={closeDrawer}>
                  Cancelar
                </button>
                <button type="submit" disabled={salvando} style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', background: 'var(--hp-accent)', color: '#FFFFFF', border: 'none', borderRadius: '12px', fontSize: '13px', fontWeight: '600', cursor: salvando ? 'progress' : 'pointer', opacity: salvando ? 0.7 : 1 }}>
                  {salvando ? 'Salvando...' : 'Salvar lote'}
                </button>
              </div>
            </form>
          </React.Fragment>
        )}
      </div>
      <Dialogo
        aberto={!!paraExcluir}
        tom="perigo"
        titulo={`Excluir ${paraExcluir?.codigo ?? 'lote'}?`}
        aoFechar={() => { if (!excluindo) setParaExcluir(null); }}
        descricao={paraExcluir ? (
          <>
            O lote <strong>{paraExcluir.codigo}</strong> ({paraExcluir.cultura} · {paraExcluir.area_ha} ha · {paraExcluir.propriedade}) será removido.
            {' '}Junto com ele são apagados os sensores do lote, as leituras, os alertas e as recomendações de colheita. <strong>Essa ação não pode ser desfeita.</strong>
          </>
        ) : null}
        acoes={
          <>
            <Botao variante="fantasma" onClick={() => setParaExcluir(null)} disabled={excluindo}>Cancelar</Botao>
            <Botao variante="perigo" icone="delete" carregando={excluindo} onClick={() => void confirmarExclusao()}>Excluir lote</Botao>
          </>
        }
      />
    </Animado>
  );
}