import { Router } from 'express';
import * as c from '../controllers/wearLogs.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, uuidParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { wearLogCreateSchema } from '../validators/index.js';

const r = Router();
r.param('id', uuidParam);
r.use(requireAuth);
r.get('/', h(c.list));
r.post('/', validateBody(wearLogCreateSchema), h(c.create));
r.delete('/:id', h(c.remove));
export default r;
