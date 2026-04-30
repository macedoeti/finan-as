import { describe, expect, it } from 'vitest';
import { initials } from '@acme/utils';

describe('initials', () => {
  it('returns initials from the first two name chunks', () => {
    expect(initials('nucon financeiro')).toBe('NF');
  });
});
