import siteConfig from '@/config/site';

import type { Corpus } from '../knowledge/corpus';

export const vocabularyOf = ({ profile, stories }: Pick<Corpus, 'profile' | 'stories'>) => {
  const { name } = siteConfig.author;
  return [
    ...new Set([
      name,
      name.split(' ')[0]!,
      ...profile.experience.map(({ company }) => company),
      ...profile.education.map(({ school }) => school),
      ...profile.vocabulary,
      ...stories.map(({ title }) => title),
    ]),
  ];
};
