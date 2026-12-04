const express = require('express');
const router = express.Router();
const {
  getAdminStats,
  getAdminBots,
  updateBot,
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/auth');

// All admin routes are strictly guarded by JWT authentication + 'admin' role check
router.use(protect);
router.use(requireAdmin);

// @route   GET /api/admin/stats
// @desc    Get system-wide metrics (users, conversations, per-bot counts, ratings, 7-day volume)
router.get('/stats', getAdminStats);

// @route   GET /api/admin/bots
// @desc    Get all bots including configuration for admin editor
router.get('/bots', getAdminBots);

// @route   PATCH /api/admin/bots/:id
// @desc    Edit bot systemPrompt, description, or enable/disable bot
router.patch('/bots/:id', updateBot);

module.exports = router;
