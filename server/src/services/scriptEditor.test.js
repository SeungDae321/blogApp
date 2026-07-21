const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { normalizeScriptPayload } = require('./scriptEditor');

describe('scriptEditor', () => {
  it('normalizes a valid script payload', () => {
    const result = normalizeScriptPayload({
      title: ' 제목 ',
      hook: '훅',
      cta: 'CTA',
      beats: [
        { narration: 'n1', onScreen: 'o1' },
        { narration: 'n2', onScreen: 'o2' },
        { narration: 'n3', onScreen: 'o3' },
      ],
    });
    assert.equal(result.title, '제목');
    assert.equal(result.beats.length, 3);
    assert.equal(result.beats[0].order, 1);
  });

  it('rejects incomplete scripts', () => {
    assert.throws(
      () => normalizeScriptPayload({ title: 'x', hook: 'y', cta: 'z', beats: [] }),
      (error) => error.status === 400
    );
  });
});
