import jwt from 'jsonwebtoken';
import { jwtSecret } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import userRepository from '../repositories/user.repository.js';
import { credentialVersion } from '../utils/credentialVersion.js';

const extractUser = async (req) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  let payload;
  try {
    payload = jwt.verify(token, jwtSecret);
  } catch {
    return null;
  }
  if (!payload || typeof payload !== 'object' || typeof payload.id !== 'string') return null;
  const user = await userRepository.findById(payload.id);
  if (!user || payload.email !== user.email || payload.credentialVersion !== credentialVersion(user.password)) {
    return null;
  }
  return { id: user.id, email: user.email };
};

// Requires a valid admin token.
const requireAuth = async (req, res, next) => {
  const user = await extractUser(req);
  if (!user) return next(ApiError.unauthorized('Invalid or missing token'));
  req.user = user;
  next();
};

// Attaches the user if a valid token is present; public requests pass through.
const optionalAuth = async (req, res, next) => {
  const user = await extractUser(req);
  if (user) req.user = user;
  next();
};

export { requireAuth, optionalAuth };
