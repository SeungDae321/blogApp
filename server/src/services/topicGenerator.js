const { nanoid } = require('nanoid');

const ANGLES = [
  {
    label: '실수 방지',
    title: (seed) => `${seed}, 초보가 가장 먼저 망치는 포인트`,
    angle: (seed) => `${seed}에서 초보가 자주 하는 실수를 짚고 바로 고치는 방법`,
    hook: (seed) => `${seed}, 이거 하나 때문에 효과가 반토막 납니다`,
  },
  {
    label: '빠른 루틴',
    title: (seed) => `${seed} 하루 5분 루틴`,
    angle: (seed) => `바쁜 사람도 유지할 수 있는 ${seed} 초간단 루틴`,
    hook: (seed) => `${seed}, 하루 5분이면 충분합니다`,
  },
  {
    label: '비교 정리',
    title: (seed) => `${seed} A vs B, 뭘 고를까?`,
    angle: (seed) => `${seed} 관련 선택지를 짧게 비교해 결정을 돕는 콘텐츠`,
    hook: (seed) => `${seed}, 둘 중 뭐가 맞는지 10초 정리`,
  },
  {
    label: '오해 교정',
    title: (seed) => `${seed}에 대한 흔한 오해 3가지`,
    angle: (seed) => `${seed} 관련 잘못된 상식을 바로잡는 설명형 쇼츠`,
    hook: (seed) => `${seed}, 다들 이렇게 알고 있는데 사실 아닙니다`,
  },
  {
    label: '결과 중심',
    title: (seed) => `${seed} 결과가 달라지는 한 가지 습관`,
    angle: (seed) => `${seed} 성과를 가르는 핵심 습관 하나를 깊게 설명`,
    hook: (seed) => `${seed} 잘하는 사람은 이것만 다르게 합니다`,
  },
  {
    label: '체크리스트',
    title: (seed) => `${seed} 시작 전 체크리스트`,
    angle: (seed) => `${seed} 시작 전에 확인할 항목을 짧게 안내`,
    hook: (seed) => `${seed} 하기 전에 이것부터 보세요`,
  },
  {
    label: '비포애프터',
    title: (seed) => `${seed} 전후, 체감 차이 정리`,
    angle: (seed) => `${seed} 적용 전과 후의 변화를 구체적으로 보여주기`,
    hook: (seed) => `${seed} 전후 차이가 이렇게 큽니다`,
  },
];

/** Standalone Hangul jamo (e.g. ㅂ, ㄱ) left behind by IME typos. */
const HANGUL_JAMO =
  /[\u1100-\u11FF\u3131-\u318E\uA960-\uA97F\uD7B0-\uD7FF]/g;

function normalizeSeed(seed) {
  return String(seed || '')
    .trim()
    .replace(/\s+/g, ' ')
    .slice(0, 120);
}

/**
 * Light typo cleanup for seed keywords.
 * Removes leftover Hangul jamo and collapses whitespace again.
 */
function correctSeed(seedInput) {
  const originalSeed = normalizeSeed(seedInput);
  const seed = originalSeed
    .replace(HANGUL_JAMO, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    originalSeed,
    seed,
    wasCorrected: Boolean(originalSeed) && originalSeed !== seed,
  };
}

function pickAngles(count) {
  const shuffled = [...ANGLES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

/**
 * Generate up to 5 short-form topic suggestions from a seed keyword.
 * Local/heuristic for now so the flow works without an LLM API key.
 * Swap this module later for an LLM-backed generator with the same return shape.
 */
function generateTopicSuggestions(seedInput, count = 5) {
  const { originalSeed, seed, wasCorrected } = correctSeed(seedInput);

  if (!originalSeed) {
    const error = new Error('주제를 입력해 주세요.');
    error.status = 400;
    throw error;
  }

  if (!seed) {
    const error = new Error('교정 후 유효한 주제가 없습니다. 다시 입력해 주세요.');
    error.status = 400;
    throw error;
  }

  const safeCount = Math.min(5, Math.max(1, Number(count) || 5));
  const angles = pickAngles(safeCount);

  const suggestions = angles.map((template) => ({
    id: nanoid(10),
    title: template.title(seed),
    angle: template.angle(seed),
    hook: template.hook(seed),
  }));

  return {
    originalSeed,
    seed,
    wasCorrected,
    suggestions,
  };
}

module.exports = {
  generateTopicSuggestions,
  normalizeSeed,
  correctSeed,
};
