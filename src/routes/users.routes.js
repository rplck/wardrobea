import { Router } from 'express';
import * as c from '../controllers/users.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { updateMeSchema, importSchema } from '../validators/index.js';

const r = Router();
r.use(requireAuth);
r.patch('/me', validateBody(updateMeSchema, { partial: true }), h(c.updateMe));
r.delete('/me/data', h(c.resetData));
r.post('/me/import', validateBody(importSchema), h(c.importData));
export default r;
