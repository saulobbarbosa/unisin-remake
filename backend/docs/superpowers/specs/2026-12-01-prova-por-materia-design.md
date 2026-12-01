# Prova de nível por matéria (estender avaliação atual)

## Intenção

Hoje o aluno vê matérias fictícias (`HomeAluno` + `Trilha` em `public/dadosJson`), a trilha não persiste progresso e não há prova de nível para o aluno. A nota futura de escola/professor pedia prova por matéria ao entrar. Este desenho fecha o ciclo: aluno lista matérias reais, abre uma matéria sem nível definido pela prova, define o nível naquela matéria, e só então a trilha (`atividades` da matéria+nível) abre para ele.

## Por quê

- Aproveitar backend testado: `POST /api/avaliacoes` global (limiares 50/80, 10 questões no `business.js`), `aluno_has_modulo_ensino` (matrícula por matéria+nível) e `GET /api/atividades` filtrável por `id_modulo_ensino`+`id_nivel_ensino`.
- Evitar tabela nova, estado persistente de sessão ou moeda de prova: menor arraste, menor risco para `pvp`/`avaliacao` atuais.

## Objetivos

- **Matérias reais**: `HomeAluno.jsx` lê `/api/modulos` (9 matérias seedadas com aparência) e `/api/modulos/meus` (nível definido por matéria pelo aluno).
- **Prova por matéria**: aluno sem matrícula na matéria abre a prova ao clicar; resultado vira nível naquela matéria e abre a trilha daquele nível.
- **Trilha real**: `Trilha.jsx` lista `/api/atividades` filtrado por matéria+nível; progresso = concluídas / total naquele recorte.
- **Atividade real**: `Atividade.jsx` lê `GET /api/atividades/:id` e registra `POST /api/atividades/:id/responder` (acerto/erro/moedas/conquistas já implementados).
- **Seed de teste**: conteúdos sintéticos dos 3 níveis de cada matéria, para prova e trilha andarem sem professor criar nada.

## Não-objetivos

- PvP por matéria, múltiplos níveis simultâneos por matéria, histórico da prova.
- Persistência da sessão da prova ou reabrir prova após restart (limite aceito nesta onda).
- Mudança de moeda, penalidade, limiar ou quantidade da avaliação além de reusar `business.js`.
- Novo fluxo de autoria para professor; trilha/avaliação só consomem atividades existentes.
- Mudança de design: mesmos cards/banners/raspas visuais, só estrutura de dados.

## Anti-objetivos (não conta como sucesso)

- Prova que o cliente pode fraudar (nível escolhido no front).
- Acertos da prova pagando moeda/penalidade do jogo (vira `aluno_has_atividade`).
- Nível por matéria escrito em `aluno.id_nivel_ensino` - continua nível global (ranking etc. usam `nivelMedio` sobre matrículas).
- Atividades sem `id_Modulo_ensino` contando para prova/trilha de matéria.

## Restrições

- Casa: rotas -> controllers (HTTP) -> services (`criarErro`); respostas de erro `{ erro }`; contrato em `docs/ROTAS.md`; migração numerada sem `down`; JWT `Authorization: Bearer` do `localStorage.token`; só `aluno` usa prova.
- Backend dev: migrations automáticas antes de escutar; suíte de testes é porta de saída (90 testes hoje).
- Frontend sem suite que preste: build + smoke manual.
- Estado da prova segue em memória (limite atual): perda no restart é aceita; não quebra a trilha depois de concluída.

## Abordagens

**A. Estender prova atual para por matéria (escolhida).**
`iniciar` aceita `id_modulo_ensino` opcional; com ele sorteia só atividades ativas daquela matéria, sem ele mantém o global. `finalizar` grava matrícula na matéria com o nível escolhido. Reusa limiares/config e testes atuais. Trade-off: mantém limitação de memória.

**B. Endpoint novo separado.**
Cria rota de prova por matéria e endpoint de trilha novo, sem tocar `/avaliacoes`. Trade-off: duplica serviço e dois caminhos de prova e nível para manter; nada do frontend atual se reaproveita melhor.

**C. Prova só no frontend.**
Compõe questões com `GET /api/atividades` e conclui com `POST /:id/responder`. Trade-off: chega rápido, mas o nível não é confiável (cliente escolhe), cada acerto da prova paga moeda do jogo e não há registro de resultado por matéria.

Escolha: **A**, porque estados hoje isolam os pontos de intervenção (sortear por matéria, gravar matrícula) sem tabela nova, e o resto do ciclo (trilha/atividade) já existe no backend.

## Como fica

### Backend

**Sorteio por matéria**
`AtividadeService.sortearAtivas(quantidade, { id_modulo_ensino })` filtra por módulo só quando passado; `PvpService` (5 globais) e chamada global de avaliação não mudam.
- Se o módulo tem menos de `quantidade` ativas, devolve o que tem (regra atual só veda zero). Seed garante 12 por matéria.

**`POST /api/avaliacoes/iniciar`**
Entrada continua `{}` para compatibilidade; novo campo opcional `id_modulo_ensino`.
- Com módulo: valida que existe, sorteia ativas só dele, guarda no mapa além de `questoes` o alvo: `{ id_modulo_ensino, questoes, iniciadaEm }`.
- Sem módulo: comportamento atual.
- Retorno: mesmo formato (`quantidade` + `questoes` em `paraAluno`, sem `validade`).

**`POST /api/avaliacoes/finalizar`**
Entrada: `{ id_modulo_ensino?, respostas: [{id_atividade, id_resposta}] }`.
- Sem módulo: atual (grava só `aluno.id_nivel_ensino` global + conquistas).
- Com módulo: o **stored exam state é autoridade**; `id_modulo_ensino` do cliente deve ser igual ao alvo salvo no `iniciar`, senão `400`. Após restart o mapa se perde e `finalizar` dá `400` como hoje.
- Com módulo: mesmo cálculo de percentual/`escolherNivel`. Em transação, remove matrículas do aluno naquela matéria em qualquer nível e cria uma única linha `aluno_has_modulo_ensino` com `id_nivel_ensino` escolhido, `status = 'em_andamento'`, `data_conclusao = null`. Mantém a atualização global `aluno.id_nivel_ensino` para compatibilidade. Retorno: formato atual + `id_modulo_ensino` e `matricula` resumida.
- Re-tentativa: aluno que já tem nível na matéria pode refazer (novo `iniciar`); `finalizar` sobrescreve a matrícula.
- Re-tentativa não apaga `aluno_has_atividade` (conclusões); a trilha nova conta só conclusões das atividades do novo filtro. A entrada para refazer é um botão na trilha para a prova.

**Seed 016 (`016-seed-atividades-materias.js`)**
Idempotente: cria conta sistema (e-mail dedicado, senha hash fixa por env/default de migração, sem tratar como segredo) + `Escola` sistema + `Professor` dono. Depois, por matéria (9) e nível (3), várias atividades ativas com alternativas (ordem, 1 correta). Mínimo de teste:
`9 matérias x 3 níveis x 4 atividades = 108 atividades, 432 alternativas`. Conteúdo sintético e factual, sem marca. Nada muda de schema.

**Sem mudança**
`ModuloService.meus`, `AtividadeService.listar/responder/concluidas` e modelagens.

### Contrato

`docs/ROTAS.md`: documentar `id_modulo_ensino` opcional em `iniciar/finalizar`, resposta com `matricula`, e regra “uma matrícula ativa por matéria”.
`plataforma_ensino_revisado.sql`: sem mudança de schema (só seed de conteúdo); sync só se renomear coluna do contrato fantasma, não é o caso.

### Frontend

**`HomeAluno.jsx`** — troca `materias.json` por `GET /api/modulos` e `GET /api/modulos/meus` (em paralelo, headers `Bearer`). Card mantém ícone/background; adiciona selo do nível quando definido, senão selo “Defina seu nível”. Clique: sem matrícula → tela de prova; com matrícula → trilha. Erro de carga mostra toast (mesmo aviso da Escola).
- `:materia` continua sendo o **nome** da matéria. Sem depender de `location.state`, cada tela resolve `id_modulo_ensino` fazendo `GET /api/modulos` e buscando por `nome === decodeURIComponent(materia)` (nome é único).

**Prova (`/aluno/:materia/prova`, novo componente reuse)**
Reusa classes/estrutura de `Atividade.jsx` (`banner`, `containerResponder`, `resposta`, A-D), mas sem revelar correta por questão: `iniciar({id_modulo_ensino})` → uma questão por vez com marcador `Pergunta X de Y` e barra (padrão `Pvp.jsx`). Avançar é só selecionar alternativa e ir à próxima (sem feedback). Na última, `finalizar({id_modulo_ensino, respostas})`. Tela de resultado mostra nível, acertos/percentual e botão “Ver trilha” para `/aluno/:materia`. Sem `Responder.jsx` atual (espera `respostas[]+correta` e revela errada/correta).
Alternativas: adaptar `Atividade.jsx` (menos rota nova, mais ramificação) ou componente novo `Prova.jsx` (mais limpo, layout repetido). Builder escolhe o menor para entregar com identidade visual igual; **Prova.jsx novo é a proposta**.

**`Trilha.jsx`** — mantém banner/`backgroundAtual` e estrutura de nós, trocando dados: `GET /api/modulos/meus` descobre `id_nivel_ensino` da matéria; `GET /api/atividades?id_modulo_ensino=&id_nivel_ensino=` traz a lista. Nós em ordem `id_atividade ASC`, concluída se ∩ com `GET /api/atividades/concluidas`. Banner vira `"Nível X • Y% concluído"` real. Todos os nós clicáveis (sem gate novo); concluída recebe estilo `divIconAtivado`. Banner inclui botão de saída para a prova: "Refazer avaliação" → `/aluno/:materia/prova`.

**`Atividade.jsx`** — troca mock por `GET /api/atividades/:id` e `POST /api/atividades/:id/responder` com `id_resposta`. Mostra resposta correta/errada a partir de `validade` retornada por aluno? **Não**: endpoint de aluno não revela; por isso a tela mostra o retorno `{correta, moedas, recompensa, penalidade, conquistas}` e só depois navega de volta (estilizando como correta/incorreta pelo campo `correta`). Mantém voltar/banner. `idAtividade` deixa de depender só de `location.state` quando possível: guarda no link via query do componente (Prova/Trilha resolvem pelo mesmo lookup de nome).

**`App.jsx`** — uma rota nova `/aluno/:materia/prova`. Nenhuma rota é removida.

### Testes

Backend (deve passar suíte completa):
- `avaliacao.test.js`: `iniciar` com `id_modulo_ensino` devolve só atividades daquele módulo e sem `validade`.
- `finalizar` com módulo: 100% cria matrícula com nível 3; 50/0 criam 2/1 (thresholds atuais); sem módulo continua global.
- Re-tentativa com módulo sobrescreve matrícula (uma linha por matéria).
- `sortearAtivas` com filtro de módulo prova que `PvP` global não regressa.
- Seed (migração) não cabe em teste isolado com `NODE_ENV=test` (suíte migra tudo): validar via smoke da API basta.

Frontend: `npm run build` + smoke manual de fluxo aluno novo.

## O que fica para o builder (fora do desenho)

- Corpo exato das 108 questões sintéticas e textos de alternativas.
- Escolha de layout final da prova (componente novo `Prova.jsx` vs ramos em `Atividade.jsx`) e textos de resultado/retake dentro da trilha.
- Chave do mapa em memória (por aluno ou por aluno+módulo); requisito mínimo é não misturar alvos.

## O que observamos antes de decidir

- Teste atual de avaliação cabe em `avaliacao.test.js:92-166`; `sortearAtivas` sem filtro é o único ponto de contágio `pvp`; `meus` já expõe nível por matéria, bizu pronto para o front.
- `Trilha.jsx` hoje deixa nó clicável quando `respondida` (invertido em relação ao texto) e barra “Nível 1 • 0%” hardcoded; trocando fonte, o bug some.
- `Atividade.jsx:78` hoje só marca respondedido sem registrência; endpoint já tem transação e conquistas.
