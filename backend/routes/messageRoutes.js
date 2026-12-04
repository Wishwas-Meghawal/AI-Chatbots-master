const express = require('express');
const router = express.Router();
const { updateMessageRating } = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const { validateRatingBody, validateObjectId } = require('../middleware/validation');

// Protected message routes
router.use(protect);

// PATCH /api/messages/:id/rating
router.patch('/:id/rating', validateObjectId('id'), validateRatingBody, updateMessageRating);

module.exports = router;
