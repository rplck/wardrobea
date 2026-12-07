import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { findOwned, ownScope } from './ownership.js';

const include = { items: { select: { id: true, name: true, category: true, color: true } } };
const shape = (o) => ({ ...o, itemIds: o.items.map((i) => i.id) });

// Все вещи должны принадлежать владельцу образа
async function assertItems(ownerId, ids) {
  const count = await prisma.item.count({ where: { id: { in: ids }, userId: ownerId } });
  if (count !== ids.length) throw new HttpError(400, 'Некоторые вещи не найдены или принадлежат другому пользователю');
}

export async function list(user, query) {
  const rows = await prisma.outfit.findMany({ where: ownScope(user, query), include, orderBy: { createdAt: 'desc' } });
  return rows.map(shape);
}

export async function getById(user, id) {
  const o = await findOwned(prisma.outfit, id, user, { include: { items: true } });
  return shape(o);
}

export async function create(user, { id, name, fav, itemIds }) {
  await assertItems(user.id, itemIds);
  const o = await prisma.outfit.create({
    data: {
      ...(id && { id }),
      name: name || `Образ от ${new Date().toLocaleDateString('ru-RU')}`,
      fav: fav ?? false,
      userId: user.id,
      items: { connect: itemIds.map((i) => ({ id: i })) },
    },
    include,
  });
  return shape(o);
}

export async function update(user, id, { name, fav, itemIds }) {
  const cur = await findOwned(prisma.outfit, id, user);
  await assertItems(cur.userId, itemIds);
  const data = { items: { set: itemIds.map((i) => ({ id: i })) } };
  if (name !== undefined) data.name = name;
  if (fav !== undefined) data.fav = fav;
  return shape(await prisma.outfit.update({ where: { id }, data, include }));
}

export async function remove(user, id) {
  await findOwned(prisma.outfit, id, user);
  await prisma.outfit.delete({ where: { id } });
  return { id };
}
