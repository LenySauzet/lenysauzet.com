import { act, fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { enterView } from '@/test/in-view';

import { ProjectMedia } from './ProjectMedia';

const meta = { width: 1200, height: 630, placeholder: 'data:image/webp;base64,AAAA' };
const image = 'https://cdn.lenysauzet.com/portfolio/atrean.jpg';

describe('ProjectMedia', () => {
  it('sharpens the image out of its placeholder only once it is both loaded and in view', async () => {
    const { container } = render(<ProjectMedia image={image} meta={meta} />);
    const media = container.firstElementChild!;

    expect(media).toHaveAttribute('data-shown', 'false');
    expect(container.querySelector('[data-slot=placeholder]')).toBeInTheDocument();

    fireEvent.load(container.querySelector('img')!);
    await waitFor(() => expect(media).toHaveAttribute('data-state', 'loaded'));
    expect(media).toHaveAttribute('data-shown', 'false');

    act(() => enterView(media));
    expect(media).toHaveAttribute('data-shown', 'true');
  });

  it('waits for the image when it comes into view before it has loaded', async () => {
    const { container } = render(<ProjectMedia image={image} meta={meta} />);
    const media = container.firstElementChild!;

    act(() => enterView(media));
    expect(media).toHaveAttribute('data-shown', 'false');

    fireEvent.load(container.querySelector('img')!);
    await waitFor(() => expect(media).toHaveAttribute('data-shown', 'true'));
  });

  it('loads lazily, except the card above the fold, which loads first', () => {
    const lazy = render(<ProjectMedia image={image} meta={meta} />).container.querySelector('img')!;
    const eager = render(<ProjectMedia image={image} meta={meta} eager />).container.querySelector('img')!;

    expect(lazy).toHaveAttribute('loading', 'lazy');
    expect(eager).toHaveAttribute('loading', 'eager');
    expect(eager).toHaveAttribute('fetchpriority', 'high');
  });

  it('shows the fallback instead of a broken image', () => {
    const { container } = render(<ProjectMedia image={image} meta={meta} />);

    fireEvent.error(container.querySelector('img')!);

    expect(container.firstElementChild).toHaveAttribute('data-state', 'failed');
    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(container.querySelector('[data-slot=fallback]')).toBeInTheDocument();
  });

  it('plays the video over the still when the project has one', () => {
    const { container } = render(
      <ProjectMedia image={image} video="https://cdn.lenysauzet.com/portfolio/atrean.mp4" meta={meta} />
    );

    expect(container.querySelector('img')).toBeInTheDocument();
    expect(container.querySelector('video source')).toHaveAttribute(
      'src',
      'https://cdn.lenysauzet.com/portfolio/atrean.mp4'
    );
  });

  it('arrives with its still and takes over from it at once when it starts playing', () => {
    const { container } = render(
      <ProjectMedia image={image} video="https://cdn.lenysauzet.com/portfolio/atrean.mp4" meta={meta} />
    );
    const layer = container.querySelector('[data-slot=media]')!;
    const video = container.querySelector('video')!;

    expect(layer).toContainElement(container.querySelector('img'));
    expect(layer).toContainElement(video);
    expect(video).toHaveClass('opacity-0');
    expect(video.className).not.toMatch(/transition/);

    fireEvent.playing(video);

    expect(video).not.toHaveClass('opacity-0');
  });
});
