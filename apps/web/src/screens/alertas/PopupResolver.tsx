// Popup de resolver: resumo do alerta, como foi resolvido + descrição, e a opção de resolver junto
// as outras ocorrências iguais (mesmo tipo no mesmo lote). Depois de confirmar, o aviso traz "Desfazer".
import { useState } from 'react';
import type { Alerta } from '@/lib/api';
import Dialogo from '@/components/ui/Dialogo';
import Botao from '@/components/ui/Botao';
import { ACOES_RESOLUCAO, type EstadoAlertas, prioridadeDe, quando } from './useAlertas';
import { ChipLote, SeloPrioridade, TextoAlerta } from './Pecas';

export default function PopupResolver({ e, itens, aoFechar }: { e: EstadoAlertas; itens: Alerta[] | null; aoFechar: () => void }) {
  if (!itens || itens.length === 0) return null;
  // key: o formulário recomeça limpo a cada alerta aberto
  return <Formulario key={itens.map((a) => a.id).join('-')} e={e} itens={itens} aoFechar={aoFechar} />;
}

function Formulario({ e, itens, aoFechar }: { e: EstadoAlertas; itens: Alerta[]; aoFechar: () => void }) {
  const a = itens[0];
  // outras ocorrências abertas do mesmo alerta no mesmo lote
  const irmaos = e.alertas.filter((x) => !x.resolvido && x.tipo === a.tipo && x.lote_id === a.lote_id && !itens.some((i) => i.id === x.id));
  const [acao, setAcao] = useState('');
  const [descricao, setDescricao] = useState('');
  const [junto, setJunto] = useState(true);
  const [tentou, setTentou] = useState(false);
  const alvo = junto ? [...itens, ...irmaos] : itens;
  const enviando = alvo.some((x) => e.resolvendo.includes(x.id));
  const precisaDescricao = acao === 'OUTRO';
  const erroAcao = tentou && !acao ? 'Escolha como o alerta foi resolvido.' : '';
  const erroDesc = tentou && precisaDescricao && descricao.trim().length < 5 ? 'Descreva o que foi feito (mínimo 5 letras).' : '';

  const confirmar = async () => {
    setTentou(true);
    if (!acao || (precisaDescricao && descricao.trim().length < 5)) return;
    const ok = await e.resolver(alvo.map((x) => x.id), { acao, descricao: descricao.trim() });
    if (ok) aoFechar();
  };

  return (
    <Dialogo
      aberto
      titulo={alvo.length > 1 ? `Resolver ${alvo.length} alertas` : 'Resolver alerta'}
      aoFechar={aoFechar}
      descricao={
        <div className="hp-al-resolver" data-alertas="popup-resolver">
          <div className="hp-al-resolver-resumo">
            <div className="hp-al-resolver-selos">
              <SeloPrioridade prioridade={prioridadeDe(a.tipo)} />
              <ChipLote alerta={a} />
              <span className="hp-al-resolver-quando">{quando(a.data_hora)}</span>
            </div>
            <TextoAlerta alerta={a} />
          </div>

          {irmaos.length > 0 ? (
            <label className="hp-al-junto">
              <input type="checkbox" checked={junto} onChange={(ev) => setJunto(ev.target.checked)} />
              <span>Resolver também as outras <strong>{irmaos.length}</strong> {irmaos.length === 1 ? 'ocorrência' : 'ocorrências'} deste alerta no {a.lote_nome || 'lote'}</span>
            </label>
          ) : null}

          <fieldset className="hp-al-resolver-acoes" aria-describedby={erroAcao ? 'resolver-acao-erro' : undefined}>
            <legend>Como foi resolvido? <span aria-hidden="true">*</span></legend>
            <div className="hp-al-resolver-opcoes">
              {ACOES_RESOLUCAO.map((op) => (
                <label key={op.id} className="hp-al-opcao" data-marcada={acao === op.id || undefined}>
                  <input type="radio" name="acao-resolucao" value={op.id} checked={acao === op.id} onChange={() => setAcao(op.id)} />
                  <span className="hp-ic" aria-hidden="true">{op.icone}</span>
                  <span>{op.rotulo}</span>
                </label>
              ))}
            </div>
            {erroAcao ? <p id="resolver-acao-erro" className="hp-al-erro" role="alert">{erroAcao}</p> : null}
          </fieldset>

          <label className="hp-al-resolver-desc">
            <span>Descrição {precisaDescricao ? <span aria-hidden="true">*</span> : <em>(opcional)</em>}</span>
            <textarea
              value={descricao}
              onChange={(ev) => setDescricao(ev.target.value)}
              rows={3}
              maxLength={500}
              placeholder="Ex.: Irrigação do lote ligada por 40 min às 15h; umidade voltou a 52%."
              aria-invalid={!!erroDesc || undefined}
              aria-describedby={erroDesc ? 'resolver-desc-erro' : undefined}
            />
            <small>{descricao.length}/500</small>
            {erroDesc ? <p id="resolver-desc-erro" className="hp-al-erro" role="alert">{erroDesc}</p> : null}
          </label>
          <p className="hp-al-resolver-nota"><span className="hp-ic" aria-hidden="true">undo</span>Dá para desfazer depois: pelo aviso que aparece ou em Resolvidos › Reabrir.</p>
        </div>
      }
      acoes={
        <>
          <Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
          <Botao variante="primario" icone="task_alt" carregando={enviando} onClick={confirmar}>
            {alvo.length > 1 ? `Confirmar ${alvo.length} resolvidos` : 'Confirmar resolução'}
          </Botao>
        </>
      }
    />
  );
}
