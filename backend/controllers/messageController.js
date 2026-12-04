const Message = require('../models/Message');
const Conversation = require('../models/Conversation');

/**
 * @desc    Update rating on a message (Day 6 - Section 4.5)
 * @route   PATCH /api/messages/:id/rating
 * @access  Private (JWT protected)
 * @body    { rating: 'up' | 'down' | null }
 * 
 * Strict ownership check: returns 404 if message or parent conversation
 * does not belong to the authenticated user.
 */
const updateMessageRating = async (req, res, next) => {
  try {
    const { rating } = req.body;
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    // Verify ownership of the parent conversation
    const conversationId = message.conversation || message.conversationId;
    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    const ownerId = conversation.user || conversation.userId;
    if (!ownerId || ownerId.toString() !== req.user._id.toString()) {
      // Must return 404, not 403, per Day 6 specification
      return res.status(404).json({
        success: false,
        error: 'Message not found',
      });
    }

    message.rating = rating;
    await message.save();

    res.status(200).json({
      success: true,
      message: 'Rating updated successfully',
      data: message,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  updateMessageRating,
};
