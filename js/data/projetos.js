/*
 * Conteúdo do mundo de blocos (v2). FONTE ÚNICA de texto e números.
 *
 * Regra: nada aqui é inventado. Cada projeto usa só o que o README do próprio
 * repositório afirma (lido em 29/11/2026). Em `numero.fonte` fica de onde veio o
 * número, para conferir. A torre (SIDIA) não tem README: usa só o que o site atual
 * (/assets/js/data.js) já publica, sem informação interna ou confidencial.
 *
 * Para editar texto, edite só este arquivo.
 */

export const PESSOA = {
  nome: 'André Fecury',
  local: 'Manaus, AM',
  github: 'https://github.com/AndreFecury',
  linkedin: 'https://www.linkedin.com/in/andr%C3%A9-fecury-54a583313',
  // Mesmo e-mail que o site atual (v1) já exibe.
  email: 'fecury.andre5@gmail.com',
  titulo: 'Desenvolvedor Android e backend · Kotlin, Java/Spring, Flutter',
  resumo:
    'Estudante de Ciência da Computação na UNIP (Manaus). Desenvolvo apps Android e backends. Estagiário de QA de software no Sidia (Samsung): validação de firmware Android, análise de logs e automação de testes em Python.',
};

/**
 * Ordem do caminho. `tipo`:
 *  - 'torre'  : experiência profissional
 *  - 'ilha'   : projeto
 *  - 'ilhota' : atividade da faculdade (arquipélago; `grupo: 'faculdade'`)
 * `numero` (opcional): o bloco dourado. `{ valor, rotulo, fonte }`.
 * `repo` é o link do repositório; a torre não tem.
 */
export const ILHAS = [
  {
    id: 'aqualerta',
    ordem: 0,
    tipo: 'ilha',
    nome: 'AquaAlerta',
    linha:
      'App Android que acompanha o nível dos rios, a chuva e a qualidade do ar na Amazônia e avisa no celular quando há risco.',
    stack: ['Flutter', 'Dart', 'Supabase', 'PostgreSQL', 'PostGIS', 'Edge Functions (Deno)', 'Firebase Cloud Messaging'],
    numero: { valor: '222', rotulo: 'testes em Dart (e 36 suítes de teste SQL)', fonte: 'README Aqualerta, seção Testes' },
    repo: 'https://github.com/AndreFecury/Aqualerta',
    detalhes: [
      'Projeto em equipe da faculdade, no qual sou o desenvolvedor principal.',
      'Avisa quando há risco de cheia, de alagamento ou de ar ruim.',
      'Índice de qualidade do ar IQAr (Conama 506/2024), com medição de sensores locais e, quando falta sensor, estimativa de modelo claramente marcada.',
      'Quando o sensor para, o cartão mostra "sem medição" e a hora da última leitura, em vez de um número velho.',
      'Fase alfa: os avisos são automáticos e não substituem a Defesa Civil.',
    ],
    acento: '#5e9cc4',
  },
  {
    id: 'qracesso',
    ordem: 1,
    tipo: 'ilha',
    nome: 'QR Acesso',
    linha:
      'O QR Code da catraca da faculdade em tela cheia assim que você abre o app. Sem login, sem menus e sem internet.',
    stack: ['Kotlin', 'Jetpack Compose', 'Material 3', 'ML Kit'],
    numero: { valor: 'Android 8.0+', rotulo: 'versão mínima (minSdk 26)', fonte: 'README QR-Acesso, tabela Tecnologias' },
    repo: 'https://github.com/AndreFecury/QR-Acesso',
    detalhes: [
      'Importa o print da carteirinha e recorta o QR Code com o ML Kit, offline.',
      'Tudo fica no aparelho: sem servidor, sem conta, sem anúncios e sem analytics.',
      'Nenhuma permissão perigosa no manifesto.',
    ],
    acento: '#8b919a',
  },
  {
    id: 'bookmind',
    ordem: 2,
    tipo: 'ilha',
    nome: 'BookMind AI',
    linha:
      'Leitor de livros com inteligência artificial: selecione um trecho e peça uma explicação, com citação verificável do próprio livro. Em criação.',
    stack: ['React Native', 'Node', 'PostgreSQL', 'pgvector'],
    numero: null, // em criação: nenhum número a afirmar ainda
    repo: null, // repositório privado por enquanto
    detalhes: [
      'Importa um livro, permite ler, selecionar um trecho e pedir "Explicar".',
      'A explicação cita o trecho do livro; as citações são resolvidas pelo servidor, o modelo não inventa a página.',
      'Em criação: ainda sem versão publicada.',
    ],
    acento: '#7a5bc7',
  },
  {
    id: 'ota',
    ordem: 3,
    tipo: 'ilha',
    nome: 'Servidor OTA',
    linha:
      'Servidor que libera uma atualização de aparelhos por etapas e pausa sozinho quando muitos falham, com um app Android de console que funciona sem internet.',
    stack: ['Java', 'Spring Boot', 'PostgreSQL', 'Kotlin', 'Jetpack Compose', 'Room', 'WorkManager'],
    numero: { valor: '43', rotulo: 'testes no servidor (27 de unidade + 16 de integração)', fonte: 'README ota-server, seção Testes' },
    repo: 'https://github.com/AndreFecury/ota-server',
    detalhes: [
      'Libera a atualização para um percentual da frota, com sorteio estável: o mesmo aparelho recebe sempre a mesma resposta.',
      'Pausa sozinho quando a taxa de falha passa de 10%: na simulação com 35% de falha, o servidor pausou depois de 50 relatórios.',
      'Manifesto assinado com Ed25519 e relatórios idempotentes (reenvio não conta duas vezes).',
      'O app ota-console (Kotlin) lista os rollouts, pausa, retoma e muda o percentual, mesmo sem internet: a ação entra numa fila e é enviada quando a rede volta. Rodou no emulador contra o servidor, e tem 23 testes.',
    ],
    acento: '#2f8f83',
  },
  {
    id: 'picped',
    ordem: 4,
    tipo: 'equipe',
    nome: 'Picped',
    linha:
      'Comparador colaborativo de preços de supermercados em Manaus: API FastAPI com PostgreSQL e app Flutter.',
    stack: ['Python 3.12', 'FastAPI', 'PostgreSQL 16', 'Flutter', 'Docker', 'Pytest'],
    numero: { valor: '135', rotulo: 'testes (Pytest + HTTPX)', fonte: 'README Picped, seção Testes e CI' },
    repo: 'https://github.com/AndreFecury/Picped',
    detalhes: [
      'O registro de preço só é aceito se o GPS mostrar a pessoa dentro do raio do mercado.',
      'Compara o preço de um produto entre lojas e o total da lista de compras em cada mercado.',
      'Projeto em equipe (PSICODE, UNIP Manaus), com a API escrita sem geradores de CRUD e sem ORM "mágico", segundo o README.',
    ],
    acento: '#e08a3c',
  },
  {
    id: 'cubo',
    ordem: 5,
    tipo: 'primeiro',
    nome: 'Cubo Mágico 3D',
    linha: 'Cubo mágico 3x3 totalmente interativo em 3D, para celulares Android, feito no MIT App Inventor.',
    stack: ['MIT App Inventor', 'Android'],
    numero: { valor: '3×3', rotulo: 'cubo girado com toques', fonte: 'README Cubo-Magico-3D, seção Sobre' },
    repo: 'https://github.com/AndreFecury/Cubo-Magico-3D',
    detalhes: [
      'O usuário manipula o cubo em tempo real com toques na tela.',
      'Reproduz os movimentos de um cubo físico.',
    ],
    acento: '#d4a85a',
  },
  {
    id: 'jogo',
    ordem: 6,
    tipo: 'primeiro',
    nome: 'Jogo de Terror 3D',
    linha: 'Jogo de terror em primeira pessoa feito na Unity com C#.',
    stack: ['Unity 2019.3', 'C#', 'NavMesh'],
    numero: { valor: '2019.3.15f1', rotulo: 'versão da Unity', fonte: 'README Jogo-de-Terror-3D, seção Abrindo o projeto' },
    repo: 'https://github.com/AndreFecury/Jogo-de-Terror-3D',
    detalhes: [
      'Você é um repórter que investiga desaparecimentos perto de uma mansão abandonada, numa floresta escura.',
      'Monstro com IA que patrulha com NavMesh, tem campo de visão e persegue o jogador.',
      'Projeto final em grupo do curso de desenvolvimento de jogos do CETAM.',
    ],
    acento: '#8c7bc9',
  },
  {
    id: 'bd_poo',
    ordem: 7,
    tipo: 'ilhota',
    grupo: 'faculdade',
    nome: 'BD_POO',
    linha:
      'Exercícios de Banco de Dados e POO em Python: CRUD com SQLite, PostgreSQL com Docker e um sistema de notas orientado a objetos.',
    stack: ['Python', 'SQLite', 'PostgreSQL 16', 'Docker'],
    numero: { valor: 'PostgreSQL 16', rotulo: 'com Docker e pgAdmin', fonte: 'README BD_POO, seção 3' },
    repo: 'https://github.com/AndreFecury/BD_POO',
    detalhes: ['Atividades das disciplinas de Banco de Dados e Programação Orientada a Objetos.'],
    acento: '#b9b1a1',
  },
  {
    id: 'aes_python',
    ordem: 8,
    tipo: 'ilhota',
    grupo: 'faculdade',
    nome: 'AES-python',
    linha: 'Criptografia simétrica AES-256 em modo CBC, com menu interativo no terminal. APS da UNIP.',
    stack: ['Python', 'PyCryptodome'],
    numero: { valor: '256 bits', rotulo: 'chave AES (32 bytes)', fonte: 'README AES-python, seção Funcionalidades' },
    repo: 'https://github.com/AndreFecury/AES-python',
    detalhes: ['Projeto com fins acadêmicos, não indicado para produção (segundo o próprio README).'],
    acento: '#b9b1a1',
  },
  {
    id: 'questionario_c',
    ordem: 9,
    tipo: 'ilhota',
    grupo: 'faculdade',
    nome: 'questionario-c',
    linha: 'Três programas em C que parecem aplicativos de verdade, rodando direto no terminal do Windows.',
    stack: ['C99', 'Windows Terminal', 'GCC / MinGW'],
    numero: { valor: '3', rotulo: 'programas em C no terminal', fonte: 'README questionario-c, abertura' },
    repo: 'https://github.com/AndreFecury/questionario-c',
    detalhes: ['Mouse, cores de 24 bits, layout responsivo e nenhuma dependência.'],
    acento: '#b9b1a1',
  },
  {
    id: 'faculdade_cc',
    ordem: 10,
    tipo: 'ilhota',
    grupo: 'faculdade',
    nome: 'Faculdade-CC',
    linha:
      'Exercícios, atividades e projetos das disciplinas do curso de Ciência da Computação (UNIP, Manaus).',
    stack: ['Java', 'C', 'Python', 'HTML/CSS', 'Spring Boot', 'Docker'],
    numero: null, // o README não afirma um número
    repo: 'https://github.com/AndreFecury/Faculdade-CC',
    detalhes: ['Organizado por disciplina, com instruções para rodar cada parte.'],
    acento: '#b9b1a1',
  },
  {
    id: 'sidia',
    ordem: 11,
    tipo: 'torre',
    nome: 'SIDIA',
    linha:
      'Estagiário de QA de software: validação de firmware Android, análise de logs e automação de testes em Python.',
    stack: ['QA', 'Firmware Android', 'Python', 'Análise de logs', 'Scrum'],
    numero: { valor: 'jun 2026', rotulo: 'início do estágio', fonte: 'site atual (data.js, experiencia.inicio)' },
    repo: null,
    detalhes: [
      'Cargo: Estagiário de QA de software (testes FOTA/FUS), no SIDIA, Instituto de Ciência e Tecnologia, que desenvolve tecnologia para a Samsung.',
      'Validação de atualizações de firmware FOTA e FUS: integridade, instalação e comportamento do aparelho depois de cada atualização.',
      'Scripts em Python que executam rotinas repetitivas de teste e coletam resultados.',
      'Investigação de falhas a partir dos logs do sistema para isolar a causa raiz.',
      'Testes funcionais e de regressão, em times ágeis (Scrum).',
    ],
    acento: '#d4a85a',
  },
];

export const ARQUIPELAGO = { id: 'faculdade', nome: 'Faculdade', ids: ['bd_poo', 'aes_python', 'questionario_c', 'faculdade_cc'] };

export const LEGENDA = [
  { chave: 'torre', texto: 'Torre: estágio de QA (experiência)' },
  { chave: 'ilha', texto: 'Ilha: projeto' },
  { chave: 'ponte', texto: 'Ponte de pedra: ordem do caminho' },
  { chave: 'ouro', texto: 'Bloco dourado: prova ou número' },
  { chave: 'agua', texto: 'Água: o rio' },
];

export const META = {
  titulo: 'André Fecury · Desenvolvedor Android e backend',
  descricao:
    'Portfólio de André Fecury, desenvolvedor Android e backend (Kotlin, Java/Spring, Flutter), em um mundo de blocos 3D: projetos em ilhas sobre o rio e o estágio de QA no Sidia como torre. Manaus, AM.',
  url: 'https://andrefecury.github.io/',
};
