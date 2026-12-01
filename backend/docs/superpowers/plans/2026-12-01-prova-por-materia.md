# Prova de nível por matéria Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Conectar matérias reais, trilha de atividades e prova de nível por matéria para o aluno, reutilizando telas existentes e backend atual.

**Architecture:** Estender `/api/avaliacoes` com `id_modulo_ensino` opcional, gravar nível em `aluno_has_modulo_ensino` e wire do frontend (Home, Prova nova, Trilha, Atividade) para `/api/modulos` e `/api/atividades`. Seed 016 com conta sistema + 108 atividades sintéticas.

**Tech Stack:** Node 18 + Express + Sequelize (backend na branch `backend`), CRA React 19 + axios (frontend na branch `frontend`).

**Spec:** [backend/docs/superpowers/specs/2026-12-01-prova-por-materia-design.md](../specs/2026-12-01-prova-por-materia-design.md)

## Global Constraints

- Error responses: `{ erro }`; services throw `criarErro(msg, status)` de `src/utils/erro.js`.
- Auth: `Authorization: Bearer` de `localStorage.token`; só `aluno` em prova (`Permitir('aluno')`).
- Exam thresholds from `src/config/business.js`: `AVALIACAO_QUANTIDADE_QUESTOES=10`, `LIMITE_NIVEL_2=50`, `LIMITE_NIVEL_3=80`.
- Migration numbered (`016-*.js`), `up`/`down` exported; no sequela-cli dependency.
- Docs: `backend/docs/ROTAS.md` is the contract; update with route changes.
- Frontend design preserved (same cards/banner/raspas); no new npm dependencies.
- `plataforma_ensino_revisado.sql`: no schema change in this plan (seed only).

## Review Focus

1. Deep-link `/aluno/Matem%C3%A1tica` sem `location.state` (refresh) — Reasonable expectation: page still opens by name lookup via `/api/modulos`, not redirect home. Test: Tasks 4/5 manual smoke (frontend suite broken upstream).
2. Restart backend mid-exam clears in-memory Map; `finalizar` without `iniciar` → existing `400` `Nenhuma avaliação em andamento`, frontend restarts exam. Test: existing `avaliacao.test.js` `finalizar sem iniciar` (keep).
3. Client sends `id_modulo_ensino` different from the one stored at `iniciar`, or after restart with empty Map — no enrollment written, `400`. Test: Task 2.
4. Pool of <10 active activities in a subject (zero after deactivation) — zero returns `400` `Nenhuma atividade disponível`; partial (1..9) scores by percentage, no crash. Test: Task 1 (seed 12/subject covers normal; zero case covered by existing empty-pool guard).
5. Professor/admin token calling `/avaliacoes/iniciar` — `403` from `permitir('aluno')`, no substitution of `id_aluno`. Test: Task 2.

---

### Task 1: Sortear por matéria + `iniciar` com `id_modulo_ensino`

**Files:**
- Modify: `backend/src/services/AtividadeService.js:427-445` (`sortearAtivas`)
- Modify: `backend/src/services/AvaliacaoService.js:14-35` (`iniciar`)
- Modify: `backend/src/controllers/AvaliacaoController.js:4-11` (`iniciar` passes `req.body?.id_modulo_ensino ?? null`)
- Test: `backend/tests/avaliacao.test.js` (append)

**Interfaces:**
- Consumes: `sortearAtivas(quantidade, id_modulo_ensino = null)` — PvP call `sortearAtivas(5)` stays unchanged (filter null).
- Produces: `AvaliacaoService.iniciar(id_aluno, id_modulo_ensino = null)` → `{ quantidade, questoes }` as today; stores map value `{ id_modulo_ensino: Number(target) | null, questoes: [ids], iniciadaEm }`; throws `404 'Modulo não encontrado'` when target id given but missing.
- Map key stays `id_aluno` (one exam at a time).

- [ ] **Step 1: Write the failing test in `backend/tests/avaliacao.test.js`**

Create module via `POST /api/modulos` with professor token (rename uses `nome: 'Frações Av'`), create 3 activities with that `id_modulo_ensino` via helper `criarAtividade(nome, id_modulo_ensino)` (extend helper), then:

```js
test('iniciar com id_modulo_ensino sorteia só daquele modulo', async () => {
  const inicio = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`)
    .send({ id_modulo_ensino: idModuloAv });
  expect(inicio.status).toBe(200);
  expect(inicio.body.questoes.length).toBeGreaterThan(0);
  expect(inicio.body.questoes.every((q) => q.id_modulo_ensino === idModuloAv)).toBe(true);
  expect(inicio.body.questoes[0].alternativas[0].validade).toBeUndefined();
});
test('iniciar com modulo inexistente retorna 404', async () => {
  const r = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: 999999 });
  expect(r.status).toBe(404);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/avaliacao.test.js -t "id_modulo_ensino" --runInBand`
Expected: FAIL — body ignored (global pool), or `id_modulo_ensino` field absent.

- [ ] **Step 3: Implement the filter**

In `AtividadeService.js`, change to:

```js
async function sortearAtivas(quantidade, id_modulo_ensino = null) {
  const where = { ativo: true };
  if (id_modulo_ensino !== null && id_modulo_ensino !== undefined) {
    where.id_modulo_ensino = Number(id_modulo_ensino);
  }
  // rest unchanged
}
```

In `AvaliacaoService.js`, import `ModuloEnsino`, change to:

```js
async function iniciar(id_aluno, id_modulo_ensino = null) {
  const aluno = await Aluno.findByPk(id_aluno);
  if (!aluno) throw criarErro('Aluno não encontrado', 404);
  if (id_modulo_ensino !== null && id_modulo_ensino !== undefined) {
    const modulo = await ModuloEnsino.findByPk(id_modulo_ensino);
    if (!modulo) throw criarErro('Modulo não encontrado', 404);
  }
  const atividades = await AtividadeService.sortearAtivas(
    config.avaliacao.quantidadeQuestoes, id_modulo_ensino);
  if (atividades.length === 0) throw criarErro('Nenhuma atividade disponível para avaliação', 400);

  avaliacoesEmAndamento.set(id_aluno, {
    id_modulo_ensino: id_modulo_ensino == null ? null : Number(id_modulo_ensino),
    questoes: atividades.map((a) => a.id_atividade),
    iniciadaEm: new Date()
  });

  return { quantidade: atividades.length,
    questoes: atividades.map((a) => AtividadeService.paraAluno(a)) };
}
```

Controller: `AvaliacaoService.iniciar(req.usuario.id_usuario, req.body?.id_modulo_ensino ?? null)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest tests/avaliacao.test.js --runInBand`
Expected: PASS (all incl. old global tests unchanged).

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/AtividadeService.js backend/src/services/AvaliacaoService.js backend/src/controllers/AvaliacaoController.js backend/tests/avaliacao.test.js
git commit -m "feat(backend): sorteia prova por id_modulo_ensino"
```

---

### Task 2: `finalizar` grava matrícula + autoridade do estado + re-tentativa

**Files:**
- Modify: `backend/src/services/AvaliacaoService.js:55-108`
- Modify: `backend/src/controllers/AvaliacaoController.js:13-23` (`finalizar` passes `req.body?.id_modulo_ensino ?? null`)
- Test: `backend/tests/avaliacao.test.js` (append)

**Interfaces:**
- Consumes: Task 1 stored `{ id_modulo_ensino, questoes }` in map.
- Produces: `AvaliacaoService.finalizar(id_aluno, respostas, id_modulo_ensino = null)`; when stored target non-null:
  - stored target is authority — compare as `Number(clientId) !== Number(stored)` or missing `id_modulo_ensino` when stored is non-null → `400 'id_modulo_ensino diverge da avaliação em andamento'`; sending a module when stored is null (global exam) → same error.
  - after restart (no map entry) → existing `400 'Nenhuma avaliação em andamento'`
  - enrollment write in same transaction: `AlunoModuloEnsino.destroy({ where: { aluno_id_usuario: id_aluno, id_modulo_ensino: target }, transaction })` then `AlunoModuloEnsino.create({ aluno_id_usuario: id_aluno, id_modulo_ensino: target, id_nivel_ensino: nivel.id_nivel_ensino, status: 'em_andamento' })`; keeps `Aluno.update({ id_nivel_ensino })` + conquistas; does NOT delete `AlunoAtividade` conclusions.
  - return: existing fields + `id_modulo_ensino: target` + `matricula: { id_modulo_ensino, id_nivel_ensino, status }`
- Non-aluno caller (professor token) → `403` (existing route `permitir('aluno')`, add test).

- [ ] **Step 1: Write the failing tests**

```js
test('finalizar por modulo cria matricula com nivel definido', async () => {
  const inicio = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
  const respostas = await responderTodas(inicio.body.questoes, true);
  const r = await request(app).post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv, respostas });
  expect(r.status).toBe(200);
  expect(r.body.nivel.nome).toBe('Ensino Médio');
  expect(r.body.matricula).toEqual(expect.objectContaining({ id_modulo_ensino: idModuloAv, id_nivel_ensino: 3, status: 'em_andamento' }));
  const meus = await request(app).get('/api/modulos/meus').set('Authorization', `Bearer ${tokenAluno}`);
  const m = meus.body.find((x) => x.id_modulo_ensino === idModuloAv);
  expect(m.nivel_ensino.nome).toBe('Ensino Médio');
});
test('finalizar com modulo divergente retorna 400 e nao matricula', async () => {
  const inicio = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: idModuloAv });
  const r = await request(app).post('/api/avaliacoes/finalizar')
    .set('Authorization', `Bearer ${tokenAluno}`).send({ id_modulo_ensino: 999999, respostas: [] });
  expect(r.status).toBe(400);
});
test('re-tentativa sobrescreve matricula (uma por materia)', async () => {
  // run two iniciar/finalizar cycles for idModuloAv (100% then 0%); assert exactly one matricula row and final nivel Fundamental I
});
test('professor nao pode iniciar avaliacao (403)', async () => {
  const r = await request(app).post('/api/avaliacoes/iniciar')
    .set('Authorization', `Bearer ${tokenProfessor}`).send({ id_modulo_ensino: idModuloAv });
  expect(r.status).toBe(403);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx jest tests/avaliacao.test.js -t "finalizar por modulo" --runInBand`
Expected: FAIL — `matricula` undefined / no enrollment.

- [ ] **Step 3: Implement `finalizar` per-subject branch**

Read stored `avaliacao.id_modulo_ensino`. Resolution (one line approach):
stored `null` + client null → global path as today.
stored non-null + client null → treat as stored target (client may omit; stored is authority) — but tests above send explicit id, so decide: **client must send same `id_modulo_ensino`; omit = diverge → 400**, except legacy global `iniciar({})` → `finalizar({respostas})` keeps working (both null).
Then compute `acertos/percentual/nivel` exactly as today. In transaction (single `sequelize.transaction`): update global `Aluno` as today; if target, `destroy` then `create` the matrícula as above; then `ConquistaService.verificarConquistas`. Return object = today + `{ id_modulo_ensino: target, matricula: { id_modulo_ensino: target, id_nivel_ensino: nivel.id_nivel_ensino, status: 'em_andamento' } }`.

> One line approach: single transaction keeps global level + enrollment + conquistas atomic, as today only wrapped global update + conquistas.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx jest tests/avaliacao.test.js --runInBand`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/AvaliacaoService.js backend/src/controllers/AvaliacaoController.js backend/tests/avaliacao.test.js
git commit -m "feat(backend): prova por modulo vira matricula do aluno"
```

---

### Task 3: Seed 016 — conta sistema + 108 atividades (9 x 3 x 4)

**Files:**
- Create: `backend/database/migrations/016-seed-atividades-materias.js`
- Test: none (verify via smoke commands below)

**Interfaces:**
- Consumes: `modulo_ensino` (9 by `nome` from 014), needs system `Usuario + Escola + Professor`. Reuses `bcryptjs` (already a dependency). Guard: if `Usuario.findOne({where:{email:'seed.professor@unisin.example'}})` exists → return (skip all).
- Produces: `atividade` 108 rows `ativo=true`, `tipo='multipla_escolha'`, `id_professor` seed professor; `resposta` 432 rows, `ordem 1..4`, exactly one `validade=true` per activity.

- [ ] **Step 1: Write migration file** (no test to fail — content authoring)

Structure (one line approach: guard-by-professor for idempotence, look up module ids by name):

```js
const bcrypt = require('bcryptjs');
const EMAIL = 'seed.professor@unisin.example';
const MATERIAS = ['Matemática','Português','Inglês','História','Geografia','Química','Física','Artes','Educação Física'];
// ATIVIDADES: array of 108 items { materia, nivel(1|2|3), pergunta, alternativas: [{resposta, validade}] }
async function up(queryInterface) {
  const [users] = await queryInterface.sequelize.query(`SELECT id_usuario FROM usuario WHERE email = '${EMAIL}'`);
  if (users.length) return; // idempotente
  const senhaHash = await bcrypt.hash('seed-professor-123', 10);
  // insert usuario(nome 'Professor Sistema', email EMAIL, senha senhaHash, dt_nasc null)
  // insert escola(id_usuario, nome 'Sistema UNISIN')
  // insert professor(id_usuario, id_escola)
  // resolve module ids by nome, then bulkInsert atividade + resposta (ordem/validade)
}
async function down(queryInterface) { /* delete seed activities+respostas of this professor, then professor/escola/usuario */ }
```

- [ ] **Step 2: Verify locally (no new failing-test cycle)**

Run: `cd backend; $env:PORT=5000; npm start` (migrations auto)
Then smoke (authenticated as any aluno token from tests? simpler via supertest one-off not saved?): `GET /api/modulos` contains 9; `GET /api/atividades?id_modulo_ensino=1&id_nivel_ensino=1` returns 4; `GET /api/avaliacoes/iniciar` with that modulo returns up to 10.
Expected: counts exact, no migration crash on second start (idempotent guard).

- [ ] **Step 3: Commit**

```bash
git add backend/database/migrations/016-seed-atividades-materias.js
git commit -m "feat(backend): seed de atividades por materia e nivel"
```

---

### Task 4: Frontend wire HomeAluno + tela Prova + rota

**Files:**
- Modify: `frontend/src/components/aluno/home/HomeAluno.jsx` (replace `/dadosJson/materias.json` fetch)
- Create: `frontend/src/components/aluno/prova/Prova.jsx` + `frontend/src/components/aluno/prova/prova.module.css`
- Modify: `frontend/src/App.jsx` (route `/aluno/:materia/prova`)

**Interfaces:**
- Consumes: `GET /api/modulos` items `{id_modulo_ensino, nome, icone, background, gradient}`, `GET /api/modulos/meus` items `{id_modulo_ensino, id_nivel_ensino, nivel_ensino:{nome}}`, `POST /api/avaliacoes/iniciar {id_modulo_ensino}` → `{quantidade, questoes:[{id_atividade, pergunta, alternativas:[{id_resposta,resposta,ordem}]}]}`, `POST /api/avaliacoes/finalizar {id_modulo_ensino, respostas:[{id_atividade,id_resposta}]}` → `{acertos, total, percentual, nivel:{nome}, matricula}`. All calls `Authorization: Bearer ${localStorage.token}`.
- Produces: new screen Prova sequential one-question-at-a-time; result → navigate(`/aluno/${materia}`).

- [ ] **Step 1: Wire `HomeAluno.jsx`**

On mount, fetch both endpoints in parallel (`axios.all`/Promise.all). Map API fields (`id_modulo_ensino` key, `icone` as `fa-${icone}`, `background`). Find current enrollment in `meus` for label: enrolado → `<p>Level: {nivel_ensino.nome}</p>` + click → trilha; not → `<p>Defina seu nível</p>` + click → prova. Loading/error toast via `console.error` + visible state `erro` in page (follow Escola pattern).

- [ ] **Step 2: Create `Prova.jsx` (no failing test; build is the check)**

Local state: `indice`, `respostas: Map<id_atividade,id_resposta>`, `resultado` (null → question view). Resolve `idModulo`: `GET /api/modulos` find by `nome === decodeURIComponent(params.materia)`; then `POST iniciar({id_modulo_ensino:idModulo})`. Render:
`Pergunta {indice+1} de {questoes.length}`, progress bar width `${(indice+1)/total*100}%`, question text, alternatives A-D buttons (same classes as Atividade). Selecting stores map value; button "Próxima" disabled until selected; last button "Finalizar prova" calls finalizar. Inputs → `finalizar({id_modulo_ensino, respostas:[...map]})` → result card: banner with nível nome, `Acertos {acertos}/{total} ({percentual}%)`, conquistas list if any, button "Ver trilha" → `/aluno/${materia}`. Errors (incl. restart `400`) → visible error state with "Tentar novamente" re-calling iniciar.

- [ ] **Step 3: Add route in `App.jsx`**

`import AlunoProva from "./components/aluno/prova/Prova";` below others; `<Route path="/aluno/:materia/prova" element={<AlunoProva />} />` right after trilha route.

- [ ] **Step 4: Verify build**

Run: `cd frontend; npm run build`
Expected: `Compiled successfully.`

- [ ] **Step 5: Commit (frontend repo)**

```bash
git add frontend/src/components/aluno/home/HomeAluno.jsx frontend/src/components/aluno/prova/ frontend/src/App.jsx
git commit -m "feat(frontend): prova por materia a partir de /api/modulos"
```

---

### Task 5: Frontend wire Trilha + Atividade reais

**Files:**
- Modify: `frontend/src/components/aluno/trilha/Trilha.jsx`
- Modify: `frontend/src/components/aluno/atividade/Atividade.jsx`

**Interfaces:**
- Consumes: `GET /api/modulos` (resolve `id_modulo_ensino` by name, same as Prova), `GET /api/modulos/meus` (find enrollment → `id_nivel_ensino`), `GET /api/atividades?id_modulo_ensino=&id_nivel_ensino=` (list, aluno view: each has `id_atividade`, `pergunta`, `alternativas`; no `validade`), `GET /api/atividades/concluidas` (list `id_atividade`), `GET /api/atividades/:id` (detail), `POST /api/atividades/:id/responder {id_resposta}` → `{correta, moedas, recompensa, penalidade, conquistas}`.
- Produces: trilha levels/percent real; activity page answers an activity and shows result before returning to trilha.

- [ ] **Step 1: Implement `Trilha.jsx`**

On mount: resolve id by name; `meus` find current → `id_nivel_ensino`; fetch activities + concluidas in parallel. Compute `concluidasIds = new Set(concluidas.map(c=>c.id_atividade))`, `pct = Math.round(done/total*100)`. Banner: `<p>Nível {nivelNome} • {pct}% concluído</p>` (read nome from enrollment or `GET /api/niveis` lookup). Nodes: iterate activities in order; style by concluded vs not; all clickable → navigate(`/aluno/${materia}/atividade`, state `{idAtividade: a.id_atividade, background: gradient}`) — now uses `id_atividade` from API, not mock `id`. Banner adds `<button onClick={() => navigate(`/aluno/${materia}/prova`)}>Refazer avaliação</button>`. If no enrollment → redirect to prova.

- [ ] **Step 2: Implement `Atividade.jsx`**

On mount (state `idAtividade`): `GET /api/atividades/${id}`; render `pergunta` + `alternativas` A-D; state `selecionada` (id_resposta). Confirm button calls `POST /api/atividades/${id}/responder` with `{id_resposta: selecionada}`. On response: disable buttons, mark selected green if `correta` else red + show `Moedas: {moedas} (recompensa {recompensa}/penalidade {penalidade})` + conquistas names; "Voltar à trilha" stays. Errors → visible error text.

- [ ] **Step 3: Verify build**

Run: `cd frontend; npm run build`
Expected: `Compiled successfully.`

- [ ] **Step 4: Manual smoke (frontend dev is broken upstream; this is the gate)**

Backend on `5000`, frontend on `3000`, account aluno novo:
1. `/aluno/home` lista matérias da API com selo de nível quando definido.
2. Abrir matéria sem nível → prova 10 questões → resultado → trilha abre com nível definido e %.
3. Abrir atividade → responder → volta com moedas e estado concluído.
4. Refresh em `/aluno/Matem%C3%A1tica` e `/aluno/Matem%C3%A1tica/prova` → resolve by name, no redirect loop.
Expected: all pass, zero console errors.

- [ ] **Step 5: Commit (frontend repo)**

```bash
git add frontend/src/components/aluno/trilha/Trilha.jsx frontend/src/components/aluno/atividade/Atividade.jsx
git commit -m "feat(frontend): trilha e atividade reais da API"
```

---

### Task 6: Contrato ROTAS.md + verificação final

**Files:**
- Modify: `backend/docs/ROTAS.md` (seção Avaliação around line 869)
- No other files

**Interfaces:**
- Consumes: Tasks 1/2 final shapes (`iniciar {id_modulo_ensino?}`, `finalizar` + `matricula`, stored-target authority, one matrícula per subject, retake overwrites).
- Produces: documented contract matching implementation.

- [ ] **Step 1: Update `ROTAS.md`**

In Avaliação section: add to `iniciar` input `{"id_modulo_ensino": 1}` (optional); add to `finalizar` output: `"id_modulo_ensino": 1, "matricula": {"id_modulo_ensino":1,"id_nivel_ensino":3,"status":"em_andamento"}`; add note: "When the exam has a target module, the server trusts the module stored at `iniciar`; sending a different `id_modulo_ensino` at `finalizar` returns 400. One active enrollment per subject — retaking the exam overwrites the previous level."

- [ ] **Step 2: Final verification (backend)**

Run: `cd backend; npm test`
Expected: all suites pass (≥15 suites, ≥94 tests after additions).

- [ ] **Step 3: Final verification (frontend)**

Run: `cd frontend; npm run build`
Expected: `Compiled successfully.` with zero warnings (lint-fix already landed).

- [ ] **Step 4: Commit (backend repo)**

```bash
git add backend/docs/ROTAS.md
git commit -m "docs(backend): contrato da prova por materia"
```
