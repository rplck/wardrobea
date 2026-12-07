// Запуск «всё в одном» без установки PostgreSQL: npm run local
// Поднимает встроенный PostgreSQL (пакет embedded-postgres), создаёт БД и таблицы, грузит seed, стартует сервер.
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

let EmbeddedPostgres;
try {
  ({ default: EmbeddedPostgres } = await import('embedded-postgres'));
} catch {
  console.error('\nНе установлен embedded-postgres. Выполните:\n\n  npm install embedded-postgres\n\nи повторите: npm run local\n');
  process.exit(1);
}

const PORT = 54329;
const dataDir = path.join(root, '.pgdata');
const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: 'postgres',
  password: 'postgres',
  port: PORT,
  persistent: true,
});

if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) {
  console.log('Первый запуск: создаю локальную базу PostgreSQL (скачивание может занять минуту)...');
  await pg.initialise();
}
await pg.start();
try { await pg.createDatabase('wardrobe_os'); } catch { /* уже существует */ }

process.env.DATABASE_URL = `postgresql://postgres:postgres@localhost:${PORT}/wardrobe_os?schema=public`;
process.env.JWT_SECRET ||= crypto.randomBytes(48).toString('hex');
process.env.SEED_ADMIN_PASSWORD ||= 'Admin12345';
process.env.SEED_USER_PASSWORD ||= 'User12345';

const run = (cmd) => execSync(cmd, { stdio: 'inherit', env: process.env });
console.log('Создаю таблицы...');
// Клиент Prisma обычно уже сгенерирован при npm install. Повторная генерация на Windows
// падает с EPERM, если файл движка занят другим процессом, поэтому делаем её только при необходимости.
if (!fs.existsSync(path.join(root, 'node_modules', '.prisma', 'client', 'index.js'))) run('npx prisma generate');
run('npx prisma db push --skip-generate --accept-data-loss');
console.log('Загружаю тестовые данные...');
run('node prisma/seed.js');

const stop = async () => { try { await pg.stop(); } catch { /* ignore */ } process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

await import('../src/server.js');
console.log('\nВход: user@wardrobe.local / User12345   или   admin@wardrobe.local / Admin12345\n');
