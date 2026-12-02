<!-- Texto extraído de HarvestPoint_Briefing_Redesign_Todas_as_Telas.docx (24/11/2026). O .docx original é a fonte; este arquivo é a cópia legível para o plano. -->
HARVESTPOINT
Redesign integralde todas as telas
Briefing de pesquisa, propostas visuais, aprovação por tela e execução controlada
Base de contexto: HarvestPoint-Situacao-do-projeto.docx (24/11/2026) e relatório geral do projeto (23/11/2026).
| OBJETIVOLevantar e avaliar todas as 17 telas, pesquisar referências reais em Mobbin, Pinterest e Behance, criar três propostas visuais por tela no Canvas e implementar somente a alternativa que o usuário aprovar para aquela tela. Melhorar proporção, hierarquia, espaços vazios, leitura de dados, responsividade, animação, performance e segurança sem descaracterizar o produto. |
Este documento é uma instrução de trabalho para o agente que tem acesso ao repositório. Não é autorização para implementar tudo de uma vez.
Data de atualização: 24 de novembro de 2026
# 1. Contexto real do projeto — leia antes de tocar no código
O documento de situação de 24/11/2026 é a fonte de estado mais recente e deve prevalecer sobre descrições antigas quando houver diferença. O relatório geral de 23/11/2026 continua sendo a referência para produto, arquitetura, funcionalidades e telas.
## Estado atual confirmado
| Área | Estado documentado | Implicação para o agente |
| Fase 1 — Landing | Concluída e verificada. Hero com foto, capítulos com telas reais, seção “Como funciona”, números, CTA final e rodapé novo. | Não refazer do zero. Auditar a versão atual e propor apenas correções incrementais quando houver problema demonstrável. |
| Fase 2 — Login e cadastro | Concluída e verificada na direção A. Login real chega ao Dashboard. Cadastro com perfil primeiro, quatro passos e fluxo condicional. | Preservar o fluxo e os campos existentes. Revisar proporção, ordem acessível e comportamento mobile; não reescrever autenticação. |
| Fase 3 — Base de componentes | Em andamento. O componente Selecao foi criado e já é usado em Lotes, Alertas, Leituras e Sensores. | Completar inventário e especificação dos componentes antes de ampliar o redesenho. |
| Lotes — melhorias pontuais | Gaveta “Novo lote” abre sobre o conteúdo, barra de filtros quebra linha e Esc fecha a gaveta. | Preservar o comportamento validado; o redesign da listagem deve resolver a aparência de planilha sem quebrar a gaveta. |
| Status Inativo | Ativo, Inativo e Finalizado; mudança em frontend e 3 arquivos Rails, sem migração. | Preservar a regra e validar todos os lugares em que o status aparece. |
| Fase 4 — Dashboard | Ainda não começada. | Criar propostas e esperar aprovação antes de implementar. |
| Fase 5 — Telas internas | Ainda não começada em lotes. | Fazer inventário de todas as internas, não só Dashboard e Lotes. |
| Fase 6 — Animação | Acabamento ainda não começou. | Definir linguagem de movimento depois de estabilizar componentes e layouts. |
| Fase 7 — Performance e segurança | Ainda não começou. | Planejar auditoria e execução após aprovação/implementação visual; não marcar como concluída sem evidência. |
## Testes já relatados — não repetir trabalho sem necessidade
| Área | Resultado documentado |
| Landing | 24/24 verificações, incluindo 5 larguras e ausência de rolagem lateral. |
| Login e cadastro | 26/26, incluindo envio duplo, código de convite inválido, alternância de perfil, 5 larguras, teclado e movimento reduzido. |
| Lotes / Selecao / Inativo | 16/16, incluindo login real, gaveta sem comprimir tabela, lista por teclado, Escape em camadas, status e temas claro/escuro. |
| Checagens técnicas | tsc, oxlint, vite build e Ruby -c nos três arquivos Rails sem erros reportados. Oxlint ainda mostra quatro avisos antigos de setState dentro de efeito em Lotes, Detalhe do lote e Perfil. |
| IMPORTANTEEsses resultados são os que o documento de situação relata. O agente deve verificar se continuam válidos no estado atual do repositório; não deve apresentá-los como testes executados por ele nesta nova etapa. |
## Restrições e riscos do ambiente local
- Não há commits até o momento. O usuário é responsável por todos os commits, pushes e publicação no GitHub.
- O frontend tem trabalho de duas origens misturado na cópia local. A página de Automação, components/automacao/ e components/overlay/ aparecem apagados e o relatório afirma que essas exclusões não fazem parte da etapa. Não restaurar, apagar, mover, stagear ou alterar esses itens sem instrução explícita.
- O documento relata a necessidade de incluir novos arquivos (components/Selecao.tsx, components/Selecao.css, imagens da landing e ícones) e os três arquivos Rails do status Inativo no controle de versão. O usuário fará isso; o agente apenas pode apontar a situação.
- O config/database.yml procura PostgreSQL na porta 5433, mas a máquina usa PostgreSQL 18 na 5432. O backend depende de DB_PORT, DB_USERNAME e DB_PASSWORD no ambiente de cada janela. Não sobrescrever credenciais nem alterar configuração sem diagnóstico.
- No cadastro mobile, a foto de fundo de 900 px fica esticada/borrada na página alta. O leitor de tela anuncia os quatro passos antes do formulário. São pendências documentadas para investigar, não autorização para reestruturar o fluxo sem proposta.
- O firmware chama o intervalo de 15 s de “intervalo de teste”; alinhar qualquer texto de interface com o comportamento real do firmware antes de prometer frequência de telemetria.
- As imagens auth-bg.jpg e signup-bg.jpg não são mais usadas; três estados de foco ainda usam o verde antigo #5C7F62. Verificar antes de remover ou padronizar.
- Automação está fora da cópia local atual porque o firmware só lê dados e não aciona aspersores. Não desenhar nem reintroduzir automação como funcionalidade real sem decisão do produto.
# 2. Escopo obrigatório: inventariar todas as 17 telas
O relatório geral registra 3 telas públicas e 14 internas. O levantamento deve cobrir todas. Para cada tela, registrar estado atual, funcionalidade real, dados apresentados, densidade, ações principais, problemas visuais, responsividade e estados de erro/vazio/carregamento.
| # | Tela / rota documentada | Estado e foco de análise |
| 01 | Landing — / | Redesign recente. Rever proporção do hero e seções, legibilidade sobre fotografia, imagens em mobile, conteúdo, navegação e desempenho. Não substituir identidade aprovada. |
| 02 | Login — /login | Redesign recente, autenticação real já testada. Rever hierarquia, proporções do cartão, contraste, mensagens de erro, estados de loading e teclado. |
| 03 | Cadastro — /criar-conta | Redesign recente em quatro passos e perfil condicional. Rever alinhamento dos campos, largura/altura do formulário, foto em mobile, ordem semântica e acessibilidade. |
| 04 | Dashboard — /dashboard | Ainda sem redesign. Reorganizar alerta prioritário, indicadores, clima regional x hectare, previsão, gráfico, alertas e lotes; evitar mural de KPIs. |
| 05 | Alertas — /alertas | Rever tabela/lista, severidade, lote, sensor, data, estado e ação Resolver. Melhorar leitura e feedback sem esconder criticidade. |
| 06 | Lotes — /lotes | Tela prioritária. A listagem atual parece uma planilha. Propor alternativas mais claras de exploração, comparação e acesso aos detalhes; preservar filtros, status e gaveta Novo lote. |
| 07 | Detalhe do lote — /lotes/:id | Organizar ciclo, previsão de colheita, condições atuais, leituras, histórico, gráfico e alertas. Melhorar hierarquia e narrativa dos dados. |
| 08 | Leituras IoT — /leituras | Tabela extensa e técnica. Preservar precisão e filtros, mas melhorar busca, faixa, leitura manual, exportação CSV, paginação e adaptação mobile. |
| 09 | Janela de colheita — /inteligencia/colheita | Apresentar recomendação, datas, confiança, lote, justificativa e ações Aceitar/Rejeitar com confirmação adequada. |
| 10 | Janela de exportação — /inteligencia/exportacao | Organizar volume mensal, culturas, destinos e relação da colheita com meses de pico; dar contexto e fontes aos gráficos. |
| 11 | Mercado — /mercado | Facilitar comparação de dólar, preço de manga e uva, cotações e datas de atualização; explicitar origem/frescor dos dados. |
| 12 | Logística — /logistica | Comparar modais e portos/aeroportos para manga e uva, sem excesso de barras ou cartões repetidos. |
| 13 | Perfil — /conta | Organizar conta, edição de dados, propriedades acompanhadas, permissões e tema; manter segurança e clareza das ações. |
| 14 | Produtores — rota /cadastros/... | O relatório não informa a rota final exata. Ler o router. Rever listagem, busca e acesso a contato/fazenda principal. |
| 15 | Propriedades — rota /cadastros/... | Ler a rota real. Dar destaque a município, área, coordenadas, produtor, lotes e ações de gestão. |
| 16 | Culturas — rota /cadastros/... | Ler a rota real. Tornar faixas de temperatura/umidade e ciclo de dias fáceis de comparar sem alterar limites agronômicos. |
| 17 | Sensores — rota /cadastros/... | Ler a rota real. Mostrar vínculo ao lote, código, última leitura, saúde/estado e ações; não inventar “online” sem regra técnica. |
A rota resumida /cadastros/... é a forma usada no relatório; não inventar URLs. Confirmar os paths exatos no React Router antes de documentar.
## O que deve existir no inventário por tela
- Objetivo da tela em uma frase e principal tarefa do usuário.
- Perfil que acessa: Proprietário, Técnico de campo ou ambos; restrições de permissão.
- Componentes e dados reais: filtros, cards, gráficos, tabelas, ações, modais, drawers, menus e estados.
- Problemas visuais observáveis: excesso de densidade, áreas vazias, desalinhamento, colunas estreitas, campos espremidos, cartões sem relação semântica, quebra de texto, scroll horizontal ou alturas artificiais.
- Comportamento em desktop, tablet e mobile; testar ao menos 1440, 1280, 1024, 768, 390 e 360 px, além de resoluções intermediárias relevantes.
- Tema claro e escuro, foco de teclado, toque, leitor de tela, zoom e preferência de movimento reduzido.
- Estados de carregamento, vazio, erro, sem permissão, sucesso, offline/sem atualização quando aplicável.
- Risco funcional: qualquer proposta que altere caminho de dados, regra de negócio, permissões, cálculo ou conteúdo deve ser sinalizada antes.
# 3. Regras de composição, proporção e espaços vazios
Não existe uma proporção universal que torne todos os componentes corretos. As proporções devem nascer da prioridade da informação, do tipo de tarefa, da quantidade de dados e do espaço disponível. O objetivo é impedir que a interface quebre, não padronizar tudo em cartões do mesmo tamanho.
## 3.1 Grid, containers e proporções fluidas
| Regra | Diretriz prática para o HarvestPoint |
| Grid desktop | Usar grid fluido de 12 colunas como referência para organizar áreas e alinhar módulos. Não obrigar todas as páginas a ocupar as 12 colunas da mesma forma. |
| Container | Usar largura máxima confortável e alinhamento central nas páginas de conteúdo; ampliar quando tabelas, gráficos ou dados realmente precisarem de largura. A referência NICE usa 1170 px como padrão e permite exceder quando necessário. |
| Mobile first | Em viewport estreita, reorganizar em uma coluna e priorizar a tarefa. Não reduzir uma grade desktop inteira até tudo ficar minúsculo. |
| Proporção de colunas | Usar relações flexíveis (por exemplo, 2/3 + 1/3 ou 7/5 colunas) só quando a hierarquia justificar. Não fixar largura/altura arbitrária em conteúdo que varia. |
| Cards | Altura preferencialmente determinada pelo conteúdo. Cards alinhados podem compartilhar altura visual quando formam o mesmo grupo; não forçar alturas iguais entre módulos com quantidades de conteúdo diferentes. |
| Imagens e mídia | Definir proporção de imagem com aspect-ratio conforme o papel visual e o recorte; usar object-fit e focal point. Não deixar uma imagem pequena cobrir uma página muito alta e perder nitidez. |
| Larguras mínimas | Componentes em grid devem ter min-width coerente e permitir quebra/refluxo; usar minmax(0,1fr), flex-wrap, clamp() e medidas relativas quando apropriado. Evitar width fixa somada a padding que cause overflow. |
| Alturas | Evitar height fixa em cartões, formulários e painéis com texto variável. Preferir min-height quando há razão visual e deixar o conteúdo expandir. |
## 3.2 Escala de espaçamento
Adotar tokens consistentes com base em 8 px, com meios-passos para ajustes finos. A referência Atlassian agrupa espaços pequenos (0–8 px), médios (12–24 px) e grandes (32–80 px). Isso é ponto de partida, não fórmula rígida.
| Token inicial | Uso recomendado |
| 4 px | Ajuste fino entre ícone, baseline ou elementos muito próximos. |
| 8 px | Ícone + texto, grupos compactos, badges, gaps pequenos e células compactas. |
| 12–16 px | Espaçamento entre campos, controles, itens de lista e conteúdo interno de componentes compactos. |
| 20–24 px | Padding de cartões médios, agrupamento de campos e distância entre blocos relacionados. |
| 32–40 px | Separação entre seções e grupos de maior importância. |
| 48–64 px | Respiro de topo, divisões editoriais e grandes áreas de conteúdo em telas amplas. |
## 3.3 Usar espaço vazio com intenção
- Agrupar elementos relacionados com espaçamento menor e separar grupos diferentes com um intervalo maior. Proximidade transmite relação; distância cria hierarquia.
- Não preencher áreas vazias com cards decorativos, gráficos artificiais, banners ou números que não ajudem uma decisão.
- Não compactar tudo para “aproveitar espaço”. Respiro melhora a leitura, mas o excesso de espaço pode alongar a tarefa e esconder informação relacionada.
- Evitar cartões aninhados dentro de cartões sem motivo. Usar fundo, divisores e tipografia de forma econômica.
- Criar ritmo: título e contexto, controles, conteúdo principal, conteúdo secundário e ações. Não dar o mesmo peso visual para todos os blocos.
- Em telas extensas, considerar seções recolhíveis, tabs, filtros persistentes ou detalhes sob demanda; só usar se reduzirem esforço e não esconderem informação essencial.
## 3.4 Proporção e densidade de cards
- Cards devem agrupar uma unidade de informação coerente, com título/identificador, 1–3 informações de suporte e ação clara quando aplicável.
- Não transformar cada linha, campo ou indicador em um cartão independente. Se uma lista tem muitos registros semelhantes, lista estruturada ou tabela pode ser melhor.
- Em grids de cards, manter anatomia repetível: título, metadados, informação principal, estado e ação em posições previsíveis.
- No mobile, considerar converter grids em lista vertical ou cartões compactos; não comprimir cards de desktop lado a lado.
- Usar hierarquia tipográfica e espaço interno em vez de bordas grossas, sombras fortes ou cores saturadas em todos os cartões.
## 3.5 Tabelas sem aparência de Excel
| REGRA PARA LOTESO objetivo não é eliminar a tabela por princípio. É tirar a sensação de planilha crua e fazer a listagem parecer uma ferramenta de gestão agrícola: hierarquia, contexto do talhão, cultura, propriedade, área, ciclo e status, com ações claras e acesso ao detalhe. |
- Usar uma toolbar clara: busca, filtros, ordenação, contagem de resultados e ação principal. Não misturar filtros com colunas da tabela.
- Limitar as colunas ao que apoia leitura e decisão. Mover dados secundários para detalhe expandido, painel lateral ou tela de detalhe.
- Criar primeira coluna de identidade com nome/código do lote e contexto (propriedade/cultura) em hierarquia, em vez de repetir campos sem contexto.
- Manter cabeçalho e linhas com altura consistente. Carbon documenta 40 px como tamanho padrão comum, 32 px para interfaces compactas, 48 px para leitura mais confortável e 64 px quando há duas linhas; escolher conforme densidade e toque, sem reduzir texto só para caber.
- Dar área horizontal suficiente à tabela. Não colocar tabela larga dentro de um card estreito ou coluna lateral.
- Ordenação, paginação e filtros devem manter o estado quando o usuário abre um detalhe e volta, quando isso fizer sentido para a experiência.
- No mobile, preferir lista empilhada/linhas-resumo com campos prioritários e ações; evitar scroll horizontal como única forma de usar a tela. Se a comparação exigir colunas, oferecer uma alternativa acessível e explícita.
- Não apresentar todos os dados do banco de uma só vez. Usar paginação, carregamento progressivo ou agrupamento quando a quantidade realmente justificar.
- Usar zebra striping ou divisores com moderação; garantir estados hover/focus/selected sem depender exclusivamente da cor.
## 3.6 Formulários e proporção dos campos
- Usar layout predominantemente vertical para campos, labels sempre visíveis, ajuda junto ao campo e mensagem de validação alinhada ao campo.
- Campos relacionados podem ficar em duas colunas em desktop (por exemplo município + área), mas devem empilhar em viewport estreita. Não inverter ordem visual e ordem do DOM.
- Usar fieldset/legend para grupos relacionados, como tipo de perfil e seleções de conjunto.
- Evitar campos desabilitados sem explicação; usar texto contextual, validação e estados de processamento claros.
- Distinguir campo obrigatório, opcional, inválido, preenchido, focado, readonly e loading; não depender apenas de cor.
# 4. Linguagem visual que deve ser preservada
O redesenho deve parecer uma evolução do HarvestPoint, não um template genérico de SaaS e nem uma cópia de outra marca.
| Elemento atual documentado | Diretriz |
| Marca | Emblema botânico e nome harvestpoint; preservar identidade e legibilidade em escalas menores. |
| Verde de ação | #6B8F71 como cor principal de ação; #254F3E e #44A53E fazem parte da identidade descrita. Conferir tokens CSS reais antes de editar. |
| Superfície clara/escura | Fundo claro quente #F7F7F4 e branco; escuro #0B0C0A e #131410. Manter contraste e profundidade equivalentes nos dois temas. |
| Estados | Crítico #B14C40; atenção #B07A34; informação #4C7EA8. Garantir que badge/texto/ícone comuniquem também sem cor. |
| Tipografia | Plus Jakarta Sans nos títulos internos; Newsreader nas telas públicas; Inter nos textos; JetBrains Mono em códigos de sensores. Não trocar fonte sem evidência e aprovação. |
| Ícones | Material Symbols Outlined, segundo o relatório geral. Verificar biblioteca efetiva no código e manter consistência de traço/tamanho. |
| Tokens | Usar variáveis CSS --hp-* existentes; auditar inconsistências antes de criar tokens duplicados. |
## Critérios visuais globais
- Leitura rápida: em 3–5 segundos a pessoa deve entender onde está, qual informação importa e qual ação pode tomar.
- Uma ação principal visualmente dominante por contexto; ações secundárias devem ser discretas.
- Tema claro e escuro com a mesma hierarquia, não apenas inversão simples de cores.
- Raio, borda, sombra, superfície e elevação devem ser tokens documentados e aplicados consistentemente.
- Não introduzir glassmorphism, blur, gradientes ou cores neon como tendência sem justificar compatibilidade com o caderno de campo e legibilidade externa.
- Usar fotografia agrícola real com propósito em páginas públicas; telas internas devem priorizar dados e legibilidade.
# 5. Pesquisa visual profunda — Mobbin, Pinterest e Behance
A pesquisa não deve ser uma coleção de imagens bonitas. Cada referência precisa responder a uma pergunta específica: como esta tela organiza sua informação, permite encontrar um registro, comunica o estado e se adapta ao tamanho da tela?
## 5.1 Fontes e como usá-las
| Fonte | Como pesquisar | O que registrar |
| Mobbin (conta do usuário) | Usar a biblioteca autenticada. Pesquisar telas e fluxos desktop/web: Dashboard, Table, Filter &amp; Sort, Search, List, Detail, Profile, Login, Signup, Alerts/Notifications, Charts, Modal, Drawer, Empty state. | Produto de origem, URL/tela, viewport, padrão, hierarquia, espaçamento, comportamento, estado vazio/erro e o que pode ser adaptado. |
| Pinterest (conta do usuário) | Pesquisar boards/pins com termos específicos de agritech, farm management, data dashboard, responsive table, sensor monitoring e field details. Separar inspiração editorial, dados, cards e interação. | Link de cada pin, board, autor quando disponível, captura e motivo de relevância. Não usar um moodboard genérico como justificativa. |
| Behance | Pesquisar projetos de produto completo, não só shots isolados. Priorizar estudos de caso com múltiplas telas e fluxo. | Link do projeto, autor, data, telas relevantes e padrões reaproveitáveis; identificar conceitos, não copiar marca. |
| Documentação oficial | Carbon, Atlassian, NICE, GOV.UK, USWDS, W3C e GSAP. | Regra concreta que apoia grid, densidade, acessibilidade, tabela, formulário ou movimento. |
## Termos de pesquisa obrigatórios
- AgriTech SaaS dashboard UI / farm management web app / smart farming monitoring dashboard.
- IoT sensor monitoring dashboard / environmental monitoring web app / telemetry data table.
- Farm field detail page / parcel management list / crop management system / harvest planning UI.
- Data table UX / table alternative list view / responsive admin table / searchable sortable data grid.
- Alert management interface / severity prioritization / notification center / activity log UI.
- Analytics dashboard hierarchy / market analytics / export performance charts / logistics comparison interface.
- Professional multi-step signup / profile settings / edit form / confirmation dialog / side drawer patterns.
- Agricultural landing page photography / editorial SaaS landing page / product walkthrough interaction.
## Projetos Behance para abrir e estudar
- TERA — Farm Management SaaS Platform UI/UX Design (18 jun 2026) — Referência recente de plataforma agrícola, organização de campos, culturas e operações; observar como evita excesso de informação.
- Farm Management SaaS Platform Field Operating App UI UX (5 mai 2026) — Estudar mapa, alertas e operações; filtrar o que é útil para o contexto real do HarvestPoint.
- Agritech SaaS Platform UI UX Farm Management Dashboard (17 fev 2026) — Outra linguagem de dashboard agrícola e navegação por propriedades.
- Farm Management SaaS UX UI Dashboard Agriculture App (17 dez 2025) — Comparar listagem de talhões, mapa, dados de cultura e estados.
- Farm Management Dashboard UI Design / FarmVista (6 set 2024) — Referência de métricas e módulos agrícolas; verificar se o tratamento é realmente funcional ou apenas conceitual.
## Mobbin: fonte e cuidado metodológico
O Mobbin informa ter mais de 600 mil telas de produtos lançados e publica um estudo que analisou 2.108 telas de dashboard em 536 apps. O artigo destaca que bons dashboards ajudam a priorizar o que importa e também sabem deixar informação fora da tela inicial. Isso reforça a necessidade de não transformar o Dashboard do HarvestPoint em uma parede de indicadores.
- Mobbin — UI &amp; UX design inspiration
- What good dashboard design looks like: a study of 2,108 dashboards
- Mobbin — Stacked List pattern
## Pinterest: obrigação de registrar pesquisa autenticada
Não foi possível validar, pela pesquisa pública desta execução, uma seleção de pins específicos do Pinterest. Como o usuário possui acesso, o agente deverá abrir Pinterest com a sessão autorizada, pesquisar os termos acima, salvar os pins úteis e incluir os links/capturas em um quadro de referências. Não escrever “pesquisado no Pinterest” sem ter aberto e registrado os resultados.
# 6. Três propostas por tela — método de comparação
Para cada uma das 17 telas, criar três direções visuais A, B e C. As três devem preservar a marca, o conteúdo e as regras atuais do sistema. A diferença entre elas deve estar na composição, hierarquia, densidade e padrão de interação — não em trocar a identidade visual.
| Opção | Tipo de intervenção | O que deve mudar |
| A — Refinamento conservador | Intervenção mínima. | Manter a estrutura reconhecível; corrigir proporção, alinhamento, espaçamento, tipografia, densidade, estados e agrupamento. É a opção preferida quando a tela já funciona bem. |
| B — Reorganização funcional | Intervenção moderada. | Reordenar blocos, melhorar toolbar/filtros, combinar ou separar painéis, transformar tabela crua em lista estruturada, usar divulgação progressiva e melhorar responsividade. |
| C — Alternativa de layout | Mudança maior, ainda dentro da identidade. | Testar padrão diferente quando houver motivo: master-detail, cards de resumo + lista, timeline, tabs, painel lateral ou composição analítica. Não mudar fluxo/regra nem criar dados falsos. |
## Conteúdo obrigatório de cada proposta A/B/C
- Canvas com a tela em desktop (base 1440 px) e uma indicação de como reorganiza em mobile (390 px). Para a proposta selecionada, detalhar também tablet e outros tamanhos antes da implementação.
- Objetivo da tela e tarefa principal do usuário.
- Wireframe/proposta visual com componentes reais e textos do HarvestPoint. Se usar números ilustrativos, marcar claramente como dados demonstrativos.
- Descrição do grid, distribuição em colunas, largura, gaps, padding, comportamento de altura e regras de quebra.
- Como trata espaços vazios, conteúdo longo, poucos registros, muitos registros, filtros ativos e ações.
- Estados: normal, hover, focus, selected, loading, vazio, erro, sem permissão, sucesso e offline/sem atualização quando fizer sentido.
- Tema claro e escuro; desktop e mobile; foco por teclado e alvos de toque.
- Animações propostas e por que ajudam; indicar duração/easing como hipótese para validar, sem movimento decorativo excessivo.
- Prós, contras, risco de implementação, impacto em acessibilidade e dependência de backend/dados.
- Recomendação do agente, sem escolher pelo usuário; apontar qual opção melhor resolve os problemas observados.
## Como comparar as 3 opções
| Critério | Pergunta de avaliação |
| Fidelidade | Parece HarvestPoint ou parece um template genérico? |
| Hierarquia | O olhar encontra primeiro o que é mais importante? |
| Proporção | Nada fica espremido, gigante, cortado ou com altura artificial? |
| Espaço vazio | O respiro ajuda a agrupar ou há áreas sem função? |
| Densidade | A quantidade de informação corresponde à tarefa e à frequência de uso? |
| Ação | É óbvio como criar, editar, filtrar, resolver ou acessar detalhes? |
| Responsividade | Reorganiza o conteúdo ou apenas encolhe os mesmos elementos? |
| Acessibilidade | Continua utilizável com teclado, leitor de tela, contraste e movimento reduzido? |
| Viabilidade | É possível implementar sem mudança desnecessária de API, banco ou regra de negócio? |
# 7. Direções de investigação por tela
Os itens abaixo não são decisões finais de layout. São hipóteses para orientar as três propostas. O agente deve observar a implementação atual antes de afirmar que um problema existe.
### 01 — Landing
Verificar hero, recorte/foco da fotografia, contraste do título, proporção entre texto e imagem, navegação por capítulos, telas reais incorporadas e rodapé. A/B/C devem ser variações pequenas: composição do hero, ritmo das seções e prova do produto. Não voltar à landing antiga.
### 02 — Login
Manter o login real. Comparar cartão compacto x cartão com contexto extra x painel dividido mais equilibrado. Auditar estados de loading/erro, senha, foco, teclado, autofill e mobile. Não introduzir autenticação social ou nova etapa não existente.
### 03 — Cadastro
Preservar perfil primeiro e fluxo em quatro passos. Propor organização visual dos grupos de campos e resumo “Tenha em mãos”. Corrigir a imagem mobile e a sequência de leitura de forma semântica. Não aumentar o número de passos sem evidência.
### 04 — Dashboard
Hierarquizar alerta ativo e condições do dia antes de métricas secundárias. Comparar: A estrutura atual refinada; B blocos de “atenção agora / condições / previsão / lotes”; C dashboard de decisões com foco em alertas e recomendações. Evitar KPI wall, gráfico redundante ou dados que não existam.
### 05 — Alertas
A/B/C podem comparar tabela refinada, lista agrupada por severidade/data e painel de alerta com detalhe progressivo. A severidade deve ser legível, ação Resolver clara e confirmação proporcional ao risco. Preservar filtros e autorização.
### 06 — Lotes
Prioridade alta. Criar A: tabela refinada com identidade do lote e colunas secundárias; B: lista rica de lotes com resumo visual, filtros e ação; C: visão híbrida com resumo por propriedade/cultura e listagem por lote. Não escolher cards automaticamente. Preservar gaveta Novo lote, filtros, status Ativo/Inativo/Finalizado e navegação ao detalhe.
### 07 — Detalhe do lote
Comparar resumo do ciclo + condições, timeline da cultura e visão analítica por abas/seções. Explicar de forma compreensível o dado atual, histórico, alertas e previsão. Não esconder dados técnicos essenciais.
### 08 — Leituras IoT
Manter a precisão de registros. Comparar tabela densa profissional, lista de leituras agrupada por sensor/data e visualização híbrida com resumo + tabela paginada. Não converter milhares de registros em cartões altos.
### 09 — Janela de colheita
Dar destaque à janela recomendada, lote/cultura, intervalo de datas, confiança e justificativa. Comparar cards de decisão, lista comparativa por lote e painel de análise. Ações Aceitar/Rejeitar devem ser claras, reversíveis se a regra permitir e confirmadas quando necessário.
### 10 — Janela de exportação
Comparar composição com visualização de volume mensal + destinos, ranking comparativo por cultura e resumo por lote x sazonalidade. Identificar unidade, período, fonte e data de atualização. Não apresentar projeção como dado observado.
### 11 — Mercado
Dar contexto ao dólar PTAX e preços médios de exportação. Comparar cartões de indicadores compactos, painel comparativo por cultura/moeda e visão com tendência histórica se houver série real. Sempre mostrar data, unidade e origem.
### 12 — Logística
Comparar dois painéis por cultura, matriz comparativa e ranking visual por modal/porto. Manter percentuais e bases de cálculo claros; evitar barras decorativas sem eixo/denominador.
### 13 — Perfil
Comparar perfil + propriedades em seções, duas colunas em desktop e tabs, ou painel de dados pessoais + propriedades. Privacidade e permissões não podem ficar escondidas. Ação de editar deve ser distinta de sair/excluir.
### 14 — Produtores
Comparar tabela profissional, lista de contatos com detalhes essenciais e master-detail. Dados pessoais devem respeitar autorização. Confirmar a rota e quais campos são realmente exibidos antes de desenhar.
### 15 — Propriedades
Comparar tabela refinada, cards de propriedades com área/localização/quantidade de lotes e lista com detalhe lateral. Mapa só se a funcionalidade existir ou for aprovada como evolução; não inventar mapas sem fonte geográfica funcional.
### 16 — Culturas
Comparar tabela refinada, cards compactos de perfil da cultura e comparação visual de faixas. Temperatura, umidade e ciclo devem ser legíveis e fáceis de comparar. Não alterar limites provisórios nem apresentá-los como agronomicamente validados.
### 17 — Sensores
Comparar tabela/lista operacional, cards compactos com última leitura e painel de detalhe por sensor. Exibir timestamp e vínculo do lote. Não inferir estado online/offline a partir de mera existência do registro; usar regra verificável.
# 8. Canvas, revisão individual e aprovação
| NÃO IMPLEMENTAR ANTES DA APROVAÇÃOA pesquisa e a criação dos protótipos podem avançar para todas as telas. A implementação no repositório só pode começar para uma tela depois que o usuário escolher A, B ou C (ou aprovar uma versão ajustada). Aprovação de uma tela não autoriza as demais. |
## Estrutura obrigatória no Canvas
- Criar um quadro principal “HarvestPoint — Redesign integral” com visão geral das fases e índice das 17 telas.
- Criar uma seção individual para cada tela, com captura/descrição do estado atual e opções A, B e C lado a lado.
- Cada tela deve possuir desktop e mobile no quadro. Não entregar apenas um moodboard ou uma imagem genérica; apresentar a interface com estrutura, conteúdo e componentes reais.
- Adicionar notas visíveis explicando mudanças, grid, dimensões relativas, gaps, tipografia, comportamento responsivo, animação e prós/contras.
- Marcar cada tela como: Não analisada / Em pesquisa / Proposta pronta / Em revisão do usuário / Aprovada A / Aprovada B / Aprovada C / Aprovada com ajustes / Rejeitada / Implementada / Testada.
- Guardar comentários e decisões do usuário junto à tela. Quando o usuário corrigir algo, atualizar o protótipo daquela tela antes de codificar.
- Criar uma visão comparativa para mostrar como os componentes compartilhados ficam iguais entre telas: botões, campos, badges, cards, tabela, drawer, modal, toast, skeleton e empty state.
- Usar dados de exemplo apenas se o estado real não estiver disponível; rotular como “dados fictícios de protótipo” e nunca usar esses números em código de produção.
## Fluxo de aprovação
| Passo | Agente | Usuário |
| 1. Auditoria | Documenta estado atual, problema e risco por tela. | Pode corrigir o entendimento do fluxo. |
| 2. Pesquisa | Registra referências e o que será adaptado. | Pode indicar referência preferida. |
| 3. Propostas | Apresenta A/B/C e recomendação no Canvas. | Escolhe, combina ou pede ajustes. |
| 4. Revisão | Atualiza o Canvas com os ajustes solicitados. | Aprova explicitamente aquela tela. |
| 5. Implementação | Implementa somente a tela aprovada, mantendo o contrato funcional. | Pode revisar o resultado implementado. |
| 6. QA | Testa a tela aprovada nos tamanhos/estados definidos e registra evidências. | Valida o resultado visual e funcional. |
| 7. Próxima tela | Avança para outra tela, sem pressupor aprovação em lote. | Decide se continua, corrige ou pausa. |
## Aprovação deve especificar
Tela + opção escolhida + alterações pedidas + escopo autorizado. Exemplo: “Lotes — opção B, mas manter a barra de filtros atual e usar drawer para detalhes. Aprovado para implementar apenas Lotes.” Não tratar silêncio, reação positiva genérica ou aprovação do Canvas inteiro como autorização para alterar todas as telas.
# 9. Fase 3 — base de componentes antes de ampliar o redesign
A fase 3 já começou com components/Selecao.tsx e components/Selecao.css. Antes de criar novos componentes, inventariar o que existe para não duplicar padrões ou quebrar os já verificados.
| Componente | Contrato visual e estados mínimos |
| Button | Primário, secundário, terciário/ghost, destrutivo; tamanhos, loading, disabled, focus, hover e ícone. |
| Input / textarea | Label, helper text, required, invalid, success quando útil, focus, disabled/read-only e ícone. |
| Selecao | Preservar acessibilidade por teclado, mouse e toque; confirmar que tema claro/escuro continua correto nas quatro telas. |
| Status badge | Ativo, Inativo, Finalizado, crítico, atenção, informativo, pendente, resolvido; texto + forma/ícone, não só cor. |
| Card / panel | Definir quando usar cartão, painel sem borda e bloco editorial; anatomia e padding coerentes. |
| Data table | Título, descrição, toolbar, cabeçalho, linhas, ordenação, seleção/expansão quando necessária, paginação e estado vazio/erro. |
| Rich list item | Identificador primário, metadados secundários, estado e ação. Usar em listas onde a tabela não ajuda a tarefa. |
| Drawer | Header, título, conteúdo com scroll, footer de ações, foco inicial, Escape, clique fora quando permitido e retorno de foco. |
| Dialog / modal | Confirmação, edição curta ou aviso; tamanho proporcional à tarefa; foco preso quando modal, Escape e botões claros. |
| Toast / notification | Sucesso, aviso, erro; texto objetivo, duração acessível e ação opcional. |
| Skeleton / empty state | Skeleton somente quando dado assíncrono está carregando; empty state separado de erro e sem resultados. |
| Chart wrapper | Título, período, legenda, unidade, fonte/atualização, tooltip acessível e alternativa textual/resumo. |
## Critério para declarar a base pronta
- Cada componente está documentado e possui estados em tema claro e escuro.
- Os tamanhos e gaps vêm de tokens, não de valores aleatórios repetidos por tela.
- Componentes são adaptáveis a texto longo, ausência de conteúdo e loading.
- Controles possuem foco visível, label acessível e alvos de interação adequados.
- Não foram removidos nem substituídos componentes existentes sem entender onde são usados.
- Telas antigas que já usam Selecao continuam com seus testes/regressões funcionando.
# 10. Animações e microinterações
A animação deve comunicar mudança de estado, relação espacial ou prioridade. Landing page pode ter movimento mais expressivo; app interno deve privilegiar rapidez, estabilidade e leitura de dados.
| Contexto | Movimento recomendado | Evitar |
| Landing | Entrada curta de conteúdo, composição do hero, reveal discreto de seções e transições de capítulos. | Parallax excessivo, animações que escondem o conteúdo até a rolagem, scroll-jacking ou grandes delays. |
| Navegação interna | Fade/translate muito curto quando troca contexto; realce do item ativo. | Transição que atrase acesso ou faça layout “pular”. |
| Drawer/modal | Entrada/saída suave, backdrop com fade, foco e scroll corretos. | Escala/rotação exagerada, drawer com conteúdo inacessível no mobile. |
| Cards/listas | Hover/focus e feedback de atualização; entrada progressiva moderada só se melhorar compreensão. | Card pulando, brilho e movimento repetido em dados operacionais. |
| Charts | Transição entre períodos/datasets quando preserve interpretação. | Animações que distorçam comparação, escalas ou percepção de valores. |
| Feedback | Loading e sucesso/error state imediatos e claros. | Esperar animação terminar para liberar ação. |
## Regras GSAP / React
- Antes de instalar GSAP ou @gsap/react, verificar se já estão nas dependências e se existe padrão implementado.
- Em React, preferir @gsap/react useGSAP quando compatível, com refs/context e cleanup no unmount para evitar animações duplicadas após navegação.
- Usar gsap.matchMedia para separar comportamento desktop/mobile e respeitar prefers-reduced-motion. No modo reduzido, remover ou simplificar movimento não essencial.
- Usar ScrollTrigger com intenção; ele deve responder ao scroll sem tomar controle do scroll nativo. Evitar pin de grandes áreas em app operacional.
- Não animar propriedades que causem layout thrashing quando transform/opacity resolverem. Medir impacto em CPU, FPS e Core Web Vitals quando a animação for relevante.
- Não usar animação como substituto de loading, estado ou affordance. O usuário deve compreender a interface mesmo com movimento desativado.
## Acessibilidade de movimento
O WCAG 2.2 SC 2.3.3 (AAA) trata da possibilidade de desativar animações acionadas por interação, exceto as essenciais. Mesmo quando o projeto não declara conformidade AAA, o HarvestPoint deve respeitar prefers-reduced-motion e evitar movimento desnecessário que distraia ou cause desconforto.
# 11. Performance e segurança — fases posteriores, com evidência
Não começar Redis, filas, CDN ou refatorações amplas antes de conhecer arquitetura, volume e gargalo. A lista abaixo é uma pauta de auditoria; cada item precisa ser classificado como implementado e testado, implementado sem teste, não aplicável, pendente de configuração ou não implementado.
## Checklist de performance — 15 itens da especificação anterior
| # | Item | O que verificar e evidenciar |
| 01 | Skeleton loading | Usar apenas em conteúdo assíncrono; separar loading, vazio e erro; evitar CLS. |
| 02 | Otimização de imagens | Dimensão real de exibição, formato WebP/AVIF, qualidade, responsividade e lazy load seletivo. |
| 03 | Deduplicação de APIs | Chamadas repetidas, hooks/effects, cache, invalidação e dados não obsoletos. |
| 04 | Debounce | Busca/autocomplete, cancelamento ou descarte de resposta velha e ordem dos resultados. |
| 05 | Paginação | Listas grandes com paginação backend + frontend; preservar filtros, ordenação e operações completas. |
| 06 | CDN | Só implementar após verificar hosting, custo, cache, domínio e invalidação. |
| 07 | Filas | Avaliar apenas tarefas realmente demoradas e assíncronas; retry limitado, idempotência e monitoramento. |
| 08 | N+1 | Auditar Active Record, serializers e consultas; justificar includes/joins/índices com logs/plano. |
| 09 | Brotli/Gzip | Verificar headers e bytes transferidos; não comprimir recursos já comprimidos. |
| 10 | Redis | Somente se houver gargalo real; isolamento por usuário, TTL, invalidação e degradação segura. |
| 11 | Dependências | Auditar uso real e vulnerabilidades antes de remover/atualizar; rodar testes e build. |
| 12 | Timeouts externos | Timeout, cancelamento, retry limitado/backoff e idempotência. |
| 13 | Streaming de IA | Não aplicável se o produto não tiver funcionalidade IA; não criar IA artificial para cumprir checklist. |
| 14 | Optimistic UI | Aplicar apenas a mutações reversíveis e seguras; rollback em falha, conflitos e ações simultâneas. |
| 15 | Lazy loading | Priorizar recursos above-the-fold; carregar imagens não visíveis sob demanda sem layout shift. |
## Segurança a revalidar
- Autorização por perfil e escopo de propriedade: técnico vê todas; proprietário somente suas propriedades. Testar endpoints, não apenas esconder controles no frontend.
- Cadastro de técnico deve continuar exigindo código de convite (TECNICO_CONVITE), sem exposição do segredo no frontend ou em logs.
- Rotas ESP32: resolver autenticação de dispositivo com chave/token por sensor, rotação/revogação e proteção contra replay/rate abuse, sem expor segredo no firmware público ou frontend. Não implementar sem desenho técnico e validação.
- CSV injection na exportação de leituras: tratar conteúdo de célula que possa ser interpretado como fórmula por planilhas; testar payloads em campos exportados.
- Token Bearer: verificar armazenamento, expiração/revogação, hash no banco, logout, exposição em logs e proteção contra XSS.
- Rate limiting para login e endpoints sensíveis, política de CORS, CSP, HSTS, anti-clickjacking, headers, CSRF conforme arquitetura e cookies quando aplicável.
- Validação e autorização no servidor para criar/editar/excluir lotes, propriedades, culturas e sensores; proteger contra IDOR/mass assignment.
- Não publicar seeds de teste, dados pessoais de demonstração ou credenciais reais em builds, logs, arquivos ou documentação.
- Revisar dependências Rails/Node e relatório de vulnerabilidades no momento da execução; não usar o resultado antigo como se fosse atual.
- Não mexer nos limites agronômicos provisórios de temperatura/umidade sem especialista; garantir que telas mostrem a natureza provisória quando aplicável.
## Métricas e evidências
Medir antes/depois: LCP, INP, CLS, tempo de carregamento, tamanho transferido, número de requisições, latência de endpoints, quantidade/tempo de queries SQL e desempenho em dispositivos modestos. Guardar ambiente, data, viewport, dados e ferramenta. Não inventar benchmarks nem atribuir ganho sem comparação reproduzível.
# 12. Fases de execução e critérios para avançar
| Fase | Trabalho | Saída obrigatória / gate |
| 0 — Contexto e proteção | Ler os dois documentos, mapear repositórios/branch, git status, arquitetura, rotas, componentes e testes existentes. | Inventário técnico + registro de arquivos já modificados/deletados por outros. Nenhuma alteração destrutiva. |
| 1 — Landing | Já concluída segundo o relatório de situação. Apenas auditar pendências incrementais. | Manter 24/24 como baseline histórico e revalidar regressões após alteração aprovada. |
| 2 — Login e cadastro | Já concluída segundo o relatório de situação. Apenas auditar pendências mobile/semânticas. | Manter 26/26 como baseline histórico e revalidar regressões após alteração aprovada. |
| 3 — Base de componentes | Inventariar e concluir botões, campos, cards, status, tabela/lista, drawer, modal, toast, skeleton e empty state. | Design tokens + especificação de componentes + estados claro/escuro + testes de regressão. |
| 4 — Dashboard | Pesquisa e A/B/C no Canvas; aprovação individual; implementação e QA da opção aprovada. | Tela aprovada, implementada, comparada nos tamanhos e com comportamento real preservado. |
| 5 — Internas em 3 lotes | Lote 1: Alertas, Lotes, Detalhe do lote, Leituras IoT, Sensores. Lote 2: Colheita, Exportação, Mercado, Logística. Lote 3: Perfil, Produtores, Propriedades, Culturas. | Cada tela passa pelo inventário, pesquisa A/B/C, aprovação individual, implementação e testes. |
| 6 — Acabamento de movimento | Polir transições, microinterações e feedbacks globais com GSAP/CSS de acordo com arquitetura. | Acessibilidade de movimento, cleanup e performance testados; sem efeito visual excessivo. |
| 7 — Performance e segurança | Auditoria e correções justificadas dos 15 itens de performance e dos riscos de segurança. | Relatório de 15 itens + testes + medidas antes/depois + pendências externas/configuração. |
## Lotes de telas — não perder nenhuma
O agrupamento de 3 lotes é o roteiro do relatório atual, mas inclui todas as 14 telas internas. Dashboard fica separado na Fase 4. As três telas públicas permanecem como concluídas, com correções incrementais somente mediante evidência e aprovação.
## Regra de pausa
Se um protótipo exigir mudança de regra de negócio, API, banco, hardware, perfil de permissão, cálculo ou conteúdo técnico não documentado, o agente deve registrar dependência e apresentar alternativa visual que preserve o comportamento atual. Não assumir a decisão técnica pelo usuário.
# 13. Git, segurança operacional e limites de atuação
| O USUÁRIO FAZ OS COMMITSNão executar git add, git commit, git push, merge, rebase, reset, clean, stash, checkout/switch, cherry-pick ou qualquer comando que altere índice, branch ou histórico. O usuário decide e executa todos os commits e publicações. |
- Permitido: leitura de git status, git diff, git log e consulta de branches sem alteração, se necessário para entender o estado.
- Não sobrescrever mudanças não relacionadas nem “limpar” arquivos para facilitar a tarefa.
- Não assumir que todos os arquivos modificados pertencem à etapa atual. Comparar com o estado base e registrar a origem quando possível.
- Não mexer nos itens de Automação apagados indicados no relatório de situação.
- Antes de qualquer edição, listar arquivos que serão tocados e por quê. Em implementação aprovada, limitar alterações ao escopo da tela/componente.
- Não mudar autenticação, regra de negócio, modelo de banco, endpoints ou firmware por causa de uma preferência visual. Abrir dependência técnica separada.
- Não fazer deploy, não subir nada ao GitHub e não publicar credenciais.
## Checklist de QA por tela
- Build/typecheck/lint pertinentes sem novos erros; diferenciar avisos preexistentes.
- Tela abre com dados reais e funciona com API indisponível/erro quando aplicável.
- Criar/editar/excluir/consultar continua funcionando, principalmente lotes e leituras.
- Filtros, ordenação, paginação, busca, drawers e modais funcionam com mouse, teclado e toque.
- Tema claro/escuro conferido e sem controles brancos/ilegíveis.
- Viewports 1440, 1280, 1024, 768, 390 e 360 px; sem overflow lateral involuntário, clipping ou textos sobrepostos.
- Zoom 200%, foco visível, leitor de tela e movimento reduzido verificados nos fluxos críticos.
- States loading/empty/error/success/non-authorized conferidos; sem conteúdo de demonstração vazando para produção.
- Screenshots antes/depois e lista dos testes guardados no local indicado pelo usuário.
# 14. Relatório obrigatório ao final de cada tela e fase
| Campo | Conteúdo |
| Tela e fase | Nome, rota real, data e versão/commit de referência (somente leitura; o usuário comita). |
| Estado anterior | Capturas, comportamento, problema observado e limites da auditoria. |
| Pesquisa | Links/capturas Mobbin, Pinterest, Behance e documentação usada; motivo de cada referência. |
| Propostas | A/B/C com diferenças, vantagens, desvantagens, riscos e recomendação. |
| Decisão do usuário | Opção aprovada, correções solicitadas ou rejeição. Não presumir. |
| Implementação | Arquivos alterados, componentes reutilizados e justificativa das alterações. |
| Teste | Viewports, tema, estados, teclado/toque, testes automatizados e resultado. |
| Performance/segurança | Medições e problemas relacionados; não declarar auditado sem evidência. |
| Pendências | Dependências de API, backend, ambiente, especialista ou configuração externa. |
## Estados de controle
Não analisada → Em pesquisa → Proposta pronta → Em revisão → Aprovada A/B/C ou Aprovada com ajustes → Implementada → Testada. Também pode terminar em Rejeitada ou Pendente de decisão. O quadro do Canvas e o todo.md devem refletir o mesmo status.
## Atualização do todo.md
Adicionar as 17 telas como itens separados. Para cada uma manter subtarefas: auditoria, referências, protótipo A/B/C, revisão do usuário, implementação, responsividade, acessibilidade, testes e documentação. Não marcar uma tela como pronta apenas por ter um protótipo.
## Instrução direta ao agente — executar com este briefing
| COMECE PELA AUDITORIA, NÃO PELO CÓDIGOLeia integralmente este briefing e os dois documentos do projeto. Confirme o estado atual dos repositórios e faça o inventário das 17 telas. Complete a Fase 3 conforme necessário. Pesquise profundamente as referências em Mobbin, Pinterest e Behance. Crie A/B/C para cada tela no Canvas e mostre a recomendação com prós/contras. Pare e peça aprovação por tela. Implemente somente a tela aprovada, faça QA, atualize todo.md e o relatório. Nunca faça commits: todos são responsabilidade do usuário. |
# 15. Referências de pesquisa e regras utilizadas
As referências abaixo dão suporte às regras de grid, espaçamento, dados tabulares, formulários, acessibilidade e animação. Os showcases de Behance são inspiração visual conceitual; não substituem testes de usabilidade nem comprovam implementação funcional.
- NICE Design System — Grids and layout — https://design-system.nice.org.uk/foundations/grids-and-layout/Grid, containers, whitespace, mobile-first, limite de largura e texto.
- Atlassian Design — Spacing — https://atlassian.design/foundations/spacing/Escala de espaçamento, agrupamento por proximidade e hierarquia.
- IBM Carbon — Data table guidelines — https://www.carbondesignsystem.com/building-blocks/core/components/data-table/guidelinesAnatomia de tabela, toolbar, alturas, paginação e uso adequado.
- GOV.UK Design System — Table — https://design-system.service.gov.uk/components/table/Reduzir, dividir ou paginar grandes quantidades de dados.
- U.S. Web Design System — Form — https://designsystem.digital.gov/components/form/Formulários verticais, fieldset/legend e ordem semântica.
- W3C — WCAG 2.2 — https://www.w3.org/TR/wcag/Contraste, foco e alvos de interação.
- W3C WAI — Animation from Interactions — https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactionsPreferência por movimento reduzido e controle de animações.
- GSAP — gsap.matchMedia() — https://gsap.com/docs/v3/GSAP/gsap.matchMedia/Animação responsiva e redução de movimento.
- GSAP — ScrollTrigger — https://gsap.com/docs/v3/Plugins/ScrollTrigger/Animações orientadas a scroll, refresh e desempenho.
- GSAP React — useGSAP skill — https://github.com/greensock/gsap-skills/blob/main/skills/gsap-react/SKILL.mdHook React, refs/context e cleanup.
- Mobbin — Dashboard study (2,108 screens) — https://mobbin.com/blog/what-good-dashboard-design-looks-likeHierarquia, prioridade e a importância de deixar itens fora do dashboard.
- Mobbin — Stacked List — https://mobbin.com/glossary/stacked-listQuando lista empilhada é melhor em mobile; quando tabela ainda é adequada.
- Mobbin — site/library — https://mobbin.com/Pesquisa autenticada de padrões reais em produtos lançados.
- Behance — TERA Farm Management SaaS — https://www.behance.net/gallery/251337883/Farm-Management-SaaS-Platform-UIUX-Design-TERAReferência visual recente de produto agro.
- Behance — Farm Management SaaS Field Operating App — https://www.behance.net/gallery/248792059/Farm-Management-SaaS-Platform-Field-Operating-App-UI-UXMapa, operações e alertas no contexto agrícola.
- Behance — Agritech SaaS Farm Management Dashboard — https://www.behance.net/gallery/244251153/Agritech-SaaS-Platform-UI-UX-Farm-Management-DashboardDashboard e gestão agrícola.
- Behance — FarmVista Dashboard — https://www.behance.net/gallery/207317495/Farm-Management-Dashboard-UI-DesignKPIs e módulos agro como referência a avaliar criticamente.
## Notas de validade
- A pesquisa externa foi realizada em 24/11/2026. Verificar novamente datas, disponibilidade e contexto quando o agente abrir cada referência.
- Não foi possível validar pins específicos do Pinterest em pesquisa pública nesta execução. A pesquisa no Pinterest deve ser feita na conta do usuário pelo agente, com captura e URLs concretas.
- As páginas do Behance e exemplos de galeria são conceitos de portfólio. Avaliar consistência, acessibilidade e adequação ao problema, não apenas estética.
- Os 17 caminhos/telas derivam do relatório de projeto; rotas abreviadas de cadastro devem ser confirmadas no código.