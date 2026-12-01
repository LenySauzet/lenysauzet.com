export const bindPunctuation = (text: string) => text.replace(/\s+([?!:;])/g, ' $1');
