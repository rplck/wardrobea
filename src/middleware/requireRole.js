import { HttpError } from '../utils/HttpError.js';

// Используется после requireAuth: requireRole('admin')
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Требуется авторизация'));
  if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Недостаточно прав для этого действия'));
  next();
};
