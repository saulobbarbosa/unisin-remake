const bcrypt = require('bcryptjs');

const EMAIL = 'seed.professor@unisin.example';

const MATERIAS = [
  'Matemática',
  'Português',
  'Inglês',
  'História',
  'Geografia',
  'Química',
  'Física',
  'Artes',
  'Educação Física'
];

let posicaoCorreta = 0;
const q = (materia, nivel, pergunta, correta, erradas) => {
  const alternativas = [
    { resposta: correta, validade: true },
    ...erradas.map((resposta) => ({ resposta, validade: false }))
  ];
  const [certa] = alternativas.splice(0, 1);
  alternativas.splice(posicaoCorreta % 4, 0, certa);
  posicaoCorreta += 1;
  return { materia, nivel, pergunta, alternativas };
};

const ATIVIDADES = [
  // Matemática — nível 1
  q('Matemática', 1, 'Quanto é 7 + 5?', '12', ['11', '13', '14']),
  q('Matemática', 1, 'Quanto é 8 × 6?', '48', ['42', '56', '54']),
  q('Matemática', 1, 'Quanto é a metade de 50?', '25', ['20', '30', '35']),
  q('Matemática', 1, 'Quanto é 100 − 37?', '63', ['53', '67', '73']),
  // Matemática — nível 2
  q('Matemática', 2, 'Quanto é (2 + 3) × 4?', '20', ['14', '24', '12']),
  q('Matemática', 2, 'Quanto vale 3² + 4?', '13', ['12', '16', '25']),
  q('Matemática', 2, 'Qual é o perímetro de um quadrado de lado 5 cm?', '20 cm', ['10 cm', '15 cm', '25 cm']),
  q('Matemática', 2, 'Quanto é 90 ÷ 6?', '15', ['12', '18', '20']),
  // Matemática — nível 3
  q('Matemática', 3, 'Quanto é √144?', '12', ['11', '14', '16']),
  q('Matemática', 3, 'Resolva: 2x + 6 = 14. Quanto vale x?', '4', ['3', '5', '6']),
  q('Matemática', 3, 'Quanto é 15% de 200?', '30', ['20', '35', '45']),
  q('Matemática', 3, 'Qual é a média de 10, 20 e 30?', '20', ['15', '25', '30']),
  // Português — nível 1
  q('Português', 1, "Na frase 'O cão correu pelo parque.' qual é o sujeito?", 'O cão', ['pelo parque', 'correu', 'parque']),
  q('Português', 1, 'Qual das palavras é substantivo próprio?', 'Maria', ['casa', 'alegria', 'correr']),
  q('Português', 1, "Qual é o verbo da frase 'Eu estudo todo dia.'?", 'estudo', ['Eu', 'todo dia', 'dia']),
  q('Português', 1, "Qual é o sinônimo de 'rápido'?", 'veloz', ['lento', 'alto', 'grande']),
  // Português — nível 2
  q('Português', 2, "Na frase 'O carro veloz passou.' qual é o adjetivo?", 'veloz', ['carro', 'passou', 'O']),
  q('Português', 2, "O pronome 'ele' é pronome...", 'pessoal reto', ['possessivo', 'demonstrativo', 'indefinido']),
  q('Português', 2, "Qual é o antônimo de 'coragem'?", 'covardia', ['braveza', 'força', 'alegria']),
  q('Português', 2, "Na frase 'Eles fizeram a lição.' o verbo 'fizeram' está no...", 'pretérito perfeito', ['presente', 'pretérito imperfeito', 'futuro']),
  // Português — nível 3
  q('Português', 3, "Na frase 'Ele é como um leão na defesa.' a figura de linguagem é...", 'comparação', ['metáfora', 'hipérbole', 'eufemismo']),
  q('Português', 3, "Na frase 'João e Maria saíram cedo.' o sujeito é...", 'composto', ['simples', 'objeto direto', 'predicado']),
  q('Português', 3, "Na frase 'Ela se olhou no espelho.' a palavra 'se' funciona como...", 'reflexivo', ['recíproco', 'partícula apassivadora', 'índice de indeterminação']),
  q('Português', 3, "A palavra 'o' em 'o livro' é artigo...", 'definido', ['indefinido', 'demonstrativo', 'possessivo']),
  // Inglês — nível 1
  q('Inglês', 1, "What is the past tense of 'go'?", 'went', ['goed', 'goes', 'going']),
  q('Inglês', 1, 'She ___ a student.', 'is', ['are', 'am', 'be']),
  q('Inglês', 1, 'She is ___ school now.', 'at', ['in', 'on', 'to']),
  q('Inglês', 1, "The English word for 'água' is...", 'water', ['food', 'book', 'home']),
  // Inglês — nível 2
  q('Inglês', 2, 'I have lived here ___ 2020.', 'since', ['for', 'from', 'at']),
  q('Inglês', 2, 'We ___ travel tomorrow. (future)', 'will', ['would', 'can', 'must']),
  q('Inglês', 2, 'John is ___ than Peter.', 'taller', ['tall', 'tallest', 'talles']),
  q('Inglês', 2, 'He ___ football yesterday.', 'played', ['plays', 'play', 'playing']),
  // Inglês — nível 3
  q('Inglês', 3, "What does 'reluctant' mean?", 'unwilling', ['eager', 'famous', 'careful']),
  q('Inglês', 3, 'The report ___ yesterday.', 'was written', ['writes', 'is writing', 'has wrote']),
  q('Inglês', 3, 'If I ___ rich, I would travel.', 'were', ['am', 'is', 'be']),
  q('Inglês', 3, "'Brave' is closest in meaning to...", 'fearless', ['afraid', 'weak', 'tired']),
  // História — nível 1
  q('História', 1, 'Em que ano foi proclamada a Independência do Brasil?', '1822', ['1820', '1889', '1922']),
  q('História', 1, 'Quem foi o primeiro presidente do Brasil após a Proclamação da República?', 'Deodoro da Fonseca', ['Getúlio Vargas', 'Juscelino Kubitschek', 'Luiz Inácio Lula da Silva']),
  q('História', 1, 'Em que ano foi abolida a escravidão no Brasil?', '1888', ['1822', '1889', '1924']),
  q('História', 1, 'Em que ano começou a Segunda Guerra Mundial?', '1939', ['1914', '1945', '1918']),
  // História — nível 2
  q('História', 2, 'Em que ano ocorreu a Revolução Francesa?', '1789', ['1822', '1900', '1914']),
  q('História', 2, 'Em que ano foi assinado o Tratado de Tordesilhas?', '1494', ['1500', '1540', '1600']),
  q('História', 2, 'Em que ano começou a ditadura militar no Brasil?', '1964', ['1968', '1970', '1945']),
  q('História', 2, 'Em que ano foi promulgada a Constituição Cidadã do Brasil?', '1988', ['1967', '1985', '1990']),
  // História — nível 3
  q('História', 3, 'Em que ano caiu o Império Romano do Ocidente?', '476', ['1453', '27 a.C.', '1492']),
  q('História', 3, 'Em que ano começou a Primeira Guerra Mundial?', '1914', ['1939', '1918', '1905']),
  q('História', 3, 'Em que ano Lutero iniciou a Reforma Protestante?', '1517', ['1492', '1543', '1687']),
  q('História', 3, 'Em que ano foi declarada a Independência dos Estados Unidos?', '1776', ['1789', '1804', '1822']),
  // Geografia — nível 1
  q('Geografia', 1, 'Qual é a capital do Brasil?', 'Brasília', ['Rio de Janeiro', 'São Paulo', 'Salvador']),
  q('Geografia', 1, 'Qual é o maior oceano do mundo?', 'Pacífico', ['Atlântico', 'Índico', 'Ártico']),
  q('Geografia', 1, 'Qual é o maior rio do Brasil?', 'Amazonas', ['São Francisco', 'Paraná', 'Tocantins']),
  q('Geografia', 1, 'Em qual continente fica o Brasil?', 'América do Sul', ['América do Norte', 'Europa', 'África']),
  // Geografia — nível 2
  q('Geografia', 2, 'Qual é o maior deserto quente do mundo?', 'Saara', ['Gobi', 'Atacama', 'Kalahari']),
  q('Geografia', 2, 'Qual é a cordilheira que corta a América do Sul?', 'Andes', ['Alpes', 'Himalaia', 'Pirenéus']),
  q('Geografia', 2, 'Qual é o país mais populoso do mundo atualmente?', 'Índia', ['China', 'Estados Unidos', 'Indonésia']),
  q('Geografia', 2, 'O Cerrado é o bioma típico de qual região do Brasil?', 'Centro-Oeste', ['Norte', 'Sul', 'Nordeste']),
  // Geografia — nível 3
  q('Geografia', 3, 'Qual destes estados NÃO é cortado pela linha do Equador?', 'Tocantins', ['Amapá', 'Amazonas', 'Roraima']),
  q('Geografia', 3, 'Quando são 10h em Brasília, no Acre são...', '8h', ['9h', '10h', '11h']),
  q('Geografia', 3, 'Qual é a capital mais alta da América do Sul?', 'La Paz', ['Lima', 'Quito', 'Bogotá']),
  q('Geografia', 3, 'O rio Nilo deságua no Mar...', 'Mediterrâneo', ['Vermelho', 'Negro', 'Cáspio']),
  // Química — nível 1
  q('Química', 1, 'Qual é o símbolo químico do ouro?', 'Au', ['Ag', 'Fe', 'Gd']),
  q('Química', 1, 'Qual é a fórmula química da água?', 'H₂O', ['CO₂', 'O₂', 'NaCl']),
  q('Química', 1, 'Qual gás está em maior quantidade no ar que respiramos?', 'Nitrogênio', ['Oxigênio', 'Hidrogênio', 'Carbono']),
  q('Química', 1, 'Qual é o símbolo químico do sódio?', 'Na', ['S', 'So', 'Sd']),
  // Química — nível 2
  q('Química', 2, 'Qual é o valor do pH de uma solução neutra?', '7', ['0', '14', '10']),
  q('Química', 2, 'Na tabela periódica, os elementos são organizados pelo...', 'número atômico', ['número de massa', 'massa', 'valência']),
  q('Química', 2, 'Qual tipo de ligação forma o sal de cozinha (NaCl)?', 'iônica', ['covalente', 'metálica', 'hidrogênio']),
  q('Química', 2, 'Qual é o símbolo químico do ferro?', 'Fe', ['F', 'Fr', 'Ir']),
  // Química — nível 3
  q('Química', 3, 'Uma solução com pH = 3 é classificada como...', 'ácida', ['básica', 'neutra', 'salina']),
  q('Química', 3, 'Na reação 2H₂ + O₂ → 2H₂O, quantos átomos de hidrogênio há no produto?', '4', ['2', '6', '8']),
  q('Química', 3, 'Aproximadamente quantas partículas há em 1 mol de matéria?', '6 × 10²³', ['6 × 10²¹', '3 × 10²³', '6 × 10²⁵']),
  q('Química', 3, 'O número atômico de um elemento indica a quantidade de...', 'prótons', ['nêutrons', 'massa atômica', 'carga do íon']),
  // Física — nível 1
  q('Física', 1, 'Qual é a unidade de medida da força?', 'Newton', ['Joule', 'Watt', 'Ampère']),
  q('Física', 1, 'Qual é a fórmula da velocidade média?', 'distância ÷ tempo', ['tempo ÷ distância', 'massa × aceleração', 'energia × tempo']),
  q('Física', 1, 'Quando um corpo está parado, sua velocidade é...', 'zero', ['1 km/h', '10 km/h', 'infinita']),
  q('Física', 1, 'Qual é a unidade de medida do tempo?', 'segundo', ['metro', 'quilograma', 'litro']),
  // Física — nível 2
  q('Física', 2, 'Qual é o valor aproximado da aceleração da gravidade na Terra?', '9,8 m/s²', ['1,6 m/s²', '3,7 m/s²', '24,8 m/s²']),
  q('Física', 2, 'Qual fator mais influencia a energia cinética de um corpo em movimento?', 'sua velocidade', ['sua cor', 'sua idade', 'seu formato']),
  q('Física', 2, 'Um objeto flutua na água quando sua densidade é...', 'menor que a da água', ['igual à da água', 'maior que a da água', 'zero']),
  q('Física', 2, 'Uma força aplicada sobre um objeto causa...', 'aceleração', ['luz', 'som', 'temperatura']),
  // Física — nível 3
  q('Física', 3, 'Se um corpo está em repouso, a resultante das forças sobre ele é...', 'zero', ['máxima', 'infinita', 'igual à massa']),
  q('Física', 3, 'A velocidade da luz no vácuo é aproximadamente...', '300 mil km/s', ['3 mil km/s', '30 mil km/s', '1 milhão de km/s']),
  q('Física', 3, 'Na lei de Ohm (V = R × I), a tensão V é igual a...', 'R × I', ['R ÷ I', 'I ÷ R', 'R + I']),
  q('Física', 3, 'Quanto maior a massa de um objeto, sua inércia é...', 'maior', ['menor', 'igual', 'negativa']),
  // Artes — nível 1
  q('Artes', 1, 'Qual cor NÃO é primária no modelo tradicional (vermelho, azul e amarelo)?', 'verde', ['vermelho', 'amarelo', 'azul']),
  q('Artes', 1, 'A pintura tradicional usa, principalmente,...', 'tinta sobre tela', ['som e movimento', 'madeira esculpida', 'luz de palco']),
  q('Artes', 1, 'Quem pintou a Mona Lisa?', 'Leonardo da Vinci', ['Pablo Picasso', 'Vincent van Gogh', 'Claude Monet']),
  q('Artes', 1, 'A mistura de tinta azul e tinta amarela produz...', 'verde', ['roxo', 'laranja', 'marrom']),
  // Artes — nível 2
  q('Artes', 2, 'O que é perspectiva na arte?', 'sensação de profundidade', ['brilho da tela', 'cor mais forte', 'tipo de moldura']),
  q('Artes', 2, 'A arte rupestre é encontrada principalmente...', 'em cavernas', ['em palácios', 'em oceanos', 'em aviões']),
  q('Artes', 2, "Quem pintou 'A Noite Estrelada'?", 'Vincent van Gogh', ['Pablo Picasso', 'Claude Monet', 'Rembrandt']),
  q('Artes', 2, 'O que é um autorretrato?', 'retrato de si mesmo', ['retrato de outra pessoa', 'paisagem de campo', 'pintura de objetos']),
  // Artes — nível 3
  q('Artes', 3, 'O cubismo foi desenvolvido por...', 'Pablo Picasso e Georges Braque', ['Claude Monet', 'Vincent van Gogh', 'Rembrandt']),
  q('Artes', 3, 'A Semana de Arte Moderna no Brasil aconteceu em...', '1922', ['1900', '1930', '1950']),
  q('Artes', 3, 'Uma característica da arte contemporânea é...', 'mistura de diferentes linguagens', ['cópia fiel da arte antiga', 'uso apenas de pintura clássica', 'proibição de temas atuais']),
  q('Artes', 3, 'O estilo barroco é conhecido por...', 'exagero, drama e ornamentação', ['minimalismo', 'simplicidade geométrica', 'fotografia realista']),
  // Educação Física — nível 1
  q('Educação Física', 1, 'Quantos jogadores de um time ficam em campo no futebol?', '11', ['9', '10', '12']),
  q('Educação Física', 1, 'Qual órgão é mais fortalecido por exercícios aeróbicos?', 'coração', ['ossos', 'pele', 'dentes']),
  q('Educação Física', 1, 'No basquete, quantos pontos vale um lance livre?', '1', ['2', '3', '4']),
  q('Educação Física', 1, 'Qual esporte é jogado com raquete?', 'tênis', ['futebol', 'natação', 'atletismo']),
  // Educação Física — nível 2
  q('Educação Física', 2, 'Quanto tempo dura uma partida de futebol profissional (tempo regulamentar, sem acréscimos)?', '90 minutos', ['80 minutos', '100 minutos', '120 minutos']),
  q('Educação Física', 2, 'O aquecimento antes do exercício serve para...', 'preparar músculos e articulações', ['cansar o corpo', 'dormir mais cedo', 'calçar roupa quente']),
  q('Educação Física', 2, 'Qual é a distância aproximada da maratona?', '42 km', ['10 km', '21 km', '5 km']),
  q('Educação Física', 2, 'O alongamento ajuda a...', 'melhorar a flexibilidade', ['aumentar o peso', 'quebrar ossos', 'perder a visão']),
  // Educação Física — nível 3
  q('Educação Física', 3, 'Qual princípio do treinamento indica aumentar a carga gradualmente?', 'progressão de carga', ['especificidade', 'individualidade', 'descanso']),
  q('Educação Física', 3, 'O VO₂ máximo está relacionado a...', 'capacidade de consumo de oxigênio', ['força muscular', 'velocidade de corrida', 'equilíbrio']),
  q('Educação Física', 3, 'Qual é a frequência cardíaca máxima estimada para alguém de 20 anos (220 − idade)?', '200 bpm', ['180 bpm', '190 bpm', '220 bpm']),
  q('Educação Física', 3, 'Na educação física escolar, a avaliação formativa pode usar...', 'observação contínua do progresso', ['prova única no fim do ano', 'nota por frequência', 'ranking nacional'])
];

async function up(queryInterface) {
  if (process.env.NODE_ENV === 'production') return;
  const sequelize = queryInterface.sequelize;

  const [users] = await sequelize.query(
    `SELECT id_usuario FROM usuario WHERE email = '${EMAIL}'`
  );
  if (users.length) return; // idempotente

  const [modulos] = await sequelize.query(
    'SELECT id_modulo_ensino, nome FROM modulo_ensino'
  );
  const idPorNome = new Map(modulos.map((m) => [m.nome, m.id_modulo_ensino]));
  for (const materia of MATERIAS) {
    if (!idPorNome.has(materia)) {
      throw new Error(`Módulo não encontrado: ${materia} (rode a 014 antes)`);
    }
  }

  const senhaHash = await bcrypt.hash('seed-professor-123', 10);

  await sequelize.transaction(async (transaction) => {
    await queryInterface.bulkInsert(
      'usuario',
      [{ nome: 'Professor Sistema', email: EMAIL, senha: senhaHash, dt_nasc: null }],
      { transaction }
    );

    const [userRows] = await sequelize.query(
      'SELECT id_usuario FROM usuario WHERE email = :email',
      { replacements: { email: EMAIL }, transaction }
    );
    const idUsuario = userRows[0].id_usuario;

    await queryInterface.bulkInsert(
      'escola',
      [{ id_usuario: idUsuario, nome: 'Sistema UNISIN' }],
      { transaction }
    );

    const [escolaRows] = await sequelize.query(
      'SELECT id_escola FROM escola WHERE id_usuario = :idUsuario',
      { replacements: { idUsuario }, transaction }
    );
    const idEscola = escolaRows[0].id_escola;

    await queryInterface.bulkInsert(
      'professor',
      [{ id_usuario: idUsuario, id_escola: idEscola }],
      { transaction }
    );

    for (const atividade of ATIVIDADES) {
      await queryInterface.bulkInsert(
        'atividade',
        [
          {
            id_nivel_ensino: atividade.nivel,
            id_professor: idUsuario,
            id_modulo_ensino: idPorNome.get(atividade.materia),
            tipo: 'multipla_escolha',
            pergunta: atividade.pergunta,
            ativo: true,
            data_criacao: new Date()
          }
        ],
        { transaction }
      );

      const [rows] = await sequelize.query(
        'SELECT id_atividade FROM atividade WHERE pergunta = :pergunta AND id_professor = :idUsuario ORDER BY id_atividade DESC LIMIT 1',
        { replacements: { pergunta: atividade.pergunta, idUsuario }, transaction }
      );
      const idAtividade = rows[0].id_atividade;

      await queryInterface.bulkInsert(
        'resposta',
        atividade.alternativas.map((alt, indice) => ({
          atividade_id_atividade: idAtividade,
          resposta: alt.resposta,
          validade: alt.validade,
          ordem: indice + 1
        })),
        { transaction }
      );
    }
  });
}

async function down(queryInterface) {
  const sequelize = queryInterface.sequelize;

  const [users] = await sequelize.query(
    `SELECT id_usuario FROM usuario WHERE email = '${EMAIL}'`
  );
  if (!users.length) return;

  const idUsuario = users[0].id_usuario;

  const [atividades] = await sequelize.query(
    'SELECT id_atividade FROM atividade WHERE id_professor = :idUsuario',
    { replacements: { idUsuario } }
  );
  for (const { id_atividade } of atividades) {
    await queryInterface.bulkDelete('resposta', {
      atividade_id_atividade: id_atividade
    });
  }

  await queryInterface.bulkDelete('atividade', { id_professor: idUsuario });
  await queryInterface.bulkDelete('professor', { id_usuario: idUsuario });
  await queryInterface.bulkDelete('escola', { id_usuario: idUsuario });
  await queryInterface.bulkDelete('usuario', { email: EMAIL });
}

module.exports = { up, down };
