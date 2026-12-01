# Unisin Remake

Plataforma de ensino gamificada: alunos fazem prova de nível por matéria, avançam numa trilha de atividades sequencial, ganham moedas, conquistas e disputam PvP em tempo real. Professores criam atividades, escolas e administradores gerenciam a plataforma.

Monorepo com três partes:

```text
backend/    API Express + Sequelize (branch backend)
frontend/   web app React CRA (branch frontend)
realtime/   servidor Socket.IO do PvP usado pela UI (branch frontend)
```

## Stack

- **Backend**: Node.js 18+, Express, Sequelize (SQLite por padrão, MySQL opcional), JWT, Bcrypt, Socket.IO, Jest + Supertest.
- **Frontend**: React 19 via Create React App, axios, SweetAlert2, socket.io-client. Sem testes funcionais (suíte CRA legada).

## Como rodar a stack

As portas colidem por padrão (API e CRA usam 3000). Rode a API em **5000** — o CRA faz proxy de `/api` para `localhost:5000` e o `realtime/` busca questões em `http://localhost:3000/dadosJson/pvp.json` e permite origem `http://localhost:3000`.

```powershell
# 1) API (backend/)
cd backend
$env:PORT=5000; npm start
```

```powershell
# 2) Frontend CRA (frontend/)
cd frontend; npm start

# 3) Servidor de PvP usado pela UI (realtime/) — sem script npm
cd realtime; node server.js
```

**Backend** (`backend/`, comandos a partir dela):

```bash
npm install
cp .env.example .env        # Copy-Item .env.example .env no PowerShell
npm run db:migrate          # opcional: o servidor migra ao iniciar
npm run db:seed             # admin inicial a partir dos ADMIN_* do .env
npm test                    # suite completa (SQLite em memória)
npm run dev                 # desenvolvimento com reinício automático
```

Banco: SQLite por padrão (`DB_DIALECT=sqlite`); para MySQL ajuste `DB_HOST`, `DB_NAME`, `DB_USER` e `DB_PASSWORD` no `.env` (`src/config/env.js` lê só `backend/.env`).

**Frontend** (`frontend/`): `npm start`, `npm run build`. Rotas ficam em `src/App.jsx`; componentes chamam `/api/...` com token em `localStorage`.

**Frontend (PvP de tela)**: `realtime/server.js` (`node server.js`) — não autenticado, eventos próprios; o PvP autenticado em tempo real também existe no backend (`src/socket.js`, coberto por testes).

## Autenticação

```bash
POST /api/auth/login   # { email, senha }
```

Resposta: `{ token, usuario: { id_usuario, nome, email, tipo } }`. Rotas protegidas usam `Authorization: Bearer <token>`. Perfis: `aluno`, `professor`, `escola`, `administrador` (só `aluno` usa o PvP).

## Prova por matéria e trilha

- `GET /api/modulos` lista as 9 matérias (ícone, cor, gradiente).
- `POST /api/avaliacoes/iniciar` com `{ id_modulo_ensino }` sorteia 10 questões da matéria; `POST /api/avaliacoes/finalizar` com `{ id_modulo_ensino, respostas }` grava a matrícula `aluno_has_modulo_ensino` com o nível (`em_andamento`). O alvo guardado no servidor é autoridade: omitir ou divergir do `id_modulo_ensino` no finalizar retorna 400. Reprova? Refazer a prova sobrescreve a matrícula da matéria e mantém as conclusões de atividades.
- A trilha (`GET /api/atividades?id_modulo_ensino=&id_nivel_ensino=`) é sequencial no frontend: só a primeira atividade é liberada; cada uma desbloqueia a próxima ao ser concluída (`GET /api/atividades/concluidas`).
- Seed `016` cria a conta de sistema + 108 atividades (9 matérias × 3 níveis × 4 questões), alternando a posição da alternativa correta. Fora de produção a seed é ignorada.
- Valores de prova, recompensas e penalidades ficam em `backend/src/config/business.js` (`AVALIACAO_QUANTIDADE_QUESTOES=10`, limites de nível 50/80) e podem ser sobrescritos pelo `.env`.

## Ranking

`GET /api/ranking/moedas` e `GET /api/ranking/nivel` retornam array puro: top 5 + o aluno autenticado (com posição real). Ordenação decrescente por `moedas` (ou média dos níveis dos módulos), desempate por `id_usuario`.

## Auditoria

Operações sensíveis são gravadas numa cadeia de blocos SHA-256 (hash do bloco anterior + atual). Consulta e verificação exigem administrador; painel estático em `/auditoria` (mesmo login da API). `npm run auditoria:adulterar -- <id>` corrompe um bloco de propósito para demonstração.

Áreas auditadas incluem atividades, usuários, professores, escolas e compras.

## Estrutura

```text
backend/
├── src/                 config, models, services, controllers, routes, middlewares, app.js, server.js, socket.js
├── database/            migrations (001–016), migrate.js, seed.js
├── docs/ROTAS.md        contrato completo das rotas
├── public/auditoria/    painel de auditoria
├── scripts/             demonstração de adulteração
└── tests/               jest + supertest

frontend/
├── src/                 App.jsx, components/, services/socket.js
├── public/dadosJson/    mocks estáticos de telas legadas (atividades, materias, loja, usuarios, ...)
└── package.json         scripts CRA (start/build/test); proxy /api → localhost:5000

realtime/
└── server.js            PvP da UI (Socket.IO, porta 3001)
```
