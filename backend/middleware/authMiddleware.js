import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/security.js';

const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication token required' });
    }
    const decoded = jwt.verify(authHeader.slice(7), JWT_SECRET);
    req.uid = decoded.uid;
    req.email = decoded.email;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
  }
};

export default verifyToken;
