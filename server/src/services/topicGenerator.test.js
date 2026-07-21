const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const {
  generateTopicSuggestions,
  normalizeSeed,
  correctSeed,
  buildHeuristicSuggestions,
} = require('./topicGenerator');

describe('topicGenerator', () => {
  const originalKey = process.env.OPENAI_API_KEY;

  before(() => {
    // Force heuristic path in unit tests.
    delete process.env.OPENAI_API_KEY;
  });

  after(() => {
    if (originalKey === undefined) {
      delete process.env.OPENAI_API_KEY;
    } else {
      process.env.OPENAI_API_KEY = originalKey;
    }
  });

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

  it('buildHeuristicSuggestions returns at most requested count', () => {
    const suggestions = buildHeuristicSuggestions('건강', 5);
    assert.equal(suggestions.length, 5);
    for (const item of suggestions) {
      assert.ok(item.id);
      assert.ok(item.title.includes('건강'));
      assert.ok(item.angle);
      assert.ok(item.hook);
    }
  });

  it('falls back to heuristic when OPENAI_API_KEY is missing', async () => {
    const result = await generateTopicSuggestions('건강ㅂ', 8);
    assert.equal(result.suggestions.length, 5);
    assert.equal(result.seed, '건강');
    assert.equal(result.wasCorrected, true);
    assert.equal(result.source, 'heuristic');
    for (const item of result.suggestions) {
      assert.ok(item.title.includes('건강'));
      assert.ok(!item.title.includes('ㅂ'));
    }
  });

  it('rejects empty seed', async () => {
    await assert.rejects(
      () => generateTopicSuggestions('   '),
      (error) => error.status === 400
    );
  });

  it('rejects seed that becomes empty after correction', async () => {
    await assert.rejects(
      () => generateTopicSuggestions('ㅂㄱ'),
      (error) => error.status === 400
    );
  });
});
