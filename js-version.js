(function (g) {
  'use strict';
  const CA = (g.CA = g.CA || {});
  CA.APP_NAME = 'Três Dobras';
  CA.BACKUP_ID = 'tres-dobras';
  CA.VERSION = '0.32.0';
  CA.STAGE = 8;
  CA.ROADMAP = [
    { stage: 1, title: 'Fundação', desc: 'PWA instalável e offline, perfil do casal, armazenamento local, backup JSON, versão.' },
    { stage: 2, title: 'Tarefas', desc: 'Motor de tarefas, trilhas por fase, mecânicas (individual, conjunta, surpresa), tarefas próprias, sequências e marcos.' },
    { stage: 3, title: 'Vida espiritual', desc: 'Devocional, plano de leitura, diário de oração, gratidão, testemunhos, jejum, culto doméstico, versículos em ARC, tela de ajuda.' },
    { stage: 4, title: 'Memórias', desc: 'Linha do tempo, datas importantes com contagem regressiva e álbum local de fotos.' },
    { stage: 5, title: 'Sincronização', desc: 'Código do casal (QR/texto), arquivo de sincronização por WhatsApp, mesclagem automática, menu Compartilhar.' },
    { stage: 6, title: 'Lembretes e exportação', desc: 'Arquivo .ics com alarmes, aviso interno, lembrete de backup, PDF e álbum.' },
    { stage: 7, title: 'Conteúdo', desc: 'Lotes 1 e 2 (parcial): 180 devocionais em 16 trilhas, 60 tarefas e planos de 7, 21 e 40 dias. Faltam 185 devocionais para os 365 previstos.' },
    { stage: 8, title: 'Consolidação', desc: 'Validação dos dados na entrada e na leitura, acessibilidade (WCAG AA), desempenho com muitos dados, ferramenta de conferência dos versículos e build consolidada.' }
  ];
  CA.CHANGELOG = [
    { v: '0.32.0', date: '2026-12-26', stage: 8, items: [
      'O devocional do dia pode aparecer no Azure Den, só com a sua permissão dada lá. O resumo fica neste navegador; nada sai do aparelho.'
    ] },
    { v: '0.31.0', date: '2026-12-13', stage: 8, items: [
      'Tela de abertura com céu de estrelas animado, com o nome do app e a versão atual.',
      'Quem pede para reduzir movimento no celular vê as estrelas paradas.'
    ] },
    { v: '0.30.0', date: '2026-12-13', stage: 8, items: [
      'Tocar numa novidade da central (ou numa busca) abre direto o item: a gratidão, a resposta ou a reação no mural, o pedido de oração ou o testemunho.',
      'O item aberto fica destacado e é mostrado na tela.'
    ] },
    { v: '0.29.0', date: '2026-12-12', stage: 8, items: [
      'Aviso diz quem fez a mudança: "Ana respondeu no mural de gratidão". O texto vai cifrado; o serviço de notificação não o lê.',
      'Lembrete de oração todos os dias às 21h (horário de Brasília): "Hora de orar juntos", no mesmo momento para os dois aparelhos.'
    ] },
    { v: '0.28.0', date: '2026-12-12', stage: 8, items: [
      'Mural de gratidão mostra quem já leu cada motivo ("Lida por Caren"). Quem ainda não leu aparece como "Ainda não lida pelo outro".',
      'Correção: a reação no mural podia ser apagada ao responder. Cada tipo de marca agora tem o seu próprio identificador.'
    ] },
    { v: '0.27.0', date: '2026-12-12', stage: 8, items: [
      'Testemunhos com reações (emojis) e respostas, com edição e exclusão da própria resposta, como no mural de gratidão.',
      'Central de notificações e busca passam a reconhecer as reações e respostas dos testemunhos.'
    ] },
    { v: '0.26.0', date: '2026-12-12', stage: 8, items: [
      'Busca em Mais > Buscar: procura em gratidões, respostas, pedidos de oração, testemunhos, memórias e datas. Ignora acentos e maiúsculas.',
      'Resumo da semana na tela inicial: quantos registros o casal fez nos últimos 7 dias.',
      'Editar e apagar a própria resposta no mural de gratidão.'
    ] },
    { v: '0.25.0', date: '2026-12-12', stage: 8, items: [
      'Central de notificações: sino na barra superior mostra o que o outro celular fez (gratidões, respostas, reações, tarefas, memórias e outros). Toque leva à tela certa.',
      'Mural de gratidão: reações com emojis (🙏 🙌 😊 🥰 ✨ 💛) e respostas em cada motivo. Cada reação e resposta é um registro próprio, para não haver conflito entre os celulares.',
      'Mural de gratidão aceita até 2000 caracteres (antes 300).'
    ] },
    { v: '0.24.0', date: '2026-12-12', stage: 8, items: [
      'Compartilhar o devocional do dia (WhatsApp e outros), com o versículo e a pergunta.',
      'Leitura: letra normal, grande ou muito grande e contraste alto, por aparelho. Ficam em Mais > Aparência.',
      'Casais sem atividade há mais de 1 ano são marcados automaticamente (sem apagar nada). A remoção é manual.'
    ] },
    { v: '0.23.1', date: '2026-12-12', stage: 8, items: [
      'Crédito da Bíblia Livre atualizado: licença Creative Commons Atribuição 4.0 Brasil (versão atual) e 3.0 Brasil (arquivos de 2018), com autores e data.'
    ] },
    { v: '0.23.0', date: '2026-12-11', stage: 8, items: [
      'Nova identidade do app: ícone de laços clássicos e abertura em sol nascente, com nome e carregamento.',
      'Ícone novo nos formatos do celular (192, 512 e versão mascarável).',
      'Cor da barra do navegador e do app combina com a abertura.'
    ] },
    { v: '0.22.0', date: '2026-12-11', stage: 8, items: [
      'Escolha de tema em Mais > Aparência: Clássico (o visual atual) e seis temas novos: Zellige, Art Déco, Sumi-e, Iluminura, Kilim e Art Nouveau.',
      'Cada aparelho guarda o próprio tema. A escolha não é enviada ao outro celular.',
      'Os textos de todos os temas foram verificados para leitura (contraste mínimo de 4,5:1).'
    ] },
    { v: '0.21.1', date: '2026-12-10', stage: 8, items: [
      'Aviso de armazenamento indisponível agora mostra o motivo técnico e a orientação para o caso (bloqueio do Chrome, falta de espaço ou dados danificados).',
      'Botão Tentar de novo no aviso de armazenamento, para tentar de novo depois de ajustar o navegador.',
      'O app pede ao navegador que não apague os dados quando faltar espaço.'
    ] },
    { v: '0.21.0', date: '2026-12-10', stage: 8, items: [
      'Backup com senha opcional. Sem senha, o backup continua como texto, como antes.',
      'Com senha, o arquivo é cifrado (AES-GCM, chave de 600 mil iterações). Sem recuperação: senha esquecida = backup não abre.',
      'Restaurar um backup protegido pede a senha. Senha errada é recusada sem revelar mais nada.'
    ] },
    { v: '0.20.0', date: '2026-12-10', stage: 8, items: [
      'Avisos com o app fechado (Chrome do Android): quando o outro celular muda algo, o aparelho recebe um aviso. O aviso não traz conteúdo.',
      'Ativar e desativar os avisos fica na tela de Sincronização. Sem internet ou sem permissão, o app explica o que falta.',
      'Compartilhar pelo Android reconhece o código atual (TD2.).'
    ] },
    { v: '0.19.0', date: '2026-12-10', stage: 8, items: [
      'Pacote do PWA sem pastas: todos os arquivos na raiz, para envio direto ao GitHub.',
      'Correção: o ícone do app era pedido por um caminho antigo.'
    ] },
    { v: '0.18.0', date: '2026-12-10', stage: 8, items: [
      'Fotos sincronizadas pela internet: a foto e a miniatura vão cifradas e chegam ao outro celular com os mesmos bytes.',
      'Limites: 1 MB por foto e 200 fotos por casal. Fotos maiores ficam só neste aparelho.',
      'Remoção de foto chega aos dois celulares. Se o servidor estiver fora, a remoção fica pendente e é feita quando a conexão voltar.'
    ] },
    { v: '0.17.0', date: '2026-12-10', stage: 8, items: [
      'Base da sincronização de fotos (ainda não visível): fotos cifradas no servidor, com limite de 1 MB, 200 por casal e teto de armazenamento.',
      'As fotos continuam só neste aparelho até a próxima versão, que ativa o envio.'
    ] },
    { v: '0.16.0', date: '2026-12-10', stage: 8, items: [
      'Leitura do QR Code do casal pela câmera, na entrada pelo código. Usa o leitor nativo do Chrome do Android, sem biblioteca externa.',
      'Onde o navegador não lê QR, o botão não aparece e a tela orienta a colar o código.',
      'Corrigido: a tela de entrada prometia a leitura pela câmera sem tê-la.'
    ] },
    { v: '0.15.0', date: '2026-12-10', stage: 8, items: [
      'Tela inicial mostra o estado da sincronização pela internet: hora da última sincronização, falta de conexão e alterações ainda não enviadas.',
      'As alterações pendentes passam a ser contadas pelo envio ao servidor (antes eram contadas pela exportação de arquivo, o que deixava a indicação presa).',
      'A tela é atualizada quando a conexão muda, sem atualizar a cada tentativa.'
    ] },
    { v: '0.14.0', date: '2026-12-10', stage: 8, items: [
      'Apagar a cópia do casal no servidor, com confirmação, pela tela de Sincronização. Os dados deste aparelho são mantidos.',
      'Depois de apagar, a sincronização pela internet pausa neste aparelho, para não recriar a cópia sem aviso. Há o botão Voltar a sincronizar.',
      'Apagar tudo pergunta também sobre a cópia do servidor, quando o aparelho está sincronizado. Se o servidor não responder, nada local é apagado.'
    ] },
    { v: '0.13.0', date: '2026-12-10', stage: 8, items: [
      'Segurança do servidor: cada casal tem um token de acesso derivado do código. Sem ele, ninguém lê, grava ou apaga o estado.',
      'Limite de 500 casais no servidor, para impedir que alguém encha o banco.',
      'Função de apagar o casal no servidor (base para o direito de exclusão).'
    ] },
    { v: '0.12.0', date: '2026-12-10', stage: 8, items: [
      'Sincronização em tempo real pelo Supabase (banco em São Paulo). O aparelho envia o estado cifrado e o banco avisa o outro na hora; o aviso não leva conteúdo.',
      'O banco só guarda texto cifrado. Ninguém lê nem escreve a tabela direto: tudo passa por duas funções validadas, com controle de versão.',
      'Sem internet, nada se perde: as alterações ficam no aparelho e são enviadas quando a conexão volta. Com o app fechado, a atualização chega quando ele é aberto.'
    ] },
    { v: '0.11.0', date: '2026-12-10', stage: 8, items: [
      'Sincronização pela internet (opção: enviar o estado inteiro). Cada aparelho envia o estado do casal cifrado e recebe o do outro; o servidor só guarda texto cifrado.',
      'Conflitos: quando dois aparelhos mudam ao mesmo tempo, o que chega depois baixa, mescla e envia a união. Nada se perde.',
      'Sem ciclos desnecessários: só envia quando algo mudou. Sem internet, as alterações ficam no aparelho e são enviadas depois.',
      'A tela é redesenhada quando chega algo novo, sem atrapalhar quem está digitando.',
      'Para ligar: configurar o endereço do servidor (script configurar-servidor.py). Sem endereço, a sincronização continua só por arquivo.'
    ] },
    { v: '0.10.0', date: '2026-12-09', stage: 8, items: [
      'Versículos embutidos agora são da Bíblia Livre (BLIVRE 2018), texto integral (31.102 versículos), copiado por programa do arquivo oficial. A ARC foi removida do aplicativo.',
      'Todas as referências citadas nos conteúdos (230) foram verificadas: nenhuma fica sem texto.',
      'Novo código do casal (TD2.): leva só o segredo e os identificadores, sem nomes, fase ou datas.',
      'O código antigo (TD1.), que mostrava nomes e datas, é recusado. Casais pareados com ele precisam gerar um código novo e entrar de novo.',
      'Novo arquivo de sincronização cifrado (schema 2): cifrado com chave derivada do segredo do casal; segredo errado ou arquivo alterado são recusados.',
      'Backup continua em texto puro, por decisão do casal (sem senha).'
    ] },
    {
      v: '0.9.0', date: '2026-11-22', stage: 8,
      items: [
        'Devocionais: de 120 para 180, com 6 novas trilhas (Aliança e casamento, Oração: o Pai nosso, Descanso e cuidado, Lar, filhos e comunidade, Sabedoria para decidir, Coragem e perseverança). Ainda faltam 185 para os 365 previstos.',
        'Os 60 novos devocionais usam só versículos que já estavam embutidos: nenhum texto bíblico novo foi digitado nesta versão.',
        'Ferramenta tools/convert_bible.js: converte uma Bíblia baixada (USFM ou um versículo por linha, em .zip) para o JSON que o aplicativo importa, sem instalar nada.',
        'A ferramenta de conferência (tools/verify_verses.js) agora recusa aplicar a correção quando o arquivo parece ser outra tradução (mais de 40% de palavras diferentes), para não trocar a ARC por outra tradução.'
      ]
    },
    {
      v: '0.8.0', date: '2026-11-22', stage: 8,
      items: [
        'Build consolidada: todas as etapas integradas, com regressão completa. O conteúdo ainda é parcial: 120 dos 365 devocionais previstos, e a maior parte dos versículos embutidos continua sem conferência (sinalizada em cada versículo).',
        'Robustez: arquivos de sincronização, backups e dados antigos malformados não derrubam mais nenhuma tela. Cada tipo de registro tem um formato esperado, validado na entrada (registros inválidos são recusados e contados) e na leitura (o que estiver fora do formato é ignorado).',
        'Acessibilidade (WCAG 2.1 AA, verificada nos temas claro e escuro): contraste corrigido (o cartão principal da tela inicial e os selos verdes estavam abaixo do mínimo), link "Pular para o conteúdo", foco no título e título da página a cada tela, hierarquia de títulos coerente, anel de foco em todos os campos (inclusive data e hora), texto que acompanha a preferência de tamanho do sistema, sem rolagem horizontal em 320 px e com texto a 200%, e respeito à preferência por menos movimento.',
        'Atualizar a mesma tela (por exemplo, marcar uma mini-ação) não volta mais ao topo da página nem anuncia a tela inteira ao leitor de tela.',
        'Desempenho com muitos dados: o banco passou a ter cache de leitura (invalidado a cada gravação e entre janelas abertas) e as listas longas mostram 100 itens por vez. Com 6.400 registros e CPU 4 vezes mais lenta, a tela inicial caiu de 9,6 s para 1,2 s, e as telas de Vida espiritual, Gratidão e Orações, de 3 a 4 s para cerca de 0,1 s.',
        'Ferramenta tools/verify_verses.js: compara os versículos embutidos com a sua Bíblia em JSON, gera relatório e corrige o texto e a lista de conferidos. A fonte da conferência aparece no aplicativo.'
      ]
    },
    {
      v: '0.7.0', date: '2026-11-22', stage: 7,
      items: [
        'Devocionais: de 30 para 120, em 10 trilhas temáticas (Deus no centro, Palavras e escuta, Perdão e paz, Servir com humildade, Dinheiro e contentamento, Fé nas provações, Cuidado e fidelidade, Família e legado, Gratidão e propósito). Ainda não são os 365 previstos: os próximos lotes completam.',
        'Tarefas: de 30 para 60, em todos os 9 tipos, com 3 mecânicas e todas as fases.',
        'Planos de 7, 21 e 40 dias, temáticos: capítulo para ler, versículo, texto breve e uma pergunta para o casal, com progresso dos dois, recomeço e sincronização.',
        'Mais 110 versículos embutidos. Cada versículo mostra agora se foi conferido ou não.',
        'Conferência com o texto da ARC publicado pela Sociedade Bíblica do Brasil (2009): 33 versículos comparados, 21 corrigidos. Os demais continuam não conferidos e sinalizados.',
        'A tela da Bíblia informa quantos versículos foram conferidos; importar a sua Bíblia continua sendo o jeito de ter o texto exato.',
        'O devocional de hoje agora percorre os 120; a lista de devocionais é agrupada por trilha.'
      ]
    },
    {
      v: '0.6.0', date: '2026-11-22', stage: 6,
      items: [
        'Lembretes em um único arquivo de agenda (.ics) com eventos recorrentes e alarme: devocional diário, tarefa semanal e backup mensal, nos horários que você escolher.',
        'O arquivo inclui o link do aplicativo em cada evento e usa uma identificação estável, para que importar de novo atualize os mesmos eventos.',
        'Passo a passo para importar no Google Agenda e ajuda para quando o alarme não toca.',
        'Avisos discretos na tela inicial: devocional de hoje pendente, tarefa da semana pendente (a partir de quinta-feira) e backup atrasado (mais de 30 dias ou nenhum). Cada aviso pode ser adiado ou desligado.',
        'Exportação em PDF pelo próprio navegador, sem biblioteca externa e sem sair do aparelho: álbum do casal (lembranças e fotos, com período e ordem) e diário de oração (em oração e respondidas).',
        'Limite de 60 fotos por documento para não travar celulares simples.',
        'A tela de backup mostra há quantos dias foi o último backup.'
      ]
    },
    {
      v: '0.5.0', date: '2026-11-22', stage: 5,
      items: [
        'Sincronização entre dois celulares por arquivo (JSON compacto), enviado pelo menu Compartilhar do Android (WhatsApp) ou baixado.',
        'Recebimento pelo menu Compartilhar do Chrome (aplicativo instalado) ou pelo seletor de arquivo; a mesclagem é automática: para cada item vale a edição mais recente, e exclusões não voltam sozinhas.',
        'Relatório do que foi mesclado: novos, atualizados e excluídos por tipo, destaques, edições deste aparelho que foram substituídas e aviso de relógio errado.',
        'Código do casal em texto (com verificação CRC) e em QR Code gerado no próprio aplicativo, para o outro celular entrar no casal sem cadastro.',
        'Entrada no casal escolhendo quem você é, também ao restaurar um backup ou arquivo de sincronização.',
        'Contagem de alterações ainda não enviadas, histórico de trocas e lembrete na tela inicial.',
        'A mesclagem é gravada em uma única transação: se algo falhar, nada entra pela metade.',
        'As fotos continuam só em cada aparelho.'
      ]
    },
    {
      v: '0.4.0', date: '2026-11-22', stage: 4,
      items: [
        'Linha do tempo com as datas do casal, lembranças (título, data, categoria, texto e fotos) e testemunhos, com filtro por categoria e ordem.',
        'Datas importantes com contagem regressiva: aniversário de namoro, casamento (ou contagem para ele), aniversários de cada um e datas criadas por vocês, anuais ou únicas.',
        'Aniversários opcionais no perfil; a próxima data importante aparece na tela inicial.',
        'Álbum de fotos só neste aparelho: compressão automática, limite de 20 MB por arquivo, legenda, data, download e exclusão.',
        'Avisos de espaço (álbum grande, navegador acima de 70% e bloqueio acima de 90%) e de dados sem proteção contra limpeza.',
        'O banco local passa para a versão 2, com áreas separadas para fotos; os dados existentes são preservados.',
        'As fotos não entram no backup nem na sincronização.'
      ]
    },
    {
      v: '0.3.0', date: '2026-11-22', stage: 3,
      items: [
        'Devocional diário a dois (versículo, reflexão, pergunta e oração), com 30 devocionais neste lote e marcação de leitura por pessoa.',
        'Plano de leitura de 90 dias em 16 blocos temáticos, com progresso dos dois e opção de recomeçar.',
        'Diário de oração com pedidos, respostas e conversão em testemunho.',
        'Mural de gratidão, testemunhos, perguntas sobre a Palavra (10 passagens) e culto doméstico (3 roteiros) com registro.',
        'Jejum e oração com 3 roteiros, aviso de saúde obrigatório e alternativa sem abstenção de comida.',
        '169 versículos embutidos em ARC (digitados, não conferidos), com link para o capítulo completo.',
        'Importação opcional de Bíblia em JSON, guardada só no aparelho e com prioridade sobre o texto embutido.',
        'Tela estática Quando buscar ajuda, com telefones nacionais verificados.',
        'Os versículos das tarefas da Etapa 2 agora exibem o texto.'
      ]
    },
    {
      v: '0.2.0', date: '2026-11-22', stage: 2,
      items: [
        'Tarefa da semana: sugestão automática por fase, com rodízio de tipos, ou escolha na biblioteca.',
        'Biblioteca com 30 tarefas nos 9 tipos e nas 4 fases, com passos, mini-ações, versículo de apoio e pergunta para conversar.',
        'Três mecânicas: juntos, individual com revelação mútua e surpresa (conteúdo oculto até a entrega).',
        'Mini-ações distribuídas pela semana, com mini-ação ou gesto do dia na tela inicial.',
        'Tarefas próprias: criar, editar, excluir e usar na semana.',
        'Sequência de semanas, melhor sequência, histórico e 16 conquistas discretas.',
        'A tarefa escolhida é guardada como cópia na semana, então edições futuras não alteram semanas anteriores.'
      ]
    },
    {
      v: '0.1.0', date: '2026-11-22', stage: 1,
      items: [
        'Estrutura PWA: manifesto, service worker com cache versionado e atualização assistida.',
        'Armazenamento local em IndexedDB, com registros sincronizáveis (ID, carimbo de tempo, marca de exclusão).',
        'Assistente inicial: nomes, modo (dois aparelhos ou aparelho único), fase do relacionamento e datas.',
        'Navegação principal, tema claro/escuro automático e perfil editável.',
        'Backup e restauração em JSON, com mesclagem pela edição mais recente.',
        'Pedido de armazenamento persistente e aviso de risco de perda de dados.'
      ]
    }
  ];
})(globalThis);

// Versão mostrada na abertura (a abertura existe antes do app carregar).
(function () { if (typeof document === 'undefined') return; const el = document.getElementById('abertura-versao'); if (el && CA.VERSION) el.textContent = 'v' + CA.VERSION; })();
