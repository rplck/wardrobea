import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import * as a from '../controllers/admin.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, intParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { roleSchema } from '../validators/index.js';
import { TABLES } from '../services/admin.service.js';
import { HttpError } from '../utils/HttpError.js';

const r = Router();
r.param('id', intParam);
r.param('table', (_req, _res, next, v) =>
  Object.hasOwn(TABLES, v) ? next() : next(new HttpError(404, 'Таблица не найдена')));
r.use(requireAuth, requireRole('admin'));

// пользователи
r.get('/users', h(c.adminList));
r.get('/users/:id', h(c.adminGet));
r.patch('/users/:id/role', validateBody(roleSchema), h(c.adminSetRole));
r.delete('/users/:id', h(c.adminRemove));

// админ-панель: обзор, просмотр всей БД, выгрузка
r.get('/overview', h(a.overview));
r.get('/db', h(a.tables));
r.get('/db/:table', h(a.rows));
r.get('/db/:table/:rowId', h(a.row));
r.get('/export', h(a.exportJson));
r.get('/export/:table', h(a.exportCsv));
export default r;
