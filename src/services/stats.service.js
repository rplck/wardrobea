import { prisma } from '../config/prisma.js';
import { CATEGORIES, SEASONS } from '../config/constants.js';

export async function getStats(user) {
  const where = { userId: user.id };
  const [items, wearLogs] = await Promise.all([
    prisma.item.findMany({ where, select: { id: true, name: true, category: true, season: true, price: true, wears: true } }),
    prisma.wearLog.count({ where }),
  ]);
  const count = (keys, f) => Object.fromEntries(keys.map((k) => [k, items.filter((i) => i[f] === k).length]));
  const priced = items.filter((i) => i.price > 0);
  const byWears = [...items].sort((a, b) => b.wears - a.wears);
  return {
    totalItems: items.length,
    totalValue: priced.reduce((s, i) => s + i.price, 0),
    wearLogs,
    byCategory: count(CATEGORIES, 'category'),
    bySeason: count(SEASONS, 'season'),
    mostWorn: byWears.filter((i) => i.wears > 0).slice(0, 5),
    leastWorn: [...byWears].reverse().slice(0, 5),
    costPerWear: priced.filter((i) => i.wears > 0)
      .map((i) => ({ id: i.id, name: i.name, value: Math.round(i.price / i.wears) }))
      .sort((a, b) => a.value - b.value),
  };
}
