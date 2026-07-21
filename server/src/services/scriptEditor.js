function normalizeScriptPayload(body) {
  const title = String(body?.title || '').trim();
  const hook = String(body?.hook || '').trim();
  const cta = String(body?.cta || '').trim();
  const beatsInput = Array.isArray(body?.beats) ? body.beats : [];

  const beats = beatsInput.map((beat, index) => ({
    order: Number(beat?.order) || index + 1,
    narration: String(beat?.narration || '').trim(),
    onScreen: String(beat?.onScreen || '').trim(),
  }));

  if (!title || !hook || !cta) {
    const error = new Error('제목, 훅, CTA는 모두 입력해 주세요.');
    error.status = 400;
    throw error;
  }

  if (beats.length < 3 || beats.length > 4) {
    const error = new Error('본문 구간은 3~4개여야 합니다.');
    error.status = 400;
    throw error;
  }

  for (const beat of beats) {
    if (!beat.narration || !beat.onScreen) {
      const error = new Error('각 본문 구간의 나레이션과 화면 문구를 입력해 주세요.');
      error.status = 400;
      throw error;
    }
  }

  return {
    title: title.slice(0, 120),
    hook: hook.slice(0, 200),
    cta: cta.slice(0, 200),
    beats: beats.map((beat) => ({
      order: beat.order,
      narration: beat.narration.slice(0, 300),
      onScreen: beat.onScreen.slice(0, 80),
    })),
  };
}

module.exports = {
  normalizeScriptPayload,
};
