# Auditoria visual — alinhamento, proporção e layout (25/11/2026)

Feita no navegador (Edge headless, conta demo), com foto e medição automática de cada tela.
A medição verifica, em cada tela e largura:

- rolagem lateral da página;
- texto cortado (com "…" ou escondido);
- elemento que passa da borda do seu container;
- cabeçalho de tabela desalinhado da coluna;
- selo ou botão espremido.

## Levantamento

- **Telas identificadas: 17.**
  - Públicas: landing, login, criar conta.
  - Internas: Dashboard, Alertas, Lotes, detalhe do lote, Leituras, Janela de colheita, Janela de exportação, Mercado, Logística, Perfil.
  - Cadastros: Produtores, Propriedades, Culturas, Sensores.
- **Larguras e temas:**
  - públicas em 1440 px e 390 px;
  - internas em 1440 px (claro e escuro), 1024 px e 390 px;
  - 62 combinações no total.
- **Telas que não puderam ser analisadas:** nenhuma.
  - Exportação e Logística dependem do Comex Stat (serviço externo lento), então levaram uma espera maior.
- **Limitações:**
  - A conta demo é de produtor. Os cadastros mostram só o que um produtor vê, por exemplo 1 produtor.
  - A visão de técnico não foi fotografada.

## Diagnóstico

| Tela | Componente | Problema encontrado | Gravidade | Correção |
|---|---|---|---|---|
| Leituras, Mercado, Produtores, Propriedades, Culturas, Sensores | Container da tabela | No celular a tabela ficava **cortada na direita**: o container usava `overflow: hidden`, então as colunas finais sumiam e não dava para rolar. | Alta | Classe compartilhada `.hp-tabela-simples`: a tabela rola dentro do próprio cartão, com borda arredondada e largura mínima legível. |
| As mesmas 6 telas | Espaçamento | Margem extra de 16–20 px somada ao espaçamento padrão da página. O vão entre busca e tabela ficava maior que no resto do sistema. | Média | Margem removida. O espaçamento vem só da página. |
| Leituras, Colheita, Produtores, Propriedades, Culturas, Sensores | Cabeçalho (título + botões) | No celular o título ficava espremido numa coluna fina e o botão saía da tela. | Alta | Classe compartilhada `.hp-pagina-cab`, que quebra para baixo quando falta espaço. |
| Leituras, Produtores, Propriedades, Culturas, Sensores | Barra de busca e filtros | Altura fixa de 64 px sem quebra de linha: no celular a busca e o filtro ficavam espremidos lado a lado. Também tinha margem dupla. | Média | Classe compartilhada `.hp-barra-filtros`: altura mínima, quebra em linhas no celular, sem margem extra. |
| Leituras | Tabela | Colunas sem largura definida: as de número ficavam presas na ponta direita, com um vão grande depois de Data/Hora. | Média | `colgroup` com larguras proporcionais. |
| Detalhe do lote | Gráfico | Horários 56 unidades abaixo da área desenhada, deixando uma faixa vazia. | Média | Horários logo abaixo do gráfico e altura do SVG ajustada. |
| Detalhe do lote | Cartões Ciclo × Condições | Rodapés em alturas diferentes e sobra de espaço no cartão do ciclo. | Média | Os dois cartões em coluna, com rodapé na base e separador. |
| Detalhe do lote | Tabela de leituras | Mesmo vão entre as colunas de texto e as de número. | Baixa | `colgroup` proporcional e largura mínima. |
| Janela de colheita | Grade de cartões | Os 2 cartões ocupavam só metade da largura, com sobra à direita. | Média | `.hp-colheita-grade`: 1 cartão até 560 px, 2 cartões meio a meio, 3 ou mais em grade, 1 coluna no celular. |
| Janela de colheita | Título do cartão | "LOTE LOTE B2": palavra repetida. | Baixa | Não repete "Lote" quando o nome já começa com a palavra. |
| Mercado | Título "Cotações registradas" | Vão de cerca de 45 px até a tabela (margem dupla). | Baixa | Título e tabela numa seção só, com 12 px entre eles. |
| Mercado | Tabela | Colunas desequilibradas. A data ficava deslocada 22 px no celular. | Baixa | Larguras rebalanceadas e rolagem própria. |
| Perfil | Grade | No celular a coluna da direita **vazava 122 px** para fora da tela. | Alta | `.hp-perfil-grade`: uma coluna no celular. |
| Perfil | Cartão de identificação | Bem mais curto que a coluna da direita, com vão embaixo. | Baixa | Cartão fixo ao rolar a página (sticky) no desktop. |
| Perfil | Campos lado a lado | Nome e telefone espremidos no celular. | Baixa | Quebram para uma coluna quando falta espaço. |
| Dashboard (1024 px) | Cartões de temperatura e umidade | Nome cortado com "…" ("Temperatura · média da…"). | Média | O nome quebra em duas linhas, igual nos dois cartões. |
| Dashboard (1024 e 390 px) | Selos dos indicadores | O selo vazava 6–20 px do espaço dele. | Média | Correção no componente `SeloStatus`: quebra a linha só quando falta espaço. |
| Dashboard (1024 px) | Link "Janela de exportação & logística" | Espremido. | Baixa | Pode quebrar a linha. |
| Janela de exportação | Cartão do gráfico | Altura fixa de 180 px num cartão esticado até o cartão vizinho: sobrava espaço embaixo. | Média | O gráfico cresce até ocupar o cartão. |
| Logística | Rodapé "NCM · período…" | Em alturas diferentes nos dois cartões. | Baixa | Rodapé na base de cada cartão, com separador. |
| Alertas | Chip do lote na tabela | "Lote C3 - Maracu…" cortado. | Média | O nome quebra dentro do chip e nunca é cortado. |

Telas sem problema estrutural encontrado: landing, login, criar conta e Lotes. Dashboard e Alertas tiveram só os pontos da tabela acima.

## Causas compartilhadas

Três problemas vinham do mesmo código copiado em várias telas, por isso viraram classes globais em `src/index.css`:

- `.hp-tabela-simples`: container da tabela.
- `.hp-pagina-cab`: cabeçalho da tela.
- `.hp-barra-filtros`: busca e filtros.

O selo de status foi corrigido no componente compartilhado (`components/ui/ui.css`). Ele ficou igual quando há espaço e só quebra a linha quando falta.

## Arquivos modificados

- `src/index.css`: classes globais de tabela, cabeçalho, barra de filtros, grade da colheita e grade do perfil.
- `src/components/ui/ui.css`: selo de status.
- `src/screens/02_LeiturasPage.tsx`, `11_ProdutoresPage.tsx`, `12_PropriedadesPage.tsx`, `13_CulturasPage.tsx`, `14_SensoresPage.tsx`: classes compartilhadas. Leituras também ganhou `colgroup`.
- `src/screens/05_LoteDetalhePage.tsx`: gráfico, cartões e tabela.
- `src/screens/06_JanelaColheitaPage.tsx`: grade e título.
- `src/screens/07_JanelaExportacaoPage.tsx`: gráfico.
- `src/screens/08_MercadoPage.tsx`: seção de cotações e tabela.
- `src/screens/09_LogisticaPage.tsx`: rodapés.
- `src/screens/10_PerfilPage.tsx`: grade e campos.
- `src/screens/dashboard.css`: nome dos cartões e link.
- `src/screens/alertas/alertas.css`: chip do lote.

Nada de regra de negócio, API, banco ou dados foi alterado para esta auditoria.

## Ajuste extra (pedido durante a auditoria): tabela de Alertas

- Antes: colunas com largura fixa em pixels. "Lote C3 - Maracujá" quebrava em 2 linhas, e em 1024 px a coluna de mensagem **sumia** (largura 0).
- Agora:
  - As colunas curtas (prioridade, lote, tipo, data, ações) têm o tamanho exato do conteúdo, numa linha só, e a mensagem fica com o resto.
  - Até 1100 px a tabela vira a lista em cartões.
  - O selo nunca quebra dentro da palavra.
- Medido: o início de cada cabeçalho coincide com o início de cada coluna, em 1440 px no claro e no escuro.

## Validação

- **Rodada "depois":** 62 combinações (17 telas × larguras × tema).
  - 61 sem nenhum problema medido.
  - A única marcação (título "TEMPERATURA" 13 px maior que a coluna de Leituras no celular) foi corrigida, aumentando a largura mínima da tabela.
- **Rolagem lateral da página:** 0 em todas as telas.
- **Checagens automáticas:** Alertas 27/27, Dashboard 39/39 e build ok.
- **Fotos:** antes e depois ficam na pasta de rascunho da sessão (`auditoria2/` = antes, `auditoria3/` = depois).

## Pendências

- **Textos que vêm da API em caixa alta sem acento** ("MARITIMA", "VIA NAO DECLARADA" na Logística) e preços em formato "BRL 16.80" no Mercado. É conteúdo, não layout: não mexi, para não alterar dados.
- **Perfil:** o rodapé do menu mostra "Produtor" e o Perfil mostra "Proprietário". Isso é texto inconsistente, não layout.
