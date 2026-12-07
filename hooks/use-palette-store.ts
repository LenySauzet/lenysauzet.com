import { create } from 'zustand';

interface PaletteStore {
  wanted: boolean;
  preloaded: boolean;
  isOpen: boolean;
  returningFocus: boolean;
  want: () => void;
  preload: () => void;
  setIsOpen: (isOpen: boolean) => void;
}

export const usePaletteStore = create<PaletteStore>((set) => ({
  wanted: false,
  preloaded: false,
  isOpen: false,
  returningFocus: false,
  want: () => set({ wanted: true }),
  preload: () => set({ preloaded: true }),
  setIsOpen: (isOpen) => set(isOpen ? { isOpen, wanted: true } : { isOpen }),
}));
