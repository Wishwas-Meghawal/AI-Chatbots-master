const express = require('express');
const router = express.Router();
const {
  register,
  login,
  refreshTokenHandler,
  logoutHandler,
  getMe,
  updatePreferences,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { validateRegister, validateLogin, validatePreferences } = require('../middleware/validation');

// @route   POST /api/auth/register
router.post('/register', validateRegister, register);

// @route   POST /api/auth/login
router.post('/login', validateLogin, login);

// @route   POST /api/auth/refresh & GET /api/auth/refresh
router.post('/refresh', refreshTokenHandler);
router.get('/refresh', refreshTokenHandler);

// @route   POST /api/auth/logout
router.post('/logout', logoutHandler);

// @route   GET /api/auth/me
router.get('/me', protect, getMe);

// @route   PATCH /api/auth/preferences
router.patch('/preferences', protect, validatePreferences, updatePreferences);

module.exports = router;
