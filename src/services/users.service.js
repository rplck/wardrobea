import { prisma } from '../config/prisma.js';
import { publicUser } from './auth.service.js';
import { HttpError } from '../utils/HttpError.js';

export async function updateMe(userId, data) {
  const patch = {};
  if (data.name !== undefined) patch.name = data.name;
  if (data.settings !== undefined) {
    const cur = await prisma.user.findUnique({ where: { id: userId }, select: { settings: true } });
    patch.settings = { ...(cur?.settings || {}), ...data.settings };
  }
  return prisma.user.update({ where: { id: userId }, data: patch, select: publicUser });
}

// Удаляет все данные гардероба пользователя (аккаунт остаётся)
export async function resetData(userId) {
  const w = { where: { userId } };
  const [logs, outfits, items, wish] = await prisma.$transaction([
    prisma.wearLog.deleteMany(w),
    prisma.outfit.deleteMany(w),
    prisma.item.deleteMany(w),
    prisma.wishItem.deleteMany(w),
  ]);
  return { wearLogs: logs.count, outfits: outfits.count, items: items.count, wishlist: wish.count };
}

// ---- Администрирование ----
export async function listUsers({ skip, limit }) {
  const [total, data] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.findMany({
      select: { ...publicUser, _count: { select: { items: true, outfits: true } } },
      orderBy: { id: 'asc' }, skip, take: limit,
    }),
  ]);
  return { total, data };
}

export async function getUser(id) {
  const u = await prisma.user.findUnique({
    where: { id },
    select: { ...publicUser, _count: { select: { items: true, outfits: true, wearLogs: true, wishlist: true } } },
  });
  if (!u) throw new HttpError(404, 'Пользователь не найден');
  return u;
}

export async function setRole(actor, id, role) {
  if (actor.id === id) throw new HttpError(400, 'Нельзя изменить собственную роль');
  await getUser(id);
  return prisma.user.update({ where: { id }, data: { role }, select: publicUser });
}

export async function removeUser(actor, id) {
  if (actor.id === id) throw new HttpError(400, 'Нельзя удалить самого себя');
  await getUser(id);
  await prisma.user.delete({ where: { id } }); // связанные данные удаляются каскадом
  return { id };
}

// Импорт резервной копии: полностью заменяет данные гардероба пользователя (одна транзакция)
export async function importData(userId, d) {
  const items = d.items || [];
  const itemIds = new Set(items.map((i) => i.id));
  const outfits = (d.outfits || [])
    .map((o) => ({ ...o, itemIds: (o.itemIds || []).filter((id) => itemIds.has(id)) }))
    .filter((o) => o.itemIds.length);
  const seen = new Set();
  const logs = [];
  for (const l of d.wearLogs || []) {
    const ids = l.itemIds.filter((id) => itemIds.has(id));
    if (!ids.length) continue;
    const signature = [...ids].sort().join(',');
    const key = `${l.date}|${signature}`;
    if (seen.has(key)) continue;
    seen.add(key);
    logs.push({ id: l.id, date: l.date, signature, ids });
  }

  return prisma.$transaction(async (tx) => {
    const w = { where: { userId } };
    await tx.wearLog.deleteMany(w);
    await tx.outfit.deleteMany(w);
    await tx.item.deleteMany(w);
    await tx.wishItem.deleteMany(w);

    if (items.length) await tx.item.createMany({ data: items.map((i) => ({ ...i, userId })) });
    if (d.wishlist?.length) await tx.wishItem.createMany({ data: d.wishlist.map((x) => ({ ...x, userId })) });
    for (const o of outfits) {
      await tx.outfit.create({
        data: { id: o.id, userId, name: o.name || 'Образ', fav: o.fav ?? false, items: { connect: o.itemIds.map((id) => ({ id })) } },
      });
    }
    for (const l of logs) {
      await tx.wearLog.create({
        data: { id: l.id, userId, date: l.date, signature: l.signature, items: { connect: l.ids.map((id) => ({ id })) } },
      });
    }
    if (d.settings) {
      const cur = await tx.user.findUnique({ where: { id: userId }, select: { settings: true } });
      await tx.user.update({ where: { id: userId }, data: { settings: { ...(cur?.settings || {}), ...d.settings } } });
    }
    return { items: items.length, outfits: outfits.length, wearLogs: logs.length, wishlist: d.wishlist?.length || 0 };
  }, { timeout: 60000 });
}
