import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/HttpError.js';

export const publicUser = { id: true, email: true, name: true, role: true, settings: true, createdAt: true };

const isAdminEmail = (email) => env.adminEmails.includes(String(email).toLowerCase());

const signToken = (user) => jwt.sign({ sub: String(user.id), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export async function register({ name, email, password }) {
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) throw new HttpError(409, 'Пользователь с таким email уже зарегистрирован');
  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  // роль 'user', кроме email из переменной ADMIN_EMAIL (владелец сайта)
  const user = await prisma.user.create({ data: { name, email, passwordHash, role: isAdminEmail(email) ? 'admin' : 'user' }, select: publicUser });
  return { user, token: signToken(user) };
}

// Заготовка хеша: сравнение выполняется даже если пользователя нет (одинаковое время ответа)
const DUMMY_HASH = bcrypt.hashSync('dummy-password-1', 10);

export async function login({ email, password }) {
  const found = await prisma.user.findUnique({ where: { email } });
  const ok = await bcrypt.compare(password, found ? found.passwordHash : DUMMY_HASH);
  if (!found || !ok) throw new HttpError(401, 'Неверная почта или пароль');
  if (isAdminEmail(found.email) && found.role !== 'admin') found.role = (await prisma.user.update({ where: { id: found.id }, data: { role: 'admin' } })).role;
  const { passwordHash, ...user } = found;
  return { user, token: signToken(user) };
}

export const me = (id) => prisma.user.findUnique({ where: { id }, select: publicUser });
