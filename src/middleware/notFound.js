import { HttpError } from '../utils/HttpError.js';

export const notFound = (req, _res, next) => next(new HttpError(404, `Маршрут не найден: ${req.method} ${req.originalUrl}`));
