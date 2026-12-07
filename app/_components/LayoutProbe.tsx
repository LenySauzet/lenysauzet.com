'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const UNITS = ['100svh', '100dvh', '100lvh'] as const;

const DOCK: Record<string, string> = {
  narrow85: 'left:7.5%!important;right:7.5%!important;padding-inline:0!important',
  narrow80: 'left:10%!important;right:10%!important;padding-inline:0!important',
  raise32: 'bottom:32px!important',
  raise48: 'bottom:48px!important',
  raise64: 'bottom:64px!important',
  raise80: 'bottom:80px!important',
  raise96: 'bottom:96px!important',
  cover: 'top:0!important;bottom:0!important;align-items:flex-end!important;padding-bottom:16px!important',
};

const PART: Record<string, string> = {
  nobar: '.shadow-pill{display:none!important}',
  noglass: '.shadow-pill,.shadow-pill *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
  noform: '.shadow-pill form{display:none!important}',
  norim: '.shadow-pill [class*="p-px"]{display:none!important}',
};

const HIDDEN: Record<string, string> = {
  dock: '.fixed.bottom-4',
  hit: '.shadow-pill::after',
  island: '.fixed.bottom-6',
  toolbar: 'vercel-live-feedback',
};

export function LayoutProbe() {
  const on = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).has('layout'),
    () => false
  );
  const [lines, setLines] = useState<string[]>([]);
  const inset = useRef<HTMLDivElement>(null);
  const units = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (!on) return;
    let rafId = 0;
    const read = () => {
      const vv = window.visualViewport;
      const pad = inset.current ? getComputedStyle(inset.current) : null;
      const dock = document.querySelector('textarea')?.closest<HTMLElement>('.fixed');
      const frame = document.querySelector('textarea')?.closest<HTMLElement>('.shadow-pill');
      setLines([
        `inner ${window.innerHeight} client ${document.documentElement.clientHeight} scrollY ${Math.round(window.scrollY)}`,
        `vv h ${vv?.height.toFixed(1)} top ${vv?.offsetTop.toFixed(1)} scale ${vv?.scale.toFixed(2)}`,
        `safe b ${pad?.paddingBottom} t ${pad?.paddingTop} l ${pad?.paddingLeft}`,
        UNITS.map((unit, index) => `${unit.slice(3)} ${units.current[index]?.offsetHeight}`).join(' '),
        `dock ${dock?.style.translate || '0'} room ${dock?.style.getPropertyValue('--ask-log-room') || '-'}`,
        `bar bottom ${frame?.getBoundingClientRect().bottom.toFixed(1)} focus ${document.activeElement?.tagName}`,
        `hidden ${new URLSearchParams(window.location.search).get('hide') ?? '-'} dock ${new URLSearchParams(window.location.search).get('dock') ?? '-'} part ${new URLSearchParams(window.location.search).get('part') ?? '-'}`,
      ]);
      rafId = window.requestAnimationFrame(read);
    };
    read();
    const target = Number(new URLSearchParams(window.location.search).get('scroll'));
    const timer = target ? window.setTimeout(() => window.scrollTo(0, target), 1500) : 0;
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timer);
    };
  }, [on]);

  if (!on) return null;

  const hide = (new URLSearchParams(window.location.search).get('hide') ?? '')
    .split(',')
    .flatMap((key) => (HIDDEN[key] ? [HIDDEN[key]] : []));
  const part = PART[new URLSearchParams(window.location.search).get('part') ?? ''];
  const dock = DOCK[new URLSearchParams(window.location.search).get('dock') ?? ''];

  return (
    <>
      <div
        ref={inset}
        aria-hidden
        className="pointer-events-none invisible fixed size-0"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom)',
          paddingTop: 'env(safe-area-inset-top)',
          paddingLeft: 'env(safe-area-inset-left)',
        }}
      />
      {UNITS.map((unit, index) => (
        <div
          key={unit}
          ref={(element) => {
            units.current[index] = element;
          }}
          aria-hidden
          className="pointer-events-none invisible absolute top-0 left-0 w-0"
          style={{ height: unit }}
        />
      ))}
      {part && <style>{part}</style>}
      <style>{new URLSearchParams(window.location.search).get('css') ?? ''}</style>
      {dock && <style>{`.fixed.bottom-4{${dock}}`}</style>}
      {hide.length > 0 && <style>{`${hide.join(',')}{display:none!important}`}</style>}
      <pre className="pointer-events-none fixed top-14 left-2 z-[100] rounded bg-black/80 p-2 font-mono text-[10px] leading-tight text-white">
        {lines.join('\n')}
      </pre>
    </>
  );
}
