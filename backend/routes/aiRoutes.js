const express = require('express');
const router = express.Router();
const { testAiBot, listBots } = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { validateAiTestBody } = require('../middleware/validation');

// @route   GET /api/ai/bots
// @desc    List available bot personas from database
router.get('/bots', listBots);

// @route   POST /api/ai/test
// @desc    Protected test endpoint: loads systemPrompt from DB, calls chat(), returns { reply }
router.post('/test', protect, validateAiTestBody, testAiBot);

module.exports = router;
