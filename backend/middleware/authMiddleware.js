const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getTokenFromRequest = (req) => {
  const authHeader = req.header('Authorization');
  const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.replace('Bearer ', '') : null;

  return (
    bearerToken ||
    req.cookies?.token ||
    req.cookies?.userToken ||
    req.cookies?.adminToken ||
    null
  );
};

const normalizeRole = (role) => {
  const value = String(role || '').toLowerCase();
  if (value === 'customer') return 'user';
  return value;
};

const isArtistProfile = (user) => {
  if (!user) return false;

  if (normalizeRole(user.role) === 'artist') {
    return true;
  }

  return Boolean(
    String(user.craftCategory || '').trim() ||
    String(user.bio || '').trim() ||
    Number(user.experienceYears || 0) > 0 ||
    (Array.isArray(user.portfolioImages) && user.portfolioImages.length > 0)
  );
};

const authMiddleware = (allowedRoles = []) => async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return res.status(401).json({ message: 'No token provided, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({ message: 'Token is not valid' });
    }

    const tokenRole = normalizeRole(decoded.role);
    const storedRole = normalizeRole(user.role);
    const resolvedRole = tokenRole || storedRole;
    const artistProfile = isArtistProfile(user);

    if (allowedRoles.length) {
      const roleAllowed = allowedRoles.includes(resolvedRole) || allowedRoles.includes(storedRole);
      const artistAllowed = allowedRoles.includes('artist') && artistProfile;

      if (!roleAllowed && !artistAllowed) {
        return res.status(403).json({ message: 'Access denied for this role' });
      }
    }

    if (user.status !== 'active') {
      return res.status(403).json({ message: 'Account is blocked' });
    }

    req.user = {
      id: user._id.toString(),
      role: artistProfile ? 'artist' : (resolvedRole || storedRole),
      name: user.name,
      email: user.email,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Session expired, login again' });
    }
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);
    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (user && user.status === 'active') {
      const tokenRole = normalizeRole(decoded.role);
      const storedRole = normalizeRole(user.role);
      req.user = {
        id: user._id.toString(),
        role: isArtistProfile(user) ? 'artist' : (tokenRole || storedRole),
        name: user.name,
        email: user.email,
      };
    }

    next();
  } catch {
    next();
  }
};

module.exports = authMiddleware;
module.exports.optionalAuthMiddleware = optionalAuthMiddleware;