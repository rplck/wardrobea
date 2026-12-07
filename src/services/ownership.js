import { HttpError } from '../utils/HttpError.js';

/**
 * Находит запись и проверяет владельца. Владелец определяется ТОЛЬКО по токену (user.id),
 * userId из тела запроса никогда не используется.
 * 404 — записи нет, 403 — запись чужая (admin видит всё).
 */
export async function findOwned(delegate, id, user, args = {}) {
  const rec = await delegate.findUnique({ where: { id }, ...args });
  if (!rec) throw new HttpError(404, 'Запись не найдена');
  if (rec.userId !== user.id && user.role !== 'admin') throw new HttpError(403, 'Нет доступа к чужим данным');
  return rec;
}

// Условие выборки: обычный пользователь — только своё; admin может ?userId=N или ?all=true
export function ownScope(user, query = {}) {
  if (query.userId !== undefined) {
    if (!/^\d+$/.test(String(query.userId))) throw new HttpError(400, 'userId должен быть целым числом');
    const uid = Number(query.userId);
    if (uid !== user.id && user.role !== 'admin') throw new HttpError(403, 'Нет доступа к чужим данным');
    return { userId: uid };
  }
  if (user.role === 'admin' && query.all === 'true') return {};
  return { userId: user.id };
}

export function pageParams(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(500, Math.max(1, parseInt(query.limit, 10) || 100));
  return { page, limit, skip: (page - 1) * limit };
}

export function bool(query, key) {
  const v = query[key];
  if (v === undefined) return undefined;
  if (v === 'true') return true;
  if (v === 'false') return false;
  throw new HttpError(400, `${key} должен быть true или false`);
}
