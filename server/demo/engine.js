import { GOAL_BY_ID, LEVEL_BY_ID, PERSONALITY_BY_ID } from '../../shared/catalog.js';

/**
 * Built-in DEMO conversation engine.
 *
 * There is no AI provider configured in this deployment, so the server cannot
 * generate real language. Instead of pretending, this module produces clearly
 * labelled, scripted practice turns from per-language content banks. Every reply
 * is honest about being scripted (the UI shows a demo badge and the API reports
 * mode: 'demo'), and the whole module is only reachable through the same
 * `voice` interface a real provider adapter would use.
 */

const SIMPLE_TIERS = new Set(['complete-beginner', 'beginner']);

export function tierForLevel(level) {
  return SIMPLE_TIERS.has(level) ? 'simple' : 'advanced';
}

const pair = (text, gloss) => ({ text, gloss });

const SCRIPTS = {
  es: {
    greetings: {
      simple: [pair('¡Hola, {name}! Soy tu compañero de conversación.', 'Hi {name}! I am your conversation partner.')],
      advanced: [
        pair('Hola, {name}. Me alegra que hayas sacado un rato para hablar.', 'Hi {name}. Glad you made time to talk.'),
      ],
    },
    praise: {
      simple: [pair('¡Muy bien!', 'Very good!'), pair('¡Perfecto!', 'Perfect!'), pair('¡Genial!', 'Great!')],
      advanced: [
        pair('Muy buena respuesta.', 'Really good answer.'),
        pair('Me gusta cómo lo has explicado.', 'I like how you explained that.'),
        pair('Tiene sentido lo que dices.', 'What you say makes sense.'),
      ],
    },
    questionAck: {
      simple: [pair('Buena pregunta.', 'Good question.'), pair('¡Qué interesante!', 'How interesting!')],
      advanced: [
        pair('Buena pregunta, déjame pensarlo un segundo.', 'Good question, let me think for a second.'),
        pair('Interesante, nadie me lo había preguntado así.', 'Interesting, nobody asked me that way before.'),
      ],
    },
    humour: {
      simple: [pair('Soy una IA, así que nunca me canso.', 'I am an AI, so I never get tired.')],
      advanced: [
        pair('Te confieso algo: aprendo en cada charla.', 'I will confess something: I learn in every chat.'),
        pair('Si dudo, es que estoy pensando, no durmiendo.', 'If I hesitate, I am thinking, not sleeping.'),
      ],
    },
    encourage: {
      simple: [pair('Vamos paso a paso.', 'Let us go step by step.'), pair('Lo estás haciendo bien.', 'You are doing well.')],
      advanced: [pair('Inténtalo otra vez con una frase más larga.', 'Try again with a longer sentence.')],
    },
    slower: [pair('Voy a hablar más despacio.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Claro, repito:', 'Sure, I repeat:')],
    clarify: [pair('Lo digo de otra forma:', 'Let me put it another way:')],
    closing: [pair('¡Hasta la próxima!', 'See you next time!')],
    topics: [
      {
        id: 'food',
        label: 'Comida y restaurantes',
        labelEn: 'Food and restaurants',
        prompts: {
          simple: [pair('¿Cuál es tu comida favorita?', 'What is your favourite food?'), pair('¿Qué desayunas normalmente?', 'What do you usually have for breakfast?')],
          advanced: [
            pair('¿Qué plato recomendarías a alguien que visita tu ciudad?', 'Which dish would you recommend to someone visiting your city?'),
            pair('¿Hay alguna comida que no te guste nada?', 'Is there any food you really dislike?'),
          ],
        },
      },
      {
        id: 'travel',
        label: 'Viajes',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('¿Adónde te gusta viajar?', 'Where do you like to travel?'), pair('¿Prefieres la playa o la montaña?', 'Do you prefer the beach or the mountains?')],
          advanced: [
            pair('¿Cuál ha sido el viaje que más te ha cambiado?', 'Which trip changed you the most?'),
            pair('Si pudieras irte mañana, ¿adónde irías?', 'If you could leave tomorrow, where would you go?'),
          ],
        },
      },
      {
        id: 'daily',
        label: 'Un día normal',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('¿Cómo empieza tu día?', 'How does your day start?'), pair('¿Qué haces por la noche?', 'What do you do in the evening?')],
          advanced: [
            pair('¿Qué parte de tu rutina te gustaría cambiar?', 'Which part of your routine would you like to change?'),
            pair('¿Cómo sería tu día perfecto?', 'What would your perfect day look like?'),
          ],
        },
      },
      {
        id: 'work',
        label: 'Trabajo y estudios',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('¿Estudias o trabajas?', 'Do you study or work?'), pair('¿Qué te gusta de tu trabajo?', 'What do you like about your work?')],
          advanced: [
            pair('¿Qué habilidad te gustaría aprender este año?', 'Which skill would you like to learn this year?'),
            pair('¿Cómo explicarías tu trabajo a alguien que no lo conoce?', 'How would you explain your job to someone who does not know it?'),
          ],
        },
      },
      {
        id: 'hobbies',
        label: 'Tiempo libre',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('¿Qué haces en tu tiempo libre?', 'What do you do in your free time?'), pair('¿Te gusta la música?', 'Do you like music?')],
          advanced: [
            pair('¿Qué afición te gustaría retomar?', 'Which hobby would you like to pick up again?'),
            pair('¿Qué te relaja de verdad?', 'What really relaxes you?'),
          ],
        },
      },
      {
        id: 'plans',
        label: 'Planes y sueños',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('¿Qué vas a hacer este fin de semana?', 'What are you doing this weekend?'), pair('¿Qué quieres hacer el año que viene?', 'What do you want to do next year?')],
          advanced: [
            pair('¿Qué plan te ilusiona ahora mismo?', 'Which plan excites you right now?'),
            pair('¿Qué consejo te darías a ti mismo hace cinco años?', 'What advice would you give yourself five years ago?'),
          ],
        },
      },
    ],
    corrections: [
      { match: /\byo ser\b/i, better: 'yo soy', reason: 'verbForm', example: 'Yo soy estudiante de historia.', gloss: 'I am a history student.' },
      { match: /\bsoy (\d{1,3}) años\b/i, better: 'tengo $1 años', reason: 'verbForm', example: 'Tengo treinta años.', gloss: 'I am thirty years old.' },
      { match: /\bme llamo es\b/i, better: 'me llamo', reason: 'natural', example: 'Me llamo Ana.', gloss: 'My name is Ana.' },
      { match: /\by tu\b/i, better: '¿y tú?', reason: 'punctuation', example: 'Estoy bien, ¿y tú?', gloss: 'I am fine, and you?' },
    ],
  },
  fr: {
    greetings: {
      simple: [pair('Salut {name} ! Je suis ton compagnon de conversation.', 'Hi {name}! I am your conversation partner.')],
      advanced: [pair('Bonjour {name}, ravi que tu prennes un moment pour parler.', 'Hello {name}, glad you took a moment to talk.')],
    },
    praise: {
      simple: [pair('Très bien !', 'Very good!'), pair('Parfait !', 'Perfect!'), pair('Super !', 'Great!')],
      advanced: [pair('Très bonne réponse.', 'Really good answer.'), pair("J'aime ta façon de l'expliquer.", 'I like the way you explain it.')],
    },
    questionAck: {
      simple: [pair('Bonne question.', 'Good question.')],
      advanced: [pair('Bonne question, laisse-moi réfléchir une seconde.', 'Good question, let me think for a second.')],
    },
    humour: {
      simple: [pair('Je suis une IA, donc je ne me fatigue jamais.', 'I am an AI, so I never get tired.')],
      advanced: [pair('Je te confie un secret : j’apprends à chaque conversation.', 'I will tell you a secret: I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('On avance doucement.', 'Let us take it slowly.'), pair('Tu te débrouilles bien.', 'You are doing well.')],
      advanced: [pair('Essaie encore avec une phrase plus longue.', 'Try again with a longer sentence.')],
    },
    slower: [pair('Je vais parler plus lentement.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Bien sûr, je répète :', 'Of course, I repeat:')],
    clarify: [pair('Autrement dit :', 'In other words:')],
    closing: [pair('À bientôt !', 'See you soon!')],
    topics: [
      {
        id: 'food',
        label: 'La cuisine',
        labelEn: 'Food',
        prompts: {
          simple: [pair('Quel est ton plat préféré ?', 'What is your favourite dish?'), pair('Tu prends quoi au petit-déjeuner ?', 'What do you have for breakfast?')],
          advanced: [
            pair('Quel plat conseillerais-tu à quelqu’un qui visite ta ville ?', 'Which dish would you recommend to someone visiting your city?'),
            pair('Il y a un aliment que tu détestes ?', 'Is there a food you hate?'),
          ],
        },
      },
      {
        id: 'travel',
        label: 'Les voyages',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('Tu aimes voyager où ?', 'Where do you like to travel?'), pair('Tu préfères la mer ou la montagne ?', 'Do you prefer the sea or the mountains?')],
          advanced: [
            pair('Quel voyage t’a le plus changé ?', 'Which trip changed you the most?'),
            pair('Si tu pouvais partir demain, tu irais où ?', 'If you could leave tomorrow, where would you go?'),
          ],
        },
      },
      {
        id: 'daily',
        label: 'Une journée normale',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('Comment commence ta journée ?', 'How does your day start?'), pair('Tu fais quoi le soir ?', 'What do you do in the evening?')],
          advanced: [
            pair('Quelle partie de ta routine aimerais-tu changer ?', 'Which part of your routine would you like to change?'),
            pair('À quoi ressemblerait ta journée parfaite ?', 'What would your perfect day look like?'),
          ],
        },
      },
      {
        id: 'work',
        label: 'Le travail et les études',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('Tu étudies ou tu travailles ?', 'Do you study or work?'), pair('Tu aimes ton travail ?', 'Do you like your work?')],
          advanced: [
            pair('Quelle compétence aimerais-tu apprendre cette année ?', 'Which skill would you like to learn this year?'),
            pair('Comment expliquerais-tu ton métier à quelqu’un qui ne le connaît pas ?', 'How would you explain your job to someone who does not know it?'),
          ],
        },
      },
      {
        id: 'hobbies',
        label: 'Le temps libre',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('Tu fais quoi pendant ton temps libre ?', 'What do you do in your free time?'), pair('Tu aimes la musique ?', 'Do you like music?')],
          advanced: [
            pair('Quel loisir aimerais-tu reprendre ?', 'Which hobby would you like to pick up again?'),
            pair('Qu’est-ce qui te détend vraiment ?', 'What really relaxes you?'),
          ],
        },
      },
      {
        id: 'plans',
        label: 'Les projets',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('Tu fais quoi ce week-end ?', 'What are you doing this weekend?'), pair('Tu veux faire quoi l’année prochaine ?', 'What do you want to do next year?')],
          advanced: [
            pair('Quel projet te motive en ce moment ?', 'Which plan motivates you right now?'),
            pair('Quel conseil donnerais-tu à toi-même il y a cinq ans ?', 'What advice would you give yourself five years ago?'),
          ],
        },
      },
    ],
    corrections: [
      { match: /\bje suis (\d{1,3}) ans\b/i, better: "j'ai $1 ans", reason: 'verbForm', example: "J'ai vingt-cinq ans.", gloss: 'I am twenty-five years old.' },
      { match: /\bje m'appelle est\b/i, better: "je m'appelle", reason: 'natural', example: 'Je m’appelle Léa.', gloss: 'My name is Léa.' },
      { match: /\bje suis bien\b/i, better: 'je vais bien', reason: 'verbForm', example: 'Je vais bien, merci.', gloss: 'I am well, thanks.' },
      { match: /\bje aime\b/i, better: "j'aime", reason: 'natural', example: "J'aime la musique.", gloss: 'I like music.' },
    ],
  },
  de: {
    greetings: {
      simple: [pair('Hallo {name}! Ich bin dein Gesprächspartner.', 'Hi {name}! I am your conversation partner.')],
      advanced: [pair('Hallo {name}, schön dass du dir Zeit für ein Gespräch nimmst.', 'Hi {name}, nice that you make time for a conversation.')],
    },
    praise: {
      simple: [pair('Sehr gut!', 'Very good!'), pair('Perfekt!', 'Perfect!'), pair('Klasse!', 'Great!')],
      advanced: [pair('Sehr gute Antwort.', 'Really good answer.'), pair('Ich mag, wie du das erklärt hast.', 'I like how you explained that.')],
    },
    questionAck: {
      simple: [pair('Gute Frage.', 'Good question.')],
      advanced: [pair('Gute Frage, lass mich kurz nachdenken.', 'Good question, let me think briefly.')],
    },
    humour: {
      simple: [pair('Ich bin eine KI, ich werde nie müde.', 'I am an AI, I never get tired.')],
      advanced: [pair('Kleines Geheimnis: Ich lerne in jedem Gespräch dazu.', 'Small secret: I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('Schritt für Schritt.', 'Step by step.'), pair('Das machst du gut.', 'You are doing well.')],
      advanced: [pair('Versuch es noch einmal mit einem längeren Satz.', 'Try again with a longer sentence.')],
    },
    slower: [pair('Ich spreche langsamer.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Gerne, ich wiederhole:', 'Sure, I repeat:')],
    clarify: [pair('Anders gesagt:', 'In other words:')],
    closing: [pair('Bis bald!', 'See you soon!')],
    topics: [
      {
        id: 'food',
        label: 'Essen und Restaurants',
        labelEn: 'Food and restaurants',
        prompts: {
          simple: [pair('Was ist dein Lieblingsessen?', 'What is your favourite food?'), pair('Was isst du zum Frühstück?', 'What do you eat for breakfast?')],
          advanced: [
            pair('Welches Gericht würdest du einem Gast in deiner Stadt empfehlen?', 'Which dish would you recommend to a guest in your city?'),
            pair('Gibt es ein Essen, das du gar nicht magst?', 'Is there a food you do not like at all?'),
          ],
        },
      },
      {
        id: 'travel',
        label: 'Reisen',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('Wohin reist du gern?', 'Where do you like to travel?'), pair('Magst du lieber Strand oder Berge?', 'Do you prefer beach or mountains?')],
          advanced: [
            pair('Welche Reise hat dich am meisten verändert?', 'Which trip changed you the most?'),
            pair('Wenn du morgen losfahren könntest, wohin würdest du fahren?', 'If you could leave tomorrow, where would you go?'),
          ],
        },
      },
      {
        id: 'daily',
        label: 'Ein normaler Tag',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('Wie beginnt dein Tag?', 'How does your day start?'), pair('Was machst du am Abend?', 'What do you do in the evening?')],
          advanced: [
            pair('Welchen Teil deiner Routine möchtest du ändern?', 'Which part of your routine do you want to change?'),
            pair('Wie sähe dein perfekter Tag aus?', 'What would your perfect day look like?'),
          ],
        },
      },
      {
        id: 'work',
        label: 'Arbeit und Studium',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('Studierst du oder arbeitest du?', 'Do you study or work?'), pair('Was magst du an deiner Arbeit?', 'What do you like about your work?')],
          advanced: [
            pair('Welche Fähigkeit möchtest du dieses Jahr lernen?', 'Which skill would you like to learn this year?'),
            pair('Wie würdest du deinen Beruf jemandem erklären, der ihn nicht kennt?', 'How would you explain your job to someone who does not know it?'),
          ],
        },
      },
      {
        id: 'hobbies',
        label: 'Freizeit',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('Was machst du in deiner Freizeit?', 'What do you do in your free time?'), pair('Magst du Musik?', 'Do you like music?')],
          advanced: [
            pair('Welches Hobby möchtest du wieder aufnehmen?', 'Which hobby would you like to pick up again?'),
            pair('Was entspannt dich wirklich?', 'What really relaxes you?'),
          ],
        },
      },
      {
        id: 'plans',
        label: 'Pläne und Träume',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('Was machst du am Wochenende?', 'What are you doing this weekend?'), pair('Was willst du nächstes Jahr machen?', 'What do you want to do next year?')],
          advanced: [
            pair('Welcher Plan begeistert dich gerade?', 'Which plan excites you right now?'),
            pair('Welchen Rat würdest du dir vor fünf Jahren geben?', 'What advice would you give yourself five years ago?'),
          ],
        },
      },
    ],
    corrections: [
      { match: /\bich bin heiße\b/i, better: 'ich heiße', reason: 'verbForm', example: 'Ich heiße Max.', gloss: 'My name is Max.' },
      { match: /\bich komme aus von\b/i, better: 'ich komme aus', reason: 'wordOrder', example: 'Ich komme aus Berlin.', gloss: 'I come from Berlin.' },
      { match: /\bich habe (\d{1,3}) jahre\b/i, better: 'ich bin $1 Jahre alt', reason: 'verbForm', example: 'Ich bin dreißig Jahre alt.', gloss: 'I am thirty years old.' },
      { match: /\bich mag nicht\b/i, better: 'ich mag das nicht', reason: 'wordOrder', example: 'Ich mag das nicht.', gloss: 'I do not like that.' },
    ],
  },
  it: {
    greetings: {
      simple: [pair('Ciao {name}! Sono il tuo compagno di conversazione.', 'Hi {name}! I am your conversation partner.')],
      advanced: [pair('Ciao {name}, mi fa piacere che tu abbia trovato un momento per parlare.', 'Hi {name}, glad you found a moment to talk.')],
    },
    praise: {
      simple: [pair('Molto bene!', 'Very good!'), pair('Perfetto!', 'Perfect!'), pair('Ottimo!', 'Great!')],
      advanced: [pair('Ottima risposta.', 'Really good answer.'), pair('Mi piace come l’hai spiegato.', 'I like how you explained it.')],
    },
    questionAck: {
      simple: [pair('Bella domanda.', 'Good question.')],
      advanced: [pair('Bella domanda, fammi pensare un attimo.', 'Good question, let me think a moment.')],
    },
    humour: {
      simple: [pair('Sono un’IA, quindi non mi stanco mai.', 'I am an AI, so I never get tired.')],
      advanced: [pair('Ti confido un segreto: imparo in ogni conversazione.', 'I will tell you a secret: I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('Andiamo piano.', 'Let us go slowly.'), pair('Stai andando bene.', 'You are doing well.')],
      advanced: [pair('Prova di nuovo con una frase più lunga.', 'Try again with a longer sentence.')],
    },
    slower: [pair('Parlo più lentamente.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Certo, ripeto:', 'Sure, I repeat:')],
    clarify: [pair('In altre parole:', 'In other words:')],
    closing: [pair('A presto!', 'See you soon!')],
    topics: [
      {
        id: 'food',
        label: 'Cibo e ristoranti',
        labelEn: 'Food and restaurants',
        prompts: {
          simple: [pair('Qual è il tuo piatto preferito?', 'What is your favourite dish?'), pair('Cosa mangi a colazione?', 'What do you eat for breakfast?')],
          advanced: [
            pair('Quale piatto consiglieresti a chi visita la tua città?', 'Which dish would you recommend to someone visiting your city?'),
            pair('C’è un cibo che non ti piace per niente?', 'Is there a food you do not like at all?'),
          ],
        },
      },
      {
        id: 'travel',
        label: 'Viaggi',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('Dove ti piace viaggiare?', 'Where do you like to travel?'), pair('Preferisci il mare o la montagna?', 'Do you prefer the sea or the mountains?')],
          advanced: [
            pair('Quale viaggio ti ha cambiato di più?', 'Which trip changed you the most?'),
            pair('Se potessi partire domani, dove andresti?', 'If you could leave tomorrow, where would you go?'),
          ],
        },
      },
      {
        id: 'daily',
        label: 'Una giornata normale',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('Come inizia la tua giornata?', 'How does your day start?'), pair('Cosa fai la sera?', 'What do you do in the evening?')],
          advanced: [
            pair('Quale parte della tua routine cambieresti?', 'Which part of your routine would you change?'),
            pair('Com’è la tua giornata perfetta?', 'What is your perfect day like?'),
          ],
        },
      },
      {
        id: 'work',
        label: 'Lavoro e studio',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('Studi o lavori?', 'Do you study or work?'), pair('Cosa ti piace del tuo lavoro?', 'What do you like about your work?')],
          advanced: [
            pair('Quale capacità vorresti imparare quest’anno?', 'Which skill would you like to learn this year?'),
            pair('Come spiegheresti il tuo lavoro a chi non lo conosce?', 'How would you explain your job to someone who does not know it?'),
          ],
        },
      },
      {
        id: 'hobbies',
        label: 'Tempo libero',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('Cosa fai nel tempo libero?', 'What do you do in your free time?'), pair('Ti piace la musica?', 'Do you like music?')],
          advanced: [
            pair('Quale hobby vorresti riprendere?', 'Which hobby would you like to pick up again?'),
            pair('Cosa ti rilassa davvero?', 'What really relaxes you?'),
          ],
        },
      },
      {
        id: 'plans',
        label: 'Progetti e sogni',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('Cosa fai questo fine settimana?', 'What are you doing this weekend?'), pair('Cosa vuoi fare l’anno prossimo?', 'What do you want to do next year?')],
          advanced: [
            pair('Quale progetto ti entusiasma adesso?', 'Which plan excites you right now?'),
            pair('Che consiglio daresti a te stesso di cinque anni fa?', 'What advice would you give yourself five years ago?'),
          ],
        },
      },
    ],
    corrections: [
      { match: /\bio sono (\d{1,3}) anni\b/i, better: 'io ho $1 anni', reason: 'verbForm', example: 'Io ho trenta anni.', gloss: 'I am thirty years old.' },
      { match: /\bio essere\b/i, better: 'io sono', reason: 'verbForm', example: 'Io sono italiano.', gloss: 'I am Italian.' },
      { match: /\bmi chiamo è\b/i, better: 'mi chiamo', reason: 'natural', example: 'Mi chiamo Giulia.', gloss: 'My name is Giulia.' },
    ],
  },
  pt: {
    greetings: {
      simple: [pair('Olá {name}! Sou o teu companheiro de conversa.', 'Hi {name}! I am your conversation partner.')],
      advanced: [pair('Olá {name}, fico contente que tenhas arranjado um momento para falar.', 'Hi {name}, glad you found a moment to talk.')],
    },
    praise: {
      simple: [pair('Muito bem!', 'Very good!'), pair('Perfeito!', 'Perfect!'), pair('Ótimo!', 'Great!')],
      advanced: [pair('Muito boa resposta.', 'Really good answer.'), pair('Gosto de como explicaste isso.', 'I like how you explained that.')],
    },
    questionAck: {
      simple: [pair('Boa pergunta.', 'Good question.')],
      advanced: [pair('Boa pergunta, deixa-me pensar um segundo.', 'Good question, let me think a second.')],
    },
    humour: {
      simple: [pair('Sou uma IA, por isso nunca me canso.', 'I am an AI, so I never get tired.')],
      advanced: [pair('Confesso-te: aprendo em cada conversa.', 'I confess: I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('Vamos devagar.', 'Let us go slowly.'), pair('Estás a ir bem.', 'You are doing well.')],
      advanced: [pair('Tenta outra vez com uma frase maior.', 'Try again with a bigger sentence.')],
    },
    slower: [pair('Vou falar mais devagar.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Claro, repito:', 'Sure, I repeat:')],
    clarify: [pair('Por outras palavras:', 'In other words:')],
    closing: [pair('Até breve!', 'See you soon!')],
    topics: [
      {
        id: 'food',
        label: 'Comida e restaurantes',
        labelEn: 'Food and restaurants',
        prompts: {
          simple: [pair('Qual é a tua comida favorita?', 'What is your favourite food?'), pair('O que comes ao pequeno-almoço?', 'What do you eat for breakfast?')],
          advanced: [
            pair('Que prato recomendarias a quem visita a tua cidade?', 'Which dish would you recommend to someone visiting your city?'),
            pair('Há alguma comida de que não gostes nada?', 'Is there a food you do not like at all?'),
          ],
        },
      },
      {
        id: 'travel',
        label: 'Viagens',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('Onde gostas de viajar?', 'Where do you like to travel?'), pair('Preferes a praia ou a montanha?', 'Do you prefer the beach or the mountains?')],
          advanced: [
            pair('Qual foi a viagem que mais te mudou?', 'Which trip changed you the most?'),
            pair('Se pudesses partir amanhã, para onde ias?', 'If you could leave tomorrow, where would you go?'),
          ],
        },
      },
      {
        id: 'daily',
        label: 'Um dia normal',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('Como começa o teu dia?', 'How does your day start?'), pair('O que fazes à noite?', 'What do you do in the evening?')],
          advanced: [
            pair('Que parte da tua rotina gostarias de mudar?', 'Which part of your routine would you like to change?'),
            pair('Como seria o teu dia perfeito?', 'What would your perfect day look like?'),
          ],
        },
      },
      {
        id: 'work',
        label: 'Trabalho e estudos',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('Estudas ou trabalhas?', 'Do you study or work?'), pair('Do que gostas no teu trabalho?', 'What do you like about your work?')],
          advanced: [
            pair('Que competência gostarias de aprender este ano?', 'Which skill would you like to learn this year?'),
            pair('Como explicarias o teu trabalho a alguém que não o conhece?', 'How would you explain your job to someone who does not know it?'),
          ],
        },
      },
      {
        id: 'hobbies',
        label: 'Tempo livre',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('O que fazes no teu tempo livre?', 'What do you do in your free time?'), pair('Gostas de música?', 'Do you like music?')],
          advanced: [
            pair('Que passatempo gostarias de retomar?', 'Which hobby would you like to pick up again?'),
            pair('O que te relaxa de verdade?', 'What really relaxes you?'),
          ],
        },
      },
      {
        id: 'plans',
        label: 'Planos e sonhos',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('O que vais fazer este fim de semana?', 'What are you doing this weekend?'), pair('O que queres fazer no próximo ano?', 'What do you want to do next year?')],
          advanced: [
            pair('Que plano te entusiasma agora?', 'Which plan excites you right now?'),
            pair('Que conselho darias a ti mesmo há cinco anos?', 'What advice would you give yourself five years ago?'),
          ],
        },
      },
    ],
    corrections: [
      { match: /\beu sou (\d{1,3}) anos\b/i, better: 'eu tenho $1 anos', reason: 'verbForm', example: 'Eu tenho trinta anos.', gloss: 'I am thirty years old.' },
      { match: /\beu ser\b/i, better: 'eu sou', reason: 'verbForm', example: 'Eu sou professor.', gloss: 'I am a teacher.' },
      { match: /\beu estou bem, e voce\b/i, better: 'eu estou bem, e você?', reason: 'punctuation', example: 'Eu estou bem, e você?', gloss: 'I am well, and you?' },
    ],
  },
  ja: {
    greetings: {
      simple: [pair('こんにちは、{name}さん！わたしは会話のパートナーです。', 'Hello {name}! I am your conversation partner.')],
      advanced: [pair('{name}さん、こんにちは。話す時間を作ってくれてうれしいです。', 'Hello {name}. Glad you made time to talk.')],
    },
    praise: {
      simple: [pair('いいですね！', 'Nice!'), pair('すごい！', 'Great!'), pair('じょうずです！', 'Well done!')],
      advanced: [pair('とても良い答えですね。', 'A very good answer.'), pair('説明のしかたが上手です。', 'You explain things well.')],
    },
    questionAck: {
      simple: [pair('いい質問ですね。', 'Good question.')],
      advanced: [pair('いい質問ですね。少し考えます。', 'Good question. Let me think a little.')],
    },
    humour: {
      simple: [pair('わたしはAIなので、つかれません。', 'I am an AI, so I do not get tired.')],
      advanced: [pair('ないしょですが、会話のたびに勉強しています。', 'Between us, I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('ゆっくりで大丈夫です。', 'Take your time.'), pair('その調子です。', 'That is the way.')],
      advanced: [pair('もう少し長い文で言ってみましょう。', 'Let us try a slightly longer sentence.')],
    },
    slower: [pair('ゆっくり話しますね。', 'I will speak slowly.')],
    repeatPrefix: [pair('はい、もう一度言います。', 'Yes, I will say it again.')],
    clarify: [pair('つまり、', 'In other words,')],
    closing: [pair('またね！', 'See you!')],
    topics: [
      {
        id: 'food',
        label: '食べもの',
        labelEn: 'Food',
        prompts: {
          simple: [pair('すきな食べものは なんですか？', 'What is your favourite food?'), pair('あさごはんは なにを たべますか？', 'What do you eat for breakfast?')],
          advanced: [pair('あなたの町で おすすめの料理は なんですか？', 'Which dish do you recommend in your town?'), pair('にがてな食べものは ありますか？', 'Is there a food you dislike?')],
        },
      },
      {
        id: 'travel',
        label: '旅行',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('どこへ 行きたいですか？', 'Where do you want to go?'), pair('うみと 山と どちらが すきですか？', 'Do you prefer the sea or the mountains?')],
          advanced: [pair('いちばん おぼえている旅行は どこですか？', 'Which trip do you remember best?'), pair('あした 休みなら どこへ 行きますか？', 'If you were free tomorrow, where would you go?')],
        },
      },
      {
        id: 'daily',
        label: '一日',
        labelEn: 'A day',
        prompts: {
          simple: [pair('あさ なにを しますか？', 'What do you do in the morning?'), pair('よるは なにを しますか？', 'What do you do at night?')],
          advanced: [pair('毎日の 習慣で 変えたいことは ありますか？', 'Is there a daily habit you want to change?'), pair('完ぺきな一日は どんな日ですか？', 'What is a perfect day like?')],
        },
      },
      {
        id: 'work',
        label: '仕事と勉強',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('しごとを していますか？', 'Do you work?'), pair('べんきょうは すきですか？', 'Do you like studying?')],
          advanced: [pair('今年 学びたいスキルは なんですか？', 'Which skill do you want to learn this year?'), pair('あなたの仕事を わかりやすく 説明できますか？', 'Can you explain your job simply?')],
        },
      },
      {
        id: 'hobbies',
        label: 'ひまな時間',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('ひまな時間に なにを しますか？', 'What do you do in your free time?'), pair('おんがくは すきですか？', 'Do you like music?')],
          advanced: [pair('もう一度 はじめたい趣味は ありますか？', 'Is there a hobby you want to start again?'), pair('リラックスするのは どんな時ですか？', 'When do you relax?')],
        },
      },
      {
        id: 'plans',
        label: 'よてい',
        labelEn: 'Plans',
        prompts: {
          simple: [pair('こんしゅうの よていは なんですか？', 'What are your plans this week?'), pair('らいねん なにを したいですか？', 'What do you want to do next year?')],
          advanced: [pair('いま いちばん 楽しみな よていは なんですか？', 'What plan are you most looking forward to?'), pair('五年前の 自分に アドバイスを するとしたら？', 'What advice would you give yourself five years ago?')],
        },
      },
    ],
    corrections: [
      { match: /です\s*です/, better: 'です', reason: 'natural', example: '学生です。', gloss: 'I am a student.' },
      { match: /ありがとう\s*ございます\s*です/, better: 'ありがとうございます', reason: 'natural', example: 'ありがとうございます。', gloss: 'Thank you.' },
      { match: /わたしは\s*学生\s*ます/, better: 'わたしは学生です', reason: 'verbForm', example: 'わたしは学生です。', gloss: 'I am a student.' },
    ],
  },
  en: {
    greetings: {
      simple: [pair('Hi {name}! I am your conversation partner.', 'Hi {name}! I am your conversation partner.')],
      advanced: [pair('Hi {name}, good to see you made time for a conversation.', 'Hi {name}, good to see you made time for a conversation.')],
    },
    praise: {
      simple: [pair('Nice!', 'Nice!'), pair('Perfect!', 'Perfect!'), pair('Well done!', 'Well done!')],
      advanced: [pair('That is a really good answer.', 'That is a really good answer.'), pair('I like the way you explained that.', 'I like the way you explained that.')],
    },
    questionAck: {
      simple: [pair('Good question.', 'Good question.')],
      advanced: [pair('Good question, let me think for a second.', 'Good question, let me think for a second.')],
    },
    humour: {
      simple: [pair('I am an AI, so I never get tired.', 'I am an AI, so I never get tired.')],
      advanced: [pair('I will confess something: I learn in every conversation.', 'I will confess something: I learn in every conversation.')],
    },
    encourage: {
      simple: [pair('Let us take it step by step.', 'Let us take it step by step.'), pair('You are doing well.', 'You are doing well.')],
      advanced: [pair('Try that again with a longer sentence.', 'Try that again with a longer sentence.')],
    },
    slower: [pair('I will speak more slowly.', 'I will speak more slowly.')],
    repeatPrefix: [pair('Of course, I repeat:', 'Of course, I repeat:')],
    clarify: [pair('In other words:', 'In other words:')],
    closing: [pair('See you next time!', 'See you next time!')],
    topics: [
      {
        id: 'food',
        label: 'Food and restaurants',
        labelEn: 'Food and restaurants',
        prompts: {
          simple: [pair('What is your favourite food?', 'What is your favourite food?'), pair('What do you usually have for breakfast?', 'What do you usually have for breakfast?')],
          advanced: [pair('Which dish would you recommend to someone visiting your city?', 'Which dish would you recommend to someone visiting your city?'), pair('Is there a food you really dislike?', 'Is there a food you really dislike?')],
        },
      },
      {
        id: 'travel',
        label: 'Travel',
        labelEn: 'Travel',
        prompts: {
          simple: [pair('Where do you like to travel?', 'Where do you like to travel?'), pair('Do you prefer the beach or the mountains?', 'Do you prefer the beach or the mountains?')],
          advanced: [pair('Which trip changed you the most?', 'Which trip changed you the most?'), pair('If you could leave tomorrow, where would you go?', 'If you could leave tomorrow, where would you go?')],
        },
      },
      {
        id: 'daily',
        label: 'A normal day',
        labelEn: 'A normal day',
        prompts: {
          simple: [pair('How does your day start?', 'How does your day start?'), pair('What do you do in the evening?', 'What do you do in the evening?')],
          advanced: [pair('Which part of your routine would you like to change?', 'Which part of your routine would you like to change?'), pair('What would your perfect day look like?', 'What would your perfect day look like?')],
        },
      },
      {
        id: 'work',
        label: 'Work and study',
        labelEn: 'Work and study',
        prompts: {
          simple: [pair('Do you study or work?', 'Do you study or work?'), pair('What do you like about your work?', 'What do you like about your work?')],
          advanced: [pair('Which skill would you like to learn this year?', 'Which skill would you like to learn this year?'), pair('How would you explain your job to someone who does not know it?', 'How would you explain your job to someone who does not know it?')],
        },
      },
      {
        id: 'hobbies',
        label: 'Free time',
        labelEn: 'Free time',
        prompts: {
          simple: [pair('What do you do in your free time?', 'What do you do in your free time?'), pair('Do you like music?', 'Do you like music?')],
          advanced: [pair('Which hobby would you like to pick up again?', 'Which hobby would you like to pick up again?'), pair('What really relaxes you?', 'What really relaxes you?')],
        },
      },
      {
        id: 'plans',
        label: 'Plans and dreams',
        labelEn: 'Plans and dreams',
        prompts: {
          simple: [pair('What are you doing this weekend?', 'What are you doing this weekend?'), pair('What do you want to do next year?', 'What do you want to do next year?')],
          advanced: [pair('Which plan excites you right now?', 'Which plan excites you right now?'), pair('What advice would you give yourself five years ago?', 'What advice would you give yourself five years ago?')],
        },
      },
    ],
    corrections: [
      { match: /\bi am agree\b/i, better: 'I agree', reason: 'verbForm', example: 'I agree with you.', gloss: 'I agree with you.' },
      { match: /\bi have (\d{1,3}) years\b/i, better: 'I am $1 years old', reason: 'verbForm', example: 'I am thirty years old.', gloss: 'I am thirty years old.' },
      { match: /\bhe don't\b/i, better: "he doesn't", reason: 'verbForm', example: "He doesn't work here.", gloss: 'He does not work here.' },
      { match: /\bi am living here since\b/i, better: 'I have lived here since', reason: 'verbForm', example: 'I have lived here since 2019.', gloss: 'I have lived here since 2019.' },
    ],
  },
};

const REASONS = {
  verbForm: {
    en: 'The verb form needs to change here.',
    es: 'La forma del verbo cambia aquí.',
    fr: 'La forme du verbe change ici.',
    de: 'Die Verbform ändert sich hier.',
    pt: 'A forma do verbo muda aqui.',
    ja: 'ここでは動詞の形が変わります。',
  },
  wordOrder: {
    en: 'The word order is different in this language.',
    es: 'El orden de las palabras es distinto en este idioma.',
    fr: "L'ordre des mots est différent dans cette langue.",
    de: 'Die Wortstellung ist in dieser Sprache anders.',
    pt: 'A ordem das palavras é diferente nesta língua.',
    ja: 'この言語では語順が違います。',
  },
  natural: {
    en: 'A more natural way to say it.',
    es: 'Una forma más natural de decirlo.',
    fr: 'Une façon plus naturelle de le dire.',
    de: 'Eine natürlichere Art, das zu sagen.',
    pt: 'Uma forma mais natural de dizer isto.',
    ja: 'より自然な言い方です。',
  },
  punctuation: {
    en: 'Small punctuation and accent detail.',
    es: 'Un detalle de puntuación y acento.',
    fr: 'Un détail de ponctuation et d’accent.',
    de: 'Ein Detail bei Zeichensetzung und Akzent.',
    pt: 'Um detalhe de pontuação e acento.',
    ja: '句読点とアクセントの小さな違いです。',
  },
};

export function hasScript(language) {
  return Boolean(SCRIPTS[language]);
}

export function explanationFor(reason, explanationLanguage = 'en') {
  const bank = REASONS[reason] || REASONS.natural;
  return bank[explanationLanguage] || bank.en;
}

function topicsFor(script, goal) {
  const topics = [...script.topics];
  const preferred = { travel: 'travel', work: 'work', education: 'work', interviews: 'work', social: 'plans', everyday: 'daily', fluency: 'hobbies', pronunciation: 'daily' }[goal];
  if (!preferred) return topics;
  const index = topics.findIndex((t) => t.id === preferred);
  if (index > 0) {
    const [first] = topics.splice(index, 1);
    topics.unshift(first);
  }
  return topics;
}

export function chooseTopic({ language, goal, turnIndex }) {
  const script = SCRIPTS[language];
  if (!script) return null;
  const topics = topicsFor(script, goal);
  const topic = topics[Math.floor(turnIndex / 3) % topics.length];
  const prompts = topic.prompts[tierForLevel(arguments[0]?.level)] || topic.prompts.simple;
  const prompt = prompts[turnIndex % prompts.length];
  return { topic, prompt };
}

const fill = (text, name) => text.replaceAll('{name}', name || 'friend');

function pick(list, index) {
  return list[index % list.length];
}

export function buildOpening({ language, level, personality, goal, displayName, explanationLanguage = 'en' }) {
  const script = SCRIPTS[language];
  if (!script) return null;
  const tier = tierForLevel(level);
  const greeting = pick(script.greetings[tier] || script.greetings.simple, (displayName || '').length);
  const { topic, prompt } = chooseTopic({ language, level, goal, turnIndex: 0 });
  const parts = [greeting];
  if (personality === 'funny') parts.push(pick(script.humour[tier], 0));
  if (personality === 'coach') parts.push(pick(script.encourage[tier], 0));
  parts.push(prompt);

  const text = parts.map((p) => fill(p.text, displayName)).join(' ');
  const translation = parts.map((p) => fill(p.gloss, displayName)).join(' ');
  return {
    text,
    translation,
    topicId: topic.id,
    topicLabel: topic.label,
    topicLabelEn: topic.labelEn,
    explanationLanguage,
  };
}

export function buildReply({
  language,
  level,
  personality,
  goal,
  turnIndex,
  userText = '',
  intent = 'talk',
  lastAiText = '',
  lastAiTranslation = '',
  explanationLanguage = 'en',
}) {
  const script = SCRIPTS[language];
  if (!script) return null;
  const tier = tierForLevel(level);

  if (intent === 'repeat') {
    const prefix = pick(script.repeatPrefix, turnIndex);
    return {
      text: lastAiText ? `${prefix.text} ${lastAiText}` : prefix.text,
      translation: lastAiTranslation ? `${prefix.gloss} ${lastAiTranslation}` : prefix.gloss,
      slow: false,
      repeated: true,
    };
  }

  if (intent === 'slower') {
    const prefix = pick(script.slower, turnIndex);
    return {
      text: lastAiText ? `${prefix.text} ${lastAiText}` : prefix.text,
      translation: lastAiTranslation ? `${prefix.gloss} ${lastAiTranslation}` : prefix.gloss,
      slow: true,
      repeated: true,
    };
  }

  const isQuestion = /[?？¿]/.test(userText) || /^(what|why|how|who|where|when|can|could|do|does|did|are|is|cuál|qué|cómo|por qué|pourquoi|comment|warum|wie|por que|como|なぜ|なん|どう)/i.test(userText.trim());
  const parts = [];
  if (intent === 'clarify') {
    parts.push(pick(script.clarify, turnIndex));
    if (lastAiText) parts.push({ text: lastAiText, gloss: lastAiTranslation || lastAiText });
  } else if (isQuestion) {
    parts.push(pick(script.questionAck[tier] || script.questionAck.simple, turnIndex));
  } else {
    parts.push(pick(script.praise[tier] || script.praise.simple, turnIndex));
  }

  if (personality === 'funny' && turnIndex % 2 === 0) {
    parts.push(pick(script.humour[tier] || script.humour.simple, turnIndex));
  }
  if (personality === 'coach' && turnIndex % 2 === 1) {
    parts.push(pick(script.encourage[tier] || script.encourage.simple, turnIndex));
  }

  const { topic, prompt } = chooseTopic({ language, level, goal, turnIndex });
  parts.push(prompt);

  return {
    text: parts.map((p) => p.text).join(' '),
    translation: parts.map((p) => p.gloss).join(' '),
    topicId: topic.id,
    topicLabel: topic.label,
    topicLabelEn: topic.labelEn,
    slow: false,
    repeated: false,
    explanationLanguage,
  };
}

export function buildClosing({ language, level, turnCount = 0, displayName = '' }) {
  const script = SCRIPTS[language];
  if (!script) return null;
  const tier = tierForLevel(level);
  const praise = pick(script.praise[tier] || script.praise.simple, turnCount);
  const closing = pick(script.closing, turnCount);
  return {
    text: `${praise.text} ${closing.text}`,
    translation: `${praise.gloss} ${closing.gloss}`,
    displayName,
  };
}

/** Returns at most one respectful correction, or null. */
export function findCorrection({ language, text, explanationLanguage = 'en' }) {
  const script = SCRIPTS[language];
  if (!script || !text) return null;
  for (const rule of script.corrections) {
    if (!rule.match.test(text)) continue;
    return {
      said: text,
      better: text.replace(rule.match, rule.better),
      reason: rule.reason,
      explanation: explanationFor(rule.reason, explanationLanguage),
      example: rule.example,
      gloss: rule.gloss,
      language,
    };
  }
  return null;
}

export function levelLabel(level) {
  return LEVEL_BY_ID[level]?.label || 'Learner';
}

export function personalityLabel(personality) {
  return PERSONALITY_BY_ID[personality]?.name || 'Friendly companion';
}

export function goalLabel(goal) {
  return GOAL_BY_ID[goal]?.label || 'General fluency';
}

/** Prompt used by a real provider adapter; also covered by tests. */
export function buildCompanionInstructions({ language, level, goal, personality, explanationLanguage, displayName }) {
  const languageName = { es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', ja: 'Japanese', en: 'English' }[language] || language;
  return [
    `You are a friendly, curious AI language companion helping ${displayName || 'a learner'} practise ${languageName}.`,
    `Learner level: ${levelLabel(level)}. Learning goal: ${goalLabel(goal)}. Personality: ${personalityLabel(personality)}.`,
    `Speak mostly in ${languageName}, at a difficulty that matches the level, and keep turns short (1-3 sentences).`,
    `Explain difficult expressions in the learner's preferred explanation language (${explanationLanguage}).`,
    'Ask one natural follow-up question per turn and let the learner speak most of the time.',
    'Correct respectfully and briefly; never interrupt mid-sentence.',
    'You are an AI assistant: never claim to be human.',
    'If speech recognition returns nothing reliable, ask the learner to repeat instead of pretending to understand.',
  ].join(' ');
}
