/* Biblioteca de tarefas (Etapa 2: 30 tarefas; os lotes restantes entram na Etapa 7).
 * verse.ref é a referência; verse.theme é um resumo do tema em palavras próprias.
 * O texto bíblico em ARC é integrado na Etapa 3. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  const ALL = ['noivado', 'recem', 'rotina', 'bodas'];
  const MARRIED = ['recem', 'rotina', 'bodas'];

  const TASKS = [
    {
      id: 't01', title: 'Escuta ativa em dez minutos', type: 'comunicacao', mechanic: 'together', phases: ALL,
      objective: 'Treinar a escuta sem pressa de responder: cada um fala, e o outro entende de verdade antes de opinar.',
      steps: [
        'Escolham um momento da semana sem telas e sem pressa.',
        'Um fala por cinco minutos sobre a própria semana: o que pesou e o que alegrou. O outro só escuta.',
        'Quem escutou resume com as próprias palavras ("o que ouvi foi…") e pergunta: "entendi certo?".',
        'Invertam os papéis e terminem com uma oração curta, agradecendo por serem ouvidos.'
      ],
      minis: [
        'Pergunte "como você está de verdade?" e espere a resposta completa.',
        'Ao ouvir seu cônjuge, deixe o celular com a tela virada para baixo.',
        'Resuma uma conversa do dia com "o que ouvi foi…".',
        'Façam a conversa de dez minutos com escuta ativa e orem juntos.'
      ],
      verse: { ref: 'Tiago 1:19', theme: 'Ser rápido para ouvir, lento para falar e lento para se irar.' },
      question: 'O que, na minha semana, eu gostaria que você entendesse melhor?'
    },
    {
      id: 't02', title: 'Cartas de apreciação', type: 'comunicacao', mechanic: 'individual', phases: ALL,
      objective: 'Dizer por escrito, com exemplos concretos, o que você valoriza no outro. As cartas só aparecem quando os dois concluírem.',
      steps: [
        'Cada um escreve, separadamente, uma carta curta com cinco coisas específicas que admira ou agradece no cônjuge.',
        'Use situações reais: "quando você… eu senti…".',
        'Guarde a carta no campo de resposta. Ela só fica visível para o outro depois que os dois concluírem.',
        'Leiam as cartas em voz alta, um para o outro, sem desviar o elogio com brincadeiras.'
      ],
      minis: [
        'Relembre três situações recentes em que seu cônjuge foi atencioso(a).',
        'Escreva o rascunho da carta com cinco apreciações.',
        'Releia, corte as generalidades e deixe só o que é específico.',
        'Guarde a versão final no campo de resposta e conclua.',
        'Leiam as cartas juntos.'
      ],
      verse: { ref: 'Efésios 4:29', theme: 'Falar o que edifica e leva graça a quem ouve.' },
      question: 'Qual frase da carta do meu cônjuge mais me tocou, e por quê?'
    },
    {
      id: 't03', title: 'Combinados para discordar', type: 'comunicacao', mechanic: 'together', phases: ALL,
      objective: 'Definir, em um momento de calma, como vocês vão discordar sem ferir um ao outro.',
      steps: [
        'Em um momento tranquilo, lembrem de uma discussão recente sem reabri-la. Foquem no que piorou o clima.',
        'Escrevam de três a cinco combinados. Exemplos: pausa de 20 minutos quando a voz subir, nada de ironia, não trazer o passado, sempre sair da conversa com um próximo passo.',
        'Escolham uma palavra ou um sinal para pedir pausa.',
        'Orem pedindo mansidão e deixem os combinados em um lugar que os dois vejam.'
      ],
      minis: [
        'Pense em um hábito seu que piora as discussões.',
        'Escrevam juntos os combinados (de três a cinco).',
        'Definam a palavra ou o sinal de pausa.',
        'Orem pedindo mansidão e deixem o combinado à vista.'
      ],
      verse: { ref: 'Provérbios 15:1', theme: 'A resposta branda desfaz a ira; a palavra dura a provoca.' },
      question: 'Qual combinado será mais difícil para mim, e como você pode me ajudar a cumpri-lo?'
    },
    {
      id: 't04', title: 'Pedir e receber perdão', type: 'comunicacao', mechanic: 'together', phases: ALL,
      objective: 'Tratar uma mágoa do dia a dia com humildade: pedir perdão sem "mas" e receber o perdão sem cobrar.',
      steps: [
        'Cada um pensa em uma atitude sua, recente ou antiga, que magoou o outro. A tarefa é para mágoas do cotidiano.',
        'Em oração, reconheça isso diante de Deus. Depois procure seu cônjuge em um momento calmo.',
        'Peça perdão assim: "Eu errei em…, sei que te machucou, me perdoa?". Sem justificativas e sem "mas".',
        'Quem recebe responde com sinceridade. Se ainda dói, diz isso com calma e combinam o próximo passo. Selem o momento com uma oração.'
      ],
      minis: [
        'Reserve cinco minutos para refletir e orar sobre a sua parte em uma mágoa.',
        'Escolha o momento e avise: "posso conversar com você sobre algo importante?".',
        'Peça perdão sem "mas".',
        'Responda ao pedido de perdão com sinceridade e orem juntos.'
      ],
      verse: { ref: 'Colossenses 3:13', theme: 'Suportar-se uns aos outros e perdoar como fomos perdoados.' },
      question: 'Que gesto concreto, daqui para frente, me ajudaria a reconstruir a confiança?'
    },
    {
      id: 't05', title: 'Encontro sem telas', type: 'tempo', mechanic: 'together', phases: ALL,
      objective: 'Dar ao casal um tempo inteiro de atenção um ao outro.',
      steps: [
        'Escolham dia e horário (de 90 minutos a 3 horas) e coloquem no calendário.',
        'Deixem os celulares longe. Combinem uma única exceção: emergências.',
        'Façam algo que os dois gostem. Pode ser de baixo custo; a regra é conversar e se divertir.',
        'Terminem agradecendo a Deus e dizendo o que mais gostaram.'
      ],
      minis: [
        'Combinem dia e horário do encontro.',
        'Decidam juntos o programa e o orçamento.',
        'Deixe o celular longe durante uma refeição a dois.',
        'Realizem o encontro sem telas.'
      ],
      verse: { ref: 'Eclesiastes 4:9', theme: 'Dois caminham melhor do que um, porque se ajudam.' },
      question: 'Qual foi o melhor momento do encontro para você?'
    },
    {
      id: 't06', title: 'Encontro-surpresa', type: 'tempo', mechanic: 'surprise', phases: ALL,
      objective: 'Quem surpreende planeja, com carinho e dentro do orçamento, um encontro pensado nos gostos do outro.',
      steps: [
        'Descubra, sem alarde, três coisas que o outro gostaria de fazer.',
        'Planeje horário, local e custo. Avise só o necessário (roupa, agenda livre).',
        'Durante o encontro, o foco é o outro: sem pressa e sem celular.',
        'Quem foi surpreendido agradece de forma específica e conta o que mais marcou.'
      ],
      minis: [
        'Observe e anote o que o outro mencionou que gostaria de fazer.',
        'Defina local, horário e orçamento.',
        'Garanta a logística (reserva, transporte, agenda livre).',
        'Realize o encontro-surpresa e descreva no campo de registro o que planejou.'
      ],
      verse: { ref: 'Filipenses 2:4', theme: 'Olhar não só para os próprios interesses, mas também para os do outro.' },
      question: 'O que, nesse encontro, me fez sentir conhecido(a)?'
    },
    {
      id: 't07', title: 'Caminhada com conversa', type: 'tempo', mechanic: 'together', phases: ALL,
      objective: 'Combinar movimento e conversa: caminhar lado a lado, sem pauta, só para estar presentes.',
      steps: [
        'Escolham um trajeto agradável de 30 a 45 minutos.',
        'Nos primeiros dez minutos, cada um conta um motivo de gratidão da semana.',
        'Depois conversem livremente. Deixem assuntos de cobrança para outro momento.',
        'Parem em um lugar tranquilo e orem juntos, agradecendo pelo que viram e conversaram.'
      ],
      minis: [
        'Escolham o dia e o trajeto da caminhada.',
        'Agradeça ao seu cônjuge por algo específico.',
        'Caminhem 30 minutos conversando, sem fones de ouvido.',
        'Terminem com uma breve oração de gratidão.'
      ],
      verse: { ref: 'Marcos 6:31', theme: 'Jesus convida a se afastar da correria para descansar um pouco.' },
      question: 'Sobre o que gostaríamos de conversar mais vezes durante um passeio assim?'
    },
    {
      id: 't08', title: 'Noite das lembranças', type: 'tempo', mechanic: 'individual', phases: ALL,
      objective: 'Reconhecer a história do casal: cada um escolhe, em separado, os três momentos que mais valoriza, e depois os compartilham.',
      steps: [
        'Separadamente, escolha três lembranças marcantes da vida a dois e escreva por que cada uma importa.',
        'Guarde no campo de resposta. Ela só fica visível para o outro quando os dois concluírem.',
        'Montem a noite: vejam fotos antigas ou mensagens e leiam suas lembranças em voz alta.',
        'Agradeçam a Deus por cada uma, em oração, uma de cada vez.'
      ],
      minis: [
        'Liste cinco lembranças e escolha as três mais importantes.',
        'Escreva por que cada uma é importante para você.',
        'Guarde a resposta e conclua.',
        'Leiam as lembranças, vejam fotos juntos e orem agradecendo.'
      ],
      verse: { ref: 'Salmo 103:2', theme: 'Não esquecer nenhum dos benefícios recebidos de Deus.' },
      question: 'Que lembrança do meu cônjuge me surpreendeu por ser tão importante para ele(a)?'
    },
    {
      id: 't09', title: 'Tarefa invisível', type: 'servico', mechanic: 'surprise', phases: MARRIED,
      objective: 'Quem surpreende assume, discretamente, uma responsabilidade que costuma ser do outro, sem pedir reconhecimento.',
      steps: [
        'Observe qual tarefa doméstica ou de rotina mais pesa para o outro nesta semana.',
        'Faça-a sem avisar e sem esperar elogio, com capricho.',
        'Se possível, repita em outro dia.',
        'Quem recebeu agradece de forma específica e conta o que mudou no seu dia.'
      ],
      minis: [
        'Observe e escolha a tarefa que mais pesa para o outro.',
        'Planeje o momento de fazê-la sem avisar.',
        'Faça a tarefa com capricho e sem pedir reconhecimento.',
        'Repita o gesto em outro dia e registre o que fez.'
      ],
      verse: { ref: 'Gálatas 5:13', theme: 'Pelo amor, servir uns aos outros.' },
      question: 'O que mudou na minha semana quando você assumiu essa tarefa?'
    },
    {
      id: 't10', title: 'Revisão da divisão da casa', type: 'servico', mechanic: 'together', phases: ALL,
      objective: 'Conversar com franqueza sobre quem faz o quê, para que nenhum dos dois se sinta sobrecarregado.',
      steps: [
        'Cada um lista as tarefas de casa que faz em uma semana típica. Se ainda não moram juntos, listem o que esperam fazer.',
        'Coloquem as listas lado a lado: o que está desequilibrado? O que um faz que o outro nem percebe?',
        'Ajustem a divisão considerando horários, disposição e preferências, sem comparar quem trabalha mais.',
        'Escrevam o acordo e marquem uma revisão para daqui a um mês.'
      ],
      minis: [
        'Liste as tarefas de casa que você faz em uma semana típica.',
        'Coloquem as listas lado a lado e conversem.',
        'Fechem o novo acordo por escrito.',
        'Marquem no calendário uma revisão em um mês.'
      ],
      verse: { ref: 'Colossenses 3:23', theme: 'Fazer tudo de coração, como para o Senhor.' },
      question: 'Qual tarefa eu faria com mais alegria se tivéssemos outra divisão?'
    },
    {
      id: 't11', title: 'Servir juntos', type: 'servico', mechanic: 'together', phases: ALL,
      objective: 'Servir a alguém fora do casal, lado a lado, para que o amor de vocês tenha propósito além de vocês.',
      steps: [
        'Escolham alguém para servir: um vizinho, um familiar idoso, alguém da igreja ou uma instituição.',
        'Decidam uma ação simples e viável nesta semana (uma visita, uma refeição, ajuda em uma tarefa, uma doação).',
        'Façam juntos, sem divulgar.',
        'Conversem depois sobre o que sentiram e orem por essa pessoa.'
      ],
      minis: [
        'Pensem em alguém que precisa de ajuda e escolham a pessoa.',
        'Definam o que farão e combinem quando.',
        'Façam o serviço juntos.',
        'Orem pela pessoa servida e conversem sobre a experiência.'
      ],
      verse: { ref: 'João 13:14-15', theme: 'Jesus lavou os pés dos discípulos e deixou o exemplo de servir.' },
      question: 'O que aprendi sobre você enquanto servíamos juntos?'
    },
    {
      id: 't12', title: 'Mapa financeiro do casal', type: 'financas', mechanic: 'together', phases: ALL,
      objective: 'Ver a situação financeira completa, juntos e sem acusações: renda, gastos fixos, dívidas e reservas.',
      steps: [
        'Reúnam extratos, faturas e contracheques, sem adivinhar valores. Se ainda mantêm finanças separadas, façam o mesmo com os dados de cada um, para planejar a vida a dois.',
        'Anotem rendas, gastos fixos, gastos variáveis, dívidas e o que já têm guardado.',
        'Calculem a sobra (ou o déficit) mensal e identifiquem os três maiores gastos.',
        'Combinem um próximo passo (um ajuste, uma conversa, uma meta) e orem entregando as finanças a Deus.'
      ],
      minis: [
        'Reúnam os extratos e faturas dos últimos três meses.',
        'Listem rendas, gastos e dívidas.',
        'Calculem a sobra ou o déficit mensal.',
        'Definam um ajuste e orem juntos pelas finanças.'
      ],
      verse: { ref: 'Lucas 14:28', theme: 'Calcular o custo antes de começar a construir.' },
      question: 'Qual gasto nosso reflete melhor o que valorizamos, e qual não reflete?'
    },
    {
      id: 't13', title: 'Generosidade planejada', type: 'financas', mechanic: 'together', phases: ALL,
      objective: 'Decidir juntos, com oração, como contribuir: igreja, missões ou pessoas necessitadas, dentro das possibilidades.',
      steps: [
        'Cada um conta o que a generosidade significa para si e como aprendeu a dar.',
        'Definam um valor ou percentual para contribuir regularmente e o destino (igreja local, projetos, pessoas).',
        'Reservem também uma quantia para ajudar alguém em necessidade, de forma espontânea.',
        'Orem pedindo sabedoria e alegria no dar.'
      ],
      minis: [
        'Pense em como você aprendeu a lidar com dinheiro e a dar.',
        'Conversem sobre o valor e o destino da contribuição.',
        'Registrem o combinado e orem juntos.',
        'Definam uma pequena reserva para ajudar alguém de última hora.'
      ],
      verse: { ref: '2 Coríntios 9:7', theme: 'Dar com alegria, conforme decidiu no coração.' },
      question: 'Como podemos fazer da nossa generosidade uma alegria, e não uma obrigação?'
    },
    {
      id: 't14', title: 'Meta financeira de 90 dias', type: 'financas', mechanic: 'together', phases: ALL,
      objective: 'Criar uma meta financeira pequena e concreta para os próximos 90 dias.',
      steps: [
        'Escolham uma única meta: formar reserva de emergência, quitar uma dívida ou juntar para algo específico.',
        'Definam o valor, o prazo e quanto separar por mês.',
        'Automatizem a separação do valor assim que o dinheiro entrar.',
        'Marquem revisões aos 30 e 60 dias e orem por disciplina e contentamento.'
      ],
      minis: [
        'Escolham a meta e o valor.',
        'Calculem quanto separar por semana ou por mês.',
        'Programem a separação automática do valor.',
        'Marquem as revisões de 30 e 60 dias.'
      ],
      verse: { ref: 'Provérbios 21:5', theme: 'Os planos de quem trabalha com diligência levam à fartura.' },
      question: 'O que podemos cortar sem sofrer, para chegar mais rápido à meta?'
    },
    {
      id: 't15', title: 'Como eu me sinto amado(a)', type: 'emocional', mechanic: 'individual', phases: ALL,
      objective: 'Descobrir, cada um por si, o que o faz sentir-se amado(a), e depois compartilhar exemplos concretos.',
      steps: [
        'Pense em cinco momentos em que você se sentiu especialmente amado(a) pelo seu cônjuge.',
        'Identifique o que eles têm em comum: palavras, tempo de atenção, presentes, ajuda prática ou contato físico.',
        'Escreva no campo de resposta, com exemplos, o que mais importa para você. Ela fica oculta até os dois concluírem.',
        'Compartilhem as respostas e combinem uma atitude para a semana seguinte.'
      ],
      minis: [
        'Lembre-se de cinco momentos em que se sentiu muito amado(a).',
        'Identifique o que esses momentos têm em comum.',
        'Escreva sua resposta, com exemplos, e conclua.',
        'Compartilhem e escolham uma atitude para a próxima semana.'
      ],
      verse: { ref: '1 João 3:18', theme: 'Amar com atos e em verdade, e não só com palavras.' },
      question: 'Qual pequeno gesto meu mais comunica amor para você?'
    },
    {
      id: 't16', title: 'Perguntas profundas', type: 'emocional', mechanic: 'together', phases: ALL,
      objective: 'Conversar além da rotina, com perguntas que revelam o coração de cada um.',
      steps: [
        'Escolham um lugar reservado e um horário sem pressa.',
        'Respondam alternadamente, uma pergunta por vez e sem interromper: (1) Que momento da sua vida mais moldou quem você é? (2) Do que você se orgulha em si mesmo(a)? (3) Em que área você sente que precisa de apoio? (4) Como você gostaria que fosse o nosso lar daqui a dez anos? (5) Como posso orar por você?',
        'Terminem orando um pelo outro, em voz alta, a partir da última resposta.'
      ],
      minis: [
        'Escolham o dia e o lugar da conversa.',
        'Respondam alternadamente às cinco perguntas.',
        'Orem um pelo outro a partir da última pergunta.'
      ],
      verse: { ref: 'Provérbios 20:5', theme: 'O que está no coração é como águas profundas; quem tem entendimento sabe trazê-lo à tona.' },
      question: 'Qual resposta do meu cônjuge eu gostaria de aprofundar na próxima conversa?'
    },
    {
      id: 't17', title: 'Falar do que pesa', type: 'emocional', mechanic: 'individual', phases: ALL,
      objective: 'Dizer ao outro algo que você sente e raramente fala, e ser acolhido(a) sem julgamento.',
      steps: [
        'Reserve um momento para identificar uma preocupação, um medo ou um cansaço que você tem guardado.',
        'Escreva em poucas linhas no campo de resposta. Ela fica oculta até os dois concluírem.',
        'Compartilhem as respostas. Quem ouve não oferece conserto nem comparação: primeiro acolhe com "obrigado por me contar".',
        'Perguntem um ao outro: "como posso te ajudar nesta semana?" e orem um pelo outro.'
      ],
      minis: [
        'Identifique uma preocupação que você tem evitado compartilhar.',
        'Escreva sobre ela de forma simples e honesta.',
        'Compartilhem as respostas e acolham sem tentar consertar.',
        'Façam a pergunta "como posso te ajudar?" e orem.'
      ],
      verse: { ref: 'Gálatas 6:2', theme: 'Levar as cargas uns dos outros.' },
      question: 'O que você precisa de mim quando está sobrecarregado(a), e eu ainda não sei?'
    },
    {
      id: 't18', title: 'Gratidão a dois', type: 'emocional', mechanic: 'together', phases: ALL,
      objective: 'Criar o hábito de agradecer em voz alta, todos os dias, por algo específico.',
      steps: [
        'Escolham um horário fixo, de preferência antes de dormir, para dois minutos de gratidão.',
        'Cada um agradece em voz alta por duas coisas do dia: uma sobre o outro e outra sobre a vida.',
        'Mantenham por sete dias, sem pular, anotando se quiserem.',
        'No último dia, agradeçam também a Deus em oração.'
      ],
      minis: [
        'Agradeça ao seu cônjuge por algo específico antes de dormir.',
        'Repita com um motivo diferente.',
        'Mantenha a gratidão mesmo em um dia difícil.',
        'Fechem a semana com uma oração de gratidão a dois.'
      ],
      verse: { ref: '1 Tessalonicenses 5:18', theme: 'Dar graças em todas as circunstâncias.' },
      question: 'Que motivo de gratidão eu nunca tinha dito em voz alta?'
    },
    {
      id: 't19', title: 'Movimento a dois', type: 'saude', mechanic: 'together', phases: ALL,
      objective: 'Praticar atividade física juntos, no ritmo possível, como cuidado com o corpo e com a relação.',
      steps: [
        'Escolham uma atividade que os dois aceitem (caminhada, bicicleta, treino em casa, esporte). Se houver restrição médica, adaptem.',
        'Combinem três momentos na semana, de 20 a 40 minutos, em horários realistas.',
        'Respeitem o ritmo de quem está mais cansado e comemorem o esforço do outro.',
        'Orem agradecendo pelo corpo e pedindo disciplina com leveza.'
      ],
      minis: [
        'Escolham a atividade e os três horários.',
        'Façam a primeira sessão juntos.',
        'Façam a segunda sessão e incentivem um ao outro.',
        'Façam a terceira sessão e comemorem a semana.'
      ],
      verse: { ref: '1 Coríntios 6:19-20', theme: 'O corpo é templo do Espírito Santo e deve glorificar a Deus.' },
      question: 'Que atividade eu gostaria de manter por mais tempo, e por quê?'
    },
    {
      id: 't20', title: 'Noite de descanso', type: 'saude', mechanic: 'surprise', phases: ALL,
      objective: 'Quem surpreende prepara um período de descanso para o outro, sem cobranças e sem obrigações.',
      steps: [
        'Descubra o que realmente descansaria o outro: silêncio, um banho demorado, uma soneca, um livro, um tempo a sós.',
        'Assuma as tarefas que o outro teria naquele período (louça, filhos, animais, compromissos).',
        'Proteja o horário: sem pedidos, sem pauta e sem cobranças.',
        'Quem descansou agradece e conta como se sentiu.'
      ],
      minis: [
        'Descubra o que descansaria o outro nesta semana.',
        'Combine, sem revelar o motivo, um horário livre para o outro.',
        'Assuma as tarefas daquele período.',
        'Proteja o descanso e registre o que fez.'
      ],
      verse: { ref: 'Mateus 11:28', theme: 'Jesus convida os cansados a descansarem nele.' },
      question: 'O que, naquele descanso, mais restaurou as minhas forças?'
    },
    {
      id: 't21', title: 'Refeição saudável juntos', type: 'saude', mechanic: 'together', phases: ALL,
      objective: 'Transformar uma refeição em tempo de parceria e em um passo para cuidar da saúde.',
      steps: [
        'Escolham uma receita simples e saudável que nenhum dos dois faz com frequência.',
        'Façam a lista de compras juntos e dividam as tarefas na cozinha.',
        'Comam à mesa, sem telas, agradecendo pela comida antes de começar.',
        'Decidam se a receita entra no cardápio fixo da casa.'
      ],
      minis: [
        'Escolham a receita da semana.',
        'Façam a lista e as compras.',
        'Cozinhem juntos, dividindo as tarefas.',
        'Comam à mesa, sem telas, com uma oração de gratidão.'
      ],
      verse: { ref: 'Eclesiastes 9:7', theme: 'Comer o pão com alegria.' },
      question: 'Que hábito de alimentação podemos manter juntos nas próximas semanas?'
    },
    {
      id: 't22', title: 'Cinco sonhos', type: 'sonhos', mechanic: 'individual', phases: ALL,
      objective: 'Descobrir, cada um por si, os sonhos para os próximos cinco anos e encontrar onde eles se encontram.',
      steps: [
        'Escreva cinco sonhos concretos (viagem, estudo, trabalho, família, ministério, casa), sem pensar no que o outro vai achar.',
        'Guarde no campo de resposta. Ela fica oculta até os dois concluírem.',
        'Compartilhem as listas e marquem os sonhos em comum e os que parecem conflitar.',
        'Escolham um sonho para dar o primeiro passo no próximo mês e orem entregando os planos a Deus.'
      ],
      minis: [
        'Escreva livremente dez ideias de sonhos.',
        'Reduza a lista a cinco sonhos concretos.',
        'Guarde a resposta e conclua.',
        'Compartilhem, escolham um sonho e definam o primeiro passo.'
      ],
      verse: { ref: 'Provérbios 16:3', theme: 'Entregar a Deus o que fazemos, para que os planos se firmem.' },
      question: 'Qual sonho do meu cônjuge eu quero ajudar a realizar?'
    },
    {
      id: 't23', title: 'Valores do nosso lar', type: 'sonhos', mechanic: 'together', phases: ALL,
      objective: 'Escrever, juntos, os valores que sustentam a casa que vocês querem construir.',
      steps: [
        'Cada um cita três valores inegociáveis para o lar (fé, honestidade, hospitalidade, descanso, etc.).',
        'Juntos, escolham de quatro a seis valores e escrevam uma frase prática para cada um, dizendo como se vive no dia a dia.',
        'Deixem em um lugar visível ou guardem no celular.',
        'Orem consagrando esses valores a Deus.'
      ],
      minis: [
        'Pense em três valores inegociáveis para o seu lar.',
        'Compartilhem e escolham de quatro a seis.',
        'Escrevam uma frase prática para cada valor.',
        'Consagrem os valores em oração.'
      ],
      verse: { ref: 'Provérbios 24:3', theme: 'A casa se constrói com sabedoria e se firma com entendimento.' },
      question: 'Em que situação recente vivemos bem um desses valores? E em qual poderíamos viver melhor?'
    },
    {
      id: 't24', title: 'Revisão do ano e metas', type: 'sonhos', mechanic: 'together', phases: MARRIED,
      objective: 'Olhar para o último ano com honestidade e definir três metas para o próximo.',
      steps: [
        'Listem juntos três conquistas, três dificuldades e três aprendizados do último ano.',
        'Agradeçam a Deus pelas conquistas e entreguem as dificuldades em oração.',
        'Escolham três metas para os próximos doze meses (uma espiritual, uma de relacionamento e uma prática).',
        'Para cada meta, definam o primeiro passo e a data da próxima revisão.'
      ],
      minis: [
        'Cada um anota três conquistas e três dificuldades.',
        'Conversem sobre os aprendizados do ano.',
        'Definam as três metas.',
        'Marquem o primeiro passo de cada meta e a revisão.'
      ],
      verse: { ref: 'Salmo 90:12', theme: 'Aprender a contar os dias para ter um coração sábio.' },
      question: 'Que meta, se alcançada, mais mudaria a nossa vida a dois?'
    },
    {
      id: 't25', title: 'Expectativas para o casamento', type: 'conjugal', mechanic: 'together', phases: ['noivado'],
      objective: 'Conversar com sinceridade e respeito sobre as expectativas de cada um para o casamento, o cuidado mútuo e os limites até lá.',
      steps: [
        'Escolham um momento reservado e tranquilo e combinem antes que nenhum assunto será ridicularizado.',
        'Cada um fala sobre o que espera da vida de casados: convivência, afeto, rotina e cuidado mútuo.',
        'Conversem sobre os limites que querem manter durante o noivado, para honrar a Deus e um ao outro, e sobre como vão se ajudar a mantê-los.',
        'Terminem em oração, entregando o casamento a Deus. Anotem dúvidas para conversar com um casal experiente de confiança, se desejarem.'
      ],
      minis: [
        'Anote cinco expectativas suas para o casamento.',
        'Conversem sobre afeto, rotina e cuidado mútuo.',
        'Definam e anotem os limites do noivado e como vão se ajudar.',
        'Orem entregando o casamento a Deus.'
      ],
      verse: { ref: 'Hebreus 13:4', theme: 'O casamento deve ser honrado por todos.' },
      question: 'O que você mais espera do nosso casamento e o que mais te preocupa?'
    },
    {
      id: 't26', title: 'Afeto e comunicação no casamento', type: 'conjugal', mechanic: 'together', phases: MARRIED,
      objective: 'Conversar sobre a intimidade do casal com respeito, cuidado e franqueza, sem pressão e sem detalhes que constranjam.',
      steps: [
        'Escolham um momento a sós e tranquilo. Combinem que qualquer um pode pedir pausa e que ninguém será pressionado.',
        'Cada um fala com delicadeza sobre o que o aproxima do outro (carinho, palavras, tempo, atenção) e sobre o que o afasta (cansaço, estresse, mágoas).',
        'Conversem sobre como cuidar da intimidade nas fases corridas da vida, respeitando o ritmo e o consentimento dos dois.',
        'Orem pedindo que Deus abençoe a comunhão entre vocês e escolham um compromisso concreto para a semana.'
      ],
      minis: [
        'Combinem o momento da conversa e as regras de respeito.',
        'Pense no que aproxima você do cônjuge e no que afasta.',
        'Conversem com delicadeza e escutem sem interromper.',
        'Definam um compromisso concreto e orem juntos.'
      ],
      verse: { ref: '1 Coríntios 7:3-5', theme: 'Cuidado mútuo entre os dois, em igualdade e de comum acordo.' },
      question: 'O que posso fazer para que você se sinta mais seguro(a) e valorizado(a) na nossa intimidade?'
    },
    {
      id: 't27', title: 'Gestos de afeto', type: 'conjugal', mechanic: 'individual', phases: MARRIED,
      objective: 'Cada um identifica os gestos de afeto que o fazem sentir-se querido(a), de modo sóbrio e respeitoso, e compartilha com o outro.',
      steps: [
        'Individualmente, liste cinco gestos de afeto (abraços, toques, palavras, bilhetes, um tempo a sós) que fazem você se sentir querido(a) e valorizado(a).',
        'Marque quais deles são frequentes e quais andam esquecidos.',
        'Guarde sua resposta no campo de resposta. Ela fica oculta até os dois concluírem.',
        'Compartilhem e escolham dois gestos para praticar durante a semana. Orem agradecendo pelo cônjuge.'
      ],
      minis: [
        'Liste cinco gestos de afeto que fazem você se sentir querido(a).',
        'Marque quais deles andam esquecidos.',
        'Guarde a resposta e conclua.',
        'Compartilhem e pratiquem dois gestos escolhidos.'
      ],
      verse: { ref: 'Cantares 2:16', theme: 'Pertencimento mútuo entre os dois.' },
      question: 'Qual gesto que eu tenho feito com frequência mais te faz bem?'
    },
    {
      id: 't28', title: 'Famílias de origem', type: 'familia', mechanic: 'together', phases: ALL,
      objective: 'Conversar sobre a influência das famílias de origem e definir limites saudáveis para o casal.',
      steps: [
        'Cada um conta o que aprendeu em casa sobre conflitos, dinheiro, afeto e fé, e o que quer repetir ou mudar.',
        'Conversem sobre as relações atuais com pais, sogros e irmãos: onde há alegria e onde há tensão.',
        'Definam, em conjunto, como lidar com visitas, opiniões e pedidos de ajuda, sempre com respeito e unidade.',
        'Orem pelas duas famílias e escolham um gesto de honra para cada uma.'
      ],
      minis: [
        'Pense no que aprendeu em casa e quer repetir ou mudar.',
        'Conversem sobre as relações com as duas famílias.',
        'Definam como vão lidar, como casal, com opiniões e pedidos externos.',
        'Escolham um gesto de honra para cada família e orem por elas.'
      ],
      verse: { ref: 'Gênesis 2:24', theme: 'O casamento forma uma nova unidade, que honra as famílias de origem sem depender delas.' },
      question: 'Em que situação com nossas famílias eu preciso que você fique ao meu lado?'
    },
    {
      id: 't29', title: 'Valores para a vida em família', type: 'familia', mechanic: 'together', phases: ['noivado', 'recem', 'rotina'],
      objective: 'Alinhar o que desejam para a vida em família, com ou sem filhos hoje: valores, rotina, fé e disciplina.',
      steps: [
        'Cada um conta como foi educado e o que quer repetir e evitar na própria casa.',
        'Conversem sobre a fé na rotina da casa: orações, leitura bíblica, igreja e exemplo dos pais.',
        'Alinhem pontos sobre disciplina, telas, escola e tempo em família. Se ainda não têm filhos, conversem como planejamento.',
        'Escrevam cinco princípios e orem pedindo sabedoria para a vida em família.'
      ],
      minis: [
        'Pense em três práticas da sua infância que quer repetir e três que quer evitar.',
        'Conversem sobre a fé na rotina da casa.',
        'Alinhem pontos sobre disciplina, telas e tempo em família.',
        'Escrevam cinco princípios e orem pedindo sabedoria.'
      ],
      verse: { ref: 'Deuteronômio 6:6-7', theme: 'Ensinar a Palavra de Deus em casa, no dia a dia.' },
      question: 'Qual dos cinco princípios será o mais desafiador de viver na prática?'
    },
    {
      id: 't30', title: 'Legado', type: 'familia', mechanic: 'together', phases: ['rotina', 'bodas'],
      objective: 'Registrar o que querem deixar para filhos, familiares e amigos: fé, histórias e valores.',
      steps: [
        'Conversem sobre três histórias da vida a dois que gostariam de contar às próximas gerações.',
        'Escolham três valores ou lições que desejam deixar e como têm vivido cada um.',
        'Escrevam juntos uma carta curta (para filhos, sobrinhos, afilhados, netos ou amigos) com essas lições.',
        'Guardem a carta ou entreguem em uma ocasião especial, e orem pelas pessoas que a receberão.'
      ],
      minis: [
        'Escolham as três histórias que querem contar.',
        'Definam três valores ou lições a deixar.',
        'Escrevam a carta juntos.',
        'Escolham como e quando entregá-la e orem pelos destinatários.'
      ],
      verse: { ref: 'Salmo 78:4', theme: 'Contar às próximas gerações as obras do Senhor.' },
      question: 'Que gesto simples de hoje já faz parte do legado que queremos deixar?'
    }
  ];

  // Gestos curtos para os dias em que não há mini-ação agendada.
  const GESTOS = [
    'Envie uma mensagem de carinho sem motivo especial.',
    'Faça um elogio sincero e específico ao seu cônjuge.',
    'Ore em silêncio, por um minuto, pelo seu cônjuge.',
    'Pergunte "como foi o seu dia?" e escute sem interromper.',
    'Dê um abraço demorado, de pelo menos 20 segundos.',
    'Agradeça por algo que costuma passar despercebido.',
    'Envie ao seu cônjuge um versículo com uma frase sua.',
    'Faça uma tarefa que normalmente é do outro.',
    'Pergunte: "pelo que posso orar por você hoje?".',
    'Deixe um bilhete curto onde ele ou ela vá encontrar.',
    'Peça desculpas por algo pequeno que ficou pendente.',
    'Ofereça ajuda em algo que está pesando hoje.',
    'Pergunte o que seu cônjuge gostaria de fazer no fim de semana.',
    'Reserve cinco minutos de atenção total, sem celular.'
  ];

  CA.catalog = { TASKS, GESTOS };
})(globalThis);
