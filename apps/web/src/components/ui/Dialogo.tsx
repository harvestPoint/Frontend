// Diálogo para confirmação, aviso ou edição curta. tom 'perigo' vira
// alertdialog (ex.: excluir). Foco preso, Esc fecha, foco volta ao gatilho.
import { useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useCamada } from './useCamada';
import './ui.css';

type Props = {
  aberto: boolean;
  titulo: string;
  descricao?: ReactNode;
  aoFechar: () => void;
  acoes: ReactNode;
  tom?: 'normal' | 'perigo';
};

export default function Dialogo({ aberto, titulo, descricao, aoFechar, acoes, tom = 'normal' }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const aoTeclar = useCamada(aberto, ref, aoFechar);
  if (!aberto) return null;
  const idTitulo = `dialogo-${titulo.replace(/\W+/g, '-').toLowerCase()}`;

  return createPortal(
    <div className="hp-camada hp-camada--centro">
      <div className="hp-veu" aria-hidden="true" onClick={aoFechar} />
      <div
        ref={ref}
        role={tom === 'perigo' ? 'alertdialog' : 'dialog'}
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descricao ? `${idTitulo}-desc` : undefined}
        data-componente="dialogo"
        className={`hp-dialogo hp-dialogo--${tom}`}
        onKeyDown={aoTeclar}
        tabIndex={-1}
      >
        <h2 id={idTitulo} className="hp-dialogo-titulo">{titulo}</h2>
        {descricao ? <div id={`${idTitulo}-desc`} className="hp-dialogo-desc">{descricao}</div> : null}
        <div className="hp-dialogo-acoes">{acoes}</div>
      </div>
    </div>,
    document.body,
  );
}
