const express = require('express');
const router = express.Router();
const {
  createConversation,
  getConversations,
  getConversationById,
  updateConversation,
  deleteConversation,
  getMessages,
  postMessage,
  chatInConversation,
} = require('../controllers/conversationController');
const { protect } = require('../middleware/auth');
const {
  validateMessage,
  validateChatQuery,
  validateRenameConversation,
  validateCreateConversation,
  validateObjectId,
} = require('../middleware/validation');

// All conversation routes are protected with the auth middleware
router.use(protect);

// Collection routes
router.route('/')
  .post(validateCreateConversation, createConversation)
  .get(getConversations);

// Individual conversation routes
router.route('/:id')
  .get(validateObjectId('id'), getConversationById)
  .patch(validateObjectId('id'), validateRenameConversation, updateConversation)
  .delete(validateObjectId('id'), deleteConversation);

// Messages routes of one conversation
router.route('/:id/messages')
  .get(validateObjectId('id'), getMessages)
  .post(validateObjectId('id'), validateMessage, postMessage);

// Conversation AI chat endpoint (compatibility)
router.route('/:id/chat')
  .post(validateObjectId('id'), validateChatQuery, chatInConversation);

module.exports = router;
