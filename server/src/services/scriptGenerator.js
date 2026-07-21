const SCRIPT_VARIANTS = [
  {
    id: 'mistake-fix',
    beatBuilders: [
      (topic, seed) => ({
        narration: `${seed}, 많은 사람이 여기서 방향을 틀립니다.`,
        onScreen: '실수 포인트',
      }),
      (topic) => ({
        narration: topic.angle,
        onScreen: '핵심 원인',
      }),
      (topic, seed) => ({
        narration: `대신 이렇게 하세요. ${seed} 기준으로 하나만 고치면 결과가 달라집니다.`,
        onScreen: '바로 고치기',
      }),
      () => ({
        narration: '오늘 바로 적용해보고, 체감 차이만 확인해 보세요.',
        onScreen: '오늘 적용',
      }),
    ],
    cta: '저장해두고 내일도 이어서 보세요',
  },
  {
    id: 'howto',
    beatBuilders: [
      (topic, seed) => ({
        narration: `${seed}, 복잡한 방법 말고 이 순서만 따라오면 됩니다.`,
        onScreen: '초간단 순서',
      }),
      (topic) => ({
        narration: `먼저 ${topic.angle}`,
        onScreen: '1단계',
      }),
      (topic, seed) => ({
        narration: `그다음 ${seed} 효과를 높이는 습관 하나만 고정하세요.`,
        onScreen: '2단계',
      }),
      () => ({
        narration: '마지막은 기록입니다. 짧게라도 남기면 지속력이 올라갑니다.',
        onScreen: '3단계',
      }),
    ],
    cta: '댓글에 오늘 실행할 한 가지만 적어보세요',
  },
  {
    id: 'mythbust',
    beatBuilders: [
      (topic, seed) => ({
        narration: `${seed}에 대해 흔히 아는 이야기, 반은 틀렸습니다.`,
        onScreen: '오해 체크',
      }),
      (topic) => ({
        narration: topic.angle,
        onScreen: '사실 정리',
      }),
      (topic, seed) => ({
        narration: `실제로 중요한 건 ${seed}에서 반복 가능한 작은 행동입니다.`,
        onScreen: '진짜 포인트',
      }),
      () => ({
        narration: '지금부터는 검증된 방식만 가져가세요.',
        onScreen: '검증된 방법',
      }),
    ],
    cta: '유익했다면 팔로우하고 다음 팁도 받아보세요',
  },
];

function requireTopic(topic) {
  if (!topic || !topic.title || !topic.angle || !topic.hook) {
    const error = new Error('선택된 주제 정보가 올바르지 않습니다.');
    error.status = 400;
    throw error;
  }
}

function pickVariant(version = 1) {
  const index = Math.abs(Number(version) - 1) % SCRIPT_VARIANTS.length;
  return SCRIPT_VARIANTS[index];
}

/**
 * Build a ~30s short-form script draft from a selected topic.
 * Heuristic/template based for now; keep return shape stable for later LLM swap.
 */
function generateScriptDraft({ seed, topic, version = 1 }) {
  requireTopic(topic);

  const safeSeed = String(seed || topic.title || '')
    .trim()
    .slice(0, 120);
  if (!safeSeed) {
    const error = new Error('스크립트 생성에 필요한 주제가 없습니다.');
    error.status = 400;
    throw error;
  }

  const variant = pickVariant(version);
  const beats = variant.beatBuilders.map((builder, index) => {
    const beat = builder(topic, safeSeed);
    return {
      order: index + 1,
      narration: beat.narration,
      onScreen: beat.onScreen,
    };
  });

  return {
    title: topic.title,
    hook: topic.hook,
    beats,
    cta: variant.cta,
    estimatedSeconds: 30,
  };
}

module.exports = {
  generateScriptDraft,
};
