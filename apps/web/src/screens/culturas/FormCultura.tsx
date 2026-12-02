// Formulário de cultura numa gaveta, com prévia visual das faixas ideais (mesmas regras de validação de antes).
import type { CSSProperties } from 'react';
import Gaveta from '@/components/ui/Gaveta';
import Botao from '@/components/ui/Botao';
import type { Cultura } from '@/lib/api';

export type ValsCultura = { nome: string; ciclo: string; tMin: string; tMax: string; uMin: string; uMax: string };
const n = (s: string) => Number(String(s).replace(',', '.'));

/** barra com a faixa ideal dentro da escala (ex.: 0–45 °C) */
export function BarraFaixa({ min, max, escala, unidade, atual, cor }: { min: number; max: number; escala: [number, number]; unidade: string; atual?: number | null; cor: string }) {
  const p = (v: number) => Math.min(100, Math.max(0, ((v - escala[0]) / (escala[1] - escala[0])) * 100));
  const ok = Number.isFinite(min) && Number.isFinite(max) && min <= max;
  return (
    <div className="hp-cu-faixa" style={{ '--cor': cor } as CSSProperties}>
      <div className="hp-cu-faixa-trilho">
        {ok ? <i data-gsap="faixa" style={{ left: `${p(min)}%`, width: `${p(max) - p(min)}%` }} /> : null}
        {atual != null && Number.isFinite(atual) ? <b className="hp-cu-faixa-atual" data-fora={(atual < min || atual > max) || undefined} style={{ left: `${p(atual)}%` }} title={`Agora: ${atual.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unidade}`} /> : null}
      </div>
      <div className="hp-cu-faixa-esc"><span>{escala[0]}{unidade}</span>{ok ? <em>{min.toLocaleString('pt-BR')}–{max.toLocaleString('pt-BR')} {unidade}</em> : <em>—</em>}<span>{escala[1]}{unidade}</span></div>
    </div>
  );
}

export default function FormCultura({ aberta, editando, vals, setVal, erro, salvando, aoFechar, aoSalvar }: {
  aberta: boolean; editando: Cultura | null; vals: ValsCultura; setVal: (k: keyof ValsCultura, v: string) => void;
  erro: string; salvando: boolean; aoFechar: () => void; aoSalvar: () => void;
}) {
  return (
    <Gaveta aberta={aberta} titulo={editando ? `Editar ${editando.nome}` : 'Nova cultura'} aoFechar={aoFechar} largura={500}
      rodape={<><Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao><Botao variante="primario" icone="check" carregando={salvando} onClick={aoSalvar}>{editando ? 'Salvar alterações' : 'Salvar cultura'}</Botao></>}>
      <form className="hp-cu-form" noValidate onSubmit={(e) => { e.preventDefault(); aoSalvar(); }}>
        {erro ? <div role="alert" className="hp-cu-form-erro">{erro}</div> : null}
        <label><span>Cultura e variedade</span><input value={vals.nome} onChange={(e) => setVal('nome', e.target.value)} placeholder="Ex.: Uva Crimson Seedless" /></label>
        <label><span>Ciclo médio (dias, do plantio/poda à colheita)</span><input type="number" min={1} value={vals.ciclo} onChange={(e) => setVal('ciclo', e.target.value)} /></label>
        <fieldset>
          <legend><span className="hp-ic" aria-hidden="true">thermostat</span>Temperatura ideal do ar (°C)</legend>
          <div className="hp-cu-form-2">
            <label><span>Mínima</span><input inputMode="decimal" value={vals.tMin} onChange={(e) => setVal('tMin', e.target.value)} /></label>
            <label><span>Máxima</span><input inputMode="decimal" value={vals.tMax} onChange={(e) => setVal('tMax', e.target.value)} /></label>
          </div>
          <BarraFaixa min={n(vals.tMin)} max={n(vals.tMax)} escala={[0, 45]} unidade="°C" cor="var(--hp-temp)" />
        </fieldset>
        <fieldset>
          <legend><span className="hp-ic" aria-hidden="true">humidity_percentage</span>Umidade relativa ideal (%)</legend>
          <div className="hp-cu-form-2">
            <label><span>Mínima</span><input inputMode="decimal" value={vals.uMin} onChange={(e) => setVal('uMin', e.target.value)} /></label>
            <label><span>Máxima</span><input inputMode="decimal" value={vals.uMax} onChange={(e) => setVal('uMax', e.target.value)} /></label>
          </div>
          <BarraFaixa min={n(vals.uMin)} max={n(vals.uMax)} escala={[0, 100]} unidade="%" cor="var(--hp-precip)" />
        </fieldset>
        <p className="hp-cu-form-dica"><span className="hp-ic" aria-hidden="true">info</span>Essas faixas são usadas para dizer se cada lote está dentro do ideal e para os alertas.</p>
        <button type="submit" hidden />
      </form>
    </Gaveta>
  );
}
