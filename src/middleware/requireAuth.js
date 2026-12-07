import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';

// Проверяет JWT из заголовка Authorization: Bearer <token>
export async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'Требуется авторизация: заголовок Authorization: Bearer <token>');

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new HttpError(401, 'Токен недействителен или истёк');
    }

    // Роль берём из БД, а не из токена: смена роли/удаление пользователя действует сразу
    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      select: { id: true, email: true, name: true, role: true },
    });
    if (!user) throw new HttpError(401, 'Пользователь не найден');

    req.user = user;
    next();
  } catch (e) {
    next(e);
  }
}
