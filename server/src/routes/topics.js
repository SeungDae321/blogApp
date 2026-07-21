const express = require('express');
const TopicSession = require('../models/TopicSession');
const { generateTopicSuggestions } = require('../services/topicGenerator');

const router = express.Router();

router.post('/suggest', async (req, res, next) => {
  try {
    const count = req.body?.count;
    const { originalSeed, seed, wasCorrected, suggestions } = generateTopicSuggestions(
      req.body?.seed,
      count
    );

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

    return res.json({
      sessionId: session.id,
      seed: session.seed,
      originalSeed: session.originalSeed,
      wasCorrected: session.wasCorrected,
      status: session.status,
      suggestions: session.suggestions,
      selectedSuggestionId: session.selectedSuggestionId,
      selectedSuggestion: session.selectedSuggestion,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    });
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

module.exports = router;
