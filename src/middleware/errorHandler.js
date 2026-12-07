import { Prisma } from '@prisma/client';
import { env } from '../config/env.js';

// Централизованная обработка ошибок. Формат: { error: { status, message, details? } }
export function errorHandler(err, _req, res, _next) {
  let status = 500;
  let message = 'Внутренняя ошибка сервера';
  let details;

  if (err && err.name === 'HttpError') {
    ({ status, message, details } = err);
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Некорректный JSON в теле запроса';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = 'Слишком большое тело запроса';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      status = 409;
      message = 'Запись с такими уникальными данными уже существует';
    } else if (err.code === 'P2025') {
      status = 404;
      message = 'Запись не найдена';
    } else if (err.code === 'P2003') {
      status = 409;
      message = 'Нарушена связь между записями';
    }
  }

  if (status === 500) console.error(err);

  const body = { error: { status, message } };
  if (details) body.error.details = details;
  if (status === 500 && env.nodeEnv !== 'production') body.error.debug = String(err?.message || err);
  res.status(status).json(body);
}
