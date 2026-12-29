import { describe, expect, it } from 'vitest';
import { resolveSeoMetadata } from '@/components/seo/SeoMetadata';

describe('CosmoVerse SEO metadata', () => {
  it('sets a descriptive landing-page title and canonical path', () => {
    const seo = resolveSeoMetadata('/');
    expect(seo.title).toContain('CosmoVerse Virtual Space Explorer');
    expect(seo.description).toContain('virtual space exploration platform');
    expect(seo.canonicalPath).toBe('/');
  });

  it('uses a unique title and canonical URL for the Earth Map route', () => {
    const seo = resolveSeoMetadata('/planets', '?mode=map&body=earth');
    expect(seo.title).toContain('Interactive Earth Map');
    expect(seo.canonicalPath).toBe('/planets?body=earth&mode=map');
  });

  it('keeps private-preference and prompt-only routes out of indexing', () => {
    expect(resolveSeoMetadata('/settings').robots).toBe('noindex,nofollow');
    expect(resolveSeoMetadata('/assistant').robots).toBe('noindex,follow');
  });

});
