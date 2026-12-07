// Тестовые данные. Запуск: npm run db:seed (только для разработки!)
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function upsertUser(email, name, role, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  return prisma.user.upsert({
    where: { email },
    update: { name, role, passwordHash },
    create: { email, name, role, passwordHash },
  });
}

async function main() {
  await upsertUser('admin@wardrobe.local', 'Администратор', 'admin', process.env.SEED_ADMIN_PASSWORD || 'Admin12345');
  const user = await upsertUser('user@wardrobe.local', 'Алия', 'user', process.env.SEED_USER_PASSWORD || 'User12345');

  if ((await prisma.item.count({ where: { userId: user.id } })) === 0) {
    const mk = (name, category, color, season, brand, price, wears = 0) =>
      prisma.item.create({ data: { userId: user.id, name, category, color, season, brand, price, wears, tags: [] } });
    const [jacket, tee, hoodie, jeans, shoes] = await Promise.all([
      mk('Куртка Carhartt Detroit', 'Верхняя одежда', 'Коричневый', 'Демисезонный', 'Carhartt', 62000, 4),
      mk('Белая футболка', 'Футболки', 'Белый', 'Лето', 'Uniqlo', 7000, 6),
      mk('Серое худи', 'Худи', 'Серый', 'Осень', 'Nike', 24000, 3),
      mk('Джинсы прямые', 'Джинсы', 'Синий', 'Всесезонный', "Levi's", 31000, 5),
      mk('Кроссовки Dunk Low', 'Обувь', 'Чёрный', 'Всесезонный', 'Nike', 55000, 2),
    ]);
    const connect = (...x) => x.map((i) => ({ id: i.id }));
    await prisma.outfit.create({ data: { userId: user.id, name: 'Повседневный', fav: true, items: { connect: connect(tee, jeans, shoes) } } });
    await prisma.outfit.create({ data: { userId: user.id, name: 'Прохладный день', items: { connect: connect(jacket, hoodie, jeans, shoes) } } });
    await prisma.wishItem.create({ data: { userId: user.id, name: 'Stone Island худи', brand: 'Stone Island', size: 'M', price: 180, currency: '$', url: 'https://www.grailed.com/' } });
  }
  console.log('Seed выполнен: admin@wardrobe.local, user@wardrobe.local');
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
