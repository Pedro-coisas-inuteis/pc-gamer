# Finanças+ 🐷💚

> **Organize. Planeje. Conquiste.**

Aplicativo de finanças pessoais para **Windows (desktop)** e para o **navegador (versão web)** que ajuda a organizar suas finanças com um visual **pixel art** cheio de personalidade: acompanhe quanto você já juntou, quanto investiu e quanto pretende guardar, com objetivos, carteira de investimentos, gráficos e um guia de investimentos para quem está começando.

Feito com **Electron + React + TypeScript** (desktop), **Vite/React** (versão web) e backend em **Neon** (Postgres + Neon Auth + Neon Functions).

<p align="center">
  <img src="docs/screenshots/login.png" alt="Tela de login do Finanças+" width="800">
</p>

---

## Sumário

- [Funcionalidades](#funcionalidades)
- [Capturas de tela](#capturas-de-tela)
- [Stack e arquitetura](#stack-e-arquitetura)
- [Baixar e instalar (Windows)](#baixar-e-instalar-windows)
- [Versão web (navegador)](#versão-web-navegador)
- [Como usar](#como-usar)
- [Desenvolvimento](#desenvolvimento)
- [Backend (Neon)](#backend-neon)
- [Privacidade e segurança](#privacidade-e-segurança)
- [Regras de cálculo](#regras-de-cálculo)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Assets e créditos](#assets-e-créditos)
- [Limitações](#limitações)
- [Licença](#licença)

---

## Funcionalidades

### Conta e acesso
- **Cadastro** com nome, e-mail e senha (mínimo de 8 caracteres).
- **Verificação de e-mail com código OTP de 6 dígitos** antes do primeiro acesso.
- **Login** com e-mail e senha, com mensagens de erro claras.
- **Sessão persistente**: ao reabrir o app você continua conectado (o cookie de sessão é gravado em disco pelo processo principal).
- **Recuperação de senha** por código enviado ao e-mail.
- **Sair da conta** com diálogo de confirmação.

### Início (painel)
- Saudação personalizada (`Olá, {nome}!`) e dica do dia.
- Cartões de estatística: **Já juntei**, **Já investi**, **Pretendo guardar** e **Objetivos ativos**.
- **Resumo Financeiro**: gráfico de barras comparando o total guardado acumulado com o total investido (a valor de custo) nos últimos **6 ou 12 meses**.
- **Últimas transações**, prévia dos **Meus Objetivos** e cartão **Dica do Dia** com dicas rotativas.

### Transações
- Histórico unificado de **depósitos**, **resgates** e **investimentos**, com filtros (Tudo, Guardado, Resgates, Investimentos).
- Indicadores: Guardado no total, Resgates, Investido (custo) e Guardado neste mês.
- **Nova movimentação**: guardar ou resgatar dinheiro (com objetivo opcional), valores rápidos, descrição e data.
- Exclusão com confirmação. _Movimentações não podem ser editadas: exclua e crie novamente._

### Objetivos
- **Vários objetivos por pessoa**, com nome, valor-alvo, ícone, prazo opcional e barra de progresso.
- **Simulação** de quanto guardar por mês para conquistar o objetivo (considerando o prazo ou a sua meta mensal).
- **Guardar dinheiro** e **Resgatar** direto no cartão do objetivo — resgates não podem passar do saldo guardado.
- Objetivo marcado como **Concluído** automaticamente ao atingir o valor-alvo.
- Editar e excluir pelo menu de três pontos (⋮). Ao excluir um objetivo, o histórico de transações é preservado (elas ficam sem vínculo).

### Investimentos
- **Carteira de investimentos** com nome, categoria (Poupança, Renda Fixa, Fundos, Ações, Criptomoedas, Outros), valor investido (custo), valor atual e data.
- Rentabilidade por ativo e total; edição e exclusão pelo menu ⋮.
- **Desempenho dos Investimentos** (gráfico de barras) e **Alocação da Carteira** (gráfico de rosca por categoria).
- Prévia **Meus Objetivos** ao lado da carteira.
- **Aprenda sobre investimentos**: cartões explicando cada categoria em linguagem simples, com nível de risco, exemplos e dicas.
- **Guia rápido para começar**: quatro passos para quem está dando os primeiros passos.

### Configurações
- Perfil (nome e e-mail, somente leitura), **meta mensal** de economia com progresso do mês.
- **Tema Claro / Escuro** (a preferência fica salva no computador).
- Informações do app, versão e opção de **sair da conta**.

---

## Capturas de tela

| Início (tema claro) | Início (tema escuro) |
| --- | --- |
| <img src="docs/screenshots/dashboard.png" alt="Painel Início no tema claro" width="420"> | <img src="docs/screenshots/dashboard-escuro.png" alt="Painel Início no tema escuro" width="420"> |

| Objetivos | Investimentos |
| --- | --- |
| <img src="docs/screenshots/objetivos.png" alt="Página de Objetivos" width="420"> | <img src="docs/screenshots/investimentos.png" alt="Página de Investimentos" width="420"> |

| Transações | Aprenda sobre investimentos |
| --- | --- |
| <img src="docs/screenshots/transacoes.png" alt="Página de Transações" width="420"> | <img src="docs/screenshots/investimentos-aprender.png" alt="Área Aprenda sobre investimentos e Guia rápido" width="420"> |

<p align="center">
  <img src="docs/screenshots/verificacao-email.png" alt="Tela de confirmação de e-mail com código de 6 dígitos" width="720">
</p>

---

## Stack e arquitetura

| Camada | Tecnologia |
| --- | --- |
| Desktop | Electron 45, electron-vite (Vite 8), TypeScript 7 |
| Interface | React 19, Recharts, CSS próprio (pixel art), fontes Pixelify Sans + Nunito |
| Processo principal | Autenticação via Neon Auth em partição persistente, API com JWT Bearer e cache de 5 min |
| Versão web | Build estático Vite (`out/web`) + `window.financas` no navegador, publicado como Static Site no Render |
| Backend | Neon Postgres, Neon Auth (Managed Better Auth), Neon Function `api` (Hono + Zod + jose) |
| Distribuição | electron-builder (instalador NSIS x64) + Static Site no Render |

**Fluxo de dados**

```
Renderer (React)
   │  window.financas (contextBridge / IPC)
   ▼
Preload (sandbox, sem Node)
   │
   ▼
Processo principal (Electron)
   ├─ AuthService ──▶ Neon Auth (cookie HttpOnly/Secure em persist:financas-auth)
   └─ ApiService  ──▶ Neon Function /api/* (Authorization: Bearer <JWT de 15 min>)
                              │ valida JWT (JWKS + issuer) e entradas (Zod)
                              ▼
                        Neon Postgres (dados isolados por user_id)
```

- O **renderer nunca acessa a rede diretamente** e nunca vê o cookie de sessão nem o JWT.
- A janela roda com `contextIsolation`, `sandbox` e sem `nodeIntegration`; navegação para fora é bloqueada e links externos abrem no navegador padrão.
- As agregações e os gráficos (guardado, investido, evolução mensal, alocação) são calculados no app a partir de `GET /api/data`.

**Versão web (modo estático — usado no Render):** o build `npm run build:web` gera `out/web` (HTML, assets e `web-bridge.js`). A ponte `web/static/web-bridge.js` define `window.financas` no navegador e chama caminhos na mesma origem: `/neon-auth/*` e `/api/*`, que o Render Static Site reescreve (rewrite) para a Neon Auth e para a Neon Function. O cookie de sessão `HttpOnly`/`Secure` da Neon Auth fica no navegador (primeira parte) e o JWT é buscado em `/neon-auth/token` e mantido apenas em memória. As respostas seguem o mesmo formato dos canais IPC do Electron, incluindo as mensagens de erro em português.

**Versão web (modo Node — alternativa/auto-hospedado):** `web/server.mjs` serve `out/renderer`, injeta `web/bridge.js` e faz proxy da Neon Auth e da Neon Function. Nesse modo o cookie da Neon Auth fica guardado no servidor num cookie `HttpOnly`/`SameSite=Lax` (`financas_session`) e o JWT fica em cache no servidor — o navegador nunca vê o JWT. As chamadas `/web/auth/*` e `/web/data/*` têm as mesmas respostas que os canais IPC.

---

## Baixar e instalar (Windows)

**Requisitos:** Windows 10/11 (x64) e conexão com a internet.

**Baixe o instalador pronto na página de releases:**

> **[⬇️ FinançasPlus-Setup-1.0.0.exe](https://github.com/Pedro-coisas-inuteis/pc-gamer/releases/download/v1.0.0/FinancasPlus-Setup-1.0.0.exe)** — [ver release v1.0.0](https://github.com/Pedro-coisas-inuteis/pc-gamer/releases/tag/v1.0.0)

Também é possível gerar o instalador localmente com `npm run dist` (veja [Desenvolvimento](#desenvolvimento)), em `release/FinancasPlus-Setup-1.0.0.exe`.

1. Execute `FinancasPlus-Setup-1.0.0.exe`.
2. Escolha a pasta de instalação (instalação **por usuário**, não precisa de administrador). O instalador cria atalhos na **Área de Trabalho** e no **Menu Iniciar**.
3. Abra o **Finanças+** pelo atalho.

**Aviso do Windows SmartScreen:** o instalador não é assinado digitalmente, então o Windows pode exibir "O Windows protegeu o computador". Clique em **Mais informações → Executar assim mesmo**.

**Desinstalação:** pelo Windows ("Aplicativos instalados") ou pelo atalho do desinstalador. Seus dados ficam guardados na sua conta na nuvem e não são apagados.

> O aplicativo precisa de internet para entrar e sincronizar os dados. A sessão, o tema e os arquivos de interface ficam guardados localmente.

---

## Versão web (navegador)

A versão web está publicada em **https://pc-gamer-v7ss.onrender.com** (Render Static Site, plano free), com a mesma interface, conta e dados do app desktop (backend Neon compartilhado).

### Modo estático (Render Static Site)

- **Build:** `npm run build:web` (`vite.web.config.ts`) gera `out/web` com `index.html`, assets e `web-bridge.js`.
- **`web/static/web-bridge.js`** — implementa `window.financas` no navegador via `fetch` na mesma origem (`/neon-auth/*` e `/api/*`), com a mesma API exposta pelo preload do Electron.
- **Configuração no Render (Static Site):**
  - Build Command: `ELECTRON_SKIP_BINARY_DOWNLOAD=1 npm ci --include=dev --no-audit --no-fund && npm run build:web`
  - Publish Directory: `out/web`
  - Rewrites (Redirects/Rewrites):
    - `/neon-auth/*` → `https://ep-autumn-meadow-bnimxtpt.neonauth.c-10.us-east-2.aws.neon.tech/neondb/auth/*`
    - `/api/*` → `https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech/api/*`
  - A origem pública do site precisa estar em **Trusted origins** da Neon Auth (já cadastrada para `https://pc-gamer-v7ss.onrender.com`).

Rodar localmente (o proxy do Vite encaminha `/neon-auth` e `/api` para o Neon; `http://localhost:5173` é uma origem confiável na Neon Auth):

```bash
npm run build:web
npm run preview:web        # http://localhost:5173
```

### Modo Node (alternativa/auto-hospedado)

- **`web/server.mjs`** — servidor Node sem dependências extras: serve a interface gerada em `out/renderer`, injeta `web/bridge.js` e faz proxy da Neon Auth (sessão guardada em cookie `HttpOnly` first-party `financas_session`) e da Neon Function (JWT com cache de 5 min).
- **`web/bridge.js`** — implementa `window.financas` no navegador via `fetch` na mesma origem, com a mesma API exposta pelo preload do Electron.
- **`render.yaml`** — blueprint do Render para o modo Node (Web Service Node, plano free, build `npm ci && npm run build`, start `node web/server.mjs`, health check `/health`). Nenhum segredo é necessário no Render: as URLs da Neon Auth e da API são públicas.

```bash
npm run build
node web/server.mjs        # http://localhost:3000
```

Variáveis opcionais: `PORT`, `HOST`, `AUTH_BASE_URL`, `AUTH_ORIGIN`, `API_BASE_URL`, `RENDERER_DIR` e `COOKIE_SECURE=1`.

---

## Como usar

1. **Crie sua conta** em "Criar uma conta" (nome, e-mail e uma senha com pelo menos 8 caracteres).
2. **Confirme o e-mail**: enviamos um código de 6 dígitos para o endereço informado. O remetente é `auth@mail.myneon.app` (confira também a pasta de spam). O código expira em poucos minutos e pode ser reenviado.
3. **Entre** no app e vá em **Configurações** para definir sua **meta mensal**.
4. Em **Objetivos**, crie suas metas ("Novo objetivo") e registre quanto já guardou em cada uma.
5. Em **Investimentos**, adicione seus investimentos com valor investido e valor atual para acompanhar a rentabilidade.
6. Use **Transações** para ver tudo o que entrou, saiu e foi investido.
7. **Esqueceu a senha?** Informe o e-mail na tela de login, receba um código de 6 dígitos e cadastre uma nova senha.

---

## Desenvolvimento

**Pré-requisitos:** Node.js 22 ou superior (testado com Node 24) e npm.

```bash
npm install

# Se o binário do Electron não for baixado automaticamente (o npm 11 bloqueia
# scripts de pós-instalação), rode:
node node_modules/electron/install.js

npm run dev        # app em modo desenvolvimento (electron-vite)
npm run typecheck  # TypeScript do processo principal/preload + renderer
npm run build      # gera out/ (main, preload e renderer)
npm run build:web  # gera out/web (versão web estática)
npm run preview:web # testa out/web em http://localhost:5173
npm run dist       # gera o instalador NSIS em release/
npm run dist:dir   # gera apenas a versão descompactada em release/win-unpacked/
npm run db:setup   # aplica server/schema.sql no banco Neon
npm run assets     # regera os PNGs de arte (requer FINANCAS_REF_DIR; veja Assets)
```

Notas:

- O projeto usa **TypeScript 7** (sem `baseUrl`); os atalhos de importação estão definidos com caminhos relativos em `tsconfig.web.json` e `tsconfig.node.json`.
- Fontes e ícones são empacotados no bundle (sem CDN). O app funciona offline apenas para exibir a interface — os dados vêm da API.
- Scripts de teste de interface com Playwright foram usados durante o desenvolvimento e não fazem parte do repositório.

---

## Backend (Neon)

O backend já está publicado e o app desktop aponta para ele por padrão. As URLs públicas ficam em `src/shared/config.ts` (nenhum segredo é embutido no app).

- **Projeto Neon:** `financas-plus` — branch `main`, região AWS `us-east-2`.
- **Neon Auth (Managed Better Auth):** login por e-mail e senha com verificação obrigatória por OTP de 6 dígitos (envio por e-mail), nome do app "Finanças+".
- **Neon Function `api`** (Hono): `https://br-floral-silence-bn10haz9-api.compute.c-10.us-east-2.aws.neon.tech`.

### Banco de dados (`server/schema.sql`)

| Tabela | Colunas principais |
| --- | --- |
| `profiles` | `user_id` (PK), `monthly_goal`, `created_at`, `updated_at` |
| `goals` | `id` (PK), `user_id`, `name`, `target_amount`, `icon`, `deadline`, `created_at`, `updated_at` |
| `transactions` | `id` (PK), `user_id`, `goal_id` (FK → `goals`, `on delete set null`), `type` (`saved` \| `withdrawal`), `amount`, `description`, `occurred_on`, `created_at` |
| `investments` | `id` (PK), `user_id`, `name`, `category`, `amount_invested`, `current_value`, `invested_on`, `created_at`, `updated_at` |

Todas as tabelas são isoladas por `user_id` (o `sub` do JWT emitido pela Neon Auth).

### API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/health` | Verificação de saúde (pública) |
| `GET` | `/api/me` | Perfil e meta mensal |
| `PATCH` | `/api/me` | Atualiza a meta mensal |
| `GET` | `/api/data` | Perfil + objetivos + transações + investimentos |
| `POST` | `/api/goals` | Cria objetivo |
| `PATCH` | `/api/goals/:id` | Edita objetivo |
| `DELETE` | `/api/goals/:id` | Exclui objetivo (transações ficam com `goal_id = null`) |
| `POST` | `/api/transactions` | Cria movimentação (guarda ou resgate) |
| `DELETE` | `/api/transactions/:id` | Exclui movimentação do usuário autenticado |
| `POST` | `/api/investments` | Cria investimento |
| `PATCH` | `/api/investments/:id` | Edita investimento |
| `DELETE` | `/api/investments/:id` | Exclui investimento |

Todas as rotas `/api/*` exigem `Authorization: Bearer <JWT>` da Neon Auth (chave pública obtida via JWKS; emissor validado). O dono dos dados é sempre o `sub` do token — nenhum id de usuário vindo do cliente é aceito.

### Como alterar o backend

```bash
neon login                       # autentica o CLI (alias: neon auth)
neon link                        # (se necessário) vincula a pasta ao projeto/branch
neon env pull                    # gera/atualiza o .env.local com as variáveis do branch
npm run db:setup                 # aplica server/schema.sql (idempotente)
neon deploy                      # publica neon.ts e a function `api` no branch atual
```

- `neon.ts` define a política do branch: `auth: true` e a function `api` com código em `server/index.ts`.
- A função recebe do Neon as variáveis `DATABASE_URL`, `NEON_AUTH_JWKS_URL` e `NEON_AUTH_BASE_URL`.
- `.env.local` e `.neon` **não são versionados** (estão no `.gitignore`). O `.env.local` contém a string de conexão do banco — nunca o compartilhe.

---

## Privacidade e segurança

- **Sua senha nunca é armazenada no aplicativo**: cadastro, login e recuperação acontecem diretamente na Neon Auth.
- O cookie de sessão (`HttpOnly`/`Secure`) fica na partição persistente `persist:financas-auth` e só é manipulado pelo processo principal do Electron. Após o login, o cookie é gravado imediatamente em disco (`flushStore`) para que a sessão sobreviva mesmo se o app for fechado logo em seguida.
- Na versão web estática, o cookie de sessão continua `HttpOnly`/`Secure` (definido pela Neon Auth através do rewrite same-origin) e o JWT fica apenas em memória no navegador — nada sensível é gravado em `localStorage`.
- O renderer roda em sandbox, sem integração com Node, e só conversa com o processo principal por canais IPC tipados.
- A API valida assinatura, emissor e expiração do JWT, valida todas as entradas com Zod e isola os dados por usuário.
- O app não se conecta a bancos ou corretoras: todos os valores são informados manualmente por você.
- O conteúdo educativo (categorias de investimento, riscos e dicas) é geral e **não constitui recomendação de investimento**.

---

## Regras de cálculo

- **Guardado** = depósitos (`saved`) − resgates (`withdrawal`).
  - *Já juntei* = saldo guardado somando todos os objetivos.
  - *Guardado neste mês* = depósitos − resgates com data no mês corrente; o percentual da meta compara esse valor com a meta mensal.
- **Objetivo** fica **concluído** quando o saldo guardado para ele é maior ou igual ao valor-alvo.
- **Resgates** não podem exceder o saldo guardado no objetivo selecionado (validado no formulário).
- **Carteira**: *Já investi* = soma dos valores atuais; *Investido (custo)* = soma dos valores investidos; rentabilidade = (valor atual − custo) ÷ custo.
- **Resumo Financeiro**: para cada mês, mostra o total guardado acumulado (transações até o fim do mês) e o total investido acumulado a custo (aportes até o fim do mês).
- **Alocação da Carteira**: distribuição do valor atual por categoria.

---

## Estrutura do projeto

```
.
├─ build/
│  └─ icon.png                 ícone do app (gerado pelo script de assets)
├─ docs/screenshots/           capturas usadas neste README
├─ scripts/
│  ├─ db-setup.mjs             aplica server/schema.sql no banco Neon
│  └─ extract-assets.mjs       regera recortes de arte e o ícone do app
├─ server/
│  ├─ index.ts                 API — Neon Function (Hono + Postgres + JWT/JWKS + Zod)
│  └─ schema.sql               esquema das tabelas
├─ src/
│  ├─ main/                    processo principal do Electron (janela, auth, API, IPC)
│  ├─ preload/                 ponte segura `window.financas`
│  ├─ renderer/                interface React (páginas, modais, componentes, estilos, assets)
│  └─ shared/                  tipos, canais IPC, URLs públicas e constantes
├─ web/
│  ├─ static/web-bridge.js     `window.financas` no modo estático (fetch same-origin)
│  ├─ server.mjs               servidor web (estáticos + proxy Neon Auth/API + sessão)
│  └─ bridge.js                `window.financas` no modo Node (fetch same-origin)
├─ render.yaml                 blueprint do Render (Web Service Node alternativo)
├─ electron-builder.yml        configuração do instalador NSIS (x64, por usuário)
├─ electron.vite.config.ts     configuração do electron-vite
├─ vite.web.config.ts          build estático da versão web (`out/web`)
├─ neon.ts                     política do branch Neon (Auth + function `api`)
└─ package.json
```

---

## Assets e créditos

- A arte em pixel (mascote, cena de login, ícones ilustrados) foi extraída das imagens de referência do projeto e está versionada em `src/renderer/src/assets/`. Para regerá-los:

  ```bash
  # A pasta deve conter ref-1.png (painel), ref-2.png (login) e ref-3.png (investimentos)
  FINANCAS_REF_DIR="caminho/para/a/pasta" node scripts/extract-assets.mjs
  ```

  O script requer `sharp` (devDependency) e também gera `build/icon.png`.
- Ícones de interface (setas, lápis, lixeira, etc.) são desenhados em SVG como matriz de pixels em `src/renderer/src/components/icons.ts`.
- Fontes **Pixelify Sans** e **Nunito** (SIL Open Font License), empacotadas via `@fontsource`.

---

## Limitações

- O app desktop é somente para **Windows x64**; a versão web funciona em navegadores modernos (Chrome, Edge, Brave, Firefox). Ambos requerem conexão com a internet para login e sincronização.
- Movimentações **não podem ser editadas** (exclua e crie novamente).
- O e-mail de verificação/recuperação é enviado por `auth@mail.myneon.app` (remetente padrão da Neon Auth); em alguns provedores pode cair em spam.
- O instalador não é assinado digitalmente (o SmartScreen pode exibir aviso na primeira execução).
- As datas e os valores seguem o formato brasileiro (R$, dd/mm/aaaa), com fuso local do computador para determinar o "mês atual".

---

## Licença

MIT © Pedro Henrique Pereira Ribas
