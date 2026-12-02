# Redesign da landing page · design

Data: 23/11/2026 · Projeto: HarvestPoint (`Frontend/apps/web`) · Tela: `src/screens-public/1_LandingPage.tsx` (rota `/`)

Este é o primeiro de quatro projetos do roteiro "Análise, redesign, performance e segurança": (1) telas públicas, (2) Dashboard e telas internas, (3) performance, (4) segurança. Este documento cobre **só a landing**. Login e cadastro serão desenhados em seguida, no mesmo estilo, em um documento próprio.

## Por que

O Kauã quer uma landing mais profissional e bonita, sem pressa de prazo ("com perfeição e polimento"). Ela fala com dois públicos ao mesmo tempo:

- **A banca do PI**, que precisa entender em poucos minutos qual problema existe, como a solução funciona de ponta a ponta e ver que o sistema é real.
- **Produtores pequenos e médios do Vale do São Francisco**, que precisam entender se aquilo serve para a fazenda deles, sem jargão, e saber como começar.

## Objetivos

- Página com aparência de plataforma agro profissional, no nível de CropX e Semios (sites usados como referência).
- Mostrar o **produto real** logo no topo: o Dashboard aparece no hero.
- Manter a **estrutura da landing atual** e a identidade "caderno de campo": foto da lavoura, título com serifa, verde-sálvia, logo nova.
- Levar o visitante a **Criar conta** (ação principal) ou **Entrar**.

## Fora do escopo

- Login, cadastro e qualquer tela interna.
- Qualquer mudança no backend.
- Formulário ou botão de "piloto": foi considerado e **descartado** pelo Kauã.

## O que não pode acontecer (mesmo que "funcione")

- Números, depoimentos, clientes ou logos de parceiros inventados.
- Animação que atrase o clique ou esconda conteúdo, ou que ignore "reduzir movimento".
- Imagem do produto mostrando dados de teste ("AAAA…", "lote 89 · cavera") ou dados pessoais.
- Página pulando enquanto carrega (layout shift) ou cortada no celular.
- Menu do celular quebrado.

## Abordagens consideradas

1. **Reescrever o visual dentro do arquivo atual**, mantendo o padrão do projeto: estilos num `LANDING_CSS` em string mais estilo inline, revelação ao rolar com `IntersectionObserver` (já existe) e animações em CSS `@keyframes`. **Escolhida.** Sem dependência nova, segue o padrão que já está no arquivo e é fácil de manter pela equipe.
2. **GSAP** para as animações (sugerido no documento de análise). Descartada por ora: uma subida do painel e uma revelação ao rolar não justificam uma biblioteca nova. Pode voltar se, no projeto 2 ou num refinamento, aparecer animação ligada à rolagem que o CSS não resolva bem.
3. **Quebrar a landing em vários componentes** (`components/landing/*`). Descartada agora: aumenta a área de mudança num arquivo que outros integrantes também mexem. O arquivo pode ser organizado depois, se crescer.

## Decisões do Kauã (vistas nos esboços)

- **Direção:** proposta "Campo e painel" (foto da lavoura no topo e telas reais do sistema nos capítulos).
- **Cabeçalho:** proposta **A**, transparente sobre a foto, só com uma linha fina embaixo. A marca fica com "Harvest" em branco e "Point" em verde. Ao rolar, o cabeçalho vira uma **barra clara** com a marca nas cores originais ("Harvest" #254F3E, "Point" #44A53E) e uma sombra leve.
- **Hero:** texto à esquerda ("Manga e uva · Vale do São Francisco", "Cada lote, no tempo certo." em Newsreader, um parágrafo curto, botões **Criar conta** e **Entrar**) e, à direita, o **Dashboard real dentro de uma moldura de navegador**, centralizado na altura do texto.
- **Animação do hero:** ao abrir a página, o painel **sobe** (cerca de 90 px, com leve inclinação, em 1,1 s) e os textos aparecem em sequência. **Sem cartões flutuantes** sobre o painel (o Kauã pediu para tirar).
- **Botões:** só Criar conta e Entrar, sem piloto.

## Estrutura da página, de cima para baixo

1. **Cabeçalho A** (descrito acima). No celular: botão de menu branco sobre a foto, e o menu aberto continua claro, como hoje.
2. **Hero** com foto, véu escuro em degradê, texto, botões, a linha "Sensor no lote · Alertas automáticos · Dados oficiais" e o painel que sobe.
3. **Faixa "Dados de"**: Sensor ESP32 no lote · Open-Meteo · Banco Central (PTAX) · Comex Stat (MDIC), com ícones de linha.
4. **01 · Clima**, **02 · Lote** e **03 · Mercado**, alternando texto e uma **tela real** do sistema (clima região × hectare, detalhe do lote e janela de exportação). Os títulos são os de hoje; cada capítulo ganha 3 itens com ✓.
5. **Como funciona**: faixa verde-escura com 3 passos (Mede no lote → Compara e avisa → Ajuda a decidir).
6. **Para quem**: "Feito para quem vive a safra.", com 2 cartões (Produtor e Técnico de campo).
7. **Chamada final** sobre a foto: "Comece pela próxima safra.", com Criar conta e Entrar.
8. **Rodapé**: "© 2026 HarvestPoint · Vale do São Francisco" e "Projeto Integrador · Senac".

## Escolhas minhas (confira e corrija)

- **Perfil "Exportador" sai do "Para quem".** O sistema só tem Proprietário e Técnico; mostrar um terceiro perfil promete algo que não existe.
- **A faixa de números do Comex Stat fica** ("395 mil t exportadas em 12 meses", "65 % da uva em out–nov" etc.), logo antes da chamada final. São dados reais e com fonte, e funcionam como a "faixa de prova" que os sites de referência usam. O contador animado continua.
- **Os 3 cartões de capítulo abaixo do hero saem.** Eles repetem o menu, e a faixa "Dados de" ocupa esse lugar, como no esboço.
- **A tabela de destinos e os exemplos desenhados à mão** de Clima e Lote são trocados pelas telas reais (como no esboço). A frase "Na manga, 89,4 % do volume saiu por via marítima" pode entrar como item do capítulo Mercado.
- **Saem o e-mail `contato@harvestpoint.com.br` e os textos "Termos de uso" e "Privacidade"** do rodapé. Não há confirmação de que esse e-mail existe, e os dois links não levam a nenhuma página. Voltam quando existirem de verdade.
- **Imagens do produto:** recapturadas de uma base **só com dados de demonstração** (lotes e sensores com nomes reais de exemplo, sem registros de teste nem e-mails ou CPFs de pessoas). Salvas em WebP, em dois tamanhos (para tela comum e para tela de alta densidade), com largura e altura definidas para não pular. A foto do hero não usa carregamento sob demanda; as telas dos capítulos usam.
- **No celular**, o painel do hero aparece abaixo do texto, menor, com a mesma animação.
- **Cores:** os tons já usados na landing continuam. O verde do botão principal fica um pouco mais escuro (#3F6B4A), para ter contraste com texto branco.

## Restrições

- Rota `/` e o `RootGate` continuam iguais: quem está logado vai direto ao Dashboard.
- A landing tem cores fixas de tema claro e não segue o modo escuro (isso já é assim hoje).
- Outros integrantes também mexem no Frontend: só este arquivo, as imagens novas em `public/images/` e, se precisar, o `Logo` (que já aceita `textColor`).
- Fontes já carregadas no `index.html`: Newsreader, Plus Jakarta Sans, Inter e Material Symbols. Nenhuma fonte nova.
- A CSP do `vercel.json` permite imagens do próprio site e fontes do Google: as imagens novas precisam ficar em `public/`.

## O que fica para quem constrói

- Ajuste fino de espaçamentos, tamanhos de fonte por breakpoint e alturas exatas do hero.
- Como gerar a base de demonstração para as capturas (seeds próprios ou um script local), desde que não toque em dados reais.
- Textos finais dos itens ✓ de cada capítulo, sempre descrevendo só o que o sistema faz hoje.

## Como saber que ficou pronto

- Landing igual aos esboços aprovados (cabeçalho A, hero com painel subindo, sem cartões), em 1440, 1280, 768, 390 e 375 px.
- O cabeçalho muda para a barra clara ao rolar; o menu do celular abre, fecha com Esc e devolve o foco.
- Com "reduzir movimento" ligado, nada se move e tudo aparece.
- Nenhum pulo de layout ao carregar; a foto do hero não é carregada sob demanda.
- `npx tsc -b`, `npx oxlint` e `npm run build` sem erros; nenhum bloqueio da CSP no console.
- Criar conta leva a `/criar-conta`, Entrar leva a `/login`, e os links do menu rolam até cada seção.
