import { prisma } from '../config/prisma.js';
import { findOwned, ownScope } from './ownership.js';

export const list = (user, query) => prisma.wishItem.findMany({ where: ownScope(user, query), orderBy: { createdAt: 'desc' } });
export const getById = (user, id) => findOwned(prisma.wishItem, id, user);
export const create = (user, data) => prisma.wishItem.create({ data: { ...data, userId: user.id } });

export async function update(user, id, data) {
  await findOwned(prisma.wishItem, id, user);
  return prisma.wishItem.update({ where: { id }, data });
}

export async function remove(user, id) {
  await findOwned(prisma.wishItem, id, user);
  await prisma.wishItem.delete({ where: { id } });
  return { id };
}

// «Купил»: вещь из вишлиста переносится в гардероб (транзакция)
export async function purchase(user, id, { category, color }) {
  const w = await findOwned(prisma.wishItem, id, user);
  const [item] = await prisma.$transaction([
    prisma.item.create({
      data: {
        userId: w.userId, name: w.name, brand: w.brand, notes: w.note,
        photo: w.img, url: w.url, category: category || 'Футболки', color: color || 'Другой',
      },
    }),
    prisma.wishItem.delete({ where: { id } }),
  ]);
  return item;
}
