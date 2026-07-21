const express = require('express');
const TopicSession = require('../models/TopicSession');
const { generateTopicSuggestions } = require('../services/topicGenerator');
const { generateScriptDraft } = require('../services/scriptGenerator');
const { renderVideoFromScript } = require('../services/videoRenderer');

const router = express.Router();

function serializeSession(session) {
  return {
    sessionId: session.id,
    seed: session.seed,
    originalSeed: session.originalSeed,
    wasCorrected: session.wasCorrected,
    status: session.status,
    suggestions: session.suggestions,
    selectedSuggestionId: session.selectedSuggestionId,
    selectedSuggestion: session.selectedSuggestion,
    script: session.script || null,
    video: session.video || null,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
  };
}

router.post('/suggest', async (req, res, next) => {
  try {
    const count = req.body?.count;
    const { originalSeed, seed, wasCorrected, suggestions, source } =
      await generateTopicSuggestions(req.body?.seed, count);

    const session = await TopicSession.create({
      seed,
      originalSeed: wasCorrected ? originalSeed : seed,
      wasCorrected,
      suggestions,
      status: 'proposed',
    });

    res.status(201).json({
      sessionId: session.id,
      seed: session.seed,
      originalSeed: session.originalSeed,
      wasCorrected: session.wasCorrected,
      status: session.status,
      source,
      suggestions: session.suggestions,
      createdAt: session.createdAt,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/:sessionId', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    return res.json(serializeSession(session));
  } catch (error) {
    next(error);
  }
});

router.post('/:sessionId/select', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    const suggestionId = String(req.body?.suggestionId || '');
    const selected = session.suggestions.find((item) => item.id === suggestionId);
    if (!selected) {
      return res.status(400).json({ error: '제안 목록에 없는 주제입니다.' });
    }

    session.selectedSuggestionId = suggestionId;
    session.status = 'selected';
    session.script = undefined;
    session.video = undefined;
    await session.save();

    return res.json({
      sessionId: session.id,
      seed: session.seed,
      status: session.status,
      selectedSuggestionId: session.selectedSuggestionId,
      selectedSuggestion: selected,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:sessionId/script', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    if (!session.selectedSuggestionId) {
      return res.status(400).json({ error: '먼저 주제를 선택해 주세요.' });
    }

    if (session.status === 'script_approved' || session.script?.status === 'approved') {
      return res.status(400).json({ error: '승인된 스크립트는 다시 생성할 수 없습니다.' });
    }

    if (!['selected', 'script_ready'].includes(session.status)) {
      return res.status(400).json({ error: '스크립트를 생성할 수 있는 상태가 아닙니다.' });
    }

    const topic = session.selectedSuggestion;
    if (!topic) {
      return res.status(400).json({ error: '선택된 주제를 찾을 수 없습니다.' });
    }

    const nextVersion = session.script?.version ? session.script.version + 1 : 1;
    const draft = generateScriptDraft({
      seed: session.seed,
      topic,
      version: nextVersion,
    });

    session.script = {
      ...draft,
      version: nextVersion,
      status: 'draft',
    };
    session.status = 'script_ready';
    await session.save();

    return res.status(201).json({
      sessionId: session.id,
      status: session.status,
      script: session.script,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:sessionId/script/approve', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    if (!session.script || session.status !== 'script_ready') {
      return res.status(400).json({ error: '승인할 스크립트 초안이 없습니다.' });
    }

    if (session.script.status === 'approved') {
      return res.status(400).json({ error: '이미 승인된 스크립트입니다.' });
    }

    session.script.status = 'approved';
    session.status = 'script_approved';
    await session.save();

    return res.json({
      sessionId: session.id,
      status: session.status,
      script: session.script,
    });
  } catch (error) {
    next(error);
  }
});

router.post('/:sessionId/video', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    if (!session.script || session.script.status !== 'approved') {
      return res.status(400).json({ error: '먼저 스크립트를 승인해 주세요.' });
    }

    if (session.status === 'video_approved' || session.video?.status === 'approved') {
      return res.status(400).json({ error: '승인된 영상은 다시 생성할 수 없습니다.' });
    }

    if (!['script_approved', 'video_ready', 'video_rendering'].includes(session.status)) {
      return res.status(400).json({ error: '영상을 생성할 수 있는 상태가 아닙니다.' });
    }

    const nextVersion = session.video?.version ? session.video.version + 1 : 1;
    session.status = 'video_rendering';
    await session.save();

    try {
      const video = await renderVideoFromScript({
        sessionId: session.id,
        script: session.script,
        version: nextVersion,
      });

      session.video = video;
      session.status = 'video_ready';
      await session.save();

      return res.status(201).json({
        sessionId: session.id,
        status: session.status,
        video: session.video,
      });
    } catch (error) {
      session.status = 'script_approved';
      await session.save();
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.post('/:sessionId/video/approve', async (req, res, next) => {
  try {
    const session = await TopicSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ error: '주제 세션을 찾을 수 없습니다.' });
    }

    if (!session.video || session.status !== 'video_ready') {
      return res.status(400).json({ error: '승인할 영상 초안이 없습니다.' });
    }

    if (session.video.status === 'approved') {
      return res.status(400).json({ error: '이미 승인된 영상입니다.' });
    }

    session.video.status = 'approved';
    session.status = 'video_approved';
    await session.save();

    return res.json({
      sessionId: session.id,
      status: session.status,
      video: session.video,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
