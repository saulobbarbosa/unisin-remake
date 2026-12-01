# Escola/Professor Connection Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connect `/home-escola`, `/home-prof`, and school registration to the backend with persistence, keeping the frontend design and the already-working routes untouched.

**Architecture:** Backend-first: three new migrations reshape `usuario`, `modulo_ensino`, and `atividade` (telefone, dt_nasc nullable, icone/background/gradient + seed of 9 materias, id_modulo_ensino, removal of nome_atividade). Services adapt to the frontend payloads; the frontend then only wires the three JS screens, adding two selects in the activity modal.

**Tech Stack:** Express 4 + Sequelize 6, Jest + Supertest (in-memory SQLite for tests), CRA React 19 JSX, axios, SweetAlert2 unchanged.

**Spec:** `docs/superpowers/specs/2026-11-30-escola-professor-design.md`

## Global Constraints

- Frontend CSS/JSX design never changes; only `Escola.jsx`, `Professor.jsx`, and `Cadastro.jsx` change in the frontend repo, and only to wire API data.
- Never touch routes that already work for other pages (aluno, avaliacao, pvp, loja, conquistas, amigos) except where the spec explicitly removes `nome_atividade`.
- Field names already in backend are `id_usuario`, `id_atividade`, `id_modulo_ensino`, `id_nivel_ensino`; the frontend maps `id`, `respostas`, `correta` locally.
- New backend routes are `DELETE /professores/:id`, `DELETE /atividades/:id`, and `GET /niveis`.
- Two repos, two git histories: backend repo at `backend/`, frontend repo at `unisin-remake-frontend/`; each task commits in its own repo.
- Run backend on `$env:PORT=5000` to match `frontend/package.json` proxy; CRA stays on 3000.
- Frontend test suite is broken on `react-router/dom` (`src/App.test.js` stale); never gate on `npm test` in frontend.

## Review Focus

- Getting activity deletion rejected (409) when the activity already has student conclusions, instead of hitting the RESTRICT FK error.
- Getting the seeded 9 materias (from the new migration) not to break existing module list length assertions (`tests/modulos.test.js:130`).
- Getting `nome_atividade` removal not to break other consumers of `formatar()` (avaliacao, pvp) or the existing `rotas` PUT assertion.
- Getting professor listing filtered by the school of the JWT so a school never sees another school's teachers.
- Getting `total_respostas` to count only concluded `AlunoAtividade` rows for that specific activity, not all responses.

---

### Task 1: Usuario telefone + dt_nasc opcional

**Files:**
- Create: `backend/database/migrations/013-usuario-telefone-e-dt-nasc-opcional.js`
- Modify: `backend/src/models/Usuario.js`
- Modify: `backend/src/services/AuthService.js:28-51,76-114`
- Test: `backend/tests/auth.test.js` (new test)

**Interfaces:**
- Consumes: `criarUsuarioComPerfil(dados, criarPerfil)` exige `nome,email,senha` only; returns `{telefone, dt_nasc?}` with `telefone` persisted.
- Produces: `registros {id_usuario, nome, email, dt_nasc (nullable), telefone (nullable)}` used by Task 5.

- [ ] **Step 1: Write the failing test**

```js
test('cadastra escola e professor sem dt_nasc e com telefone', async () => {
  const escola = await request(app).post('/api/escolas').send({ nome: 'Escola T1', email: 'escola-t1@teste.com', senha: 'senha123', telefone: '(11) 90000-0001', cep: '00000-001', rua: 'Rua A', cidade: 'São Paulo', estado: 'SP', numero: '10' });
  expect(escola.status).toBe(201);
  expect(escola.body.telefone).toBe('(11) 90000-0001');
  const loginEscola = await request(app).post('/api/auth/login').send({ email: 'escola-t1@teste.com', senha: 'senha123' });
  const prof = await request(app).post('/api/escolas/professores').set('Authorization', `Bearer ${loginEscola.body.token}`).send({ nome: 'Prof T1', email: 'prof-t1@teste.com', senha: 'senha123', telefone: '(11) 90000-0002' });
  expect(prof.status).toBe(201);
  expect(prof.body.telefone).toBe('(11) 90000-0002');
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; npx jest tests/auth.test.js --runInBand -t 'sem dt_nasc'`
Expected: FAIL with "Campo obrigatório: dt_nasc"

- [ ] **Step 3: Implement migration 013 and model/service change**

`013` adds `telefone STRING(20) nullable` and alters `dt_nasc` to `allowNull: true`. `Usuario.js` adds the `telefone` field and changes `dt_nasc` to `allowNull: true`. `criarUsuarioComPerfil` exigir `['nome','email','senha']` only; create passes `telefone: dados.telefone || null` and stores `dt_nasc` only when present.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend; npx jest tests/auth.test.js --runInBand`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add database/migrations/013-usuario-telefone-e-dt-nasc-opcional.js src/models/Usuario.js src/services/AuthService.js tests/auth.test.js
git commit -m "feat: telefone em usuario e dt_nasc opcional"
```

### Task 2: Modulo = materia (icone, cor, seed das 9 materias)

**Files:**
- Create: `backend/database/migrations/014-modulo-aparencia-e-seed-materias.js`
- Modify: `backend/src/models/ModuloEnsino.js`
- Modify: `backend/src/services/ModuloService.js:46-73,75-110,112-136,176-199`
- Test: `backend/tests/modulos.test.js` (update length, add appearance assertions)

**Interfaces:**
- Consumes: materias exact values from `frontend/public/dadosJson/materias.json` (nome with accents, icone, background, gradient).
- Produces: `GET /api/modulos` items now include `icone, background, gradient`; module create/update accepts them.

- [ ] **Step 1: Write the failing test**

```js
test('modulos trazem icone cor e gradiente das materias', async () => {
  const lista = await request(app).get('/api/modulos').set('Authorization', `Bearer ${tokenAdmin}`);
  const mat = lista.body.find(m => m.nome === 'Matemática');
  expect(mat).toBeDefined();
  expect(mat.icone).toBe('calculator');
  expect(mat.background).toBe('#006bed');
  expect(mat.gradient).toBe('linear-gradient(135deg, #006bed, #003b8e)');
});
```
Also adjust line 130 (`expect(lista.body).toHaveLength(1)`) to assert the created module is contained, not length 1.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; npx jest tests/modulos.test.js --runInBand -t 'icone cor'`
Expected: FAIL (fields undefined or module missing)

- [ ] **Step 3: Implement migration 014, model, service**

014 adds `icone`, `background`, `gradient` nullable STRINGs to `modulo_ensino`, then bulk-inserts the 9 exact materias. `ModuloEnsino` adds the three fields. `ModuloService.listar/buscarPorId/criar/atualizar/meus` pass the three fields through as optional.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend; npx jest tests/modulos.test.js --runInBand`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add database/migrations/014-modulo-aparencia-e-seed-materias.js src/models/ModuloEnsino.js src/services/ModuloService.js tests/modulos.test.js
git commit -m "feat: modulo vira materia com icone e cor, seed das 9 materias"
```

### Task 3: GET /niveis endpoint

**Files:**
- Modify: `backend/src/services/NivelService.js` (existing file with `nivelMedio/niveisMedios`; add `listar()` to exports only)
- Create: `backend/src/controllers/NivelController.js`
- Create: `backend/src/routes/nivelRoutes.js`
- Modify: `backend/src/routes/index.js:21-35`
- Test: `backend/tests/niveis.test.js`

**Interfaces:**
- Consumes: `NivelEnsino` model `(id_nivel_ensino, nome)`, seeded 3 levels by migration 007 (`Fundamental I`, `Fundamental II`, `Ensino Médio`).
- Produces: `GET /api/niveis` -> `[{id_nivel_ensino, nome}]` sorted ascending, any authenticated user; consumed by Task 8 selects.

- [ ] **Step 1: Write the failing test**

```js
test('GET /niveis lista os 3 niveis seed', async () => {
  const r = await request(app).get('/api/niveis').set('Authorization', `Bearer ${tokenAdmin}`);
  expect(r.status).toBe(200);
  expect(r.body.map(n => n.nome)).toEqual(['Fundamental I','Fundamental II','Ensino Médio']);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; npx jest tests/niveis.test.js --runInBand`
Expected: FAIL with 404

- [ ] **Step 3: Implement NivelService.listar, NivelController.listar, nivelRoutes, index registration**

Pattern matches `ModuloController.listar` (try/catch + `responderErro`). Route registers `GET /` with `authMiddleware` only. Mount as `/niveis` inside `router` at `/api` level.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend; npx jest tests/niveis.test.js --runInBand`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/NivelService.js src/controllers/NivelController.js src/routes/nivelRoutes.js src/routes/index.js tests/niveis.test.js
git commit -m "feat: endpoint GET /niveis"
```

### Task 4: Atividade id_modulo_ensino + remove nome_atividade + total_respostas

**Files:**
- Create: `backend/database/migrations/015-atividade-modulo-e-remove-nome.js`
- Modify: `backend/src/models/Atividade.js`
- Modify: `backend/src/models/index.js:39-56` (add `Atividade.belongsTo(ModuloEnsino, {as:'modulo'})`)
- Modify: `backend/src/services/AtividadeService.js:61-101,103-151,153-173,175-183,185-256,338-370`
- Modify: `backend/src/controllers/AtividadeController.js:5-87`
- Test: `backend/tests/atividades.test.js` (remove `nome_atividade`, add new tests)

**Interfaces:**
- Consumes: `id_modulo_ensino` FK to `modulo_ensino`; count of `AlunoAtividade` by `id_atividade`.
- Produces: item shape `{id_atividade, pergunta, tipo, ativo, data_criacao, id_nivel_ensino, nivel_ensino, id_modulo_ensino (nullable), modulo {id_modulo_ensino, nome, icone, background, gradient} | null, id_professor, professor, alternativas, conteudos, total_respostas}`; no `nome_atividade` key anywhere.

- [ ] **Step 1: Write the failing tests**

```js
test('atividade cadastra sem nome_atividade e com modulo, e total_respostas cresce', async () => {
  const modulo = await request(app).get('/api/modulos').set('Authorization', `Bearer ${tokenProfessor}`);
  const idModulo = modulo.body.find(m => m.nome === 'Matemática').id_modulo_ensino;
  const r = await request(app).post('/api/atividades').set('Authorization', `Bearer ${tokenProfessor}`).send({ pergunta: 'Quanto é 3+3?', id_nivel_ensino: 1, id_modulo_ensino: idModulo, tipo: 'multipla_escolha', alternativas: [{ resposta: '5', validade: false }, { resposta: '6', validade: true }] });
  expect(r.status).toBe(201);
  expect(r.body.nome_atividade).toBeUndefined();
  const lista = await request(app).get(`/api/atividades?id_modulo_ensino=${idModulo}`).set('Authorization', `Bearer ${tokenAluno}`);
  expect(lista.body.some(a => a.id_atividade === r.body.id_atividade)).toBe(true);
  expect(typeof lista.body.find(a => a.id_atividade === r.body.id_atividade).total_respostas).toBe('number');
});
test('DELETE atividade com Conclusao retorna 409, sem Conclusao apaga', async () => {
  const com = await request(app).delete(`/api/atividades/${idAtividade}`).set('Authorization', `Bearer ${tokenProfessor}`);
  expect(com.status).toBe(409); // idAtividade ja foi concluida no teste anterior
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; npx jest tests/atividades.test.js --runInBand`
Expected: FAIL

- [ ] **Step 3: Implement**

015 adds `id_modulo_ensino` FK to `atividade` (nullable, RESTRICT) and removes `nome_atividade`. Model drops `nome_atividade`, adds `id_modulo_ensino`. `criar` exige `pergunta, id_nivel_ensino` (+ `id_modulo_ensino` nullable when sent), validates module if sent (`404 "Modulo nao encontrado"`). `listar` includes `modulo`, accepts `?id_modulo_ensino`, batches `AlunoAtividade` counts into `total_respostas`. `formatar` includes `modulo` and `total_respostas`, drops `nome_atividade` (also `concluidas` drops it). `atualizar` allows `pergunta, id_nivel_ensino, id_modulo_ensino, tipo` + alternatives. New `remover()` checks owner, checks `AlunoAtividade.count`, returns `404`/`403`/`409` else destroys (cascade on respostas/conteudos). Controller drops `nome_atividade` from audit details and adds `remover` with audit `exclusao`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `cd backend; npx jest tests/atividades.test.js tests/rotas.test.js tests/pvp.test.js tests/avaliacao.test.js tests/auditoria-registros.test.js --runInBand`
Expected: PASS (after removing `nome_atividade` from created payloads/expectations in those files; keep `pergunta` assertions).

- [ ] **Step 5: Commit**

```bash
git add database/migrations/015-atividade-modulo-e-remove-nome.js src/models/Atividade.js src/models/index.js src/services/AtividadeService.js src/controllers/AtividadeController.js tests/atividades.test.js tests/rotas.test.js tests/pvp.test.js tests/avaliacao.test.js tests/auditoria-registros.test.js
git commit -m "feat: atividade com modulo e sem nome_atividade, delete com protecao"
```

### Task 5: Professor service (filter, telefone, senha, delete) + controller + rotas

**Files:**
- Modify: `backend/src/services/ProfessorService.js:4-68`
- Modify: `backend/src/controllers/ProfessorController.js:5-47`
- Modify: `backend/src/routes/professorRoutes.js:8-15`
- Test: `backend/tests/rotas.test.js` (new assertions), or `backend/tests/professores.test.js`

**Interfaces:**
- Consumes: `Professor` + `Usuario.telefone`; `req.usuario = {id_usuario, tipo}`.
- Produces: `GET /api/professores` filtered for escola; `PUT` accepts `nome, email, telefone, senha`; `DELETE /api/professores/:id` -> `200` deleted professor or `409` if has activities.

- [ ] **Step 1: Write the failing test**

```js
test('escola lista apenas professores da propria escola', async () => {
  // usa outra escola criada no helper (criarProfessor) com outro professor
  const lista = await request(app).get('/api/professores').set('Authorization', `Bearer ${escola.token}`);
  expect(lista.body.every(p => p.id_escola === lista.body[0].id_escola)).toBe(true);
});
test('delete de professor sem atividade remove, com atividade retorna 409', async () => {
  // primeiro deleta um professor recem-criado sem atividade (criarProfessor helper) -> 200
  // depois tenta deletar professor.usuario.id_usuario (ja possui atividade no rotas suite) -> 409
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `cd backend; npx jest tests/rotas.test.js --runInBand -t 'escola lista apenas'`
Expected: FAIL

- [ ] **Step 3: Implement**

`listar(solicitante)` receives `req.usuario`; for `tipo==='escola'` finds `Escola` by `solicitante.id_usuario` and adds `where: {id_escola}`. `formatar` adds `telefone`. `atualizar` adds `telefone` and `senha` (hash, cost 4 in test else 10). New `remover(id, solicitante)`: checks exists, ownership (escola owns `id_escola`, admin bypass, professor self-delete allowed? Only delete own? Follow PUT rules: professor can delete self, escola owns, admin bypass; else 403); checks `Atividade.count({where:{id_professor: id}})` > 0 -> `409 "Professor possui atividades"`; else `Usuario.destroy` (cascades professor row). Controller wires DELETE route with `permitir('professor','escola','administrador')` and audit `exclusao professor`. Audit for update includes `nome,email,telefone` only when present.

- [ ] **Step 4: Run test to verify it passes**

Run: `cd backend; npx jest tests/rotas.test.js --runInBand`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/services/ProfessorService.js src/controllers/ProfessorController.js src/routes/professorRoutes.js tests/rotas.test.js
git commit -m "feat: professor filtrado por escola, telefone, senha e delete"
```

### Task 6: Docs + reference SQL

**Files:**
- Modify: `backend/docs/ROTAS.md` (professores, escolas, atividades, modulos, niveis sections)
- Modify: `backend/plataforma_ensino_revisado.sql` (usuario.telefone, modulo 3 campos, atividade.id_modulo_ensino, remove nome_atividade)

**Interfaces:**
- Consumes: final shapes from Tasks 1-5; produces docs for future frontend linking.

- [ ] **Step 1: Update both docs** to new contracts, adding `GET /niveis`, `DELETE` x2, `id_modulo_ensino`, `icone/background/gradient`, `telefone`, and removing `nome_atividade` examples.

- [ ] **Step 2: Run backend test suite to verify no contract drift**

Run: `cd backend; npx jest --runInBand`
Expected: all PASS

- [ ] **Step 3: Commit**

```bash
git add docs/ROTAS.md plataforma_ensino_revisado.sql
git commit -m "docs: rotas(escola/professor) alinhadas ao novo contrato"
```

### Task 7: Frontend Escola wiring

**Files:**
- Modify: `frontend/src/components/admin/escola/Escola.jsx:19-119`

**Interfaces:**
- Consumes: `GET /api/professores`, `POST /api/escolas/professores`, `PUT /api/professores/:id`, `DELETE /api/professores/:id` (Bearer from `localStorage.token`).
- Produces: same UI, persisted data.

- [ ] **Step 1: Write the wiring (no new test suite available)**

Replace `carregarProfessores` axios GET `/dadosJson/usuarios.json` with GET `/api/professores` mapping `{id: p.id_usuario, nome, email, telefone: p.telefone || ''}`. Create: POST with `{nome,email,senha,telefone}`. Edit: PUT with `{nome,email,telefone,senha: professor.senha || undefined}`. Remove: DELETE `/api/professores/${id}` with fallback error toast when 409.

- [ ] **Step 2: Verify by manual run**

Run: `npm start` in `frontend/` + backend on 5000; login as escola; create/edit/delete a teacher; reload page and confirm persistence; no CSS change.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/admin/escola/Escola.jsx
git commit -m "feat(frontend): conecta Escola a /api/professores"
```

### Task 8: Frontend Professor wiring (niveis + modulo selects)

**Files:**
- Modify: `frontend/src/components/admin/professor/Professor.jsx:1-164` (no CSS)

**Interfaces:**
- Consumes: `GET /api/niveis`, `GET /api/modulos`, `GET /api/atividades?id_professor=<id token>`, `POST /api/atividades`, `PUT /api/atividades/:id`, `DELETE /api/atividades/:id`.
- Produces: same layout, persisted activities; two selects styled with existing `Style.inputTexto`.

- [ ] **Step 1: Write the wiring**

Use controlled state for `pergunta`, four options, radio choice, `id_nivel_ensino`, `id_modulo_ensino`. Map radio index to `validade:true`. Card maps `alternativas[].resposta` with letters A-D and shows `{total_respostas} alunos responderam`. Edit prefills modal; Remover calls DELETE.

- [ ] **Step 2: Verify by manual run**

Run: `npm start` in frontend + backend on 5000; login as professor; create activity with both selects; check total count after student answers; edit and remove; confirm persistence on reload.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/admin/professor/Professor.jsx
git commit -m "feat(frontend): conecta Professor a /api/atividades com nivel e modulo"
```

### Task 9: Frontend Cadastro Escola wiring

**Files:**
- Modify: `frontend/src/components/forms/Cadastro.jsx:88-192`

**Interfaces:**
- Consumes: `POST /api/escolas`.
- Produces: same seen fields (nome, CEP, numero, endereco, cidade, estado, email, senha, confirmar, telefone); payload `{nome, cep, numero, rua: endereco, cidade, estado, email, senha, telefone}`.

- [ ] **Step 1: Write the wiring**

Turn branch `div` into `form` with controlled state like the aluno branch; keep `maxLength={2}` on estado; validate confirm-senha client-side only; on success call `entrar()` like aluno; on error show console error.

- [ ] **Step 2: Verify by manual run**

Run: `npm start` frontend + backend on 5000; home page -> "Cadastrar Escola"; create school; login as that school with password and confirm landing in `/home-escola`.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/forms/Cadastro.jsx
git commit -m "feat(frontend): conecta cadastro de escola a /api/escolas"
```

### Task 10: Final integration check

- [ ] **Step 1: Run full backend suite**

Run: `cd backend; npm test`
Expected: all suites PASS

- [ ] **Step 2: Run frontend build**

Run: `cd frontend; npm run build`
Expected: build succeeds (tests in frontend are broken out of scope)

- [ ] **Step 3: Final smoke**

Run backend on 5000, `npm start` frontend, login as admin/escola/professor/aluno; exercise create/update/delete flows; confirm aluno pages unchanged.
