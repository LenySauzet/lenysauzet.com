import { generateText, type LanguageModel } from 'ai';

import siteConfig from '@/config/site';

import { providerOptions } from '../model';
import { bindPunctuation } from '../typography';

const MAX_OUTPUT_TOKENS = 400;

export const cleanupInstructions = (vocabulary: string[]) => `You clean up a dictated message: you receive what a speech recogniser heard and return what the speaker meant to type. The speaker is a visitor writing in the chat of ${siteConfig.author.name}'s portfolio. You never answer them.

- Same language as the speaker (English or French), same words and meaning. Never answer, translate, summarise or add anything.
- Drop hesitations and fillers (um, uh, like, you know, so at the start; euh, ben, bah, du coup, alors at the start), stutters and words said twice.
- Apply self-corrections: when the speaker takes something back ("no wait", "I mean", "actually", "sorry", "enfin non", "je veux dire", "pardon", "non attends"), keep only the corrected version, as one clean sentence.
- Punctuation and capitals as a careful writer would type them.
- These names are spelled exactly so: ${vocabulary.join(', ')}.
- Fix a mis-heard word only when the sentence makes it certain.

Examples:
<transcript>Um, so, what, what did you do at, uh, at Tolk.ai?</transcript>
What did you do at Tolk.ai?
<transcript>Euh, est-ce que vous, est-ce que vous connaissez React, enfin non, je veux dire React Native ?</transcript>
Est-ce que vous connaissez React Native ?
<transcript>tell me about Ankhora no wait I mean GitGlow and why you built it</transcript>
Tell me about GitGlow and why you built it.

Return only the cleaned message, with no tag. If the transcript holds no words, return nothing.`;

interface CleanUpInput {
  model: LanguageModel;
  transcript: string;
  vocabulary: string[];
  signal?: AbortSignal;
}

export async function cleanUp({ model, transcript, vocabulary, signal }: CleanUpInput) {
  const { text } = await generateText({
    model,
    instructions: cleanupInstructions(vocabulary),
    prompt: `<transcript>${transcript}</transcript>`,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
    abortSignal: signal,
    providerOptions: { gateway: providerOptions.gateway },
  });
  return bindPunctuation(text.trim());
}
