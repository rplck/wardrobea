import { Router } from 'express';
import * as c from '../controllers/outfits.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, uuidParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { outfitCreateSchema, outfitUpdateSchema } from '../validators/index.js';

const r = Router();
r.param('id', uuidParam);
r.use(requireAuth);
r.get('/', h(c.list));
r.post('/', validateBody(outfitCreateSchema), h(c.create));
r.get('/:id', h(c.getById));
r.patch('/:id', validateBody(outfitUpdateSchema), h(c.update));
r.delete('/:id', h(c.remove));
export default r;
