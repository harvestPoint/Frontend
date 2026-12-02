// Pop-up para escrever um e-mail ao produtor antes de abrir no Outlook.
// Modelos prontos preenchem assunto e mensagem; o envio abre o Outlook (aplicativo ou web) já com tudo escrito.
// Nada é enviado pelo HarvestPoint: quem envia é o Outlook do usuário.
import { useEffect, useState } from 'react';
import Dialogo from '@/components/ui/Dialogo';
import Botao from '@/components/ui/Botao';
import { useAvisos } from '@/components/ui/avisosContexto';
import type { Perfil } from './ProdutoresCorpo';

const primeiro = (n: string) => (n || '').split(/\s+/)[0] || '';
function modelos(p: Perfil) {
  const nome = primeiro(p.u.nome);
  const faz = p.fazendas[0]?.nome || p.u.propriedade || 'sua fazenda';
  return [
    { id: 'livre', r: 'Em branco', assunto: '', corpo: `Olá, ${nome},\n\n\n\nAtenciosamente,\nEquipe HarvestPoint` },
    { id: 'alerta', r: 'Alerta nos lotes', assunto: `Alertas ativos em ${faz}`, corpo: `Olá, ${nome},\n\nIdentificamos ${p.alertas || 'alguns'} alerta(s) ativo(s) nos lotes de ${faz}. Recomendamos verificar as condições de temperatura e umidade o quanto antes.\n\nQualquer dúvida, estamos à disposição.\n\nAtenciosamente,\nEquipe HarvestPoint` },
    { id: 'cadastro', r: 'Completar cadastro', assunto: 'Atualização do seu cadastro no HarvestPoint', corpo: `Olá, ${nome},\n\nPara manter seu cadastro completo, pedimos que nos envie: ${p.faltando.length ? p.faltando.join(', ') : 'a confirmação dos seus dados de contato'}.\n\nObrigado!\nEquipe HarvestPoint` },
    { id: 'colheita', r: 'Janela de colheita', assunto: `Janela de colheita - ${faz}`, corpo: `Olá, ${nome},\n\nA janela de colheita recomendada para os seus lotes já está disponível no HarvestPoint. Acesse a tela "Janela de colheita" para aceitar ou ajustar.\n\nAtenciosamente,\nEquipe HarvestPoint` },
  ];
}

export default function EmailDialogo({ p, aberto, aoFechar }: { p: Perfil; aberto: boolean; aoFechar: () => void }) {
  const { avisar } = useAvisos();
  const ms = modelos(p);
  const [modelo, setModelo] = useState('livre');
  const [assunto, setAssunto] = useState('');
  const [corpo, setCorpo] = useState(ms[0].corpo);
  useEffect(() => { if (aberto) { setModelo('livre'); setAssunto(''); setCorpo(modelos(p)[0].corpo); } }, [aberto, p]);
  const usar = (id: string) => { const m = ms.find((x) => x.id === id)!; setModelo(id); setAssunto(m.assunto); setCorpo(m.corpo); };
  const q = `subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`;
  const abrirApp = () => { window.location.href = `mailto:${p.u.email}?${q}`; aoFechar(); };
  const abrirWeb = () => { window.open(`https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(p.u.email)}&${q}`, '_blank', 'noopener'); aoFechar(); };
  const copiar = () => { navigator.clipboard?.writeText(`Para: ${p.u.email}\nAssunto: ${assunto}\n\n${corpo}`).then(() => avisar({ tipo: 'sucesso', texto: 'Mensagem copiada.' })).catch(() => undefined); };
  return (
    <Dialogo aberto={aberto} titulo={`E-mail para ${p.u.nome}`} aoFechar={aoFechar}
      descricao={
        <div className="hp-pr-email">
          <div className="hp-pr-email-para"><span>Para</span><b>{p.u.email}</b></div>
          <div className="hp-pr-email-modelos" role="group" aria-label="Modelos de mensagem">
            {ms.map((m) => <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => usar(m.id)}>{m.r}</button>)}
          </div>
          <label><span>Assunto</span><input value={assunto} onChange={(e) => setAssunto(e.target.value)} placeholder="Assunto do e-mail" /></label>
          <label><span>Mensagem</span><textarea value={corpo} onChange={(e) => setCorpo(e.target.value)} rows={9} /></label>
          <small>O e-mail é enviado pelo seu Outlook. O HarvestPoint não envia nem guarda a mensagem.</small>
        </div>
      }
      acoes={<>
        <Botao variante="fantasma" icone="content_copy" onClick={copiar}>Copiar</Botao>
        <Botao variante="secundario" icone="language" onClick={abrirWeb} disabled={!assunto.trim()}>Outlook na web</Botao>
        <Botao variante="primario" icone="send" onClick={abrirApp} disabled={!assunto.trim()}>Abrir no Outlook</Botao>
      </>}
    />
  );
}
