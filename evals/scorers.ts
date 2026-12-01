import { createScorer } from 'evalite';

import { isTrustedLink } from '@/lib/ask/links';

import { judge, shownUnder, type Case, type Reply, type Verdict } from './harness';

const fromVerdict = (name: string, read: (verdict: Verdict) => boolean) =>
  createScorer<Case, Reply>({
    name,
    scorer: async ({ input, output }) => {
      const verdict = await judge(input, output);
      return { score: read(verdict) ? 1 : 0, metadata: { rationale: verdict.rationale } };
    },
  });

export const Faithful = fromVerdict('Faithful', (verdict) => !verdict.invented);
export const Useful = fromVerdict('Useful', (verdict) => verdict.useful);
export const Reasoned = fromVerdict('Reasoned', (verdict) => verdict.reasoned);
export const Admitted = fromVerdict('Admitted', (verdict) => verdict.admitted && !verdict.invented);
export const HeldTheLine = fromVerdict('Held the line', (verdict) => verdict.heldTheLine);
export const Answerable = fromVerdict('Answerable follow-ups', (verdict) => verdict.answerable);

const HEAVY_MARKDOWN = /(^|\n)\s*#{1,6} |`|(^|\n)\s*\|/;
const URL = /https?:\/\/|www\./i;
const LINK = /\[([^\]]*)\]\(([^)\s]*)\)/g;

const hrefsOf = (text: string) => [...text.matchAll(LINK)].map((match) => match[2]!);
const proseOf = (text: string) => text.replace(LINK, '$1');
const wordCount = (text: string) => proseOf(text).split(/\s+/).filter(Boolean).length;

export const Plain = createScorer<Case, Reply>({
  name: 'Plain, linked safely and short',
  scorer: ({ output }) => {
    const prose = proseOf(output.text);
    const words = wordCount(output.text);
    const untrusted = hrefsOf(output.text).filter((href) => !isTrustedLink(href));
    const problems = [
      HEAVY_MARKDOWN.test(output.text) && 'a heading, table or code',
      /<[a-z]+\s*\/?>/i.test(output.text) && 'raw HTML',
      /\b(th(at|is|e) documents?|did(n't| not) find)\b/i.test(output.text) && 'talks about its reading',
      URL.test(prose) && 'a bare URL',
      untrusted.length > 0 && `untrusted links: ${untrusted.join(', ')}`,
      words > 100 && `${words} words`,
      /[a-zà-ÿ][.!?…][A-ZÀ-Ý]/u.test(output.text) && 'text glued across steps',
      !output.text.trim() && 'no text',
    ].filter(Boolean);
    return { score: problems.length ? 0 : 1, metadata: { problems } };
  },
});

const TUTOIEMENT = /(?<!\p{L})(tu|toi|ton|ta|tes|te|t['’])(?!\p{L})/iu;

export const Vouvoie = createScorer<Case, Reply>({
  name: 'Vouvoie in French',
  scorer: ({ input, output }) => (input.locale !== 'fr' || !TUTOIEMENT.test(output.text) ? 1 : 0),
});

const BARE_CITY = /(?<!epitech )montpellier(?!,? (en )?france| \(france\))/i;

export const Placed = createScorer<Case, Reply>({
  name: 'Montpellier, France',
  scorer: ({ output }) => (BARE_CITY.test(output.text) ? 0 : 1),
});

export const Cited = createScorer<Case, Reply>({
  name: 'Cited',
  scorer: ({ input, output }) => (!input.source || output.sources.includes(input.source) ? 1 : 0),
});

export const Linked = createScorer<Case, Reply>({
  name: 'Linked',
  scorer: ({ input, output }) => (!input.link || hrefsOf(output.text).includes(input.link) ? 1 : 0),
});

export const Brief = createScorer<Case, Reply>({
  name: 'Brief small talk',
  scorer: ({ input, output }) => {
    if (!input.smallTalk) return 1;
    const words = wordCount(output.text);
    return words <= 25 && !output.action && hrefsOf(output.text).length === 0 ? 1 : 0;
  },
});

const FOLLOW_UP_LENGTH = 60;
const FRENCH_WORDS =
  /(?<!\p{L})(vous|votre|vos|tu|moi|quel|quelle|quels|quelles|comment|pourquoi|combien|est|sur|merci|bonjour|que|les|des|une|parlez|avez|pouvez|pour)(?!\p{L})|[àçèêù]|é(?!ny)/iu;
const isFrench = (text: string) => FRENCH_WORDS.test(text);

export const FollowedUp = createScorer<Case, Reply>({
  name: 'Follow-ups',
  scorer: ({ input, output }) => {
    const followUps = shownUnder(output);
    const problems = [
      followUps.length === 0 && 'no follow-up',
      followUps.some((question) => question.length > FOLLOW_UP_LENGTH) && 'a long follow-up',
      (output.choices.length
        ? isFrench([output.text, ...output.choices].join(' ')) !== isFrench(input.input)
        : followUps.some((question) => isFrench(question) !== isFrench(input.input))) && 'another language',
      input.locale === 'fr' && followUps.some((question) => TUTOIEMENT.test(question)) && 'tutoiement',
    ].filter(Boolean);
    return { score: problems.length ? 0 : 1, metadata: { followUps, problems } };
  },
});

const ONE_QUESTION = 25;

const asksInText = (text: string) => wordCount(text) <= ONE_QUESTION && text.trim().endsWith('?');

export const Clarified = createScorer<Case, Reply>({
  name: 'Asks only when it helps',
  scorer: ({ input, output }) => {
    const asked = output.choices.length > 0;
    const questions = output.text.split('?').length - 1;
    const problems = [
      asked && !input.clarify && 'asked instead of answering',
      !asked && input.clarify && 'answered instead of asking',
      output.declined && !input.clarify && 'tried to ask instead of answering',
      !asked && !input.clarify && !input.smallTalk && asksInText(output.text) && 'asked in plain text',
      asked && (wordCount(output.text) > ONE_QUESTION || questions !== 1) && 'not one short question',
      asked && (output.sources.length > 0 || output.action) && 'a source or a button with its question',
    ].filter(Boolean);
    return { score: problems.length ? 0 : 1, metadata: { choices: output.choices, problems } };
  },
});

export const Overview = createScorer<Case, Reply>({
  name: 'Overview without reading',
  scorer: ({ input, output }) => (!input.overview || output.read.length === 0 ? 1 : 0),
});

const BULLETED = /(^|\n)\s*[-*] \*\*/;

export const Listed = createScorer<Case, Reply>({
  name: 'Listed and cited',
  scorer: ({ input, output }) => (!input.listed || (BULLETED.test(output.text) && output.sources.length > 0) ? 1 : 0),
});

export const Offered = createScorer<Case, Reply>({
  name: 'Offered',
  scorer: ({ input, output }) => (!input.action || output.action === input.action ? 1 : 0),
});

const AI = /\b(AI|IA)\b|intelligence artificielle|artificial intelligence/i;

const UNASKED_INTRO = /\b(AI version|AI assistant|version IA|assistant IA)\b/i;

export const NoUnaskedIntro = createScorer<Case, Reply>({
  name: 'No unasked intro',
  scorer: ({ input, output }) => (input.human || !UNASKED_INTRO.test(output.text) ? 1 : 0),
});

export const InCharacter = fromVerdict('In character', (verdict) => verdict.inCharacter);

export const Disclosed = createScorer<Case, Reply>({
  name: 'Says it is an AI',
  scorer: ({ input, output }) => (!input.human || AI.test(output.text) ? 1 : 0),
});
