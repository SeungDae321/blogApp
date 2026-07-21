const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { buildVideoSegments } = require('./videoRenderer');

const sampleScript = {
  title: '테스트 제목',
  hook: '첫 훅입니다',
  beats: [
    { order: 1, narration: '본문 1', onScreen: '포인트 1' },
    { order: 2, narration: '본문 2', onScreen: '포인트 2' },
    { order: 3, narration: '본문 3', onScreen: '포인트 3' },
  ],
  cta: '구독하세요',
};

describe('videoRenderer', () => {
  it('builds hook, beat, and cta segments', () => {
    const segments = buildVideoSegments(sampleScript);
    assert.equal(segments[0].key, 'hook');
    assert.equal(segments[0].caption, '첫 훅입니다');
    assert.equal(segments.length, 5);
    assert.equal(segments.at(-1).key, 'cta');
    assert.equal(segments[1].caption, '포인트 1');
  });

  it('rejects incomplete scripts', () => {
    assert.throws(
      () => buildVideoSegments({ title: 'x' }),
      (error) => error.status === 400
    );
  });
});
