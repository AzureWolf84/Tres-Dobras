/* Conteúdo da vida espiritual (Etapa 3: lote inicial; os demais lotes entram na Etapa 7).
 * Perfil evangélico neutro, tom prático. Os versículos são consultados em CA.bible por referência. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  const DEVOTIONALS = [
    { id: 'd01', title: 'O terceiro fio', ref: 'Eclesiastes 4:12',
      reflection: 'Um casamento não se sustenta só com a força de dois. Na imagem do cordão de três dobras, Deus é o terceiro fio: é ele quem une, reforça e impede que a corda se desfaça quando a tensão aumenta. Pense em uma situação em que vocês tentaram resolver tudo sozinhos e deixaram Deus de fora.',
      question: 'Em que área da nossa vida a dois precisamos convidar Deus de forma mais consciente?',
      prayer: 'Senhor, sê o terceiro fio da nossa vida. Une-nos, fortalece-nos e ensina-nos a depender de ti em cada decisão. Amém.' },
    { id: 'd02', title: 'Quem edifica a casa', ref: 'Salmos 127:1',
      reflection: 'Trabalhar, planejar e economizar são necessários, mas o salmista lembra que o esforço sem Deus é vazio. Edificar a casa é construir hábitos: oração, conversa, perdão, serviço. Hoje, escolha um tijolo pequeno que vocês podem assentar juntos.',
      question: 'Qual hábito, se fosse constante, mais fortaleceria a nossa casa?',
      prayer: 'Pai, edifica a nossa casa. Que nossos planos e esforços estejam debaixo da tua direção. Amém.' },
    { id: 'd03', title: 'O amor na prática', ref: '1 Coríntios 13:4-7',
      reflection: 'Este texto descreve o amor em verbos e atitudes, não em sentimentos. Ser sofredor e benigno, não se irritar, não suspeitar mal: é treino diário. Escolha uma destas atitudes e pratique-a hoje de propósito, principalmente num momento em que seria mais fácil reagir mal.',
      question: 'Qual destas características eu preciso exercitar mais com você?',
      prayer: 'Senhor, ensina-nos a amar como tu amas. Onde faltar paciência, dá-nos paciência; onde faltar bondade, dá-nos bondade. Amém.' },
    { id: 'd04', title: 'O peso das palavras', ref: 'Provérbios 18:21',
      reflection: 'Uma frase dita no calor da hora pode ferir por anos, e uma palavra de ânimo pode sustentar um dia difícil. Observe hoje o que sai da sua boca em casa. Troque ao menos uma crítica por uma observação construtiva, ou por um elogio sincero.',
      question: 'Que palavra minha te fez bem recentemente, e qual te feriu?',
      prayer: 'Senhor, guarda a nossa língua. Que as nossas palavras tragam vida, cura e paz ao nosso lar. Amém.' },
    { id: 'd05', title: 'Entregar o caminho', ref: 'Salmos 37:5',
      reflection: 'Entregar não é ficar parado: é fazer a sua parte e soltar o controle do resultado. Pensem em uma decisão que está pesando, seja financeira, profissional ou familiar. Façam o que está ao alcance e coloquem o restante, em oração, nas mãos de Deus.',
      question: 'O que estamos tentando controlar e precisamos entregar a Deus?',
      prayer: 'Pai, entregamos a ti o nosso caminho. Dá-nos sabedoria para agir e paz para esperar. Amém.' },
    { id: 'd06', title: 'Paz no lugar da ansiedade', ref: 'Filipenses 4:6-7',
      reflection: 'O texto não proíbe sentir ansiedade; ele indica um caminho: transformar a preocupação em oração, com gratidão. Hoje, sentem-se cinco minutos e digam a Deus, em voz alta, cada preocupação que cada um carrega. A paz prometida guarda o coração e os pensamentos.',
      question: 'Que preocupação posso entregar em oração agora, na sua frente?',
      prayer: 'Senhor, tu conheces as nossas preocupações. Recebe-as e guarda os nossos corações com a tua paz. Amém.' },
    { id: 'd07', title: 'Perdão à maneira de Cristo', ref: 'Efésios 4:32',
      reflection: 'Perdoar não é fingir que não doeu, nem esquecer. É decidir não cobrar do outro o que Cristo já pagou por nós. Em um casamento, pequenas mágoas acumuladas pesam mais que grandes brigas. Se houver algo guardado, converse hoje com calma e sem acusação.',
      question: 'Existe alguma mágoa pequena que ainda não conversamos?',
      prayer: 'Pai, perdoa-nos como em Cristo nos perdoaste. Ajuda-nos a perdoar com sinceridade e a pedir perdão com humildade. Amém.' },
    { id: 'd08', title: 'Antes de o sol se pôr', ref: 'Efésios 4:26',
      reflection: 'A ira em si não é a questão; o perigo está em carregá-la até virar rancor. O conselho é prático: não deixe a noite passar sem ao menos abrir o diálogo. Se não der para resolver tudo hoje, combinem um horário para retomar e durmam em paz.',
      question: 'Como podemos combinar um jeito de não dormir brigados?',
      prayer: 'Senhor, acalma o nosso coração quando estivermos irritados. Ajuda-nos a buscar a paz antes de dormir. Amém.' },
    { id: 'd09', title: 'Lançar a ansiedade', ref: '1 Pedro 5:7',
      reflection: 'Lançar é um ato: a gente pega o peso e o coloca em outras mãos. Deus tem cuidado de você, e isso inclui as contas, a saúde, os filhos, o trabalho. Hoje, faça uma lista curta das suas ansiedades e orem juntos por cada uma, riscando-a ao final.',
      question: 'Qual peso eu tenho carregado sozinho(a) e gostaria de dividir com você?',
      prayer: 'Pai, lançamos sobre ti as nossas ansiedades. Cuida de nós e ensina-nos a confiar. Amém.' },
    { id: 'd10', title: 'Onde dois se reúnem', ref: 'Mateus 18:20',
      reflection: 'Jesus prometeu estar presente onde até duas pessoas se reúnem em seu nome. A sua casa pode ser um lugar de culto. Não é preciso uma oração longa: basta parar, de mãos dadas, e entregar o dia a Deus. Comece com dois minutos.',
      question: 'Que horário do dia seria bom para orarmos juntos todos os dias?',
      prayer: 'Senhor Jesus, obrigado por estares conosco. Que a nossa casa seja um lugar onde a tua presença é bem-vinda. Amém.' },
    { id: 'd11', title: 'Coragem para recomeçar', ref: 'Josué 1:9',
      reflection: 'Deus não prometeu ausência de desafios, e sim a sua presença. Coragem, na Bíblia, é agir confiando que Deus vai junto. Que recomeço está adiado no casal: uma conversa, uma decisão, uma reconciliação? Deem hoje o primeiro passo, ainda que pequeno.',
      question: 'O que estamos adiando por medo, e qual seria o primeiro passo?',
      prayer: 'Senhor, tu és conosco por onde andarmos. Dá-nos coragem para dar os passos que precisamos dar. Amém.' },
    { id: 'd12', title: 'Alegria e oração', ref: '1 Tessalonicenses 5:16-17',
      reflection: 'Orar sem cessar não é rezar o dia inteiro, e sim viver em conversa constante com Deus. Pequenas orações no meio da rotina, como no trânsito, na fila ou antes de uma reunião, formam um coração alegre. Combinem uma "oração de bolso" que um fará pelo outro ao longo do dia.',
      question: 'Em que momentos do dia posso lembrar de orar por você?',
      prayer: 'Pai, ensina-nos a viver com alegria e em constante comunhão contigo. Amém.' },
    { id: 'd13', title: 'Pedir sabedoria', ref: 'Tiago 1:5',
      reflection: 'Decisões de casal exigem sabedoria, e Deus convida a pedi-la sem constrangimento. Antes de decidir algo importante, parem e peçam em oração; depois conversem, ouçam conselhos e avaliem os fatos. A sabedoria costuma vir em forma de calma e clareza.',
      question: 'Qual decisão próxima precisa de sabedoria, e a quem podemos pedir conselho?',
      prayer: 'Senhor, nos falta sabedoria. Dá-nos discernimento para as decisões que temos pela frente. Amém.' },
    { id: 'd14', title: 'O amor que cobre', ref: '1 Pedro 4:8',
      reflection: 'Cobrir uma ofensa não é negar o problema; é escolher não expor nem alimentar o erro do outro. É guardar a dignidade do cônjuge diante de terceiros e tratar a falha com a discrição que gostaríamos de receber. Hoje, fale bem do seu cônjuge, principalmente quando ele não estiver por perto.',
      question: 'Em que situações eu poderia proteger melhor a sua imagem?',
      prayer: 'Senhor, enche-nos de um amor que cobre e restaura, não que expõe. Amém.' },
    { id: 'd15', title: 'Ferro afia ferro', ref: 'Provérbios 27:17',
      reflection: 'Convivência faz atrito, e o atrito pode afiar ou desgastar. A diferença está em como lidamos com ele: com humildade, o que incomoda no outro pode me tornar uma pessoa melhor. Pense em um ponto de atrito frequente e pergunte: o que Deus pode estar me ensinando aqui?',
      question: 'Em que você acha que eu te ajudo a crescer, e em que preciso mudar?',
      prayer: 'Pai, usa as nossas diferenças para nos aperfeiçoar. Dá-nos humildade para aprender um com o outro. Amém.' },
    { id: 'd16', title: 'Guardar o coração', ref: 'Provérbios 4:23',
      reflection: 'O que alimentamos com os olhos e a mente acaba chegando ao comportamento. Guardar o coração é cuidar do que entra: conversas, conteúdos, amizades. Avaliem juntos, sem acusações, se há algo que esteja esfriando o casal e que valha a pena limitar.',
      question: 'Que influência, hoje, está tirando a nossa atenção um do outro?',
      prayer: 'Senhor, guarda os nossos corações. Dá-nos sabedoria para proteger o que é precioso. Amém.' },
    { id: 'd17', title: 'Misericórdias novas', ref: 'Lamentações 3:22-23',
      reflection: 'Cada manhã é um novo começo. A fidelidade de Deus não se esgota com os nossos erros de ontem. Isso vale também para o casamento: ontem pode ter sido difícil, mas hoje há graça disponível. Comecem o dia agradecendo e deixando o ontem para trás.',
      question: 'O que de ontem precisamos deixar para trás para começar hoje de novo?',
      prayer: 'Pai, obrigado pela tua fidelidade que se renova a cada manhã. Ajuda-nos a recomeçar com esperança. Amém.' },
    { id: 'd18', title: 'Amar como Cristo amou', ref: 'João 13:34-35',
      reflection: 'O padrão de Jesus não é o nosso humor, e sim a sua entrega. Amar como ele amou é servir, perdoar e estar presente. Procure hoje um gesto concreto que comunique esse amor ao seu cônjuge, algo que exija abrir mão de algo seu.',
      question: 'Que gesto de amor, para você, seria mais significativo esta semana?',
      prayer: 'Senhor Jesus, ensina-nos a amar como tu nos amaste, com atitudes e verdade. Amém.' },
    { id: 'd19', title: 'Pacificadores', ref: 'Mateus 5:9',
      reflection: 'Ser pacificador não é fugir de conflitos, e sim trabalhar para resolvê-los com justiça e mansidão. Em casa, isso significa ser o primeiro a dar um passo de reconciliação, em vez de esperar o outro. A paz exige iniciativa.',
      question: 'Quando foi a última vez que um de nós deu o primeiro passo para a paz?',
      prayer: 'Pai, faz de nós instrumentos da tua paz, em primeiro lugar dentro da nossa casa. Amém.' },
    { id: 'd20', title: 'Fruto no lar', ref: 'Gálatas 5:22-23',
      reflection: 'O fruto do Espírito cresce com o tempo, e a casa é o melhor canteiro para ele: amor, paz, paciência, bondade, mansidão. Escolha um fruto para cultivar nesta semana e peça ao seu cônjuge que lhe diga, sem constrangimento, quando perceber esse fruto aparecendo.',
      question: 'Que fruto você vê crescer em mim, e qual precisa de mais cuidado?',
      prayer: 'Espírito Santo, produz em nós o teu fruto. Que o nosso lar seja um lugar onde ele seja visível. Amém.' },
    { id: 'd21', title: 'Humildade e paciência', ref: 'Efésios 4:2',
      reflection: 'Suportar-se em amor é reconhecer que o outro também me suporta. Todo mundo tem manias, limites e dias ruins. Antes de se irritar com algo que se repete, lembre-se de que há coisas suas que o seu cônjuge também releva. Gratidão suaviza a paciência.',
      question: 'O que você tem suportado em mim com paciência, e eu ainda não agradeci?',
      prayer: 'Senhor, dá-nos humildade para reconhecer nossas falhas e paciência com as do outro. Amém.' },
    { id: 'd22', title: 'Forças renovadas', ref: 'Isaías 40:31',
      reflection: 'Esperar no Senhor não é passividade: é voltar-se a ele para recomeçar. Quando o casal está cansado, a tentação é cobrar mais do outro. O caminho é buscar juntos a renovação, com descanso, oração e um tempo de qualidade. Que pausa pequena pode revigorar vocês esta semana?',
      question: 'Do que estamos precisando para recuperar as forças como casal?',
      prayer: 'Pai, renova as nossas forças. Que esperemos em ti e voltemos a caminhar com ânimo. Amém.' },
    { id: 'd23', title: 'Aquietar-se', ref: 'Salmos 46:10',
      reflection: 'Em meio à correria, aquietar-se é um ato de fé. Reservem dez minutos sem celular e sem conversa, só em silêncio diante de Deus, lado a lado. Ao final, cada um pode dizer em uma frase o que sentiu ou o que ouviu no coração.',
      question: 'Como podemos criar momentos de silêncio na nossa rotina?',
      prayer: 'Senhor, ajuda-nos a parar e a reconhecer que tu és Deus. Amém.' },
    { id: 'd24', title: 'Confessar e orar um pelo outro', ref: 'Tiago 5:16',
      reflection: 'Confissão mútua é um sinal de maturidade. Dizer "eu errei" e receber oração do cônjuge traz cura. Hoje, cada um conte ao outro uma fraqueza ou luta, e o outro ore ali mesmo, em voz alta, sem comentários nem sermões.',
      question: 'Em que área você gostaria que eu orasse por você de forma específica?',
      prayer: 'Pai, cura-nos e fortalece-nos. Que haja entre nós transparência e oração sincera. Amém.' },
    { id: 'd25', title: 'Primeiro, o Reino', ref: 'Mateus 6:33',
      reflection: 'Prioridades mostram-se na agenda e no orçamento. Buscar primeiro o Reino não anula o trabalho, as contas ou o lazer, mas ordena tudo. Olhem a semana que passou: que lugar Deus e o casal ocuparam no tempo de vocês?',
      question: 'O que precisamos reordenar para que o que é mais importante venha primeiro?',
      prayer: 'Senhor, ordena as nossas prioridades. Que a tua vontade seja o centro das nossas decisões. Amém.' },
    { id: 'd26', title: 'Um dia de cada vez', ref: 'Mateus 6:34',
      reflection: 'A ansiedade com o futuro rouba a presença no hoje. Planejar é sábio, mas viver antecipando todos os problemas desgasta o casal. Hoje, façam o que cabe a este dia e deixem o amanhã para amanhã. Escolham uma preocupação do futuro para entregar a Deus.',
      question: 'Que preocupação com o futuro tem nos roubado a paz de hoje?',
      prayer: 'Pai, ensina-nos a viver o hoje com fé, confiando o amanhã às tuas mãos. Amém.' },
    { id: 'd27', title: 'Graça na fraqueza', ref: '2 Coríntios 12:9',
      reflection: 'Reconhecer limites não é fracasso: é espaço para a graça. Em casal, admitir "não consigo sozinho" abre a porta para a ajuda de Deus e do cônjuge. Hoje, diga ao seu cônjuge uma área em que você se sente fraco e peça apoio concreto.',
      question: 'Em que área eu preciso do seu apoio, e como você pode me ajudar?',
      prayer: 'Senhor, a tua graça nos basta. Revela o teu poder na nossa fraqueza. Amém.' },
    { id: 'd28', title: 'Lealdade', ref: 'Rute 1:16',
      reflection: 'A lealdade de Rute mostra um compromisso que permanece quando seria mais cômodo ir embora. No casamento, lealdade é ficar, mesmo nas fases áridas, e escolher o outro de novo. Que atitude hoje reafirma ao seu cônjuge: "eu estou com você"?',
      question: 'Que gesto me faz sentir que você está comigo, aconteça o que acontecer?',
      prayer: 'Pai, firma em nós a lealdade e o compromisso. Que permaneçamos juntos e fiéis a ti. Amém.' },
    { id: 'd29', title: 'Fé que se move', ref: 'Hebreus 11:1',
      reflection: 'Fé é firmeza naquilo que ainda não se vê. Casais que crescem juntos têm sonhos e os entregam a Deus enquanto trabalham por eles. Escrevam um sonho que parece distante, orem por ele e definam uma pequena ação concreta a fazer este mês.',
      question: 'Que sonho nosso precisa de um passo de fé neste mês?',
      prayer: 'Senhor, aumenta a nossa fé. Que confiemos em ti também quando ainda não vemos o resultado. Amém.' },
    { id: 'd30', title: 'Bênção sobre o lar', ref: 'Números 6:24-26',
      reflection: 'Esta é uma das bênçãos mais antigas da Bíblia. Em casa, abençoar é declarar o bem do outro diante de Deus. Antes de dormir, ponham a mão no ombro do cônjuge e leiam esta bênção em voz alta, trocando "te" pelo nome de quem recebe.',
      question: 'Que bênção específica você gostaria que eu pedisse a Deus por você?',
      prayer: 'Senhor, abençoa e guarda esta casa. Faz resplandecer o teu rosto sobre nós e dá-nos a tua paz. Amém.' }
  ];

  // ---------- Plano de leitura de 90 dias ----------
  const seq = (book, a, b) => Array.from({ length: b - a + 1 }, (_, i) => [book, a + i]);
  const list = (book, nums) => nums.map((n) => [book, n]);
  const READING_BLOCKS = [
    { title: 'Conhecer Jesus', question: 'Que traço de Jesus neste capítulo vocês querem imitar em casa?', items: seq('João', 1, 21) },
    { title: 'Confiar em Deus', question: 'O que este salmo ensina sobre como orar quando estamos bem ou aflitos?', items: list('Salmos', [1, 23, 27, 34, 46, 91, 103, 121, 127, 128, 133, 139]) },
    { title: 'Um só corpo em Cristo', question: 'O que este capítulo muda na forma como tratamos um ao outro?', items: seq('Efésios', 1, 6) },
    { title: 'Alegria e paz', question: 'Que ordem deste capítulo podemos praticar esta semana?', items: seq('Filipenses', 1, 4) },
    { title: 'Revestidos de Cristo', question: 'Que atitude deste texto precisamos vestir mais no nosso lar?', items: seq('Colossenses', 1, 4) },
    { title: 'Sabedoria para o dia a dia', question: 'Que provérbio descreve algo que vivemos agora?', items: list('Provérbios', [3, 4, 10, 12, 14, 15, 16, 17, 18, 22, 27, 31]) },
    { title: 'Uma fé que age', question: 'Onde a nossa fé precisa virar ação?', items: seq('Tiago', 1, 5) },
    { title: 'Esperança nas provações', question: 'O que este capítulo nos diz sobre enfrentar dificuldades juntos?', items: seq('1 Pedro', 1, 5) },
    { title: 'O Sermão do Monte', question: 'Que ensino de Jesus é mais desafiador para nós hoje?', items: seq('Mateus', 5, 7) },
    { title: 'Vida no Espírito', question: 'O que muda em nós quando vivemos pelo Espírito?', items: list('Romanos', [8, 12]) },
    { title: 'O amor', question: 'Em que ponto estamos amando melhor, e em qual precisamos crescer?', items: list('1 Coríntios', [13]) },
    { title: 'Liberdade e fruto', question: 'Que fruto do Espírito queremos ver mais em nós?', items: seq('Gálatas', 5, 6) },
    { title: 'Tempo e companheirismo', question: 'O que este texto nos ensina sobre estar juntos em cada fase?', items: seq('Eclesiastes', 3, 4) },
    { title: 'Lealdade e redenção', question: 'Que gesto de lealdade ou cuidado vemos aqui e queremos imitar?', items: seq('Rute', 1, 4) },
    { title: 'Andar na luz e no amor', question: 'Como amar na prática, conforme este capítulo?', items: seq('1 João', 1, 5) },
    { title: 'No princípio', question: 'O que a criação do homem e da mulher diz sobre o nosso casamento?', items: seq('Gênesis', 1, 2) }
  ];
  const READING_DAYS = [];
  READING_BLOCKS.forEach((b, bi) => b.items.forEach(([book, ch]) => READING_DAYS.push({ day: READING_DAYS.length + 1, ref: book + ' ' + ch, block: bi })));

  // ---------- Perguntas sobre a Palavra ----------
  const QUESTIONS = [
    { id: 'q01', ref: '1 Coríntios 13:4-7', title: 'O amor na prática', qs: [
      'Leiam o texto em voz alta, alternando as frases. Quais atitudes do amor aparecem?',
      'Por que Paulo descreve o amor com ações e não apenas com sentimentos?',
      'Qual dessas atitudes é mais natural para cada um de nós?',
      'Qual delas precisamos exercitar mais um com o outro, e como?',
      'Orem pedindo a Deus que ajude vocês a viver essa atitude esta semana.'] },
    { id: 'q02', ref: 'Rute 1:16', title: 'Lealdade que permanece', qs: [
      'O que Rute promete a Noemi? Quais compromissos aparecem na frase?',
      'Por que essa decisão foi tão custosa para Rute?',
      'Em que situações o nosso compromisso um com o outro é testado?',
      'Que gesto de lealdade podemos praticar esta semana?',
      'Orem agradecendo a fidelidade um do outro.'] },
    { id: 'q03', ref: 'Salmos 127:1', title: 'Quem edifica a casa', qs: [
      'O que o salmista afirma sobre o esforço humano sem a ajuda de Deus?',
      'O que significa "edificar a casa" no dia a dia de um casal?',
      'Em que áreas temos edificado sozinhos?',
      'Como podemos convidar Deus para essas áreas?',
      'Orem entregando a Deus essas áreas.'] },
    { id: 'q04', ref: 'Filipenses 4:6-7', title: 'Paz no lugar da ansiedade', qs: [
      'Que instruções Paulo dá antes de prometer a paz?',
      'O que significa orar "com ação de graças" em meio às preocupações?',
      'Que preocupações cada um de nós carrega hoje?',
      'Como podemos nos ajudar a orar em vez de nos preocuparmos sozinhos?',
      'Orem juntos, apresentando cada pedido a Deus.'] },
    { id: 'q05', ref: 'Colossenses 3:13-15', title: 'Perdão, amor e paz', qs: [
      'Que atitudes o texto manda "vestir"? Qual é o modelo de perdão?',
      'Por que o amor é chamado de "vínculo da perfeição"?',
      'Existe algo que ainda precisamos perdoar ou pedir perdão?',
      'Como podemos deixar a paz de Cristo governar as nossas decisões em casa?',
      'Orem pedindo um coração perdoador e agradecido.'] },
    { id: 'q06', ref: 'Efésios 5:21', title: 'Sujeitando-se uns aos outros', qs: [
      'Quem deve se sujeitar a quem, segundo este versículo?',
      'O que significa fazer isso "no temor de Deus"?',
      'Em quais situações é difícil cedermos um ao outro?',
      'Como podemos praticar a serviço mútuo sem ressentimento?',
      'Orem pedindo humildade e disposição para servir.'] },
    { id: 'q07', ref: 'Mateus 6:9-13', title: 'Aprender a orar', qs: [
      'Que pedidos Jesus ensina em cada parte da oração?',
      'Por que a oração começa pelo nome e pelo Reino de Deus antes de nossas necessidades?',
      'Que pedido desta oração mais fala ao que vivemos agora?',
      'Como podemos incluir esses elementos nas nossas orações como casal?',
      'Orem juntos, em voz alta, usando as palavras de Jesus.'] },
    { id: 'q08', ref: 'Provérbios 3:5-6', title: 'Confiar de todo o coração', qs: [
      'O que o texto pede que façamos e que não façamos?',
      'O que significa não se estribar no próprio entendimento?',
      'Em que decisão estamos confiando mais em nós do que em Deus?',
      'Que passo concreto de confiança podemos dar esta semana?',
      'Orem entregando esta decisão a Deus.'] },
    { id: 'q09', ref: 'Salmos 139:23-24', title: 'Sonda-me, ó Deus', qs: [
      'Que pedido o salmista faz a Deus sobre o seu coração?',
      'Por que é difícil pedir para ser examinado?',
      'Existe algo em nós que precisamos trazer à luz diante de Deus e um do outro?',
      'Como podemos criar um ambiente seguro para sermos sinceros?',
      'Orem cada um com as palavras do salmo, em silêncio, e depois em voz alta.'] },
    { id: 'q10', ref: 'Mateus 22:37-39', title: 'Os dois grandes mandamentos', qs: [
      'Quais são os dois mandamentos e em que ordem aparecem?',
      'Por que amar a Deus vem antes de amar o próximo?',
      'Como o nosso amor a Deus influencia o jeito de amar um ao outro?',
      'Que prática diária ajudaria a cumprir esses mandamentos em casa?',
      'Orem pedindo que Deus ordene o amor de vocês.'] }
  ];

  // ---------- Culto doméstico ----------
  const WORSHIP = [
    { id: 'w01', title: 'Culto rápido', minutes: 15, desc: 'Para o dia a dia: simples, direto, sem pressa.', steps: [
      { title: 'Chamada à adoração', min: 2, text: 'Um lê em voz alta e o outro responde com uma frase de gratidão.', ref: 'Salmos 118:24' },
      { title: 'Louvor', min: 3, text: 'Cantem ou ouçam juntos uma música que vocês gostem.' },
      { title: 'Palavra', min: 4, text: 'Leiam o devocional do dia ou o capítulo do plano de leitura, alternando os versículos.' },
      { title: 'Conversa', min: 3, text: 'O que este texto muda na nossa semana? Cada um responde sem interromper.' },
      { title: 'Oração', min: 2, text: 'Gratidão, pedidos e oração um pelo outro, em voz alta.' },
      { title: 'Bênção', min: 1, text: 'Um abençoa o outro com as palavras abaixo.', ref: 'Números 6:24-26' }] },
    { id: 'w02', title: 'Culto de domingo', minutes: 30, desc: 'Mais completo, com confissão e oração por outros.', steps: [
      { title: 'Chamada à adoração', min: 2, text: 'Leiam o texto abaixo e declarem juntos quem Deus é para vocês.', ref: 'Salmos 136:1' },
      { title: 'Louvor', min: 5, text: 'Duas ou três músicas, cantadas ou ouvidas.' },
      { title: 'Confissão e perdão', min: 4, text: 'Em silêncio, cada um apresenta a Deus o que precisa ser confessado. Depois, se for o caso, peçam perdão um ao outro.', ref: '1 João 1:9' },
      { title: 'Palavra', min: 8, text: 'Leiam o texto da semana ou o próximo capítulo do plano de leitura.' },
      { title: 'Conversa guiada', min: 5, text: 'O que o texto diz? O que significa? Como vamos aplicar nesta semana? Usem as perguntas da seção "Perguntas sobre a Palavra".' },
      { title: 'Oração intercessora', min: 5, text: 'Orem pela família, pela igreja, pelos amigos e pelas autoridades.' },
      { title: 'Bênção', min: 1, text: 'Terminem abençoando um ao outro.', ref: 'Números 6:24-26' }] },
    { id: 'w03', title: 'Culto de gratidão', minutes: 20, desc: 'Para celebrar vitórias e agradecer.', steps: [
      { title: 'Chamada à adoração', min: 2, text: 'Leiam em voz alta e lembrem das bênçãos recentes.', ref: 'Salmos 103:2' },
      { title: 'Lista de graças', min: 5, text: 'Cada um cita cinco motivos de gratidão, e o outro repete e acrescenta um.' },
      { title: 'Louvor', min: 4, text: 'Uma ou duas músicas de gratidão.' },
      { title: 'Palavra', min: 3, text: 'Leiam e conversem rapidamente sobre o texto.', ref: '1 Tessalonicenses 5:18' },
      { title: 'Oração de ação de graças', min: 5, text: 'Agradeçam em voz alta, um de cada vez, por tudo o que citaram.' },
      { title: 'Bênção', min: 1, text: 'Abençoem um ao outro.', ref: 'Números 6:24-26' }] }
  ];

  // ---------- Jejum e oração ----------
  const FAST_WARNING = 'Antes de qualquer jejum alimentar, leia com atenção: não faça jejum de comida se estiver grávida ou amamentando, se tiver diabetes, pressão alta, doença renal ou outra condição crônica, se usar medicação contínua, se tiver histórico de transtorno alimentar, ou se for criança, adolescente ou idoso frágil. Nesses casos, use o jejum alternativo (abster-se de redes sociais, telas, compras ou outro hábito) e consulte um médico. Interrompa o jejum se passar mal. Jejum não é barganha com Deus, nem punição, nem competição entre o casal, e ninguém deve ser pressionado a fazê-lo.';
  const FASTS = [
    { id: 'f01', title: 'Jejum de uma refeição', desc: 'O formato mais simples: trocar uma refeição por tempo de oração.', days: [
      { focus: 'Dependência de Deus', ref: 'Mateus 6:17-18', action: 'No horário da refeição escolhida, oram a dois e agradecem por tudo o que têm.' }] },
    { id: 'f02', title: 'Jejum de um dia', desc: 'Um dia de busca focada, com pausas para oração e leitura.', days: [
      { focus: 'Buscar direção', ref: 'Salmos 32:8', action: 'Ao acordar, ao meio-dia e à noite, orem juntos por uma decisão específica e leiam o versículo do dia.' }] },
    { id: 'f03', title: 'Três dias de busca', desc: 'Uma jornada de três dias, cada um com um foco.', days: [
      { focus: 'Reconhecer', ref: 'Salmos 51:10', action: 'Dediquem os momentos de oração a reconhecer, sem acusações, o que precisa ser corrigido em vocês.' },
      { focus: 'Interceder', ref: 'Isaías 58:6', action: 'Orem por pessoas e situações além do casal: família, igreja, quem sofre. Se possível, façam um gesto de ajuda.' },
      { focus: 'Entregar', ref: 'Salmos 62:8', action: 'Entreguem a Deus o propósito do jejum e escrevam o que sentiram ao longo dos três dias.' }] }
  ];

  // ---------- Tela "Quando buscar ajuda" ----------
  const HELP = {
    intro: 'Este aplicativo ajuda no dia a dia do casal, mas há situações que exigem ajuda profissional ou de pessoas de confiança. Pedir ajuda é sinal de sabedoria, não de fracasso.',
    sections: [
      { title: 'Risco imediato à vida', text: 'Se alguém corre perigo agora, ligue imediatamente.', contacts: [['Polícia Militar', '190'], ['SAMU', '192']] },
      { title: 'Violência (física, psicológica, sexual ou patrimonial)', text: 'A sua segurança vem primeiro. Perdoar não significa permanecer em perigo, e nenhum texto bíblico pede que alguém aceite agressão. Procure um lugar seguro e ajuda especializada. As ligações são gratuitas e funcionam 24 horas.', contacts: [['Ligue 180 (Central de Atendimento à Mulher)', '180'], ['Disque 100 (direitos humanos: crianças, idosos, pessoas com deficiência e outros)', '100'], ['Polícia Militar', '190']] },
      { title: 'Crise emocional ou pensamentos de se machucar', text: 'Converse com alguém agora. O CVV atende de graça, por telefone, chat ou e-mail, 24 horas por dia, em sigilo.', contacts: [['CVV', '188'], ['SAMU (emergência)', '192']] },
      { title: 'Álcool, drogas, jogo ou outros vícios', text: 'A dependência é uma condição de saúde. Procure a Unidade Básica de Saúde (UBS) mais próxima ou um CAPS AD (Centro de Atenção Psicossocial Álcool e Drogas), que atende pelo SUS. Peça apoio também a um profissional de psicologia.', contacts: [] },
      { title: 'Infidelidade, perda de confiança e conflitos que se repetem', text: 'Procure um psicólogo ou terapeuta de casal e de família. Uma liderança de confiança da igreja pode acompanhar espiritualmente, mas não substitui o acompanhamento profissional, e jamais deve ser usada para pressionar alguém a permanecer em uma situação de risco.', contacts: [] }
    ],
    outro: 'Este aplicativo não substitui atendimento médico, psicológico, jurídico ou pastoral. Em caso de dúvida sobre a sua segurança, procure ajuda.'
  };

  CA.spiritContent = { DEVOTIONALS, READING_BLOCKS, READING_DAYS, QUESTIONS, WORSHIP, FASTS, FAST_WARNING, HELP };
})(globalThis);
