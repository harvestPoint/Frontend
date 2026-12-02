import Animado from '@/components/ui/Animado';
import React, { useState, useEffect, useMemo } from 'react';
import { listLeituras, createLeitura, exportLeiturasCsv, listLotes, listPropriedades, listSensores, readApiError, type Leitura, type Lote, type Propriedade, type Sensor } from '@/lib/api';
import { paraNumero } from '@/lib/validacao';

import Selecao from '@/components/Selecao';
import { PainelSensores, TabelaLeituras } from './leituras/LeiturasCorpo';
import DetalheLeitura from './leituras/DetalheLeitura';
import { montarContexto } from './leituras/contexto';
export default function LeiturasPage() {
  const [leituras, setLeituras] = useState<Leitura[]>([]);
  const [sensores, setSensores] = useState<Sensor[]>([]);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [props, setProps] = useState<Propriedade[]>([]);
  const [alvo, setAlvo] = useState<{ codigo: string; leituraId?: number } | null>(null);
  const [loading, setLoading] = useState(true);
  // Só a primeira carga troca a tela por "Carregando telemetria..."; depois a
  // lista atualiza no lugar, sem a página sumir.
  const [jaCarregou, setJaCarregou] = useState(false);
  const [error, setError] = useState('');
  const [manualErro, setManualErro] = useState('');
  const [busca, setBusca] = useState('');
  const [filtroForaFaixa, setFiltroForaFaixa] = useState(false);

  // Manual Form
  const [showManual, setShowManual] = useState(false);
  const [savingManual, setSavingManual] = useState(false);
  const [selectedSensorId, setSelectedSensorId] = useState<number | ''>('');
  const [tempInput, setTempInput] = useState('28.5');
  const [umidInput, setUmidInput] = useState('65.0');

  // Simulator
  const [gerandoSimulacao, setGerandoSimulacao] = useState(false);

  async function loadData() {
    try {
      setLoading(true);
      setError('');
      const [leiturasData, sensoresData] = await Promise.all([
        listLeituras({ limit: 50 }),
        listSensores(),
      ]);
      setLeituras(Array.isArray(leiturasData) ? leiturasData : []);
      setSensores(Array.isArray(sensoresData) ? sensoresData : []);
      // lotes e fazendas só servem para dizer "de quem é" cada leitura; se falharem, a tela segue
      const [lt, pr] = await Promise.allSettled([listLotes(), listPropriedades()]);
      if (lt.status === 'fulfilled') setLotes(Array.isArray(lt.value) ? lt.value : []);
      if (pr.status === 'fulfilled') setProps(Array.isArray(pr.value) ? pr.value : []);
      if (sensoresData.length > 0 && selectedSensorId === '') {
        setSelectedSensorId(sensoresData[0].id);
      }
    } catch (err: unknown) {
      setError(readApiError(err).message || 'Falha ao carregar histórico de leituras.');
    } finally {
      setLoading(false);
      setJaCarregou(true);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSalvarManual(e: React.FormEvent) {
    e.preventDefault();
    if (savingManual) return;
    if (!selectedSensorId) {
      setManualErro('Selecione um sensor para registrar a leitura.');
      return;
    }
    // Antes um valor inválido (ou 0) virava 25 °C / 60 % sem avisar
    const temperatura = paraNumero(tempInput);
    const umidade = paraNumero(umidInput);
    if (Number.isNaN(temperatura) || temperatura < -40 || temperatura > 80) {
      setManualErro('Temperatura inválida (use um número entre -40 e 80 °C).');
      return;
    }
    if (Number.isNaN(umidade) || umidade < 0 || umidade > 100) {
      setManualErro('Umidade inválida (use um número entre 0 e 100 %).');
      return;
    }

    try {
      setSavingManual(true);
      setManualErro('');
      const nova = await createLeitura({ sensor_id: Number(selectedSensorId), temperatura, umidade });
      setLeituras((prev) => [nova, ...prev]);
      setShowManual(false);
    } catch (err: unknown) {
      setManualErro(readApiError(err).message || 'Erro ao registrar leitura.');
    } finally {
      setSavingManual(false);
    }
  }

  async function handleGerarAgora() {
    if (sensores.length === 0) {
      alert('Nenhum sensor cadastrado para gerar leitura.');
      return;
    }
    const sensor = sensores[0];
    const tempRandom = +(24 + Math.random() * 11).toFixed(1);
    const umidRandom = +(45 + Math.random() * 35).toFixed(1);

    try {
      setGerandoSimulacao(true);
      const nova = await createLeitura({
        sensor_id: sensor.id,
        codigo: sensor.codigo,
        temperatura: tempRandom,
        umidade: umidRandom,
      });
      setLeituras((prev) => [nova, ...prev]);
    } catch (err) {
      setError(`Erro ao enviar telemetria simulada: ${readApiError(err).message}`);
    } finally {
      setGerandoSimulacao(false);
    }
  }

  const { ctx, codigos } = useMemo(() => montarContexto(sensores, lotes, props, leituras), [sensores, lotes, props, leituras]);
  const filtered = leituras.filter((l) => {
    const k = ctx(l.sensor_codigo || '');
    const b = busca.toLowerCase();
    const matchBusca = [l.sensor_codigo, l.lote_nome, k.lote, k.fazenda, k.produtor, k.cultura].some((t) => (t || '').toLowerCase().includes(b));
    const matchFaixa = !filtroForaFaixa || l.temperatura > 31.0 || l.temperatura < 20.0 || l.umidade < 40.0;
    return matchBusca && matchFaixa;
  });

  const [ferramentasAbertas, setFerramentasAbertas] = useState(false);
  const visiveis = filtered;
  const ferramentas = (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'stretch', }}>
        {/* Simulador ESP-32 */}
        <div style={{ border: '1px solid var(--hp-sucesso-border)', background: 'var(--hp-bg)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--hp-accent)', display: 'inline-block' }} />
            <span style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '.08em', color: 'var(--hp-accent)' }}>
              SIMULADOR DE TELEMETRIA ESP-32
            </span>
          </div>
          <p style={{ fontSize: '13px', color: 'var(--hp-text-2)', marginTop: '10px' }}>
            Dispare um sinal de telemetria imediato para testar o gatilho automático de alertas e o motor heurístico de colheita.
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: 'auto', paddingTop: '16px' }}>
            <button
              type="button"
              disabled={gerandoSimulacao}
              onClick={handleGerarAgora}
              style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: '600', border: 'none', cursor: gerandoSimulacao ? 'not-allowed' : 'pointer' }}
            >
              <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1' }}>
                bolt
              </span>
              {gerandoSimulacao ? 'Enviando...' : 'Gerar telemetria agora'}
            </button>
          </div>
        </div>

        {/* Registro Manual */}
        {showManual ? (
          <form onSubmit={handleSalvarManual} style={{ border: '1px solid var(--hp-border)', background: 'var(--hp-surface)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '15px', fontWeight: '600' }}>
              Novo Registro Manual de Microclima
            </div>
            {manualErro ? (
              <div role="alert" style={{ fontSize: '13px', color: 'var(--hp-critico)', background: 'var(--hp-critico-bg)', borderRadius: '10px', padding: '10px 12px' }}>{manualErro}</div>
            ) : null}
            <div>
              <label htmlFor="leitura-sensor" style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px', color: 'var(--hp-text-2)' }}>
                Sensor
              </label>
              <Selecao
                id="leitura-sensor"
                altura={38}
                value={String(selectedSensorId)}
                onChange={(v) => setSelectedSensorId(Number(v))}
                placeholder="Escolha o sensor"
                opcoes={sensores.map((s) => ({ value: String(s.id), label: `${s.codigo} (${s.lote_nome || `Lote ${s.lote_id}`})` }))}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px', color: 'var(--hp-text-2)' }}>
                  Temperatura °C
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={tempInput}
                  onChange={(e) => setTempInput(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '10px', border: '1px solid var(--hp-input-border)', background: 'var(--hp-bg)', color: 'var(--hp-text)', fontSize: '13px' }}
                  required
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', marginBottom: '4px', color: 'var(--hp-text-2)' }}>
                  Umidade do Ar %
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={umidInput}
                  onChange={(e) => setUmidInput(e.target.value)}
                  style={{ width: '100%', height: '38px', padding: '0 10px', borderRadius: '10px', border: '1px solid var(--hp-input-border)', background: 'var(--hp-bg)', color: 'var(--hp-text)', fontSize: '13px' }}
                  required
                />
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
              <button
                type="submit"
                disabled={savingManual}
                style={{ height: '36px', padding: '0 16px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '10px', fontSize: '12px', fontWeight: '600', border: 'none', cursor: 'pointer' }}
              >
                {savingManual ? 'Gravando...' : 'Salvar leitura'}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ border: '1px solid var(--hp-border)', background: 'var(--hp-surface)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <div style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '15px', fontWeight: '600' }}>
              ESP-32 Endpoint Aberto
            </div>
            <p style={{ fontSize: '13px', color: 'var(--hp-text-2)', marginTop: '8px' }}>
              Seus microcontroladores podem enviar leituras diretamente via HTTP POST sem autenticação:
            </p>
            <code style={{ fontSize: '12px', padding: '8px 12px', background: 'var(--hp-surface-2)', borderRadius: '8px', color: 'var(--hp-accent)', marginTop: '8px', display: 'block', wordBreak: 'break-all' }}>
              POST /api/sensores/leitura {"{ \"codigo\": \"ESP32-01\", \"temperatura\": 29.5, \"umidade\": 65.0 }"}
            </code>
          </div>
        )}
      </div>
  );

  if (loading && !jaCarregou) {
    return <div style={{ padding: '24px', fontSize: '14px', color: 'var(--hp-text-2)' }}>Carregando telemetria...</div>;
  }

  return (
    <Animado chave={jaCarregou}>
      <div className="hp-pagina-cab">
        <div>
          <h1 style={{ margin: '0', fontFamily: "'Plus Jakarta Sans', Inter, sans-serif", fontSize: '28px', lineHeight: '34px', fontWeight: '700', letterSpacing: '-.01em' }}>
            Leituras IoT
          </h1>
          <div style={{ fontSize: '12px', color: 'var(--hp-text-2)', marginTop: '4px' }}>
            Histórico de telemetria recebida via ESP-32 · {leituras.length} leituras recentes
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            onClick={exportLeiturasCsv}
            style={{ height: '40px', padding: '0 14px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-surface)', border: '1px solid var(--hp-input-border)', borderRadius: '12px', fontSize: '13px', fontWeight: '600', color: 'var(--hp-text)', cursor: 'pointer' }}
          >
            <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1' }}>
              download
            </span>
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={() => {
              // o formulário fica no painel de integração: abre o painel e rola até ele
              const abrir = !showManual;
              setShowManual(abrir);
              if (abrir) {
                setFerramentasAbertas(true);
                requestAnimationFrame(() => document.getElementById('ferramentas-esp')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
              }
            }}
            style={{ height: '40px', padding: '0 16px', display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--hp-accent)', color: '#FFFFFF', borderRadius: '12px', fontSize: '13px', fontWeight: '600', border: 'none', cursor: 'pointer' }}
          >
            <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1' }}>
              {showManual ? 'close' : 'add'}
            </span>
            {showManual ? 'Fechar Registro' : 'Registro manual'}
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '16px', background: 'var(--hp-critico-bg)', color: 'var(--hp-critico)', borderRadius: '12px', margin: '16px 0' }}>
          {error}
        </div>
      )}

      <PainelSensores leituras={leituras} codigos={codigos} ctx={ctx} aoAbrir={(codigo) => setAlvo({ codigo })} />

      {/* Barra de Filtro */}
      <div className="hp-barra-filtros">
        <div style={{ flex: '1', minWidth: '0', height: '44px', border: '1px solid var(--hp-input-border)', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px' }}>
          <span style={{ fontFamily: "'Material Symbols Outlined'", fontSize: '18px', lineHeight: '1', color: 'var(--hp-text-3)' }}>
            search
          </span>
          <input
            type="text"
            placeholder="Buscar por lote, fazenda, produtor, cultura ou sensor..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            style={{ width: '100%', border: 'none', background: 'transparent', outline: 'none', fontSize: '14px', color: 'var(--hp-text)' }}
          />
        </div>
        <button
          type="button"
          onClick={() => setFiltroForaFaixa(!filtroForaFaixa)}
          style={{
            height: '36px',
            padding: '0 14px',
            borderRadius: '18px',
            border: `1px solid ${filtroForaFaixa ? 'var(--hp-critico)' : 'var(--hp-input-border)'}`,
            background: filtroForaFaixa ? 'var(--hp-critico-bg)' : 'transparent',
            color: filtroForaFaixa ? 'var(--hp-critico)' : 'var(--hp-text-2)',
            fontSize: '12px',
            fontWeight: '600',
            cursor: 'pointer',
          }}
        >
          {filtroForaFaixa ? '✓ Apenas Fora da Faixa' : 'Mostrar Fora da Faixa'}
        </button>
      </div>

      {/* key: volta para a página 1 quando a busca ou o filtro mudam */}
      <TabelaLeituras key={`${busca}|${filtroForaFaixa}`} linhas={visiveis} ctx={ctx} aoAbrir={(codigo, leituraId) => setAlvo({ codigo, leituraId })} />
      <DetalheLeitura alvo={alvo} leituras={leituras} ctx={ctx} aoFechar={() => setAlvo(null)} />

      {/* Integração e testes: cartão com explicação e botão claro para abrir */}
      <section className="hp-li-integracao" data-aberto={ferramentasAbertas || undefined}>
        <div className="hp-li-int-cab">
          <span className="hp-li-int-ic" aria-hidden="true"><span className="hp-ic">developer_board</span></span>
          <div>
            <h2>Integração e testes do ESP-32</h2>
            <p>Gere uma leitura de teste, registre uma leitura à mão ou veja o endereço para configurar o seu ESP-32.</p>
          </div>
          <button type="button" className="hp-li-int-bt" aria-expanded={ferramentasAbertas} aria-controls="ferramentas-esp" onClick={() => setFerramentasAbertas((v) => !v)}>
            {ferramentasAbertas ? 'Fechar ferramentas' : 'Abrir ferramentas'}<span className="hp-ic" aria-hidden="true">expand_more</span>
          </button>
        </div>
        {ferramentasAbertas ? <div id="ferramentas-esp" className="hp-li-int-corpo">{ferramentas}</div> : null}
      </section>
    </Animado>
  );
}
