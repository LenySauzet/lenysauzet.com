import {
  BlueskyIcon,
  Coffee01Icon,
  Github01Icon,
  Linkedin01Icon,
  LinkSquare01Icon,
  Mail01Icon,
  NewTwitterRectangleIcon,
} from '@hugeicons/core-free-icons';

import siteConfig from '@/config/site';

export const RECOMMENDATIONS_URL = `${siteConfig.social.linkedin}details/recommendations/`;

export const LINKS = [
  { name: 'Email', url: `mailto:${siteConfig.email}` },
  { name: 'LinkedIn', url: siteConfig.social.linkedin },
  { name: 'LinkedIn recommendations', url: RECOMMENDATIONS_URL },
  { name: 'GitHub', url: siteConfig.social.github },
  { name: 'Blog', url: siteConfig.blogUrl },
  { name: 'Portfolio', url: siteConfig.url },
  { name: 'Buy Me a Coffee, to support my work and the blog with a donation', url: siteConfig.social.support },
  { name: 'X', url: siteConfig.social.x },
  { name: 'Bluesky', url: siteConfig.social.bluesky },
  { name: 'Public roadmap', url: siteConfig.social.roadmap },
] as const;

const PROJECT_APPS = ['https://lms-platform-khaki-pi.vercel.app', 'https://my-quest-eight.vercel.app'];

const OWN_HOST = /(^|\.)lenysauzet\.com$/;

export function isTrustedLink(href: string | undefined) {
  if (!href) return false;
  if (href === `mailto:${siteConfig.email}`) return true;
  const url = URL.parse(href);
  if (url?.protocol !== 'https:') return false;
  if (OWN_HOST.test(url.hostname)) return true;
  const plain = `${url.origin}${url.pathname}`.toLowerCase().replace(/\/$/, '');
  return [...LINKS.map((link) => link.url), ...PROJECT_APPS].some((trusted) => {
    const base = trusted.toLowerCase().replace(/\/$/, '');
    return plain === base || plain.startsWith(`${base}/`);
  });
}

const ICONS = [
  ['mailto:', Mail01Icon],
  ['https://www.linkedin.com/', Linkedin01Icon],
  ['https://github.com/', Github01Icon],
  ['https://buymeacoffee.com/', Coffee01Icon],
  ['https://x.com/', NewTwitterRectangleIcon],
  ['https://bsky.app/', BlueskyIcon],
] as const;

export const linkIconOf = (href: string) =>
  ICONS.find(([prefix]) => href.startsWith(prefix))?.[1] ?? (OWN_HOST.test(URL.parse(href)?.hostname ?? '') ? undefined : LinkSquare01Icon);
