# Redesign do login e do cadastro · design

Data: 24/11/2026 · Projeto: HarvestPoint (`Frontend/apps/web`) · Telas: `src/screens-public/2_LoginPage.tsx` (`/login`), `src/screens-public/3_SignupPage.tsx` (`/criar-conta`) e o estilo compartilhado `src/screens-public/auth.css`

Segundo passo do roteiro de redesign: (1) landing ✓, **(2) login e cadastro**, (3) base de componentes do app, (4) Dashboard, (5) telas internas em lotes, (6) acabamento, (7) performance e segurança.

## Por que

Depois da landing nova, o login e o cadastro precisam parecer **o mesmo site**: quem clica em "Criar conta" ou "Entrar" na landing deve sentir que só trocou o conteúdo, não que caiu em outra página. Os públicos são os mesmos: a banca do PI e produtores pequenos e médios do Vale.

## Objetivos

- Login e cadastro na **direção A ("continuação da landing")**: mesma foto e mesmo cabeçalho transparente da landing, formulário num cartão branco **à direita** nas duas telas.
- Cadastro com a **escolha do perfil primeiro** (Proprietário ou Técnico de campo), mostrando só os campos daquele perfil.
- Lado esquerdo do cadastro com o **passo a passo depois do cadastro** e a caixa **"Tenha em mãos"** (versão 1 escolhida pelo Kauã).
- Estados completos: carregando, desativado durante o envio, erro perto do campo, erro geral e foco visível.

## Fora do escopo

- "Esqueci minha senha" (não existe fluxo no backend).
- Qualquer mudança na API, nas regras de validação (`src/lib/validacao.ts`) ou nos campos enviados.
- Telas internas, base de componentes e Dashboard (próximos passos).

## O que não pode acontecer

- Mudar o que é enviado ao backend ou quebrar o login/cadastro que funciona hoje.
- Revelar se um e-mail existe (o backend já responde igual; o texto da tela continua genérico).
- Rolagem dentro do cartão, campos cortados ou lado a lado apertados no celular.
- Textos que prometem algo que o sistema não faz.

## Abordagens consideradas

1. **Reescrever o visual dentro dos arquivos atuais** (as duas telas mais o `auth.css` compartilhado), mantendo a lógica de estado e envio como está. **Escolhida**: menos risco e segue o padrão que já existe.
2. Criar componentes de formulário compartilhados (`Campo`, `Botao`) agora. Descartada neste passo: é o trabalho do passo 3 (base de componentes), e fazê-lo aqui misturaria os dois.
3. Direção B (tela dividida, formulário sem cartão). Mostrada nos esboços; o Kauã seguiu a direção A.

## Decisões do Kauã (vistas nos esboços)

- **Direção A** para as duas telas.
- **Cadastro:** lado esquerdo com a versão 1: passos numerados (1 Crie a conta e a fazenda · 2 Cadastre os lotes · 3 Ligue o kit ESP32 no lote · 4 Acompanhe os alertas), o passo 1 destacado, e a caixa "Tenha em mãos" (e-mail e senha de 6+ caracteres; município, área e localização da fazenda, com o GPS preenchendo; código de convite para técnico).
- **Técnico de campo:** somem os campos da fazenda e aparece só o código de convite, com a frase "O técnico vê todas as propriedades, por isso o cadastro precisa do convite."

## Como fica cada tela

**Comum às duas**
- Fundo: a **mesma foto do hero da landing** (`hero-fundo-1440/2880/900.jpg`), com o mesmo véu escuro. As fotos `auth-bg.jpg` e `signup-bg.jpg` deixam de ser usadas.
- Cabeçalho transparente (igual ao topo da landing): logo branco e verde, link para `/`, e à direita "Ainda não tem conta? **Criar conta**" (login) ou "Já tem conta? **Entrar**" (cadastro). Sai o texto "Plataforma ativa no Vale do São Francisco".
- Layout: texto à esquerda e cartão branco de 470 px à direita, com raio de 20 px e sombra.
- Campos com rótulo acima, borda `#D6D4CB` e foco com borda e anel `#3F6B4A`; botão principal `#3F6B4A`. Fontes Newsreader (título grande), Plus Jakarta Sans (título do cartão) e Inter (o resto).

**Login**
- Esquerda: sobrelinha "MANGA E UVA · VALE DO SÃO FRANCISCO", título "Bem-vindo de volta." e o texto "Veja como estão seus lotes agora: leituras do sensor, alertas e a janela de colheita.", mais 3 itens com ícone (leitura a cada 15 s · alertas pela faixa da cultura · janela de colheita × exportação).
- Cartão: "Entrar" / "Acesse sua conta do HarvestPoint.", E-mail, Senha (com mostrar/ocultar), botão "Entrar →" (mostra "Entrando…" e fica desativado durante o envio) e "Não tem uma conta? Criar conta".

**Cadastro**
- Esquerda: sobrelinha "COMECE PELA PRÓXIMA SAFRA", título "Crie sua conta.", o texto curto, os 4 passos e a caixa "Tenha em mãos".
- Cartão: "Criar conta" / "Primeiro, como você vai usar o HarvestPoint?", os dois cartões de perfil, Nome completo, E-mail e Senha lado a lado, "SUA FAZENDA" com "Cadastrar agora / Depois", e os campos da fazenda (nome; município e área; latitude e longitude; "Usar minha localização (GPS)") **ou**, para técnico, o código de convite. Botão "Criar conta" e "Já tem uma conta? Entrar".
- Erros: embaixo de cada campo (como hoje) e o resumo no topo do cartão.

**Celular (menos de 1024 px)**
- Uma coluna só: cabeçalho, título curto e o cartão em largura total. Os 3 itens do login e os passos e a caixa do cadastro vão **abaixo do cartão**, sobre a foto.
- E-mail e Senha do cadastro ficam um embaixo do outro; município/área e latitude/longitude continuam em duas colunas a partir de 400 px.
- Sem rolagem dentro do cartão: quem rola é a página.

## Escolhas minhas (confira)

- **Rótulo "E-mail"** no lugar de "E-mail profissional": produtor pequeno pode usar e-mail pessoal.
- **Mesma foto da landing** nas duas telas, pela continuidade.
- **O ícone pequeno no topo do cartão sai**: o logo já está no cabeçalho.
- **O resumo de erros** continua no topo do cartão, só quando houver erro.

## Restrições

- Lógica de estado, validação e chamadas (`login`, `signup`, `readApiError`, `validarConta`, `validarFazenda`, `pegarLocalizacao`) **não mudam**.
- O `RootGate` e o redirecionamento para `/dashboard` depois de entrar ou criar conta continuam iguais.
- Só mudam `2_LoginPage.tsx`, `3_SignupPage.tsx` e `auth.css`. Outros integrantes também mexem no Frontend.
- Movimento: só a animação de entrada que já existe (`hp-page-in`), respeitando "reduzir movimento".

## Como saber que ficou pronto

- As duas telas iguais aos esboços aprovados em 1440, 1280, 768, 390 e 375 px, sem rolagem horizontal nem dentro do cartão.
- Login real com a conta de demonstração funciona e leva a `/dashboard`; senha errada mostra o erro genérico.
- Cadastro: Proprietário com fazenda, Proprietário sem fazenda e Técnico (sem convite → erro no campo; com convite errado → erro do backend) se comportam como hoje.
- Botões desativados e com texto de carregando durante o envio; foco visível no teclado.
- `npx tsc -b`, `npx oxlint` e `npm run build` sem erros.
