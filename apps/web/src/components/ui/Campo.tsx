// Campo de formulário: rótulo sempre visível, ajuda e erro junto do campo.
// O filho é o controle (<input>, <textarea> ou <Selecao>); este componente
// liga id, aria-describedby, aria-invalid e aria-required nele.
import { cloneElement, isValidElement, type ReactElement } from 'react';
import './ui.css';

type Props = {
  id: string;
  rotulo: string;
  ajuda?: string;
  erro?: string;
  obrigatorio?: boolean;
  opcional?: boolean;
  /** Ícone Material Symbols dentro da caixa (só para <input>) */
  icone?: string;
  children: ReactElement<Record<string, unknown>>;
};

export default function Campo({ id, rotulo, ajuda, erro, obrigatorio = false, opcional = false, icone, children }: Props) {
  const idAjuda = ajuda ? `${id}-ajuda` : undefined;
  const idErro = erro ? `${id}-erro` : undefined;
  const descritoPor = [idAjuda, idErro].filter(Boolean).join(' ') || undefined;
  const controle = isValidElement(children)
    ? cloneElement(children, {
        id,
        'aria-describedby': descritoPor,
        'aria-invalid': erro ? true : undefined,
        'aria-required': obrigatorio || undefined,
        invalido: typeof children.type !== 'string' ? Boolean(erro) : undefined,
      })
    : children;
  const ehNativo = isValidElement(children) && typeof children.type === 'string';

  return (
    <div className={`hp-campo${erro ? ' erro' : ''}`}>
      <label className="hp-campo-rotulo" htmlFor={id}>
        {rotulo}
        {obrigatorio ? <span className="hp-campo-marca" aria-hidden="true"> *</span> : null}
        {opcional ? <span className="hp-campo-opcional"> (opcional)</span> : null}
      </label>
      {ehNativo ? (
        <div className="hp-campo-caixa">
          {icone ? <span className="hp-ic" aria-hidden="true">{icone}</span> : null}
          {controle}
        </div>
      ) : (
        controle
      )}
      {ajuda ? <div id={idAjuda} className="hp-campo-ajuda">{ajuda}</div> : null}
      {erro ? (
        <div id={idErro} className="hp-campo-erro">
          <span className="hp-ic" aria-hidden="true">error</span>
          {erro}
        </div>
      ) : null}
    </div>
  );
}
