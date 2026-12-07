'use client';

import { useTheme } from 'next-themes';
import dynamic from 'next/dynamic';
import { useEffect } from 'react';

import { useCommands } from '@/hooks/use-commands';
import { usePaletteStore } from '@/hooks/use-palette-store';
import { chordKey, commandFor, platformOf, TOGGLE_KEY } from '@/lib/commands/keys';

const TOUCH_PRELOAD = 1500;

const CommandPalette = dynamic(() => import('./CommandPalette').then((module) => module.CommandPalette), {
  ssr: false,
});

export function PaletteLauncher() {
  const mounted = usePaletteStore((state) => state.wanted || state.preloaded);
  const { resolvedTheme, setTheme } = useTheme();
  const commands = useCommands();

  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    const timer = window.setTimeout(() => usePaletteStore.getState().preload(), TOUCH_PRELOAD);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const platform = platformOf(navigator.userAgent);

    const onKeyDown = (event: KeyboardEvent) => {
      const key = chordKey(event, platform);
      if (!key) return;

      const { isOpen, setIsOpen } = usePaletteStore.getState();
      if (key === TOGGLE_KEY) {
        event.preventDefault();
        setIsOpen(!isOpen);
        return;
      }

      const command = commandFor(commands, key);
      if (!command) return;

      event.preventDefault();
      setIsOpen(false);
      void command.run({ resolvedTheme, setTheme });
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [commands, resolvedTheme, setTheme]);

  return mounted ? <CommandPalette /> : null;
}
