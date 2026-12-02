# Inventário das 17 telas · Fase 0

Levantamento de 24/11/2026: código, rotas do React Router e fotos em `estado-atual/`. São 204 fotos: 17 telas × 6 larguras (1440, 1280, 1024, 768, 390, 360) × tema claro/escuro, com a conta de demonstração (perfil Proprietário). `estado-atual/medidas.json` traz largura e altura de cada foto e se houve rolagem lateral.

## Linha de base (revalidado em 24/11/2026)

| Checagem | Resultado |
| --- | --- |
| Landing (`verifica-landing.mjs`) | 24/24 |
| Login e cadastro (`verifica-auth.mjs`, com login real no Rails) | 28/28 |
| Lotes, Selecao e Inativo (`verifica-lotes.mjs`) | 16/16 |
| Base de componentes nova (`verifica-componentes.mjs`) | 28/28 |
| Rolagem lateral nas 204 fotos | 0 casos |

## Achados que valem para todas as telas internas

1. **O app não tem versão para celular nem para tablet.**
   - A barra lateral (`layouts/parts/Sidebar.tsx:95`) tem 264 px fixos e nenhuma regra de largura.
   - Em 390 e 360 px ela ocupa cerca de 70% da tela, e o conteúdo vira uma coluna de uns 80 px.
   - Em 768 px sobram cerca de 500 px.
   - A checagem de "rolagem lateral" não acusou nada porque o texto quebra em vez de vazar. É o problema de maior impacto do inventário, e entra no redesign do Dashboard e no pacote compartilhado (AppShell) como dependência.
2. **As telas internas rolam dentro de um contêiner, não na página.** Por isso as fotos de "página inteira" mostram só a primeira tela. Leituras é a exceção (3190 px). Para ver o resto é preciso rolar o contêiner, e isso entra no QA de cada tela.
3. **O menu "Cadastros" só aparece para o técnico** (`Sidebar.tsx:130`), mas as rotas `/cadastros/*` abrem para qualquer pessoa logada que digitar o endereço.
   - No backend, só `culturas` tem `somente_tecnico!` para criar, editar e excluir.
   - `usuarios` usa `somente_proprio_ou_tecnico!`.
   - Propriedades e sensores precisam ser conferidos na Fase 7.
4. **O perfil Técnico de campo não foi testado:** precisa de código de convite, que não está disponível neste ambiente. Todo QA marca "técnico: não testado" até haver uma conta de técnico.
5. **Muito espaço vazio em 1440 px com poucos registros.** Alertas (2), Lotes (3), Produtores (1), Propriedades (1), Colheita (2 cartões) e Sensores (3) ocupam o topo e deixam 60–70% da tela vazia.
6. **Cada tela desenha botões, tabelas e selos com estilos próprios** (`style` inline). Há 50 ocorrências de raio 12 px, 42 de 16 px e 33 de 10 px. A base da Fase 3 (`components/ui/`) existe para unificar isso.

## 01 — Landing — `/`

**Objetivo:** apresentar o HarvestPoint à banca e a produtores e levar a "Criar conta" ou "Entrar".
**Perfil:** público, sem login. Logado, a rota `/` redireciona para o Dashboard.
**Componentes e dados:** hero com foto e painel, 3 capítulos com telas reais, "Como funciona", "Para quem", números com fonte, chamada final e rodapé com equipe e fontes de dados.
**Problemas visuais:** nenhum problema novo achado. Sobram minúcias antigas: CSS sem uso e o verde antigo `#5C7F62` em 3 estados de foco.
**Responsivo:** verificado em 5 larguras (24/24), sem rolagem lateral nas 12 fotos novas.
**Temas e acessibilidade:** sempre em tema claro (página pública). Respeita movimento reduzido. Foco visível no menu.
**Estados:** página estática, sem carregamento. O painel do hero reserva espaço enquanto a imagem carrega.
**Risco funcional:** baixo. Só ajustes incrementais com problema demonstrado (regra do briefing).

## 02 — Login — `/login`

**Objetivo:** entrar com e-mail e senha e chegar ao Dashboard.
**Perfil:** público. Os dois perfis usam a mesma tela.
**Componentes e dados:** topo transparente, texto e 3 itens à esquerda, cartão com E-mail, Senha (mostrar/ocultar), botão Entrar e link para cadastro.
**Problemas visuais:** nenhum bloqueante. O cartão fica alto em 1440 × 900, mas proporcional.
**Responsivo:** em 375 px o cartão vem antes dos itens. Sem rolagem dentro do cartão (28/28).
**Temas e acessibilidade:** só tema claro. Foco visível, ordem de Tab correta, envio duplo bloqueado.
**Estados:** "Entrando…" desativado durante o envio. Erro do backend genérico, que não revela se o e-mail existe.
**Risco funcional:** autenticação real testada. Não mexer em `login()` nem em `readApiError`.

## 03 — Cadastro — `/criar-conta`

**Objetivo:** criar conta de Proprietário (com fazenda agora ou depois) ou de Técnico (com convite).
**Perfil:** público.
**Componentes e dados:** perfil primeiro, nome, e-mail, senha, bloco da fazenda (nome, município, área, latitude/longitude, GPS) ou código de convite, mais 4 passos e "Tenha em mãos" à esquerda.
**Problemas visuais:** no celular, a foto de 900 px cobre a página alta e fica esticada.
**Responsivo:** sem rolagem lateral. O botão "Criar conta" é alcançável em 375 × 667.
**Temas e acessibilidade:** o leitor de tela anuncia os 4 passos antes do formulário no celular, porque a ordem visual difere da do DOM. É pendência documentada.
**Estados:** erro por campo, resumo de erros, "Criando conta…", erro do backend no campo do convite.
**Risco funcional:** não mudar o payload do `signup` nem as validações de `validacao.ts`.

## 04 — Dashboard — `/dashboard`

**Objetivo:** responder "como estão meus lotes agora e o que precisa de atenção".
**Perfil:** os dois. O proprietário vê a fazenda escolhida no seletor do topo.
**Componentes e dados:**
- Dados: `fetchDashboard`, `listAlertas`, `listLeituras`, `listLotes`.
- 4 indicadores: temperatura, umidade, lotes monitorados, "3 de 3" sensores.
- "Clima da região × clima no hectare", com Open-Meteo e o sensor.
- Previsão de 7 dias, gráfico "Evolução Climática" (24 h / 7 d / 30 d) e "Alertas ativos".
- Botão "Exportar Leituras (CSV)".
**Problemas visuais:**
- Quatro blocos de mesmo peso no topo, sem um "o que fazer agora".
- O gráfico fica abaixo da dobra, ao lado de "Alertas ativos" (0) em coluna estreita.
- O CSV, ação secundária, aparece como botão no topo.
- 1581 px de altura em 1440.
**Responsivo:** em 768 px os indicadores viram uma coluna de cartões altos. Em 390 px a barra lateral espreme tudo (achado geral 1).
**Temas e acessibilidade:** o tema escuro mantém a hierarquia. A previsão usa ícones sem texto alternativo visível.
**Estados:** vazio de telemetria ("Aguardando telemetria do ESP-32") e "Nenhum alerta pendente". Não há esqueleto de carregamento.
**Risco funcional:** os textos citam "MQTT (ThingSpeak)" e "tempo real". Conferir com o firmware (leitura a cada 15 s, intervalo de teste) antes de prometer.

## 05 — Alertas — `/alertas`

**Objetivo:** ver os desvios de microclima por lote e marcar como resolvidos.
**Perfil:** os dois.
**Componentes e dados:**
- Dados: `listAlertas`, com severidade calculada por `getSeveridade`.
- Busca e filtros de Severidade e Status (Selecao).
- Tabela com Severidade, Mensagem, Lote, "Tipo (banco)", Data/hora e Ações.
**Problemas visuais:**
- A coluna "Tipo (banco)" expõe nome técnico.
- A mensagem longa quebra em 3 linhas e empurra a altura.
- Com 2 alertas, 70% da tela fica vazia.
- A severidade é só um texto colorido pequeno.
**Responsivo:** tabela de 6 colunas sem alternativa para celular. Em 768 px corta à direita.
**Temas e acessibilidade:** a severidade depende da cor do texto. Selo com ícone (SeloStatus) resolve.
**Estados:** "Carregando alertas..." em texto simples e erro em texto. Falta separar "sem alertas" de "nenhum resultado no filtro".
**Risco funcional:** não mudar a regra de severidade nem quem pode resolver.

## 06 — Lotes — `/lotes`

**Objetivo:** listar, filtrar, criar, editar e excluir lotes e abrir o detalhe.
**Perfil:** os dois. O proprietário vê só os próprios lotes.
**Componentes e dados:**
- Dados: `listLotes`, `listCulturas`, `createLote`, `updateLote`, `deleteLote`.
- Toolbar com busca, Propriedade, Status, densidade e CSV.
- Tabela com Código, Propriedade, Cultura, Área, Plantio, Status e Ações.
- Gaveta "Novo lote" por cima do conteúdo (Esc em camadas), status Ativo/Inativo/Finalizado.
**Problemas visuais:**
- A aparência de planilha que o briefing aponta: 7 colunas de mesmo peso.
- Código e propriedade sem hierarquia.
- 3 registros e 60% da tela vazia.
- Ações em ícones pequenos.
**Responsivo:** em 768 px a tabela de 1000 px rola para o lado dentro do cartão. Sem lista no celular.
**Temas e acessibilidade:** a Selecao fica legível nos dois temas (16/16). Os ícones de ação dependem de `aria-label`: conferir na implementação.
**Estados:** vazio (`LotesVazioState`), "nenhum lote com os filtros", erro em texto. Sem esqueleto.
**Risco funcional:** preservar a gaveta, os filtros, o status Inativo e a navegação ao detalhe (Rails já aceita INATIVO).

## 07 — Detalhe do lote — `/lotes/:id`

**Objetivo:** entender um lote: ciclo, condições agora, leituras e alertas.
**Perfil:** os dois (o proprietário só nos próprios lotes).
**Componentes e dados:**
- Dados: `getLote`, `listCulturas`.
- Cabeçalho com status, "Ciclo da cultura" (dia X de 120, previsão de colheita com confiança), "Condições agora" com faixa e tabs Leituras/Alertas.
- Gráfico de temperatura e umidade com o limite da cultura, mais tabela de leituras.
**Problemas visuais:**
- O gráfico ocupa a largura toda com pouca informação.
- "Ciclo" e "Condições" lado a lado com alturas diferentes.
- 1817 px de altura.
**Responsivo:** em 390 px o título "Lote A1 · Manga Palmer" quebra palavra por palavra (achado geral 1).
**Temas e acessibilidade:** os setas ▲▼ e "✓ dentro" combinam símbolo e texto (bom). O gráfico não tem resumo em texto.
**Estados:** "Carregando lote...", "Ainda não há leituras suficientes (mínimo de 2)", "Nenhum alerta registrado", "Sem data de plantio".
**Risco funcional:** a confiança da previsão vem de regra heurística. Não apresentar como modelo validado.

## 08 — Leituras IoT — `/leituras`

**Objetivo:** consultar a telemetria registrada, registrar leitura manual e exportar CSV.
**Perfil:** os dois.
**Componentes e dados:**
- Dados: `listLeituras`, `listSensores`, `createLeitura`.
- Bloco "Simulador de telemetria ESP-32", bloco "ESP-32 Endpoint aberto" com JSON, busca, "Mostrar fora da faixa".
- Tabela com Sensor, Lote, Data/hora, Temperatura e Umidade, mais o formulário "Novo registro manual".
**Problemas visuais:**
- Os blocos técnicos (simulador, endpoint) ficam acima dos dados.
- Tabela longa sem paginação: 3190 px em 1440.
- Temperatura em vermelho em quase todas as linhas.
**Responsivo:** tabela de 5 colunas sem lista no celular.
**Temas e acessibilidade:** o "fora da faixa" é marcado só pela cor vermelha.
**Estados:** "Carregando telemetria...", "Nenhuma leitura encontrada". Sem paginação.
**Risco funcional:** o texto diz "endpoint aberto sem autenticação" (risco de segurança da Fase 7, chave do ESP32). Não esconder nem prometer até haver decisão.

## 09 — Janela de colheita — `/inteligencia/colheita`

**Objetivo:** ver a janela de colheita recomendada por lote e aceitar ou rejeitar.
**Perfil:** os dois.
**Componentes e dados:**
- Dados: `listRecomendacoes`, `aceitarRecomendacao`, `rejeitarRecomendacao`.
- Cartões por lote com intervalo de datas, "Índice de confiança (regra)", Aceitar/Rejeitar e selo Pendente/Aceita/Rejeitada.
- Botão "Recalcular janelas".
**Problemas visuais:**
- Dois cartões no canto esquerdo e o resto da tela vazio.
- Aceitar e Rejeitar com o mesmo peso.
- Sem comparação entre lotes no tempo.
**Responsivo:** os cartões têm largura fixa. No celular, achado geral 1.
**Temas e acessibilidade:** os selos usam ✓ ✕ ● e texto (bom).
**Estados:** "Carregando dados de colheita...", vazio com instrução "Clique em Recalcular".
**Risco funcional:** aceitar/rejeitar muda dado. Confirmar se a ação é reversível antes de propor confirmação ou desfazer.

## 10 — Janela de exportação — `/inteligencia/exportacao`

**Objetivo:** mostrar os meses de maior exportação brasileira e o encaixe da colheita do usuário.
**Perfil:** os dois.
**Componentes e dados:**
- Dados: `fetchExportacao` (Comex Stat/MDIC).
- Tabs Manga/Uva, barras do volume médio por mês, "Últimos 12 meses", "Preço médio FOB", "Principais destinos".
- "Sua colheita × janela de exportação".
**Problemas visuais:**
- O gráfico de barras não tem eixo nem unidade visível.
- Destinos em barras finas.
- A fonte aparece só no subtítulo.
**Responsivo:** gráfico e colunas lado a lado. No celular, achado geral 1.
**Temas e acessibilidade:** sem resumo textual do gráfico. A MolduraGrafico resolve.
**Estados:** "Consultando o Comex Stat...", vazio "Nenhuma janela de colheita ainda".
**Risco funcional:** não apresentar média histórica como projeção.

## 11 — Mercado — `/mercado`

**Objetivo:** dar contexto de dólar PTAX, preço médio de exportação e cotações registradas.
**Perfil:** os dois.
**Componentes e dados:**
- Dados: `listMercado`.
- 3 cartões: Dólar PTAX (Banco Central), Manga e Uva (preço médio de exportação), mais a tabela "Cotações registradas" (Cultura, Moeda, Preço médio, Data).
**Problemas visuais:**
- Os cartões são bons, mas a data e a origem aparecem em letra muito pequena.
- A tabela repete a mesma cultura.
- Metade de baixo vazia.
**Responsivo:** 3 cartões em linha. No celular, achado geral 1.
**Temas e acessibilidade:** contraste do texto pequeno a conferir.
**Estados:** "Carregando dados de mercado...", "Nenhuma cotação registrada".
**Risco funcional:** não inventar série histórica. Só mostrar tendência se a API tiver a série.

## 12 — Logística — `/logistica`

**Objetivo:** comparar modal de transporte e porto/aeroporto de saída de manga e uva.
**Perfil:** os dois.
**Componentes e dados:** dados de `fetchLogistica` (Comex Stat). Dois painéis, Manga e Uva, com barras de modal e barras de porto/aeroporto e percentuais.
**Problemas visuais:**
- Muitas barras finas de mesmo peso, com nomes de porto longos e em maiúsculas.
- Sem destaque do principal.
**Responsivo:** dois painéis lado a lado. No celular, achado geral 1.
**Temas e acessibilidade:** percentuais em texto (bom). As barras não têm denominador explícito.
**Estados:** só "Consultando o Comex Stat...". Falta estado de erro visível e vazio.
**Risco funcional:** deixar claro que é dado nacional, não da fazenda.

## 13 — Perfil — `/conta`

**Objetivo:** ver e editar dados pessoais, fazendas e preferências, e sair.
**Perfil:** os dois. O técnico vê "Propriedades acompanhadas", o proprietário vê "Minhas fazendas".
**Componentes e dados:**
- Dados: `fetchMe`, `updateUsuario`, `createPropriedade`.
- Cartão do avatar com Sair, "Dados pessoais" (nome, telefone, e-mail).
- "Minhas fazendas" com "Adicionar propriedade" (formulário com GPS) e Preferências (perfil de acesso, modo noturno).
**Problemas visuais:**
- O botão Sair fica no cartão do avatar, perto das ações de edição.
- Cancelar e Salvar ficam longe dos campos.
**Responsivo:** duas colunas fixas. No celular, achado geral 1.
**Temas e acessibilidade:** o modo noturno fica num botão "Usar tema escuro". Conferir rótulo do estado atual.
**Estados:** formulário com erro por campo da fazenda, vazio "Nenhuma propriedade vinculada".
**Risco funcional:** editar e sair precisam ficar distintos. Não expor dados de outros usuários.

## 14 — Produtores — `/cadastros/produtores`

**Objetivo:** listar os produtores cadastrados com contato e fazenda principal.
**Perfil:** técnico pelo menu. O proprietário abre por URL e vê a lista (ver achado geral 3).
**Componentes e dados:**
- Dados: `listUsuarios`.
- Busca por nome, e-mail ou CPF/CNPJ.
- Tabela com Nome/Razão social, E-mail, CPF/CNPJ, Telefone e Fazenda principal.
**Problemas visuais:**
- 1 linha e tela vazia.
- Dados pessoais (CPF, telefone) em texto corrido sem hierarquia.
**Responsivo:** tabela de 5 colunas sem alternativa. No celular, achado geral 1.
**Temas e acessibilidade:** sem ação na linha. Avaliar se deve abrir detalhe.
**Estados:** "Carregando produtores...", "Nenhum produtor encontrado".
**Risco funcional:** dado pessoal (CPF/CNPJ). Conferir autorização no backend antes de mostrar a quem não é técnico.

## 15 — Propriedades — `/cadastros/propriedades`

**Objetivo:** listar, criar, editar e excluir propriedades.
**Perfil:** técnico pelo menu. Conferir o acesso do proprietário (achado geral 3).
**Componentes e dados:**
- Dados: `listPropriedades`, `createPropriedade`, `updatePropriedade`, `deletePropriedade`.
- Busca, "Nova propriedade", tabela com Propriedade, Município/UF, Área, Coordenadas e Ações.
- Formulário com nome, município, área, latitude e longitude.
**Problemas visuais:**
- Coordenadas cruas em coluna.
- Sem quantidade de lotes nem produtor.
- 1 linha e tela vazia.
**Responsivo:** tabela sem lista no celular.
**Temas e acessibilidade:** ícones de editar/excluir pequenos. Conferir `aria-label`.
**Estados:** "Carregando propriedades...", "Nenhuma propriedade cadastrada".
**Risco funcional:** excluir propriedade afeta lotes. Confirmação proporcional (Dialogo tom perigo).

## 16 — Culturas — `/cadastros/culturas`

**Objetivo:** manter as culturas com faixas de temperatura e umidade e ciclo em dias.
**Perfil:** técnico (o backend exige `somente_tecnico!` para criar, editar e excluir).
**Componentes e dados:**
- Dados: `listCulturas`, `createCultura`, `updateCultura`, `deleteCultura`.
- Tabela com Cultura, Faixa de temperatura, Faixa de umidade, Ciclo (dias) e Ações.
- Formulário com 6 campos.
**Problemas visuais:**
- As faixas aparecem só como texto ("22 – 35 °C"), difíceis de comparar entre culturas.
- Nomes repetidos (Manga e Manga Palmer).
**Responsivo:** 5 colunas. No celular, achado geral 1.
**Temas e acessibilidade:** sem indicação de que os limites são provisórios.
**Estados:** "Carregando culturas...", "Nenhuma cultura encontrada".
**Risco funcional:** não mudar limites. Mostrar que são provisórios, sem validação agronômica.

## 17 — Sensores — `/cadastros/sensores`

**Objetivo:** cadastrar sensores ESP32, vincular a lotes e ver a última leitura.
**Perfil:** técnico pelo menu. Conferir o acesso do proprietário.
**Componentes e dados:**
- Dados: `listSensores`, `listLotes`, `createSensor`, `updateSensor`, `deleteSensor`, `createLeitura`.
- "Integração ESP-32" (guia com endpoint, payload e firmware), busca, filtro de status.
- Tabela com Código (MAC), Lote, Última leitura, Status e Ações.
- Formulário com lote vinculado (Selecao) e status Ativo/Manutenção/Inativo.
**Problemas visuais:**
- O status "ATIVO" é o cadastrado, não a comunicação real.
- A última leitura não tem horário relativo.
- O guia técnico fica no meio da tela.
**Responsivo:** tabela sem lista no celular.
**Temas e acessibilidade:** o código em fonte monoespaçada ajuda. Selo de status sem ícone.
**Estados:** "Carregando sensores...", "Nenhum sensor encontrado".
**Risco funcional:** não mostrar "online" sem regra (por exemplo, última leitura nos últimos N minutos), e essa regra precisa de decisão.

## Git status

`git status --short` em 24/11/2026: 69 entradas (22 M, 36 D, 11 ??).

| Origem | Itens |
| --- | --- |
| **Outra pessoa / outra etapa — não tocar** | 36 apagados (D): `components/automacao/*`, `components/overlay/*`, `screens/15_AutomacaoPage.tsx`, `screens-public/AutomacaoDemo.tsx`, `public/favicon.svg` (troca de logo) |
| Etapas anteriores (landing, login/cadastro, Selecao, Lotes, Inativo, logo) | M: `index.html`, `package-lock.json`, `Logo.tsx`, `index.css`, `AppShell.tsx`, `Sidebar.tsx`, `lib/api.ts`, `1_LandingPage.tsx`, `2_LoginPage.tsx`, `3_SignupPage.tsx`, `auth.css`, `01_DashboardPage.tsx`, `02_LeiturasPage.tsx`, `03_AlertasPage.tsx`, `04_LotesPage.tsx`, `05_LoteDetalhePage.tsx`, `06_JanelaColheitaPage.tsx`, `08_MercadoPage.tsx`, `14_SensoresPage.tsx`; novos: `Selecao.tsx/.css`, `public/images/landing/`, `logo-emblema.png`, `favicon.png`, `apple-touch-icon.png`, `vercel.json`, `docs/superpowers/` |
| Este plano (Fase 0 + Fase 3) | novos: `src/components/ui/`, `src/screens-dev/`, `docs/redesign/`; M: `App.tsx` (AvisosProvider), `main.tsx` (tokens.css), `routes/index.tsx` (rota `/dev/componentes` só em DEV), `components/Selecao.tsx` (props `aria-describedby`/`aria-required`) |

Observação para o commit: `docs/redesign/estado-atual/` tem cerca de 19 MB de fotos. Decidir se vai para o git ou fica só local.
