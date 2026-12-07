import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, intParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireRole } from '../middleware/requireRole.js';
import { roleSchema } from '../validators/index.js';

const r = Router();
r.param('id', intParam);
r.use(requireAuth, requireRole('admin'));
r.get('/users', h(c.adminList));
r.get('/users/:id', h(c.adminGet));
r.patch('/users/:id/role', validateBody(roleSchema), h(c.adminSetRole));
r.delete('/users/:id', h(c.adminRemove));
export default r;
