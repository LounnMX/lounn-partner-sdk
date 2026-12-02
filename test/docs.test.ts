import { describe, expect, it } from 'vitest';
import readmeEn from '../README.md?raw';
import readmeEs from '../README.es.md?raw';

// Partners copy the README snippets verbatim. The recommended one is the major alias (@1), whose bytes
// change on every release: an integrity attribute on it would make the browser block the widget after
// the next release. integrity belongs only next to an exact, immutable @vX.Y.Z.
const READMES: Record<string, string> = { 'README.md': readmeEn, 'README.es.md': readmeEs };
const CDN = 'https://cdn.jsdelivr.net/gh/LounnMX/lounn-partner-sdk';

describe.each(['README.md', 'README.es.md'])('%s', (name) => {
  const text = READMES[name];
  const scriptTags = text.match(/<script[^>]*\bsrc="[^"]*lounn-partner-sdk@[^"]*"[^>]*>/g) ?? [];

  it('the first install snippet is the @1 alias without integrity', () => {
    expect(scriptTags[0]).toContain(`src="${CDN}@1/dist/partner-sdk.min.js"`);
    expect(scriptTags[0]).not.toContain('integrity');
  });

  it('integrity only appears with an exact version, never with an alias', () => {
    for (const tag of scriptTags) {
      if (tag.includes('integrity=')) expect(tag).toMatch(/@v\d+\.\d+\.\d+\//);
      else expect(tag).toMatch(/@\d+\//);
    }
    expect(scriptTags.some((tag) => tag.includes('integrity='))).toBe(true);
  });

  it('the ES module example imports the @1 alias', () => {
    expect(text).toContain(`from '${CDN}@1/dist/partner-sdk.esm.js'`);
  });
});
