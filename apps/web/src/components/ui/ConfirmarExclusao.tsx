// Popup de confirmação de exclusão (substitui o window.confirm do navegador).
// Fecha sozinho quando aoConfirmar termina sem erro; enquanto exclui, os botões ficam travados.
import { useState, type ReactNode } from 'react';
import Dialogo from './Dialogo';
import Botao from './Botao';

type Props = {
  aberto: boolean;
  titulo: string;
  texto: ReactNode;
  rotuloBotao: string;
  aoFechar: () => void;
  aoConfirmar: () => Promise<void>;
};

export default function ConfirmarExclusao({ aberto, titulo, texto, rotuloBotao, aoFechar, aoConfirmar }: Props) {
  const [excluindo, setExcluindo] = useState(false);
  const confirmar = async () => {
    setExcluindo(true);
    try {
      await aoConfirmar();
      aoFechar();
    } finally {
      setExcluindo(false);
    }
  };
  return (
    <Dialogo
      aberto={aberto}
      tom="perigo"
      titulo={titulo}
      aoFechar={() => { if (!excluindo) aoFechar(); }}
      descricao={<>{texto} <strong>Essa ação não pode ser desfeita.</strong></>}
      acoes={
        <>
          <Botao variante="fantasma" onClick={aoFechar} disabled={excluindo}>Cancelar</Botao>
          <Botao variante="perigo" icone="delete" carregando={excluindo} onClick={() => void confirmar()}>{rotuloBotao}</Botao>
        </>
      }
    />
  );
}
