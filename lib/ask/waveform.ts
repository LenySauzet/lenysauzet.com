const GAIN = 4;

export const levelOf = (samples: Uint8Array) => {
  if (!samples.length) return 0;
  let sum = 0;
  for (const sample of samples) {
    const centred = (sample - 128) / 128;
    sum += centred * centred;
  }
  return Math.min(1, Math.sqrt(sum / samples.length) * GAIN);
};
