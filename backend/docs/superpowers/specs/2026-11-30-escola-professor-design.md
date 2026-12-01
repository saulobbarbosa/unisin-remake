# Design: conexao Escola/Professor (frontend <-> backend)

Data: 2026-11-30. Aprovado caminho A pelo usuario (ModuloEnsino como materia). Sem implementacao ate aprovacao deste documento.

## Visao geral

Conectar 3 telas hoje 100% mock ao backend existente, sem mexer design (CSS) e sem quebrar rotas que ja funcionam (aluno, avaliacao, pvp, modulo, loja, conquistas):

- `/home-escola` = `frontend/src/components/admin/escola/Escola.jsx` (CRUD de professores)
- `/home-prof` = `frontend/src/components/admin/professor/Professor.jsx` (CRUD de atividades)
- Cadastro de escola = `frontend/src/components/forms/Cadastro.jsx` branch `tipoUsuario==="escola"`

## A escolha (caminho A)

`ModuloEnsino` vira a materia. Adiciona `icone`, `background`, `gradient` a `modulo_ensino` e semeia as 9 materias do frontend (`frontend/public/dadosJson/materias.json`). Atividade ganha `id_modulo_ensino` alem do `id_nivel_ensino` atual. Trilha = `id_modulo_ensino + id_nivel_ensino`, ordenada por `id_atividade ASC` (equivale a ordem de criacao). Sem ordem `rotulo` explicita.

### Materias (semente)

9 linhas, valores exatos de `materias.json`: id 1..9, nome, icone, background, gradient.
Matemática (calculator, #006bed), Português (book, #16A34A), Inglês (language, #7C3AED), História (landmark, #EA580C), Geografia (globe, #0891B2), Química (flask, #059669), Física (compass-drafting, #1E3A8A), Artes (palette, #DC2626), Educação Física (volleyball, #0F766E).
Semente vira migration numerada (padrao 007/010/012), nao `database/seed.js` (que continua so criando o admin).

## Funcionalidades e contrato

Mudancas sao aditivas exceto onde marcado [REMOCAO].

### Backend: Usuario / escola / professor

| Mudanca | Contrato |
|---|---|
| `usuario.telefone` | Nova coluna nullable STRING(20) via migration. `AuthService` aceita e salva `telefone` em `cadastrarEscola`, `cadastrarProfessor`, `cadastrarAluno`. |
| `usuario.dt_nasc` obrigatorio -> opcional | [REMOCAO de exigencia] `AuthService.exigir` passa a exigir so `nome,email,senha`; coluna vira nullable via migration. Form aluno do frontend ja envia `dt_nasc`, comportamento atual preservado. Todos os formularios que nao tem campo (escola, professor) passam a cadastrar. |
| `GET /api/professores` | Aceita `req.usuario`: se tipo `escola`, filtra `professor.id_escola` da escola do token. Corrige vazamento cross-school (hoje lista todos). Listagem de professor passa a incluindo `telefone`. |
| `PUT /api/professores/:id` | Aceita `nome,email,telefone` e `senha` (rehash, custo 4 em teste / 10 em prod, padrao `AuthService`). Campo senha do formulario continua existindo e passa a funcionar. |
| `DELETE /api/professores/:id` | Novo. Autorizacao: `escola` (dona) ou `administrador`, usando a mesma regra de dono do PUT. Se o professor tem atividades, `409 "Professor possui atividades"`. Sem atividades: deleta `Usuario` (apaga o perfil em cascata). Auditoria `exclusao professor`. |
| Cadastro de escola | `POST /api/escolas` passa a aceitar `telefone` (vai para `usuario.telefone`) e os campos de endereco ja existentes (`cep,rua,estado,cidade,numero`). Campo "Endereco" do frontend mapeia para `rua`. Sem `dt_nasc`. |

### Backend: modulo (materia) e nivel

| Mudanca | Contrato |
|---|---|
| `modulo_ensino` + `icone/background/gradient` | Nullable STRINGs via migration. `ModuloService.listar`, `buscarPorId`, `criar`, `atualizar` e `meus` passam a ler/escrever/devolver os 3 campos como opcionais. |
| `GET /api/niveis` | Novo, autenticado, any role. Responde `[{id_nivel_ensino, nome}]` ordenado por id. Necessario para popular o select de nivel no formulario de atividade. |
| `GET /api/modulos` | Sem mudanca de rota. Cada modulo responde tambem `icone,background,gradient,id_modulo_ensino,nome`. Alimenta o select de modulo. |

### Backend: atividades

| Mudanca | Contrato |
|---|---|
| `atividade.id_modulo_ensino` | Nova FK `modulo_ensino` (RESTRICT), nullable; `POST` e `PUT` aceitam `id_modulo_ensino` (validacao `404 "Modulo nao encontrado"`). FK vai na associacao `Atividade.belongsTo(ModuloEnsino, as:'modulo')`. |
| `nome_atividade` | [REMOCAO] Some da exigencia do `POST`, da coluna (migration `removeColumn`), do modelo, de `formatar()`, de `concluidas()`, dos detalhes de auditoria em `AtividadeController`, de `docs/ROTAS.md` e de `plataforma_ensino_revisado.sql`. Cliente antigo que enviar `nome_atividade` nao quebra: campo extra e ignorado. Quem consumia `nome_atividade` (frontend aluno, avaliacao, pvp) usa apenas `pergunta`/`respostas`, nao acima. |
| `GET /api/atividades` | Aditivo: aceita `id_modulo_ensino` na query e inclui `total_respostas` (numero de `AlunoAtividade` daquela atividade). Cada item inclui `modulo {id_modulo_ensino,nome,icone,background,gradient}`. Substitui o "32" fixo do frontend. |
| `DELETE /api/atividades/:id` | Novo. Somente o professor dono (mesma regra do PUT). Se a atividade ja tem conclusoes de aluno, `409 "Atividade possui conclusoes"` (porque `aluno_has_atividade.id_atividade` e RESTRICT). Sem conclusoes: deleta a atividade (respostas e conteudos vao em cascade). Auditoria `exclusao atividade`. |
| Travessa preservada | `sortearAtivas()` (avaliacao/pvp) continua global/aleatoria e nao quebra. `POST /api/atividades` continua exigindo 2+ alternativas com exatamente 1 `validade:true`, tipo `multipla_escolha` padrao. |

### Frontend (so liga, sem tocar design)

Todos os arquivos de CSS permanecem intocados. So os 3 JS abaixo mudam. Mudanca permitida alem do que a tela ja mostra, aprovada pelo usuario: dois `<select>` no modal de atividade.

| Arquivo | Mudanca |
|---|---|
| `Escola.jsx` | `GET /api/professores` (Bearer) em vez de `/dadosJson/usuarios.json`. `POST /api/escolas/professores` em create, `PUT /api/professores/:id` em edit, `DELETE` em remover. Tipo no mapeamento: `id_usuario` vira o id de trabalho. Campos de tela mantidos: nome,email,senha,telefone. |
| `Professor.jsx` | GET lista, POST create, PUT edit, DELETE remover. Form vira controlado (pergunta + 4 alternativas + radio correcao). Novas selects no modal: nivel (de `GET /api/niveis`) e modulo (de `GET /api/modulos`), reaproveitando `Style.inputTexto` (sem CSS novo). Card mostra `total_respostas` do backend e opcoes de `alternativas[].resposta`. Tela mostra atividade so com filtro `id_professor` do dono (token). |
| `Cadastro.jsx` | Branch escola vira `<form>` controlado com os mesmos campos (nome, cep, numero, endereco->rua, cidade, estado, email, senha, telefone). Confirmar senha so confere no cliente e nao vai no payload. `POST /api/escolas`; apos sucesso, mesmo fluxo de entrar do aluno. |

## Testes

- Backend: testes existentes devem continuar passando apos adaptar o que removemos (`nome_atividade` some de `tests/rotas.test.js`, `tests/atividades.test.js`, `tests/pvp.test.js`, `tests/avaliacao.test.js`, `tests/auditoria-registros.test.js` quando usam o campo).
- Novo: Escola cadastra professor sem `dt_nasc` e com `telefone`; lista nao vaza professor de outra escola; professor não apaga quem tem atividade; atividade sem `nome_atividade` cadastra; atividade sem modulo ainda cadastra; delete bloqueado quando ha conclusao; `/niveis` responde 3 niveis seed; modulo responde cor/icone; `total_respostas` aumenta apos resposta de aluno.
- Ordem de execucao: backend tera 3 novas migrations (013: `usuario.telefone` + `dt_nasc` nullable; 014: `modulo_ensino` 3 campos + seed 9 materias; 015: `atividade.id_modulo_ensino` + remove `nome_atividade`). Migrations numericas sao o padrao; runner nao usa down. O runner ordena por nome do arquivo; testar em SQLite in-memory (padrao NODE_ENV=test) alem de MySQL em dev.

## Nivel inicial por prova (futuro, nao bloqueado)

Futuro (feito depois deste): prova define nivel inicial por materia por aluno. As alteracoes acima nao bloqueiam esse trabalho:

- A fonte de verdade por aluno x materia x nivel ja existe: `aluno_has_modulo_ensino` (PK `id_modulo_ensino,id_nivel_ensino,aluno_id_usuario` + `status`). A prova futura criara/atualizara uma linha por modulo com o nivel escolhido. Nada aqui quebra isso.
- `aluno.id_nivel_ensino` (nivel unico global) continua intocado (legado, sem uso em nenhum service). A prova por materia nao deve reusar esse campo; deve usar a matricula acima. `NivelService.nivelMedio()` continua calculando media sobre as matriculas.
- `atividade.id_modulo_ensino` (novo, nullable) e o que tornara o filtro por modulo+nivel possivel para montar a prova e a trilha do aluno conforme o nivel dele. Atividades legadas sem modulo nao entrarao na prova; se um dia o modulo for obrigatorio, e uma migration de backfill + NOT NULL.
- Providencia/historico da prova (data, nota, origem) nao existe hoje e e trabalho futuro aditivo; este design nao o antecipa.

## Objetivos / nao objetivos / anti-objetivos

- Objetivo: toda funcao visivel de Escola e Professor persiste de verdade; trilha ao vivo com modulo+nivel.
- Nao objetivo: tela de avaliacao, PvP, loja e conquistas do aluno continuam como sao.
- Anti-objetivo (o que seria falha): mexer em design/layout; adicionar dependencia nova; remover rota que ja existe; deixar telefone/dt_nasc/nome_atividade em limbo sem resposta.

## O que explorar / ao implementar (nao e vaga, e referencia)

- Responses atuais de `ModuloService.listar()` incluir `icone,background,gradient` do modulo.
- Professor deletar/atividade deletar: checar contagens antes (`Atividade` por `id_professor`, `AlunoAtividade` por `id_atividade`).
- `ProfessorService.formatar()` incluir `telefone` (ja inclui id_escola).
- `ROTAS.md` e `plataforma_ensino_revisado.sql` atualizados junto com a remocao de `nome_atividade` e a novas rotas (`DELETE` x2, `GET /niveis`).
