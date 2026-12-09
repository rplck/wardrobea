import { prisma } from '../config/prisma.js';
import { HttpError } from '../utils/HttpError.js';

const pick = (s) => Object.fromEntries(s.split(' ').map((k) => [k, true]));
const NEWEST = [{ createdAt: 'desc' }, { id: 'asc' }];

// Таблицы, доступные в админ-панели. passwordHash нигде не выбирается:
// хеши паролей не покидают сервер (требование ТЗ 3.6), ни в просмотре, ни в выгрузке.
export const TABLES = {
  users: { label: 'Пользователи', model: 'user', fields: 'id email name role settings createdAt', search: ['email', 'name'], order: [{ id: 'asc' }] },
  items: { label: 'Вещи', model: 'item', fields: 'id userId name category color season brand price tags notes wears fav laundry url createdAt updatedAt', photo: 'photo', search: ['name', 'brand', 'category', 'color', 'notes'], order: NEWEST },
  outfits: { label: 'Образы', model: 'outfit', fields: 'id userId name fav createdAt', rel: 'items', search: ['name'], order: NEWEST },
  wearLogs: { label: 'История носки', model: 'wearLog', fields: 'id userId date signature createdAt', rel: 'items', search: ['date', 'signature'], order: NEWEST },
  wishlist: { label: 'Вишлист', model: 'wishItem', fields: 'id userId name brand size price currency url note createdAt', photo: 'img', search: ['name', 'brand', 'note'], order: NEWEST },
};

const COUNTS = ['itemsCount', 'outfitsCount', 'wearLogsCount', 'wishlistCount'];

// photos: false — фото (base64) вообще не читаются из БД, списки остаются лёгкими
const selectOf = (t, { photos = false, counts = false } = {}) => {
  const s = pick(t.fields);
  if (photos && t.photo) s[t.photo] = true;
  if (t.rel) s[t.rel] = { select: { id: true } };
  if (counts && t.model === 'user') s._count = { select: { items: true, outfits: true, wearLogs: true, wishlist: true } };
  return s;
};

export const columnsOf = (t, { photos = false, counts = false } = {}) => [
  ...t.fields.split(' '),
  ...(photos && t.photo ? [t.photo] : []),
  ...(t.rel ? ['itemIds'] : []),
  ...(counts && t.model === 'user' ? COUNTS : []),
];

const flat = (t, r) => {
  const { items, _count, ...o } = r;
  if (t.rel) o.itemIds = items.map((i) => i.id);
  if (_count) Object.assign(o, { itemsCount: _count.items, outfitsCount: _count.outfits, wearLogsCount: _count.wearLogs, wishlistCount: _count.wishlist });
  return o;
};

export async function overview() {
  const week = new Date(Date.now() - 7 * 864e5);
  const [users, admins, items, outfits, wearLogs, wishlist, newUsers, value, cats, latest] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.count({ where: { role: 'admin' } }),
    prisma.item.count(),
    prisma.outfit.count(),
    prisma.wearLog.count(),
    prisma.wishItem.count(),
    prisma.user.count({ where: { createdAt: { gte: week } } }),
    prisma.item.aggregate({ _sum: { price: true } }),
    prisma.item.groupBy({ by: ['category'], _count: { _all: true }, orderBy: { _count: { category: 'desc' } }, take: 6 }),
    prisma.user.findMany({ select: pick('id email name role createdAt'), orderBy: { createdAt: 'desc' }, take: 5 }),
  ]);
  let dbSizeBytes = null;
  try {
    const [{ size }] = await prisma.$queryRaw`SELECT pg_database_size(current_database())::bigint AS size`;
    dbSizeBytes = Number(size);
  } catch { /* не критично: размер БД просто не покажем */ }
  return {
    counts: { users, admins, items, outfits, wearLogs, wishlist },
    newUsers7d: newUsers,
    totalValue: value._sum.price || 0,
    categories: cats.map((c) => ({ category: c.category, count: c._count._all })),
    latestUsers: latest,
    dbSizeBytes,
  };
}

export async function tables() {
  const counts = await prisma.$transaction(Object.values(TABLES).map((t) => prisma[t.model].count()));
  return Object.entries(TABLES).map(([name, t], i) => ({ name, label: t.label, count: counts[i] }));
}

export async function rows(name, { skip, limit, q, userId }) {
  const t = TABLES[name];
  const where = {};
  if (q) {
    where.OR = t.search.map((f) => ({ [f]: { contains: q, mode: 'insensitive' } }));
    if (name === 'users' && /^\d{1,9}$/.test(q)) where.OR.push({ id: Number(q) });
  }
  if (userId !== undefined) where[name === 'users' ? 'id' : 'userId'] = userId;
  const m = prisma[t.model];
  const [total, data] = await prisma.$transaction([
    m.count({ where }),
    m.findMany({ where, select: selectOf(t, { counts: true }), orderBy: t.order, skip, take: limit }),
  ]);
  return { total, columns: columnsOf(t, { counts: true }), data: data.map((r) => flat(t, r)) };
}

// Одна запись целиком (с фото)
export async function row(name, id) {
  const t = TABLES[name];
  const r = await prisma[t.model].findUnique({ where: { id }, select: selectOf(t, { photos: true, counts: true }) });
  if (!r) throw new HttpError(404, 'Запись не найдена');
  return flat(t, r);
}

// Вся база одним объектом (для скачивания JSON)
export async function dump({ photos, by }) {
  const names = Object.keys(TABLES);
  const lists = await prisma.$transaction(
    names.map((n) => prisma[TABLES[n].model].findMany({ select: selectOf(TABLES[n], { photos }), orderBy: TABLES[n].order })),
  );
  const data = {};
  names.forEach((n, i) => { data[n] = lists[i].map((r) => flat(TABLES[n], r)); });
  return {
    app: 'WARDROBE OS',
    exportedAt: new Date().toISOString(),
    exportedBy: by,
    photosIncluded: photos,
    counts: Object.fromEntries(names.map((n) => [n, data[n].length])),
    data,
  };
}

export async function dumpTable(name, { photos }) {
  const t = TABLES[name];
  const list = await prisma[t.model].findMany({ select: selectOf(t, { photos }), orderBy: t.order });
  return { columns: columnsOf(t, { photos }), rows: list.map((r) => flat(t, r)) };
}
