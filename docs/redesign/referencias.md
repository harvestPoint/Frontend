# Referências do redesign · Mobbin, Pinterest e Behance

Pesquisa feita em 24/11/2026 no Brave do Kauã (Claude in Chrome), com a conta dele.

- **Mobbin:** plano gratuito, que mostra 2 telas por busca. Cada link leva à tela de um produto lançado, vista em miniatura na busca.
- **Pinterest:** pins vistos na grade de resultados da busca. O link aponta para o pin.
- **Behance:** projetos abertos e lidos (texto e imagens).
- **Ressalva:** são conceitos de portfólio. Avaliar consistência e acessibilidade antes de adaptar; não copiar marca nem layout.

Formato de cada linha: fonte · link · produto/autor · viewport · **Pergunta:** o que a referência responde · **Adaptar:** o que serve ao HarvestPoint · **Não copiar:** o que fica de fora.

## Geral — padrões que valem para várias telas

- **Behance** · [TERA — Farm Management SaaS (SoftDoes, 18 jun 2026)](https://www.behance.net/gallery/251337883/Farm-Management-SaaS-Platform-UIUX-Design-TERA) · desktop/tablet · **Pergunta:** como juntar talhões, sensores e tarefas numa visão só? · **Adaptar:** contadores agrupados por estado ("10 ideais / 4 secos / 3 encharcados") e lista "status do sistema" rótulo → valor. · **Não copiar:** tema todo escuro com neon, gemelo digital e mapa (não temos).
- **Behance** · [Tanee — Greenhouse Monitoring (Multiple Owners)](https://www.behance.net/gallery/243573473/Tanee-Greenhouse-Monitoring-Dashboard) · tablet · **Pergunta:** por que painéis agrícolas falham? · **Adaptar:** a dor da persona: "informação demais e layout confuso, mudanças importantes ficam difíceis de ver". O critério é destacar o que mudou. · **Não copiar:** câmeras e iPad como foco.
- **Mobbin** · [Remote — Home com cartões](https://mobbin.com/screens/45909568-a202-4ac0-8e70-e0fc5d5e6324) · web · **Pergunta:** como abrir o app com "o que fazer agora"? · **Adaptar:** saudação curta, cartão "Coisas a fazer" com ação, cartões de mesmo peso abaixo. · **Não copiar:** onboarding de RH.

## 01 — Landing — `/`

- **Pinterest** · [Modern Agriculture Landing](https://br.pinterest.com/pin/1138284874604701734/) · desktop · **Pergunta:** como uma landing agro mostra produto e foto real juntos? · **Adaptar:** a seção de 4 benefícios com ícone (já temos capítulos; confirmar ritmo). · **Não copiar:** slogan genérico, números sem fonte.
- **Pinterest** · [Smart Agriculture Dashboard](https://br.pinterest.com/pin/953285446148318597/) · desktop + celular · **Pergunta:** como mostrar o produto real na landing? · **Adaptar:** tela do produto em moldura de laptop e celular lado a lado (prova do produto). · **Não copiar:** cartões flutuantes decorativos.
- **Behance** · [TERA — abertura "Smart farm ecosystem"](https://www.behance.net/gallery/251337883/Farm-Management-SaaS-Platform-UIUX-Design-TERA) · desktop · **Pergunta:** como apresentar a persona do produtor? · **Adaptar:** bloco "Desafio / Motivação" ao lado da foto do produtor, com texto real do Vale. · **Não copiar:** tipografia display gigante.

## 02 — Login — `/login`

- **Mobbin** · [Remote — Login](https://mobbin.com/screens/7230d4dc-11e6-4a38-8b39-58939d79905e) · web · **Pergunta:** formulário + imagem dividindo a tela funciona? · **Adaptar:** confirma a direção A atual (formulário de um lado, imagem do outro); "Lembrar de mim" fica como hipótese. · **Não copiar:** padrão gráfico abstrato.
- **Mobbin** · [folk — Login](https://mobbin.com/screens/3efe9801-17df-400e-980f-cb61d506d7a6) · web · **Pergunta:** quanto dá para enxugar? · **Adaptar:** referência da opção "cartão compacto": uma coluna, título curto, um botão. · **Não copiar:** login social (não existe no sistema).
- **Pinterest** · [Account details web](https://br.pinterest.com/pin/1113515076648204194/) · desktop · **Pergunta:** como alinhar rótulo e campo em formulário curto? · **Adaptar:** rótulo acima, ajuda abaixo, um botão primário. · **Não copiar:** layout de configurações.

## 03 — Cadastro — `/criar-conta`

- **Mobbin** · [Sana — Signup](https://mobbin.com/screens/1fb1be71-c59a-4d24-9ce7-7089baaad263) · web · **Pergunta:** como dividir formulário e contexto? · **Adaptar:** formulário curto à esquerda, prova do produto à direita; útil para a ordem de leitura (formulário primeiro no DOM). · **Não copiar:** cadastro só por e-mail mágico.
- **Mobbin** · [Bonsai — formulário em passos](https://mobbin.com/screens/4bad67d4-439f-4606-baa2-b80e967f28d5) · web · **Pergunta:** como organizar um formulário longo? · **Adaptar:** passos listados ao lado e campos relacionados em duas colunas (município + área). · **Não copiar:** wizard de várias páginas (o cadastro é uma página).
- **Pinterest** · [Modern Agriculture Landing](https://br.pinterest.com/pin/1138284874604701734/) · desktop · **Pergunta:** como manter a foto agrícola legível atrás de um formulário? · **Adaptar:** véu escuro só do lado do texto e foto com foco na lavoura (resolve a foto esticada no celular com recorte próprio). · **Não copiar:** grade de benefícios da landing.
- **Mobbin** · [Perplexity — Signup em painel](https://mobbin.com/screens/2c32c53c-72a8-406e-99b7-bcb2452d37cf) · web · **Pergunta:** o cadastro pode ser um cartão sobre o conteúdo? · **Adaptar:** confirma o cartão sobre a foto (direção A). · **Não copiar:** sair do fluxo atual.

## 04 — Dashboard — `/dashboard`

- **Mobbin** · [Cake Equity — Dashboard](https://mobbin.com/screens/735720a1-83b8-4621-a3ea-5f3ede34a166) · web 1440 · **Pergunta:** como dividir área principal e coluna lateral? · **Adaptar:** dois terços com os dados do dia e um terço com "Atividade" (para nós, alertas recentes). · **Não copiar:** muitos números pequenos de mesmo peso.
- **Mobbin** · [beehiiv — Home com gráfico](https://mobbin.com/screens/83a4381f-4c7b-45fc-8f49-8a95e132ffb3) · web · **Pergunta:** como colocar indicador + gráfico sem virar mural de KPI? · **Adaptar:** 3 indicadores com variação e um único gráfico grande com seletor de período. · **Não copiar:** métricas de newsletter.
- **Behance** · [Farm Management SaaS — Field Operating (Ruslan Kosinov, 5 mai 2026)](https://www.behance.net/gallery/248792059/Farm-Management-SaaS-Platform-Field-Operating-App-UI-UX) · desktop · **Pergunta:** onde ficam os alertas no painel agrícola? · **Adaptar:** "Alertas recentes" em lista com ícone de severidade, tempo relativo e "Ver todos". · **Não copiar:** mapa de máquinas e frota.
- **Behance** · [FarmVista — Farm Management Dashboard (Opedia, 6 set 2024)](https://www.behance.net/gallery/207317495/Farm-Management-Dashboard-UI-Design) · desktop · **Pergunta:** como apresentar o clima do dia? · **Adaptar:** cartão "hoje" com temperatura e condição ao lado da saudação. · **Não copiar:** foto decorativa e gráfico de produtividade inventado.
- **Pinterest** · [Weather Live App](https://br.pinterest.com/pin/390898442680802114/) · desktop · **Pergunta:** como mostrar previsão de vários dias compacta? · **Adaptar:** faixa horizontal dos próximos dias com ícone, máxima e mínima. · **Não copiar:** mapa de radar.

## 05 — Alertas — `/alertas`

- **Mobbin** · [Deel — Notificações](https://mobbin.com/screens/c8971ce0-b26c-4751-ae02-34270ca943af) · web · **Pergunta:** como agrupar avisos? · **Adaptar:** agrupar por dia ("Hoje", "Ontem"), tabs por estado e ação na própria linha (Resolver). · **Não copiar:** popover; aqui é página.
- **Mobbin** · [Bonsai — Atividade](https://mobbin.com/screens/34d0f00d-1ca1-4c73-b388-14b96f0b88a9) · web · **Pergunta:** como ler uma lista longa de eventos? · **Adaptar:** linha com texto + horário à direita, densidade compacta. · **Não copiar:** sem severidade (nós precisamos dela).
- **Pinterest** · [Notifications UI com tabs](https://br.pinterest.com/pin/1113303971667450029/) · desktop · **Pergunta:** filtros como tabs ou lista? · **Adaptar:** tabs Abertos / Resolvidos com contador. · **Não copiar:** estilo de app de mensagens.
- **Pinterest** · [Notification center](https://br.pinterest.com/pin/890235051351981165/) · desktop · **Pergunta:** como diferenciar severidade sem depender da cor? · **Adaptar:** ícone + rótulo de severidade em cada linha. · **Não copiar:** fundo em gradiente.

## 06 — Lotes — `/lotes`

- **Mobbin** · [Stripe — Pagamentos com filtros](https://mobbin.com/screens/24bd9f1a-dfcb-41da-a997-8642138350e0) · web · **Pergunta:** como tirar a cara de planilha de uma lista de registros? · **Adaptar:** tabs por status com contagem, filtros em "chips" acima da tabela, primeira coluna forte. · **Não copiar:** densidade de painel financeiro.
- **Mobbin** · [Patreon — Audience](https://mobbin.com/screens/c95f4df3-8a50-4e18-a64e-e24c89ccf24a) · web · **Pergunta:** toolbar separada da tabela? · **Adaptar:** busca + chips + ação em uma faixa acima da tabela. · **Não copiar:** colunas vazias.
- **Pinterest** · [10 dicas para tabela de dados](https://br.pinterest.com/pin/632615078943151885/) · desktop · **Pergunta:** o que separa tabela boa de ruim? · **Adaptar:** selo de status, ações na linha, alinhamento numérico à direita. · **Não copiar:** caixas de seleção se não houver ação em lote.
- **Behance** · [Agritech SaaS — Farm Management (Ruslan Kosinov, 17 fev 2026)](https://www.behance.net/gallery/244251153/Agritech-SaaS-Platform-UI-UX-Farm-Management-Dashboard) · desktop · **Pergunta:** como resumir por grupo antes da lista? · **Adaptar:** cartões de resumo com contagem por tipo (para nós: por status ou propriedade). · **Não copiar:** máquinas e mapa.

## 07 — Detalhe do lote — `/lotes/:id`

- **Pinterest** · [Harvesta — análise do talhão](https://br.pinterest.com/pin/606086062398844939/) · desktop · **Pergunta:** o que vai no topo do detalhe de um talhão? · **Adaptar:** identidade do talhão + 3 números do momento (temperatura, umidade, dias de ciclo) e progresso do ciclo em %. · **Não copiar:** imagem de satélite/NDVI (não temos).
- **Pinterest** · [Farm Management Dashboard (FarmVista)](https://br.pinterest.com/pin/879468633513048568/) · desktop · **Pergunta:** como mostrar a faixa ideal da cultura? · **Adaptar:** medidor com faixa mínima e máxima destacada. · **Não copiar:** cinco medidores lado a lado.
- **Behance** · [TERA](https://www.behance.net/gallery/251337883/Farm-Management-SaaS-Platform-UIUX-Design-TERA) · desktop · **Pergunta:** como listar estado de subsistemas? · **Adaptar:** lista rótulo → valor ("Temperatura: dentro da faixa"). · **Não copiar:** tema escuro forçado.
- **Pinterest** · [Harvest Forecast — linha do tempo](https://br.pinterest.com/pin/230316968420207196/) · desktop · **Pergunta:** como desenhar o ciclo da cultura no tempo? · **Adaptar:** barra do plantio à colheita prevista com marco de "hoje". · **Não copiar:** agenda de equipe.

## 08 — Leituras IoT — `/leituras`

- **Behance** · [CHIRP — IoT Environmental Monitoring](https://www.behance.net/gallery/227206143/-CHIRP-IoT-Environmental-Monitoring-Dashboard) · desktop · **Pergunta:** como combinar resumo e tabela de leituras? · **Adaptar:** faixa de resumo (últimas leituras por grandeza) acima de uma tabela paginada. · **Não copiar:** laranja saturado em tudo.
- **Mobbin** · [OpenSea — tabela densa](https://mobbin.com/screens/3a5db2b5-c1f9-4593-95d2-105a00a75c78) · web · **Pergunta:** como manter uma tabela densa legível? · **Adaptar:** números alinhados à direita, unidade no cabeçalho, filtros de período em segmentos. · **Não copiar:** dezenas de colunas.
- **Pinterest** · [Airthings — qualidade do ar](https://br.pinterest.com/pin/173670129373697545/) · desktop · **Pergunta:** como mostrar leitura atual + tendência por sensor? · **Adaptar:** cartão por sensor com valor grande e gráfico curto. · **Não copiar:** sensores que não temos.

## 09 — Janela de colheita — `/inteligencia/colheita`

- **Pinterest** · [Harvest Forecast — linha do tempo](https://br.pinterest.com/pin/230316968420207196/) · desktop · **Pergunta:** como mostrar janelas de datas comparáveis entre lotes? · **Adaptar:** uma linha por lote com a janela recomendada como barra no calendário. · **Não copiar:** cores por pessoa.
- **Mobbin** · [Remote — "Coisas a fazer"](https://mobbin.com/screens/45909568-a202-4ac0-8e70-e0fc5d5e6324) · web · **Pergunta:** como apresentar decisões pendentes? · **Adaptar:** cartão de decisão com Aceitar e Rejeitar e o motivo em uma linha. · **Não copiar:** tom de onboarding.
- **Behance** · [Agritech SaaS (Ruslan Kosinov)](https://www.behance.net/gallery/244251153/Agritech-SaaS-Platform-UI-UX-Farm-Management-Dashboard) · desktop · **Pergunta:** como mostrar confiança? · **Adaptar:** medidor semicircular com "% desta semana" como forma de índice de confiança (se o índice existir). · **Não copiar:** gauge decorativo sem escala.

## 10 — Janela de exportação — `/inteligencia/exportacao`

- **Mobbin** · [beehiiv — gráfico com período](https://mobbin.com/screens/83a4381f-4c7b-45fc-8f49-8a95e132ffb3) · web · **Pergunta:** como contextualizar um gráfico? · **Adaptar:** título, período e seletor junto do gráfico; fonte abaixo. · **Não copiar:** métricas de e-mail.
- **Pinterest** · [Agrotech Dashboard — Data Visualization](https://br.pinterest.com/pin/1065242118328964994/) · desktop · **Pergunta:** como mostrar sazonalidade agrícola? · **Adaptar:** barras por mês com os meses de pico destacados e a colheita do usuário marcada. · **Não copiar:** 3D e sombras.
- **Pinterest** · [Logistics SaaS Platform (Behance)](https://br.pinterest.com/pin/616148792804363573/) · desktop · **Pergunta:** como listar destinos? · **Adaptar:** ranking de destinos com barra horizontal e valor. · **Não copiar:** mapa de rotas.

## 11 — Mercado — `/mercado`

- **Pinterest** · [Crypto Dashboard](https://br.pinterest.com/pin/1102256077587900200/) · desktop · **Pergunta:** como mostrar cotação com variação e data? · **Adaptar:** cartão de cotação com valor, variação e "atualizado em"; tabela de cotações abaixo. · **Não copiar:** gráfico de velas e linguagem de trading.
- **Pinterest** · [Crypsell Trading Dashboard](https://br.pinterest.com/pin/1011550766338544781/) · desktop · **Pergunta:** como comparar vários preços? · **Adaptar:** lista de ativos com sparkline por linha (manga, uva, dólar). · **Não copiar:** tema escuro com verde neon.
- **Mobbin** · [Quicken — Dashboard](https://mobbin.com/screens/05b1b240-bf8c-4939-889a-01fb0b80fab2) · web · **Pergunta:** como mostrar valores com origem? · **Adaptar:** valor grande + linha de contexto ("Banco Central · PTAX de 24/11"). · **Não copiar:** finanças pessoais.

## 12 — Logística — `/logistica`

- **Pinterest** · [Deigo — Shipment Management](https://br.pinterest.com/pin/1051168369272259404/) · desktop · **Pergunta:** como comparar modais de transporte? · **Adaptar:** barras horizontais com percentual e base de cálculo. · **Não copiar:** rastreio de carga em tempo real.
- **Pinterest** · [Railmind — Logistics Operations](https://br.pinterest.com/pin/35254809579515049/) · desktop · **Pergunta:** como dar hierarquia a um painel logístico? · **Adaptar:** um número principal por cultura e o resto em lista. · **Não copiar:** imagens 3D de contêiner.
- **Mobbin** · [OpenSea — tabela de ranking](https://mobbin.com/screens/3a5db2b5-c1f9-4593-95d2-105a00a75c78) · web · **Pergunta:** ranking em tabela ou em barras? · **Adaptar:** matriz compacta porto × cultura com % por célula. · **Não copiar:** colunas de variação.

## 13 — Perfil — `/conta`

- **Mobbin** · [Peerlist — Perfil](https://mobbin.com/screens/a9bce63f-522d-46a7-bb59-8d3de9333fd2) · web · **Pergunta:** como organizar dados pessoais + pendências? · **Adaptar:** cabeçalho do perfil e coluna lateral com "complete seu cadastro" (para quem pulou a fazenda). · **Não copiar:** rede social.
- **Mobbin** · [Duolingo — Perfil](https://mobbin.com/screens/7874e062-cc9b-4fba-928a-4531c715904c) · web · **Pergunta:** como mostrar números do usuário? · **Adaptar:** grade pequena de estatísticas (propriedades, lotes, sensores). · **Não copiar:** gamificação.
- **Pinterest** · [My Profile — Manage Your Account](https://br.pinterest.com/pin/865254147160601270/) · desktop · **Pergunta:** editar perfil em seções? · **Adaptar:** seções com título e botão Editar por seção; Sair separado. · **Não copiar:** menu de configurações longo.

## 14 — Produtores — `/cadastros/produtores`

- **Pinterest** · [CRM Contact Detail Page](https://br.pinterest.com/pin/1151443829803226045/) · desktop · **Pergunta:** lista + detalhe lado a lado? · **Adaptar:** master-detail: lista de produtores à esquerda, contato e fazenda principal à direita. · **Não copiar:** histórico de vendas.
- **Pinterest** · [Desktop CRM — contatos](https://br.pinterest.com/pin/462604193000130371/) · desktop · **Pergunta:** como ler uma lista de contatos? · **Adaptar:** avatar com iniciais, nome forte e e-mail secundário. · **Não copiar:** vidro fosco.
- **Mobbin** · [PandaDoc — lista com side navigation](https://mobbin.com/screens/50d32b63-ebfb-4e11-b81f-24e2039cbc92) · web · **Pergunta:** como agrupar registros por data/estado? · **Adaptar:** cabeçalhos de grupo dentro da lista. · **Não copiar:** fluxo de documentos.

## 15 — Propriedades — `/cadastros/propriedades`

- **Pinterest** · [Smart Agriculture Dashboard](https://br.pinterest.com/pin/953285446148318597/) · desktop · **Pergunta:** como apresentar uma fazenda como unidade? · **Adaptar:** cartão de propriedade com área, município e quantidade de lotes. · **Não copiar:** mapa (só se existir fonte geográfica).
- **Mobbin** · [Quicken — estados vazios em cartões](https://mobbin.com/screens/d65d0197-7ea0-4dc3-bcc4-435c961d2d60) · web · **Pergunta:** como mostrar propriedade sem lotes? · **Adaptar:** vazio dentro do próprio cartão com ação "Cadastrar lote". · **Não copiar:** ilustrações coloridas.
- **Behance** · [FarmVista](https://www.behance.net/gallery/207317495/Farm-Management-Dashboard-UI-Design) · desktop · **Pergunta:** lista com detalhe lateral? · **Adaptar:** lista à esquerda e painel de resumo da propriedade selecionada. · **Não copiar:** fotos de banco de imagem.

## 16 — Culturas — `/cadastros/culturas`

- **Pinterest** · [Farm Management Dashboard (FarmVista)](https://br.pinterest.com/pin/879468633513048568/) · desktop · **Pergunta:** como comparar faixas de temperatura? · **Adaptar:** barra horizontal de faixa (mín–máx) numa escala comum para todas as culturas. · **Não copiar:** medidores circulares.
- **Mobbin** · [Shopify — seletor em diálogo](https://mobbin.com/screens/e87aad3a-33e4-4203-9650-377d706d2263) · web · **Pergunta:** editar cultura em diálogo ou gaveta? · **Adaptar:** formulário curto em gaveta, com busca na lista. · **Não copiar:** seleção múltipla.
- **Pinterest** · [20 exemplos de tabela](https://br.pinterest.com/pin/454933999870057421/) · desktop · **Pergunta:** tabela compacta para poucos registros? · **Adaptar:** 48 px por linha, faixas como texto "22–35 °C" e barra. · **Não copiar:** zebra forte.

## 17 — Sensores — `/cadastros/sensores`

- **Behance** · [Temperature Monitoring Dashboard](https://www.behance.net/gallery/256504405/Temperature-Monitoring-Dashboard) · desktop · **Pergunta:** como mostrar sensor + última leitura? · **Adaptar:** linha com código em fonte monoespaçada, lote, última leitura com horário e estado. · **Não copiar:** "online" sem regra verificável.
- **Pinterest** · [Solar Energy Monitoring](https://br.pinterest.com/pin/969822101031629237/) · desktop · **Pergunta:** como mostrar saúde do dispositivo? · **Adaptar:** indicador de última comunicação ("há 2 min") em vez de bolinha verde. · **Não copiar:** tema escuro com gradiente.
- **Mobbin** · [VEED — diálogo de novo item](https://mobbin.com/screens/01687255-a7cc-4bb7-ae67-b186115e39ec) · web · **Pergunta:** cadastro rápido de dispositivo? · **Adaptar:** diálogo/gaveta curto com o guia de integração recolhível. · **Não copiar:** upload de mídia.

## O que não foi achado

- O 5º projeto do briefing ("Farm Management SaaS UX UI Dashboard Agriculture App", 17 dez 2025) não apareceu com link confirmável na busca do Behance. Fica sem registro em vez de um link chutado.
