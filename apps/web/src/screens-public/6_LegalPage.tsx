// Termos de Uso e Política de Privacidade (LGPD) — páginas públicas em /termos e /privacidade.
// Texto de referência do Projeto Integrador; não substitui revisão jurídica.
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from '@/components/Logo';
import './auth.css';
import './legal.css';

const ATUALIZADO = '26 de novembro de 2026';

/** links "Termos · Privacidade" usados no topo/rodapé das telas públicas e no Perfil */
export function LinksLegais({ claro = false }: { claro?: boolean }) {
  return (
    <span className="hp-legal-links" data-claro={claro || undefined}>
      <Link to="/termos">Termos de Uso</Link><span aria-hidden="true">·</span><Link to="/privacidade">Privacidade</Link>
    </span>
  );
}

function Secao({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return <section id={id} className="hp-legal-sec"><h2>{titulo}</h2>{children}</section>;
}

function Termos() {
  return (
    <>
      <Secao id="aceite" titulo="1. Aceite">
        <p>Ao criar uma conta ou usar o HarvestPoint você concorda com estes Termos e com a <Link to="/privacidade">Política de Privacidade</Link>. Se não concordar, não use o sistema.</p>
      </Secao>
      <Secao id="servico" titulo="2. O que é o serviço">
        <p>O HarvestPoint é uma plataforma de monitoramento agrícola que reúne leituras de sensores instalados nos lotes (temperatura e umidade do ar), previsão do tempo e dados públicos de mercado e exportação, para apoiar decisões de manejo e de colheita de manga e uva no Vale do São Francisco.</p>
      </Secao>
      <Secao id="conta" titulo="3. Sua conta">
        <ul>
          <li>Você é responsável pelas informações que cadastra (nome, CPF/CNPJ, telefone, e-mail, fazendas e coordenadas) e por mantê-las corretas.</li>
          <li>A senha é pessoal. Não compartilhe; se suspeitar de uso indevido, troque a senha em “Esqueci minha senha”.</li>
          <li>Contas de técnico de campo veem as propriedades que acompanham e podem gerenciar cadastros; contas de produtor veem só as próprias fazendas.</li>
        </ul>
      </Secao>
      <Secao id="recomendacoes" titulo="4. Recomendações e limites">
        <p>Alertas, janelas de colheita e indicadores de exportação são <b>apoio à decisão</b>, calculados a partir de sensores, faixas cadastradas e fontes públicas. Eles podem conter atrasos ou imprecisões (por exemplo, sensor sem sinal). A decisão final de manejo, colheita e venda é sempre do produtor ou do responsável técnico.</p>
      </Secao>
      <Secao id="uso" titulo="5. Uso permitido">
        <ul>
          <li>Não tente acessar dados de outras contas, burlar limites de acesso ou enviar leituras falsas para os sensores.</li>
          <li>Não use o sistema para fins ilegais.</li>
        </ul>
      </Secao>
      <Secao id="terceiros" titulo="6. Serviços de terceiros">
        <p>Mapas e imagens de satélite (Esri, EOX/Sentinel-2, OpenStreetMap, CARTO), busca de CEP (ViaCEP), previsão do tempo e dados oficiais (Banco Central, Comex Stat/MDIC) são fornecidos por terceiros e podem ficar indisponíveis.</p>
      </Secao>
      <Secao id="disponibilidade" titulo="7. Disponibilidade e mudanças">
        <p>Podemos atualizar funções e estes Termos. Mudanças relevantes serão avisadas no sistema. O uso depois do aviso indica concordância.</p>
      </Secao>
      <Secao id="encerramento" titulo="8. Encerramento">
        <p>Você pode pedir o encerramento da conta a qualquer momento pelo contato abaixo. Contas usadas em desacordo com estes Termos podem ser suspensas.</p>
      </Secao>
      <Secao id="contato" titulo="9. Contato">
        <p>Dúvidas: equipe do Projeto Integrador HarvestPoint — Faculdade Senac Recife.</p>
      </Secao>
    </>
  );
}

function Privacidade() {
  return (
    <>
      <Secao id="resumo" titulo="Resumo">
        <p>Coletamos só o necessário para o monitoramento funcionar, não vendemos seus dados e você pode pedir acesso, correção ou exclusão a qualquer momento, como garante a Lei Geral de Proteção de Dados (Lei nº 13.709/2018).</p>
      </Secao>
      <Secao id="dados" titulo="1. Dados que coletamos">
        <ul>
          <li><b>Cadastro:</b> nome, e-mail, telefone, CPF ou CNPJ e tipo de conta (produtor ou técnico).</li>
          <li><b>Propriedades e lotes:</b> nome, município, área, coordenadas da sede, culturas e datas de plantio.</li>
          <li><b>Sensores:</b> código do dispositivo e leituras de temperatura e umidade do ar, com data e hora.</li>
          <li><b>Uso:</b> ações como resolver alertas e aceitar janelas de colheita (quem fez e quando).</li>
        </ul>
        <p>Não coletamos dados sensíveis (como saúde, religião ou biometria).</p>
      </Secao>
      <Secao id="finalidade" titulo="2. Para que usamos">
        <ul>
          <li>Mostrar o clima de cada lote, gerar alertas e recomendações de colheita.</li>
          <li>Identificar você no acesso e permitir contato da equipe técnica.</li>
          <li>Manter o histórico das decisões (alertas resolvidos, janelas aceitas).</li>
        </ul>
        <p>Bases legais (art. 7º da LGPD): execução do serviço que você contratou e legítimo interesse em manter o sistema seguro e funcionando.</p>
      </Secao>
      <Secao id="compartilhamento" titulo="3. Compartilhamento">
        <p>Não vendemos nem alugamos dados. Os serviços de mapa recebem apenas o pedido das imagens da região exibida; a busca de CEP recebe só o CEP digitado. Dados oficiais de mercado e exportação são consultados, não enviados. Podemos compartilhar dados se houver obrigação legal ou ordem judicial.</p>
      </Secao>
      <Secao id="seguranca" titulo="4. Segurança">
        <ul>
          <li>Senhas guardadas com criptografia (bcrypt); nunca ficam em texto aberto.</li>
          <li>Acesso por token individual, encerrado ao sair ou ao trocar a senha.</li>
          <li>Links de redefinição de senha valem 30 minutos e só uma vez.</li>
          <li>Limite de tentativas de login para impedir ataques de força bruta.</li>
        </ul>
      </Secao>
      <Secao id="retencao" titulo="5. Por quanto tempo guardamos">
        <p>Enquanto a conta estiver ativa. Ao pedir a exclusão, apagamos os dados pessoais, salvo o que a lei obrigar a manter.</p>
      </Secao>
      <Secao id="direitos" titulo="6. Seus direitos (art. 18 da LGPD)">
        <ul>
          <li>Confirmar se tratamos seus dados e ter acesso a eles.</li>
          <li>Corrigir dados incompletos ou desatualizados (pela tela Perfil ou pelo contato).</li>
          <li>Pedir anonimização, bloqueio ou eliminação de dados desnecessários.</li>
          <li>Portabilidade e informação sobre compartilhamentos.</li>
          <li>Revogar o consentimento, quando ele for a base do tratamento.</li>
        </ul>
      </Secao>
      <Secao id="cookies" titulo="7. Armazenamento no navegador">
        <p>Usamos o armazenamento local do navegador só para manter você conectado e lembrar preferências, como o tema claro ou escuro. Não usamos cookies de publicidade.</p>
      </Secao>
      <Secao id="contato" titulo="8. Contato do encarregado">
        <p>Pedidos sobre seus dados: equipe do Projeto Integrador HarvestPoint — Faculdade Senac Recife.</p>
      </Secao>
    </>
  );
}

export default function LegalPage() {
  const { pathname, hash } = useLocation();
  const privacidade = pathname.startsWith('/privacidade');
  useEffect(() => { if (!hash) window.scrollTo(0, 0); }, [pathname, hash]);
  return (
    <div className="hp-legal">
      <header className="hp-legal-topo">
        <Link to="/" aria-label="HarvestPoint: página inicial"><Logo size={32} /></Link>
        <nav aria-label="Documentos">
          <Link to="/termos" aria-current={!privacidade ? 'page' : undefined}>Termos de Uso</Link>
          <Link to="/privacidade" aria-current={privacidade ? 'page' : undefined}>Privacidade</Link>
          <Link to="/login" className="hp-legal-entrar">Entrar</Link>
        </nav>
      </header>
      <main className="hp-legal-corpo">
        <p className="hp-legal-sobre">{privacidade ? 'Política de Privacidade' : 'Termos de Uso'}</p>
        <h1>{privacidade ? 'Como cuidamos dos seus dados' : 'Regras de uso do HarvestPoint'}</h1>
        <p className="hp-legal-data">Atualizado em {ATUALIZADO}</p>
        {privacidade ? <Privacidade /> : <Termos />}
        <p className="hp-legal-aviso">Documento de referência do Projeto Integrador (Faculdade Senac Recife, 2026). Não substitui orientação jurídica.</p>
      </main>
    </div>
  );
}
