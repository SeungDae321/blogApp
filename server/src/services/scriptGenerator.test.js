const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { generateScriptDraft } = require('./scriptGenerator');

const sampleTopic = {
  id: 'topic1',
  title: '홈트레이닝 하루 5분 루틴',
  angle: '바쁜 사람도 유지할 수 있는 홈트레이닝 초간단 루틴',
  hook: '홈트레이닝, 하루 5분이면 충분합니다',
};

describe('scriptGenerator', () => {
  it('builds a 30s short-form script draft', () => {
    const draft = generateScriptDraft({
      seed: '홈트레이닝',
      topic: sampleTopic,
      version: 1,
    });

    assert.equal(draft.title, sampleTopic.title);
    assert.equal(draft.hook, sampleTopic.hook);
    assert.equal(draft.estimatedSeconds, 30);
    assert.ok(draft.cta);
    assert.equal(draft.beats.length, 4);
    draft.beats.forEach((beat, index) => {
      assert.equal(beat.order, index + 1);
      assert.ok(beat.narration);
      assert.ok(beat.onScreen);
    });
  });

  it('changes variant content across versions', () => {
    const first = generateScriptDraft({ seed: '홈트레이닝', topic: sampleTopic, version: 1 });
    const second = generateScriptDraft({ seed: '홈트레이닝', topic: sampleTopic, version: 2 });
    assert.notEqual(first.cta, second.cta);
  });

  it('rejects incomplete topic payloads', () => {
    assert.throws(
      () => generateScriptDraft({ seed: '테스트', topic: { title: 'only' } }),
      (error) => error.status === 400
    );
  });
});
