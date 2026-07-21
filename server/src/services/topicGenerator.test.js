const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const {
  generateTopicSuggestions,
  normalizeSeed,
  correctSeed,
} = require('./topicGenerator');

describe('topicGenerator', () => {
  it('normalizes whitespace and trims seed', () => {
    assert.equal(normalizeSeed('  다이어트   팁  '), '다이어트 팁');
  });

  it('strips leftover Hangul jamo typos', () => {
    const result = correctSeed('ai활용법ㅂ');
    assert.equal(result.originalSeed, 'ai활용법ㅂ');
    assert.equal(result.seed, 'ai활용법');
    assert.equal(result.wasCorrected, true);
  });

  it('does not mark clean seeds as corrected', () => {
    const result = correctSeed('홈트레이닝');
    assert.equal(result.seed, '홈트레이닝');
    assert.equal(result.wasCorrected, false);
  });

  it('returns at most 5 suggestions with corrected seed', () => {
    const result = generateTopicSuggestions('건강ㅂ', 8);
    assert.equal(result.suggestions.length, 5);
    assert.equal(result.seed, '건강');
    assert.equal(result.wasCorrected, true);
    for (const item of result.suggestions) {
      assert.ok(item.id);
      assert.ok(item.title.includes('건강'));
      assert.ok(!item.title.includes('ㅂ'));
      assert.ok(item.angle);
      assert.ok(item.hook);
    }
  });

  it('rejects empty seed', () => {
    assert.throws(() => generateTopicSuggestions('   '), (error) => error.status === 400);
  });

  it('rejects seed that becomes empty after correction', () => {
    assert.throws(() => generateTopicSuggestions('ㅂㄱ'), (error) => error.status === 400);
  });
});
