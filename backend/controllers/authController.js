const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Helper to generate tokens and set HTTP-only refresh cookie
 */
const sendTokenResponse = (user, statusCode, res, message) => {
  const accessToken = user.getSignedJwtToken();
  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET || 'dev_secret_key_change_me',
    { expiresIn: '7d' }
  );

  res.cookie('refreshToken', refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  res.status(statusCode).json({
    success: true,
    message,
    accessToken,
    token: accessToken, // for backward compatibility
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'user',
      avatar: user.avatar,
      preferences: user.preferences,
      createdAt: user.createdAt,
    },
  });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, preferences } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'A user with this email address is already registered',
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      preferences: preferences || {},
    });

    sendTokenResponse(user, 201, res, 'User registered successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Authenticate user & get JWT token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials',
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password credentials',
      });
    }

    sendTokenResponse(user, 200, res, 'User logged in successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Refresh access token using HTTP-only refresh token cookie
 * @route   POST /api/auth/refresh or GET /api/auth/refresh
 * @access  Public (via cookie)
 */
const refreshTokenHandler = async (req, res, next) => {
  try {
    // Read from cookie (or header fallback)
    let token = req.cookies?.refreshToken;

    if (!token && req.headers.cookie) {
      const match = req.headers.cookie.match(/(?:^|;\s*)refreshToken=([^;]+)/);
      if (match) {
        token = decodeURIComponent(match[1]);
      }
    }

    if (!token && req.headers['x-refresh-token']) {
      token = req.headers['x-refresh-token'];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Refresh token not found or expired',
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET || 'dev_secret_key_change_me'
    );

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User no longer exists',
      });
    }

    const accessToken = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      accessToken,
      token: accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || 'user',
        avatar: user.avatar,
        preferences: user.preferences,
      },
    });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired refresh token',
    });
  }
};

/**
 * @desc    Log out user and clear refresh token cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logoutHandler = async (req, res) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  res.status(200).json({
    success: true,
    message: 'User logged out successfully',
  });
};

/**
 * @desc    Get currently authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (JWT protected)
 */
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role || 'user',
        avatar: req.user.avatar,
        preferences: req.user.preferences,
        createdAt: req.user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user preferences (theme, defaultBot)
 * @route   PATCH /api/auth/preferences
 * @access  Private (JWT protected)
 */
const updatePreferences = async (req, res, next) => {
  try {
    const { theme, defaultBot } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    if (!user.preferences) {
      user.preferences = {};
    }

    if (theme && ['light', 'dark', 'system'].includes(theme)) {
      user.preferences.theme = theme;
    }
    if (defaultBot) {
      user.preferences.defaultBot = defaultBot;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Preferences updated successfully',
      preferences: user.preferences,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  refreshTokenHandler,
  logoutHandler,
  getMe,
  updatePreferences,
};
