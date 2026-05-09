const User = require('../models/User');
const { signupSchema, loginSchema } = require('../validators/authValidator');

/** httpOnly cookie config — secure flag toggled by environment */
const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
};

/**
 * Return only safe, non-sensitive fields for API responses.
 * @param {import('mongoose').Document} user
 */
const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/signup
 * Validates input → checks for duplicate email → creates user → issues JWT.
 */
const signup = async (req, res, next) => {
  try {
    const data = signupSchema.parse(req.body);

    const existing = await User.findOne({ email: data.email });
    if (existing) {
      res.status(409);
      throw new Error('An account with this email already exists');
    }

    const user = await User.create(data);
    const token = user.generateAuthToken();

    res
      .cookie('token', token, COOKIE_OPTIONS)
      .status(201)
      .json({
        success: true,
        message: 'Account created successfully',
        token,
        user: sanitizeUser(user),
      });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/login
 * Validates input → finds user (with password) → verifies hash → issues JWT.
 * Deliberately uses a generic error message to prevent user enumeration.
 */
const login = async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const user = await User.findOne({ email: data.email }).select('+password');
    const isMatch = user && (await user.comparePassword(data.password));

    // Unified error — avoid leaking whether the email exists
    if (!user || !isMatch) {
      res.status(401);
      throw new Error('Invalid email or password');
    }

    const token = user.generateAuthToken();

    res
      .cookie('token', token, COOKIE_OPTIONS)
      .status(200)
      .json({
        success: true,
        message: 'Logged in successfully',
        token,
        user: sanitizeUser(user),
      });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/logout
 * Clears the auth cookie. No body needed.
 */
const logout = (req, res) => {
  res
    .clearCookie('token', { ...COOKIE_OPTIONS, maxAge: 0 })
    .status(200)
    .json({ success: true, message: 'Logged out successfully' });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user (populated by authMiddleware).
 */
const getMe = (req, res) => {
  res.status(200).json({ success: true, user: sanitizeUser(req.user) });
};

/**
 * PATCH /api/auth/profile
 * Update the authenticated user's display name.
 */
const updateProfile = async (req, res, next) => {
  try {
    const name = req.body.name?.trim();
    if (!name || name.length < 2 || name.length > 50) {
      res.status(400);
      throw new Error('Name must be between 2 and 50 characters');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name },
      { new: true, runValidators: true }
    );

    res.status(200).json({ success: true, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/auth/password
 * Change password — requires the current password for verification.
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400);
      throw new Error('Both current and new password are required');
    }
    if (newPassword.length < 8) {
      res.status(400);
      throw new Error('New password must be at least 8 characters');
    }
    if (currentPassword === newPassword) {
      res.status(400);
      throw new Error('New password must be different from the current one');
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(401);
      throw new Error('Current password is incorrect');
    }

    user.password = newPassword;
    await user.save(); // pre-save hook hashes automatically

    res.status(200).json({ success: true, message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { signup, login, logout, getMe, updateProfile, changePassword };
