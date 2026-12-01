'use client';

import { useEffect, useRef } from 'react';

import { levelOf } from '@/lib/ask/waveform';
import { prefersReducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';

const STEP = 4;
const BAR = 2;
const SAMPLE_MS = 60;
const QUIET = 0.04;
const FADES = 'linear-gradient(to right, transparent, #000 14%, #000 86%, transparent)';

export function Waveform({ analyser, className }: { analyser: AnalyserNode | null; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const samples = new Uint8Array(analyser?.fftSize ?? 0);
    const levels: number[] = [];
    const still = prefersReducedMotion();
    let sampledAt = performance.now();
    let frame = 0;
    let ink = getComputedStyle(element).color;
    const themed = new MutationObserver(() => (ink = getComputedStyle(element).color));
    themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    const paint = (now: number) => {
      const width = element.clientWidth;
      const height = element.clientHeight;
      const capacity = Math.ceil(width / STEP) + 1;
      if (analyser && now - sampledAt >= SAMPLE_MS) {
        analyser.getByteTimeDomainData(samples);
        levels.push(levelOf(samples));
        if (levels.length > capacity) levels.splice(0, levels.length - capacity);
        sampledAt = now;
      }
      const drift = analyser && !still ? Math.min(1, (now - sampledAt) / SAMPLE_MS) * STEP : 0;
      context.clearRect(0, 0, width, height);
      context.fillStyle = ink;
      for (let slot = 0; slot < capacity; slot += 1) {
        const level = levels[levels.length - 1 - slot] ?? 0;
        const x = width - STEP / 2 - slot * STEP - drift;
        if (level < QUIET) {
          context.beginPath();
          context.arc(x, height / 2, BAR / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          const bar = Math.max(BAR * 2, level * height);
          context.beginPath();
          context.roundRect(x - BAR / 2, (height - bar) / 2, BAR, bar, BAR / 2);
          context.fill();
        }
      }
    };

    const fit = () => {
      const ratio = window.devicePixelRatio || 1;
      const width = Math.round(element.clientWidth * ratio);
      const height = Math.round(element.clientHeight * ratio);
      if (element.width === width && element.height === height) return;
      element.width = width;
      element.height = height;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paint(performance.now());
    };
    const resized = new ResizeObserver(fit);
    resized.observe(element);
    fit();

    const loop = (now: number) => {
      paint(now);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      themed.disconnect();
    };
  }, [analyser]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={cn('block text-subtle-foreground', className)}
      style={{ maskImage: FADES, WebkitMaskImage: FADES }}
    />
  );
}
