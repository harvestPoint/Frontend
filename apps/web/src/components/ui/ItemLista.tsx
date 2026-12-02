// Item de lista rica: identificador, metadados, estado e ação.
// A parte principal é um <a> (href) ou <button> (aoClicar), nunca um div clicável.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import './ui.css';

type Props = {
  titulo: ReactNode;
  meta?: ReactNode[];
  estado?: ReactNode;
  acoes?: ReactNode;
  href?: string;
  aoClicar?: () => void;
};

export default function ItemLista({ titulo, meta, estado, acoes, href, aoClicar }: Props) {
  const corpo = (
    <>
      <span className="hp-item-titulo">{titulo}</span>
      {meta && meta.length > 0 ? (
        <span className="hp-item-meta">
          {meta.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </span>
      ) : null}
    </>
  );
  return (
    <div className="hp-item" role="listitem">
      {href ? (
        <Link to={href} className="hp-item-principal">{corpo}</Link>
      ) : (
        <button type="button" className="hp-item-principal" onClick={aoClicar}>{corpo}</button>
      )}
      {estado ? <div className="hp-item-estado">{estado}</div> : null}
      {acoes ? <div className="hp-item-acoes">{acoes}</div> : null}
    </div>
  );
}
