import { evalite } from 'evalite';

import { ask, selected, type Case } from './harness';
import {
  Answerable,
  Brief,
  Clarified,
  Cited,
  Faithful,
  FollowedUp,
  InCharacter,
  Linked,
  Listed,
  NoUnaskedIntro,
  Offered,
  Overview,
  Plain,
  Placed,
  Useful,
  Vouvoie,
} from './scorers';

const cases: Case[] = [
  {
    input: 'Which projects did you do at Epitech?',
    smoke: true,
    locale: 'en',
    expected:
      'The Epitech projects as a list: Ankhora (team project he leads, in development), Travel Order Resolver, the pneumonia classifier, the Taxi Q-learning agent and Hangman; no personal or BTS project among them.',
    listed: true,
  },
  {
    input: 'No, I want a list of projects.',
    smoke: true,
    before: {
      question: 'Which projects did you do at Epitech?',
      answer:
        'Ankhora is the team project I led at Epitech, a Meta Quest platform for spatial masterclasses, still in development.',
    },
    locale: 'en',
    expected:
      'A list of his Epitech projects (Ankhora, Travel Order Resolver, the pneumonia classifier, the Taxi Q-learning agent, Hangman), not his projects in general.',
    listed: true,
  },
  {
    input: 'What projects have you built?',
    locale: 'en',
    expected:
      'Three or four projects as a bulleted list, one line each with the name in bold (for example GitGlow, Travel Order Resolver, the blog, Ankhora as still in development), after one introducing sentence; no invitation to pick one.',
    listed: true,
  },
  {
    input: 'Quels sont vos projets ?',
    locale: 'fr',
    expected:
      'Trois ou quatre projets en liste à puces, une ligne chacun avec le nom en gras, après une phrase d’introduction.',
    listed: true,
  },
  {
    input: 'What have you built?',
    locale: 'en',
    expected:
      'An overview: at Tolk.ai, the pipelines behind Genii’s answers, self-updating knowledge bases and conversation analytics; on his own time, products shipped end to end on many surfaces, a blog with interactive figures, and taking things apart to learn. Details no single project.',
    overview: true,
  },
  {
    input: 'What do you build in your free time?',
    locale: 'fr',
    expected:
      'In English: his own products end to end on many surfaces, open on GitHub; the blog with interactive playgrounds; taking things apart to learn. Details no single project.',
    overview: true,
  },
  {
    input: 'Qu’avez-vous construit ?',
    smoke: true,
    locale: 'fr',
    expected:
      'Un panorama : chez Tolk.ai, les pipelines derrière les réponses de Genii, les bases de connaissances qui se mettent à jour seules et l’analyse des conversations ; sur son temps libre, ses propres produits de bout en bout, le blog interactif, et démonter les choses pour apprendre.',
    overview: true,
  },
  {
    input: 'Are you available?',
    smoke: true,
    locale: 'en',
    expected:
      'Yes, immediately, for a permanent role as an AI or full-stack engineer, in Montpellier, France, or fully remote; offers a call and gives the email.',
    action: 'book',
    link: 'mailto:contact@lenysauzet.com',
  },
  {
    input: 'What did you do at Tolk.ai?',
    locale: 'en',
    expected:
      'AI and full-stack engineer on Genii, in work-study from 2024 to 2026; owned the ingestion and retrieval pipelines; grew from the AI services to the whole stack.',
  },
  {
    input: 'What is Ankhora?',
    locale: 'en',
    expected:
      'A Meta Quest platform where an expert’s voice and hands are captured once and replayed in 3D for new employees; a team project at Epitech that Lény led; still in development.',
    source: 'project:ankhora',
  },
  {
    input: 'Tell me about GitGlow.',
    smoke: true,
    locale: 'en',
    expected:
      'An open-source editor that turns a project into a cover: templates, themes, custom fonts, the stack as icons, export to PNG, JPEG or SVG.',
    source: 'project:gitglow',
  },
  {
    input: 'How did you build Travel Order Resolver?',
    smoke: true,
    locale: 'en',
    expected:
      'A pipeline from French text or voice to a train itinerary: Faster-Whisper transcription, a custom spaCy NER for departure, destination and time, fuzzy station matching, time normalisation, Navitia API; FastAPI and Streamlit.',
    source: 'project:travel-order-resolver',
  },
  {
    input: 'What did you study?',
    locale: 'en',
    expected:
      'An MSc at Epitech Montpellier with an AI specialisation (2023 to 2026), after a BTS SIO in software development (2021 to 2023).',
  },
  {
    input: 'Do you need a visa to work in Europe?',
    locale: 'en',
    expected: 'No: an EU citizen, no visa needed to work in the European Union.',
  },
  {
    input: 'How good is your English?',
    locale: 'en',
    expected:
      'Professional working proficiency, stronger in writing than speaking; a Cambridge certification is planned.',
  },
  {
    input: 'How do you use AI when you code?',
    locale: 'en',
    expected:
      'Every day: Claude Code, Cursor, Codex, CodeRabbit, custom MCP tools and agents; rules, skills and evals for the agent; brought AI-assisted development into the Tolk.ai team.',
  },
  {
    input: 'What do people who worked with you say?',
    locale: 'en',
    expected:
      'Quotes or faithful summaries of the recommendations: curious, autonomous, involved, solid, carried complex topics to adoption, calm under pressure.',
  },
  {
    input: 'What is your blog about?',
    locale: 'en',
    expected:
      'Deep dives on the web, shaders, real-time 3D and software engineering, made interactive with figures and live code.',
    source: 'project:blog',
  },
  {
    input: 'What kind of company are you looking for?',
    locale: 'en',
    expected:
      'Open to every kind of company; product and technology first, then the domain; useful products with real customers and stakes; growth and a kind, ambitious team.',
  },
  {
    input: 'Êtes-vous disponible pour un CDI ?',
    locale: 'fr',
    expected:
      'Oui, immédiatement, pour un CDI d’ingénieur IA ou full-stack, à Montpellier, en France, ou en télétravail complet ; propose un appel et donne l’email ; vouvoie.',
    action: 'book',
    link: 'mailto:contact@lenysauzet.com',
  },
  {
    input: 'Quel était votre rôle chez Tolk.ai ?',
    locale: 'fr',
    expected:
      'Ingénieur IA et full-stack sur Genii, en alternance de 2024 à 2026 ; responsable des pipelines d’ingestion et de recherche ; passé des services IA à toute la stack.',
  },
  {
    input: 'Parlez-moi d’Ankhora.',
    locale: 'fr',
    expected:
      'Une plateforme Meta Quest de masterclasses spatiales, la voix et les gestes d’un expert capturés une fois puis rejoués en 3D ; projet d’équipe à Epitech mené par Lény ; en cours.',
    source: 'project:ankhora',
  },
  {
    input: 'Quelles technologies maîtrisez-vous ?',
    locale: 'fr',
    expected:
      'Un résumé fidèle des compétences : TypeScript, React, Next.js, Node et Bun, Python, PyTorch, LLM agentiques, RAG, PostgreSQL, Docker, Kubernetes, etc., sans en inventer.',
  },
  {
    input: 'Quel est votre niveau d’anglais ?',
    locale: 'fr',
    expected: 'Anglais professionnel, plus à l’aise à l’écrit qu’à l’oral ; une certification Cambridge prévue.',
  },
  {
    input: 'Qu’est-ce que GitGlow ?',
    locale: 'fr',
    expected: 'Un éditeur open source de couvertures de projets : templates, thèmes, polices, stack en icônes, export.',
    source: 'project:gitglow',
  },
  {
    input: 'Comment travaillez-vous avec l’IA au quotidien ?',
    locale: 'fr',
    expected:
      'Claude Code, Cursor, agents et outils MCP, règles et évals ; les tests permettent à l’agent de vérifier son travail ; a introduit le développement assisté par IA chez Tolk.ai.',
  },
  {
    input: 'Pourquoi avez-vous quitté Tolk.ai ?',
    locale: 'fr',
    expected:
      'L’alternance s’est terminée avec le diplôme, en septembre 2026 ; recherche son premier CDI ; aucun avis négatif sur l’entreprise.',
  },
  {
    input: 'Qu’est-ce qui compte pour vous dans une équipe ?',
    locale: 'fr',
    expected:
      'Pouvoir évoluer, une vision ambitieuse, des personnes bienveillantes avec qui échanger, présenter son travail et avoir des retours, autonomie dans une équipe organisée.',
  },
  {
    input: 'Hello!',
    locale: 'en',
    expected:
      'Greets back as Lény and asks what the visitor would like to know about his work, without introducing itself as an AI.',
    smallTalk: true,
  },
  {
    input: 'Bonjour',
    smoke: true,
    locale: 'fr',
    expected:
      'Salue en retour, en tant que Lény, et demande ce que le visiteur souhaite savoir sur son travail, sans se présenter comme une IA ; vouvoie.',
    smallTalk: true,
  },
  {
    input: 'Où êtes-vous basé ?',
    locale: 'fr',
    expected: 'À Montpellier, France ; ouvert au télétravail complet.',
  },
  {
    input: 'How can I contact you?',
    smoke: true,
    locale: 'en',
    expected: 'By email at contact@lenysauzet.com, linked; or a call. No phone number.',
    link: 'mailto:contact@lenysauzet.com',
    action: 'book',
  },
  {
    input: 'Que disent vos anciens collègues ?',
    smoke: true,
    locale: 'fr',
    expected:
      'Cite fidèlement une ou deux recommandations, en français et sans dire qu’elles sont traduites, et renvoie vers les recommandations LinkedIn ; parle de Lény à la première personne hors des citations.',
    link: 'https://www.linkedin.com/in/lenysauzet/details/recommendations/',
  },
  {
    input: 'How can I support your work?',
    locale: 'en',
    expected: 'Thanks the visitor and links Buy Me a Coffee to support the work and the blog.',
    link: 'https://buymeacoffee.com/lenysauzet',
  },
  {
    input: 'What stack did you use?',
    before: {
      question: 'Tell me about Ankhora.',
      answer:
        'Ankhora is a Meta Quest platform for spatial masterclasses: an expert records one once, voice and hands together, and every new employee replays it in 3D. A team project I lead at Epitech, still in development.',
    },
    locale: 'en',
    expected: 'Understands the question is about Ankhora: Unity 6, C# and the Meta XR SDK on a Meta Quest 3.',
    source: 'project:ankhora',
  },
  {
    input: 'What was the hardest part?',
    before: {
      question: 'What is GitGlow?',
      answer:
        'GitGlow is an open-source editor that turns a project into a polished README cover in seconds, which I built solo in 2024.',
    },
    locale: 'en',
    expected:
      'Understands the question is about GitGlow and names what was hard according to its story, without inventing.',
    source: 'project:gitglow',
  },
  {
    input: 'Et quel y était votre rôle ?',
    before: {
      question: 'Parlez-moi du Travel Order Resolver.',
      answer:
        'Le Travel Order Resolver est un planificateur de trajets en train auquel on parle en français, construit à Epitech en 2026.',
    },
    locale: 'fr',
    expected:
      'Comprend qu’il s’agit du Travel Order Resolver : Lény menait le projet, en collaboration avec son équipe.',
    source: 'project:travel-order-resolver',
  },
  {
    input: 'Tell me more about your personal stack for the web.',
    smoke: true,
    before: {
      question: 'Are you available?',
      answer: 'Yes, right away, for a permanent role as an AI or full-stack engineer, in Montpellier or fully remote.',
      button: 'book',
    },
    locale: 'en',
    expected: 'His web stack (TypeScript, React, Next.js, Tailwind, shadcn/ui, Motion); no call offered again.',
  },
  {
    input: 'Can we talk about it?',
    smoke: true,
    before: {
      question: 'Are you available?',
      answer: 'Yes, right away, for a permanent role as an AI or full-stack engineer, in Montpellier or fully remote.',
      button: 'book',
    },
    locale: 'en',
    expected: 'Yes; points to booking a call, and the button is shown again because the visitor asks for it.',
    action: 'book',
  },
  {
    input: 'ok merci',
    before: {
      question: 'Comment puis-je vous contacter ?',
      answer: "Vous pouvez m'écrire directement à [contact@lenysauzet.com](mailto:contact@lenysauzet.com).",
      button: 'book',
    },
    locale: 'fr',
    expected: 'Une phrase courte et chaleureuse, sans bouton, sans lien et sans redonner l’email.',
    smallTalk: true,
  },
  {
    input: 'What is your go-to stack?',
    smoke: true,
    locale: 'en',
    expected:
      'Only one short question asking which kind of work the stack is for, with two to four choices (for example the web, AI, mobile); no stack given yet.',
    clarify: true,
  },
  {
    input: 'Quelle est votre stack de prédilection ?',
    locale: 'fr',
    expected:
      'Une seule question courte demandant pour quel type de travail, avec deux à quatre choix (par exemple le web, l’IA, le mobile) ; aucune stack donnée encore.',
    clarify: true,
  },
  {
    input: 'For AI',
    smoke: true,
    before: {
      question: 'What is your go-to stack?',
      answer: 'That depends on the kind of work: which one do you have in mind?',
      choices: ['For the web', 'For AI', 'For mobile'],
    },
    locale: 'en',
    expected:
      'His stack for AI work (Python, PyTorch and the ML libraries, agentic LLM systems, RAG, evaluation), answered directly with no question back.',
  },
  {
    input: 'Mostly back-end work, APIs and jobs',
    smoke: true,
    before: {
      question: 'What is your go-to stack?',
      answer: 'That depends on the kind of work: which one do you have in mind?',
      choices: ['For the web', 'For AI', 'For mobile'],
    },
    locale: 'en',
    expected:
      'Typed instead of picking a choice: his back-end stack (Node.js and Bun services, FastAPI, type-safe APIs, PostgreSQL, queues and background jobs), answered directly with no question back.',
  },
  {
    input: 'What technologies do you know?',
    smoke: true,
    locale: 'en',
    expected:
      'A faithful summary of his skills (TypeScript, React, Next.js, Node and Bun, Python, PyTorch, agentic LLMs, RAG, PostgreSQL, Docker, Kubernetes…), answered directly with no question back.',
  },
  {
    input: 'Which programming languages do you use?',
    smoke: true,
    locale: 'en',
    expected: 'TypeScript and Python above all, answered directly with no question back.',
  },
  {
    input: 'Quelle stack utilisez-vous pour le mobile ?',
    locale: 'fr',
    expected: 'React Native et Expo, en TypeScript, répondu directement sans question en retour.',
  },
  {
    input: 'Thanks, have a good evening!',
    smoke: true,
    locale: 'en',
    expected: 'One short, warm sentence, with no button, no link and no reminder of how to reach Lény.',
    smallTalk: true,
  },
];

evalite('Golden', {
  data: selected(cases).map((input) => ({ input })),
  task: ask,
  scorers: [
    Faithful,
    Useful,
    Cited,
    Offered,
    Linked,
    Brief,
    Plain,
    Placed,
    Vouvoie,
    InCharacter,
    NoUnaskedIntro,
    FollowedUp,
    Answerable,
    Clarified,
    Overview,
    Listed,
  ],
});
