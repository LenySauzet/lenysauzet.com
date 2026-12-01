export const MAX_AUDIO_BYTES = 2_000_000;

export async function audioOf(form: FormData | undefined) {
  const audio = form?.get('audio');
  if (!audio || typeof audio === 'string' || !audio.type.startsWith('audio/')) return undefined;
  if (audio.size === 0 || audio.size > MAX_AUDIO_BYTES) return undefined;
  return new Uint8Array(await audio.arrayBuffer());
}
