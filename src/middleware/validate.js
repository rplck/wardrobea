import { validate, isUuid } from '../utils/validate.js';
import { HttpError } from '../utils/HttpError.js';

export const validateBody = (schema, opts) => (req, _res, next) => {
  try {
    req.body = validate(schema, req.body ?? {}, opts);
    next();
  } catch (e) {
    next(e);
  }
};

// router.param('id', uuidParam) — id в URL должен быть UUID
export const uuidParam = (_req, _res, next, value) =>
  isUuid(value) ? next() : next(new HttpError(400, 'Некорректный id: ожидается UUID'));

// router.param('id', intParam) — id пользователя целое число
export const intParam = (_req, _res, next, value) =>
  /^\d{1,9}$/.test(value) ? next() : next(new HttpError(400, 'Некорректный id: ожидается целое число'));
