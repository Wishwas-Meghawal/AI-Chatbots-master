const express = require('express');
const router = express.Router();
const { sendQuery, getProviders } = require('../controllers/chatController');
const { optionalAuth } = require('../middleware/auth');
const { validateChatQuery } = require('../middleware/validation');

// @route   GET /api/chat/providers
// @desc    Get available providers and configuration status
router.get('/providers', getProviders);

// @route   POST /api/chat
// @desc    Send user query and receive AI response (supports Postman direct testing & auth sessions)
router.post('/', optionalAuth, validateChatQuery, sendQuery);

module.exports = router;
