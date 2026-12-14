import { describe, expect, it } from 'vitest';
import { registerServiceWorker } from './registerSw';

describe('registerServiceWorker', () => {
  it('skips registration cleanly inside Vitest test environment', () => {
    expect(() => registerServiceWorker()).not.toThrow();
  });
});
