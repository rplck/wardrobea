import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { findOwned, ownScope } from './ownership.js';

const include = { items: { select: { id: true } } };
const shape = (l) => ({ id: l.id, userId: l.userId, date: l.date, signature: l.signature, createdAt: l.createdAt, itemIds: l.items.map((i) => i.id) });

export async function list(user, query) {
  const rows = await prisma.wearLog.findMany({
    where: ownScope(user, query), include, orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
  });
  return rows.map(shape);
}

// «Надеть образ»: создаёт запись и атомарно увеличивает счётчик носки вещей
export async function create(user, { id, date, outfitId, itemIds }) {
  let ids = itemIds;
  if (outfitId) {
    const outfit = await findOwned(prisma.outfit, outfitId, user, { include });
    ids = outfit.items.map((i) => i.id);
  }
  if (!ids || !ids.length) throw new HttpError(400, 'Укажите outfitId или itemIds');

  const items = await prisma.item.findMany({ where: { id: { in: ids }, userId: user.id } });
  if (items.length !== ids.length) throw new HttpError(400, 'Некоторые вещи не найдены или принадлежат другому пользователю');
  if (items.some((i) => i.laundry)) throw new HttpError(400, 'В образе есть вещь в стирке');

  const signature = [...ids].sort().join(',');
  try {
    const [log] = await prisma.$transaction([
      prisma.wearLog.create({
        data: {
          ...(id && { id }),
          userId: user.id,
          date: date || new Date().toISOString().slice(0, 10),
          signature,
          items: { connect: ids.map((i) => ({ id: i })) },
        },
        include,
      }),
      prisma.item.updateMany({ where: { id: { in: ids } }, data: { wears: { increment: 1 } } }),
    ]);
    return shape(log);
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
      throw new HttpError(409, 'Этот образ уже отмечен в этот день');
    }
    throw e;
  }
}

// Отмена записи: счётчик носки уменьшается (не ниже 0)
export async function remove(user, id) {
  const log = await findOwned(prisma.wearLog, id, user, { include });
  const ids = log.items.map((i) => i.id);
  await prisma.$transaction([
    prisma.item.updateMany({ where: { id: { in: ids }, wears: { gt: 0 } }, data: { wears: { decrement: 1 } } }),
    prisma.wearLog.delete({ where: { id } }),
  ]);
  return { id };
}
