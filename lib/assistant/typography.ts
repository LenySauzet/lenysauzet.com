export const bindPunctuation = (text: string) => text.replace(/\s+([?!:;])/g, '\u202f$1');
