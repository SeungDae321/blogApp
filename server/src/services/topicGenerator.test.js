const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateTopicSuggestions, normalizeSeed } = require('./topicGenerator');

describe('topicGenerator', () => {
  it('normalizes whitespace and trims seed', () => {
    assert.equal(normalizeSeed('  다이어트   팁  '), '다이어트 팁');
  });

  it('returns at most 5 suggestions', () => {
    const suggestions = generateTopicSuggestions('건강', 8);
    assert.equal(suggestions.length, 5);
    for (const item of suggestions) {
      assert.ok(item.id);
      assert.ok(item.title.includes('건강'));
      assert.ok(item.angle);
      assert.ok(item.hook);
    }
  });

  it('rejects empty seed', () => {
    assert.throws(() => generateTopicSuggestions('   '), (error) => error.status === 400);
  });
});
