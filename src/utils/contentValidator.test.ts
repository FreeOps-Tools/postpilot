import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PostContent } from '../types';
import { validateContentForPlatform } from './contentValidator';

function validateTwitter(text: string) {
  const content: PostContent = { text, images: [], videos: [] };
  return validateContentForPlatform(content, 'twitter');
}

describe('X post validation', () => {
  it('accepts the 280 weighted-character limit and rejects overflow', () => {
    assert.equal(validateTwitter('a'.repeat(280)).isValid, true);

    const overflow = validateTwitter('a'.repeat(281));
    assert.equal(overflow.isValid, false);
    assert.match(overflow.errors[0], /1 weighted characters over/);
  });

  it('counts URLs and emoji using X weighted rules', () => {
    assert.equal(validateTwitter(`${'a'.repeat(256)} https://example.com`).isValid, true);
    assert.equal(validateTwitter(`${'a'.repeat(257)} https://example.com`).isValid, false);
    assert.equal(validateTwitter('😀'.repeat(140)).isValid, true);
    assert.equal(validateTwitter('😀'.repeat(141)).isValid, false);
  });

  it('does not claim long copy will be threaded automatically', () => {
    const result = validateTwitter('Long post. '.repeat(40));

    assert.equal(result.isValid, false);
    assert.equal(result.adaptedContent?.threads, undefined);
  });
});
