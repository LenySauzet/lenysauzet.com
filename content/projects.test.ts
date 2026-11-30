import { describe, expect, it } from 'vitest';

import { projects } from './projects';

describe('projects', () => {
  it('features three at most, one desktop row', () => {
    expect(projects.filter((project) => project.featured).length).toBeLessThanOrEqual(3);
  });
});
