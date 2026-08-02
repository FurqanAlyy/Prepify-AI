const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { env } = require('../config/env');

/**
 * Reads JWT from httpOnly cookie first, then falls back to
 * Authorization Bearer header (for API/mobile clients).
 * Verifies the token, loads the user, and attaches to req.user.
 */

const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.token;

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      res.status(401);
      throw new Error('Not authenticated — please log in');
    }

    if (!env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured on the server');
    }

    const decoded = jwt.verify(token, env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      res.status(401);
      throw new Error('User account no longer exists');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Role-based access control guard.
 * Must be used after protect().
 * @param {...string} roles - roles allowed to access the route
 */
const authorize = (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      res.status(403);
      return next(new Error('You do not have permission to perform this action'));
    }
    next();
  };

module.exports = { protect, authorize };
