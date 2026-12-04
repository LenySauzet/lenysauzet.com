import siteConfig from '@/config/site';

export type ProjectAction = { kind: 'article'; slug: string } | { kind: 'app' | 'source'; href: string };

export interface Project {
  slug: string;
  title: string;
  year: string;
  featured?: boolean;
  image: string;
  video?: string;
  action?: ProjectAction;
}

const source = (repository: string): ProjectAction => ({
  kind: 'source',
  href: `${siteConfig.social.github}/${repository}`,
});

export const projects: Project[] = [
  {
    slug: 'portfolio',
    title: 'The Portfolio',
    year: '2026',
    featured: true,
    image: 'projects/portfolio/cover.jpg',
    video: 'projects/portfolio/preview.mp4',
    action: source('lenysauzet.com'),
  },
  {
    slug: 'ankhora',
    title: 'Ankhora',
    year: '2026',
    image: 'projects/ankhora/cover-icon.jpg',
    action: source('Ankhora'),
  },
  {
    slug: 'blog',
    title: 'The Blog',
    year: '2025',
    featured: true,
    image: 'projects/blog/cover.jpg',
    video: 'projects/blog/preview.mp4',
    action: { kind: 'app', href: 'https://blog.lenysauzet.com' },
  },
  {
    slug: 'gitglow',
    title: 'GitGlow',
    year: '2024',
    featured: true,
    image: 'projects/gitglow/cover.jpg',
    video: 'projects/gitglow/preview.mp4',
    action: { kind: 'app', href: 'https://gitglow.lenysauzet.com' },
  },
  {
    slug: 'travel-order-resolver',
    title: 'Travel Order Resolver',
    year: '2026',
    image: 'projects/travel-order-resolver/cover-journey.jpg',
    action: source('travel-order-resolver'),
  },
  {
    slug: 'python-distributed-task-queue',
    title: 'Distributed Task Queue',
    year: '2026',
    image: 'projects/python-distributed-task-queue/cover-strip.png',
    video: 'projects/python-distributed-task-queue/preview-scroll.mp4',
    action: source('python-distributed-task-queue'),
  },
  {
    slug: 'q-learning-taxi-v3',
    title: 'Taxi v3 Q-Learning',
    year: '2026',
    image: 'projects/q-learning-taxi-v3/cover-town.jpg',
    action: source('q-learning-taxi-v3'),
  },
  {
    slug: 'my-quest',
    title: 'Meta Quest Referral Hub',
    year: '2025',
    image: 'projects/my-quest/cover-app.jpg',
    action: { kind: 'app', href: 'https://my-quest-eight.vercel.app' },
  },
  {
    slug: 'lms-platform',
    title: 'LMS Platform',
    year: '2024',
    image: 'projects/lms-platform/cover-browse.jpg',
    action: source('lms-platform'),
  },
  {
    slug: 'robot-eyes',
    title: 'Animated Robot Eyes',
    year: '2023',
    image: 'projects/robot-eyes/cover-square.jpg',
    video: 'projects/robot-eyes/preview.mp4',
    action: source('OTO-BOT'),
  },
  { slug: 'trigrid', title: 'TriGrid', year: '2023', image: 'projects/trigrid/cover-grid.png', action: source('TriGrid') },
  {
    slug: 'db-administration-software',
    title: 'DB Administration Software',
    year: '2023',
    image: 'projects/db-administration-software/cover-panel.jpg',
    action: source('DB-Administration-Software'),
  },
  { slug: 'hangman', title: 'Hangman', year: '2023', image: 'projects/hangman/cover-heart.png', action: source('Hangman') },
  {
    slug: 'intelligent-ai-chatbot',
    title: 'Intelligent AI Chatbot',
    year: '2025',
    image: 'projects/intelligent-ai-chatbot/cover-orb.jpg',
    action: source('intelligent-ai-chatbot'),
  },
  {
    slug: 'pneumonia-classifier',
    title: 'Pneumonia Classifier',
    year: '2025',
    image: 'projects/pneumonia-classifier/cover-xray.jpg',
    action: source('pneumonia-classifier'),
  },
];
