/* Etapa 7: planos de 7, 21 e 40 dias (temáticos: leitura do dia, versículo, texto curto e uma pergunta para o casal).
 * Parte pura: conteúdo e cálculo de progresso. Sem DOM e sem banco. */
(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});

  // [título, leitura (capítulo para ler), versículo-chave, texto curto, pergunta para o casal]
  const P07 = [
    ['Começar com gratidão', 'Salmos 100', 'Salmos 100:4', 'Antes de pedir qualquer coisa, agradeçam. Hoje cada um cita em voz alta cinco coisas pelas quais é grato ao outro e a Deus. A gratidão abre a semana e prepara o coração para os próximos dias.', 'Que motivo de gratidão por você eu ainda não tinha dito?'],
    ['Ouvir primeiro', 'Tiago 1', 'Tiago 1:19', 'Hoje, treinem a escuta: um fala por cinco minutos e o outro só ouve, depois resume o que entendeu. Invertam os papéis. Ouvir antes de responder desarma muitos conflitos.', 'O que eu entendi hoje sobre você que não sabia?'],
    ['Palavras que edificam', 'Provérbios 16', 'Provérbios 16:24', 'Escolha hoje três frases gentis para dizer ao seu cônjuge e uma frase dura que decide não dizer. Palavras doces são sustento; as duras, desgaste.', 'Que palavra sua me fez bem esta semana?'],
    ['Perdoar', 'Colossenses 3', 'Colossenses 3:13', 'Pense em uma pequena mágoa que ainda pesa. Converse com calma, sem acusar, e peça ou conceda perdão. Perdoar é decidir não cobrar mais.', 'O que preciso perdoar ou pedir perdão hoje?'],
    ['Servir', 'João 13', 'João 13:34', 'Hoje, cada um faz um serviço que normalmente é do outro, sem avisar e sem cobrar reconhecimento. O amor de Cristo se mostra em atitudes.', 'Que serviço seu mais me alegrou?'],
    ['Orar juntos', 'Mateus 6', 'Lucas 18:1', 'Reservem dez minutos para orar juntos, em voz alta: gratidão, pedidos e oração um pelo outro. Orar sempre começa por orar hoje.', 'Pelo que posso orar por você agora?'],
    ['Abençoar', 'Números 6', 'Números 6:24', 'Encerrem a semana com uma bênção. Com a mão no ombro do outro, leiam o texto e acrescentem um desejo pessoal. Que cada um se sinta abençoado.', 'Que bênção você gostaria de receber de mim?']
  ];

  const P21 = [
    ['Aproximar-se com confiança', 'Hebreus 4', 'Hebreus 4:16', 'A oração começa com a confiança de que podemos chegar a Deus. Hoje, orem juntos sem fórmulas, apenas dizendo a Deus como cada um está.', 'Como me sinto ao orar com você?'],
    ['Perto dos que o invocam', 'Salmos 145', 'Salmos 145:18', 'Deus está perto dos que o invocam em verdade. Façam hoje uma oração sincera, sem medo de parecer fraco ou confuso.', 'Que verdade eu preciso dizer a Deus hoje?'],
    ['Dar graças', 'Salmos 107', 'Salmos 107:1', 'Hoje a oração é só de gratidão. Cada um agradece por cinco coisas, sem pedir nada. Observem como o clima da oração muda.', 'Que gratidão me surpreendeu ao dizer em voz alta?'],
    ['Confiar', 'Provérbios 3', 'Provérbios 3:5', 'Entreguem a Deus uma decisão que está pendente. Orem pedindo sabedoria e disposição para aceitar a resposta, mesmo que seja diferente do esperado.', 'Que decisão precisamos entregar a Deus?'],
    ['Aquietar-se', 'Salmos 46', 'Salmos 46:10', 'Hoje, orem em silêncio por cinco minutos, lado a lado. Depois, cada um diz uma frase sobre o que percebeu. O silêncio também é oração.', 'O que o silêncio me mostrou?'],
    ['Orar com a Palavra', 'Salmos 119', 'Salmos 119:105', 'Escolham um versículo e orem a partir dele, transformando-o em pedido e agradecimento. A Palavra dá vocabulário à oração.', 'Que versículo posso transformar em oração por nós?'],
    ['Louvar', 'Salmos 150', 'Salmos 150:6', 'Fechem a primeira semana com louvor: cantem ou ouçam uma música e digam a Deus quem ele é para vocês.', 'Qual atributo de Deus mais me alegra hoje?'],
    ['Orar pelo cônjuge', 'Tiago 5', 'Tiago 5:16', 'Cada um conta um pedido pessoal e o outro ora por ele, em voz alta. Ser alvo da oração de quem se ama é um presente.', 'Por que você gostaria que eu orasse hoje?'],
    ['Perdão', 'Efésios 4', 'Efésios 4:32', 'Orem pedindo graça para perdoar e ser perdoados. Se houver algo a conversar, façam-no depois, com calma.', 'Que perdão eu preciso pedir ou dar?'],
    ['Paz', 'João 14', 'João 14:27', 'A paz de Cristo não é a ausência de problemas. Orem pedindo essa paz para a casa, nomeando as áreas mais tensas.', 'Onde a nossa casa mais precisa de paz?'],
    ['Ansiedade', 'Filipenses 4', 'Filipenses 4:6', 'Troquem as preocupações do dia por pedidos específicos a Deus, com gratidão. Escrevam as preocupações e risquem uma a uma depois de orar.', 'Que preocupação posso entregar agora?'],
    ['Saúde e cura', 'Salmos 147', 'Salmos 147:3', 'Orem pela saúde física e emocional de vocês e de pessoas queridas. Peçam sabedoria para cuidar e para buscar ajuda profissional quando necessário.', 'Que cuidado com a saúde precisa de atenção?'],
    ['Trabalho', 'Colossenses 3', 'Colossenses 3:23', 'Orem pelo trabalho de cada um: pessoas, decisões, cansaço e descanso. Que o trabalho seja feito como para o Senhor.', 'Como posso orar pelo seu trabalho?'],
    ['Provisão', 'Filipenses 4', 'Filipenses 4:19', 'Orem pelas finanças com gratidão pelo que já têm e pedidos por sabedoria e provisão. Entreguem também as dívidas e os medos.', 'Que necessidade nossa precisa ser entregue a Deus?'],
    ['Nossa família', 'Josué 24', 'Josué 24:15', 'Orem por pais, irmãos e demais familiares, nomeando cada um. Peçam a Deus que a casa de vocês sirva ao Senhor.', 'Que familiar mais precisa da nossa oração?'],
    ['As próximas gerações', 'Salmos 78', 'Salmos 78:4', 'Orem por filhos, sobrinhos e afilhados, ou pelos que ainda virão. Peçam que conheçam e amem a Deus.', 'O que queremos que as próximas gerações conheçam de Deus?'],
    ['Nossa igreja', 'Hebreus 10', 'Hebreus 10:25', 'Orem pela comunidade de fé: líderes, irmãos em dificuldade e o ministério em que podem servir.', 'Como podemos servir melhor na nossa comunidade?'],
    ['Quem sofre', 'Gálatas 6', 'Gálatas 6:2', 'Pensem em quem passa por doença, luto ou aperto financeiro e orem por essas pessoas. Se possível, façam um gesto de ajuda.', 'Que gesto de ajuda podemos oferecer esta semana?'],
    ['Nossa cidade', 'Mateus 5', 'Mateus 5:16', 'Orem por vizinhos, colegas e pelo lugar onde vivem. Peçam oportunidades de ser luz de forma simples.', 'Que gesto simples pode mostrar o amor de Deus aos que nos cercam?'],
    ['Sonhos', 'Provérbios 16', 'Provérbios 16:3', 'Entreguem a Deus os sonhos e os planos do casal. Peçam que o que for dele seja firmado e que o resto seja ajustado.', 'Que sonho precisa ser entregue?'],
    ['Entregar tudo', 'Salmos 37', 'Salmos 37:5', 'Concluam a jornada entregando o caminho ao Senhor. Façam uma oração final, agradecendo pelos vinte e um dias e decidindo como manter o hábito.', 'Como vamos continuar orando juntos depois destes dias?']
  ];

  const P40 = [
    ['Deus no centro', 'Salmos 127', 'Salmos 127:1', 'Comecem declarando que querem Deus como centro da casa. Escrevam uma frase que expresse esse desejo.', 'O que significa Deus no centro da nossa casa?'],
    ['A Palavra que forma', '2 Timóteo 3', '2 Timóteo 3:16', 'Escolham um horário para ler a Bíblia juntos nos próximos dias. Comecem com poucos minutos e mantenham.', 'Quando podemos ler a Palavra juntos?'],
    ['Oração a sós e a dois', 'Mateus 6', 'Mateus 6:6', 'Hoje, cada um ora a sós por cinco minutos e depois oram juntos. A intimidade com Deus alimenta a intimidade do casal.', 'O que aprendi na oração a sós?'],
    ['Comunhão', 'Atos 2', 'Atos 2:42', 'Pensem em uma ação de comunhão: uma refeição com outro casal, um culto doméstico, um serviço na igreja.', 'Com quem podemos viver comunhão esta semana?'],
    ['Confiança', 'Provérbios 3', 'Provérbios 3:5', 'Entreguem a preocupação que mais pesa. Escrevam, orem e deixem o papel guardado até o final dos quarenta dias.', 'Que preocupação queremos ver Deus resolver?'],
    ['Ouvir', 'Tiago 1', 'Tiago 1:19', 'Pratiquem a escuta: cinco minutos para cada um, sem interrupções, e depois um resumo do que ouviram.', 'O que me ajudou a sentir ouvido(a)?'],
    ['Palavras que edificam', 'Efésios 4', 'Efésios 4:29', 'Observem hoje as palavras que usam em casa. Troquem uma crítica por uma observação construtiva e notem como o outro reage.', 'Que palavra minha mais edifica você?'],
    ['Mansidão', 'Provérbios 15', 'Provérbios 15:1', 'Quando uma conversa esquentar, respondam mais baixo e mais devagar. Combinem uma palavra para pedir pausa.', 'Qual é a nossa palavra de pausa?'],
    ['Sal na conversa', 'Colossenses 4', 'Colossenses 4:6', 'Escolham um tema difícil e conversem com gentileza, usando "eu sinto" em vez de "você sempre".', 'Como posso falar de assuntos difíceis com mais gentileza?'],
    ['Palavras que curam', 'Provérbios 12', 'Provérbios 12:18', 'Pensem em palavras que já os feriram e em palavras que os curaram. Escolham curar hoje.', 'Que palavra sua me curou?'],
    ['Confessar', '1 João 1', '1 João 1:9', 'Confessem a Deus o que pesa na consciência. A confissão traz alívio e abre o caminho para a mudança.', 'O que preciso confessar a Deus?'],
    ['Pedir perdão', 'Tiago 5', 'Tiago 5:16', 'Peçam perdão um ao outro por uma falha específica, sem justificativas. Quem recebe agradece a coragem.', 'Que falha minha preciso reconhecer diante de você?'],
    ['Perdoar', 'Colossenses 3', 'Colossenses 3:13', 'Decidam perdoar uma ofensa que ainda pesa. Perdoar é uma decisão da vontade; o sentimento costuma acompanhar depois, com o tempo e a oração.', 'O que escolho perdoar hoje?'],
    ['Reconstruir a confiança', 'Provérbios 17', 'Provérbios 17:9', 'Falem sobre o que ajudaria a reconstruir a confiança: transparência, pontualidade, cumprimento de promessas.', 'Que atitude concreta reconstrói a confiança?'],
    ['Seguir a paz', 'Hebreus 12', 'Hebreus 12:14', 'Deem um passo de paz com alguém de fora do casal. Uma mensagem de reaproximação já ajuda.', 'Com quem posso me reconciliar?'],
    ['Lavar os pés', 'João 13', 'João 13:14', 'Façam hoje um serviço humilde um ao outro, como lavar a louça ou arrumar algo que o outro detesta.', 'Que serviço humilde posso fazer por você?'],
    ['Humildade', 'Filipenses 2', 'Filipenses 2:3', 'Considerem o outro superior a si mesmo por um dia. Observem como isso muda a conversa.', 'Em que posso valorizar mais a sua opinião?'],
    ['Servir pelo amor', 'Gálatas 5', 'Gálatas 5:13', 'A liberdade serve ao amor. Pensem em uma liberdade da qual podem abrir mão pelo bem do outro.', 'A que posso renunciar pelo seu bem?'],
    ['Os dons', '1 Pedro 4', '1 Pedro 4:10', 'Conversem sobre os dons de cada um e escolham como servir juntos a alguém ou a um ministério.', 'Como podemos usar os nossos dons juntos?'],
    ['Não cansar', 'Gálatas 6', 'Gálatas 6:9', 'Revisem o que já fizeram nos últimos vinte dias e agradeçam. Peçam perseverança para os próximos.', 'O que já mudou em nós?'],
    ['Onde está o tesouro', 'Mateus 6', 'Mateus 6:21', 'Olhem os gastos do último mês e conversem, sem acusações, sobre o que eles revelam. Escolham juntos um ajuste para esta semana.', 'O que os nossos gastos dizem sobre nós?'],
    ['Contentamento', '1 Timóteo 6', '1 Timóteo 6:6', 'Listem dez coisas que já têm e agradeçam. Resistam hoje a uma compra desnecessária.', 'Do que posso abrir mão com alegria?'],
    ['Planejar', 'Lucas 14', 'Lucas 14:28', 'Façam as contas do próximo mês juntos. Planejar é um ato de cuidado e de fé.', 'Que plano financeiro precisamos fazer?'],
    ['Generosidade', '2 Coríntios 9', '2 Coríntios 9:7', 'Decidam um valor, mesmo pequeno, para dar com alegria neste mês e escolham juntos o destino: igreja, projeto ou alguém em necessidade.', 'Para onde queremos direcionar a nossa generosidade?'],
    ['Deus supre', 'Filipenses 4', 'Filipenses 4:19', 'Agradeçam por tudo o que Deus já supriu na vida de vocês e entreguem a ele, em oração, as necessidades que ainda estão abertas.', 'Como Deus já nos supriu?'],
    ['Nunca sós', 'Eclesiastes 4', 'Eclesiastes 4:9', 'Reservem uma hora sem telas para conversar e se divertir juntos: um jogo, uma caminhada, um café. Estar presente é o que importa.', 'Que programa a dois nos faz bem?'],
    ['Amor em atos', '1 João 3', '1 João 3:18', 'Escolham uma atitude de amor que o outro valorize de verdade, e não a que vocês gostariam de receber, e façam hoje.', 'Que atitude mais comunica amor para você?'],
    ['Honra no casamento', 'Hebreus 13', 'Hebreus 13:4', 'Conversem sobre como honrar o casamento no dia a dia: fidelidade, respeito, atenção. Falem com sobriedade e carinho.', 'O que protege o nosso casamento?'],
    ['Cuidado mútuo', '1 Coríntios 7', '1 Coríntios 7:3', 'Conversem, com delicadeza e respeito, sobre como cuidar um do outro, inclusive na intimidade, sem pressão. Nenhum assunto é para constranger.', 'O que me faz sentir cuidado(a) por você?'],
    ['Alegria a dois', 'Cantares 2', 'Cantares 2:16', 'Celebrem o pertencimento: escrevam uma frase de gratidão pelo cônjuge e leiam um para o outro.', 'O que mais celebro em você?'],
    ['Duas famílias', 'Gênesis 2', 'Gênesis 2:24', 'Conversem sobre o equilíbrio entre honrar as famílias de origem e proteger a unidade do casal.', 'Como equilibrar as duas famílias?'],
    ['Filhos como herança', 'Salmos 127', 'Salmos 127:3', 'Pensem em crianças que fazem parte da vida de vocês. Orem por elas e escolham uma forma de abençoá-las.', 'Que criança podemos abençoar?'],
    ['Ensinar em casa', 'Deuteronômio 6', 'Deuteronômio 6:7', 'Escolham uma forma simples de falar de Deus em casa: uma oração nas refeições, um versículo na geladeira.', 'Que hábito de fé podemos criar?'],
    ['Honrar', 'Êxodo 20', 'Êxodo 20:12', 'Façam um gesto de honra a pais ou sogros: uma ligação, uma visita ou uma ajuda prática, com gratidão e sem cobranças.', 'Que gesto de honra posso fazer?'],
    ['Legado', 'Salmos 78', 'Salmos 78:4', 'Escrevam três valores que querem deixar como herança para quem vem depois e anotem, para cada um, como já o vivem hoje.', 'Que valores queremos deixar?'],
    ['Todas as coisas', 'Romanos 8', 'Romanos 8:28', 'Releiam as dificuldades do último ano e identifiquem como Deus as usou para o bem.', 'O que Deus fez de bom a partir de uma dificuldade?'],
    ['A paz que guarda', 'Filipenses 4', 'Filipenses 4:7', 'Peçam a paz de Deus para as áreas ainda tensas da casa e agradeçam pelas conquistas.', 'Onde sentimos a paz de Deus?'],
    ['Esperança', 'Romanos 15', 'Romanos 15:13', 'Escrevam três esperanças para os próximos cinco anos, entreguem-nas a Deus em oração e guardem a folha para rever no futuro.', 'O que esperamos de Deus?'],
    ['Luz', 'Mateus 5', 'Mateus 5:16', 'Escolham um jeito simples de serem luz para vizinhos, colegas ou familiares: uma gentileza, uma ajuda, uma palavra de ânimo.', 'Como podemos ser luz esta semana?'],
    ['Bênção', 'Números 6', 'Números 6:26', 'Concluam com uma bênção, agradecendo pelos quarenta dias, escrevendo o que mudou e o próximo passo.', 'O que levamos destes quarenta dias para a vida?']
  ];

  const mk = (id, days, title, desc, theme, rows, blocks) => ({
    id, days, title, desc, theme,
    blocks: blocks || null,
    items: rows.map((r, i) => ({ day: i + 1, title: r[0], read: r[1], ref: r[2], text: r[3], question: r[4] }))
  });

  const LIST = [
    mk('p07', 7, 'Sete dias para renovar o amor', 'Uma semana curta e leve para recomeçar: gratidão, escuta, palavras, perdão, serviço, oração e bênção.', 'amor', P07),
    mk('p21', 21, 'Vinte e um dias de oração a dois', 'Três semanas para criar o hábito de orar juntos: aproximar-se de Deus, cuidar um do outro e olhar além do casal.', 'oração', P21,
      [{ title: 'Aproximar-se de Deus', from: 1, to: 7 }, { title: 'Cuidar um do outro', from: 8, to: 14 }, { title: 'Olhar além do casal', from: 15, to: 21 }]),
    mk('p40', 40, 'Quarenta dias para fortalecer o lar', 'Oito blocos de cinco dias: fundamento, comunicação, perdão, serviço, dinheiro, cuidado, família e esperança.', 'lar', P40,
      [{ title: 'Fundamento', from: 1, to: 5 }, { title: 'Comunicação', from: 6, to: 10 }, { title: 'Perdão', from: 11, to: 15 }, { title: 'Serviço', from: 16, to: 20 }, { title: 'Dinheiro e contentamento', from: 21, to: 25 }, { title: 'Cuidado e intimidade', from: 26, to: 30 }, { title: 'Família e legado', from: 31, to: 35 }, { title: 'Esperança e missão', from: 36, to: 40 }])
  ];

  const byId = (id) => LIST.find((p) => p.id === id) || null;
  const blockOf = (plan, day) => (plan.blocks || []).find((b) => day >= b.from && day <= b.to) || null;

  // run: registro do plano iniciado ({data:{round}}) ou null; logs: registros planlog do casal; ids: ids das duas pessoas.
  function progress(plan, run, logs, ids) {
    if (!run) return { started: false, round: 0, cur: 1, completed: 0, done: false, set: new Set(), both: () => false };
    const round = run.data.round;
    const set = new Set(logs.filter((l) => l.data.planId === plan.id && l.data.round === round).map((l) => l.data.day + ':' + l.data.personId));
    const both = (d) => ids.length > 0 && ids.every((id) => set.has(d + ':' + id));
    let cur = plan.days + 1, completed = 0;
    for (let d = 1; d <= plan.days; d++) { if (both(d)) completed++; else if (cur === plan.days + 1) cur = d; }
    return { started: true, round, set, both, cur, completed, done: completed === plan.days };
  }

  CA.plans = { LIST, byId, blockOf, progress };
})(globalThis);
