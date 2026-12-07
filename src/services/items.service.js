import { prisma } from '../config/prisma.js';
import { CATEGORIES, SORTS } from '../config/constants.js';
import { HttpError } from '../utils/HttpError.js';
import { findOwned, ownScope, pageParams, bool } from './ownership.js';

const ORDER = {
  new: { createdAt: 'desc' },
  name: { name: 'asc' },
  price: { price: { sort: 'desc', nulls: 'last' } },
  wears: { wears: 'desc' },
};

export async function list(user, query) {
  const { page, limit, skip } = pageParams(query);
  const where = ownScope(user, query);
  if (query.category !== undefined) {
    if (!CATEGORIES.includes(query.category)) throw new HttpError(400, 'Неизвестная категория');
    where.category = query.category;
  }
  const laundry = bool(query, 'laundry');
  if (laundry !== undefined) where.laundry = laundry;
  const fav = bool(query, 'fav');
  if (fav !== undefined) where.fav = fav;
  if (query.q) {
    const q = String(query.q).slice(0, 100);
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { brand: { contains: q, mode: 'insensitive' } },
      { tags: { has: q } },
    ];
  }
  const sort = query.sort ?? 'new';
  if (!SORTS.includes(sort)) throw new HttpError(400, `sort: допустимо ${SORTS.join(', ')}`);

  const [total, data] = await prisma.$transaction([
    prisma.item.count({ where }),
    prisma.item.findMany({ where, orderBy: ORDER[sort], skip, take: limit }),
  ]);
  return { data, meta: { total, page, limit } };
}

// Связанный запрос Prisma include: вещь вместе с образами, в которые она входит
export const getById = (user, id) =>
  findOwned(prisma.item, id, user, { include: { outfits: { select: { id: true, name: true, fav: true } } } });

export const create = (user, data) => prisma.item.create({ data: { ...data, userId: user.id } });

export async function update(user, id, data) {
  await findOwned(prisma.item, id, user);
  return prisma.item.update({ where: { id }, data });
}

export async function remove(user, id) {
  await findOwned(prisma.item, id, user);
  await prisma.item.delete({ where: { id } });
  return { id };
}

export async function outfitsOfItem(user, id) {
  await findOwned(prisma.item, id, user);
  return prisma.outfit.findMany({
    where: { items: { some: { id } } },
    select: { id: true, name: true, fav: true, createdAt: true, items: { select: { id: true, name: true, category: true } } },
    orderBy: { createdAt: 'desc' },
  });
}
