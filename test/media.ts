const preferences = { reducedMotion: true, coarse: false };

export const prefersReducedMotion = (reduced: boolean) => {
  preferences.reducedMotion = reduced;
};

export const touchScreen = (coarse: boolean) => {
  preferences.coarse = coarse;
};

export const matchMedia = (query: string) =>
  ({
    matches:
      (/prefers-reduced-motion/.test(query) && preferences.reducedMotion) ||
      (/pointer: coarse/.test(query) && preferences.coarse),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

export const resetMedia = () => {
  prefersReducedMotion(true);
  touchScreen(false);
};
