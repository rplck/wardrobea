import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import routes from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.disable('x-powered-by');
// CSP отключён: фронтенд — один HTML с inline-скриптом и внешними API погоды/поиска
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: env.corsOrigins.length ? env.corsOrigins : false }));
// импорт резервной копии может содержать много фото — для него лимит больше
app.use('/api/users/me/import', express.json({ limit: '30mb' }));
app.use(express.json({ limit: '2mb' })); // фото вещей хранятся как сжатые data:image

app.use('/api', routes);
app.use('/api', notFound);

// админ-панель: страница отдаётся всем, но все данные приходят только через /api/admin/* (JWT + роль admin)
app.get(['/admin', '/admin/'], (_req, res) => res.sendFile(path.join(__dirname, '../public/admin.html')));

app.use(express.static(path.join(__dirname, '../public')));

app.use(errorHandler);
export default app;
