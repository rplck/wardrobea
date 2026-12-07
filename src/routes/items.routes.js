import { Router } from 'express';
import * as c from '../controllers/items.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, uuidParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { itemCreateSchema, itemUpdateSchema } from '../validators/index.js';

const r = Router();
r.param('id', uuidParam);
r.use(requireAuth);
r.get('/', h(c.list));
r.post('/', validateBody(itemCreateSchema), h(c.create));
r.get('/:id', h(c.getById));
r.get('/:id/outfits', h(c.outfits));
r.patch('/:id', validateBody(itemUpdateSchema, { partial: true }), h(c.update));
r.delete('/:id', h(c.remove));
export default r;
