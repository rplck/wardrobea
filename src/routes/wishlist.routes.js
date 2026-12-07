import { Router } from 'express';
import * as c from '../controllers/wishlist.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody, uuidParam } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { wishCreateSchema, wishUpdateSchema, wishPurchaseSchema } from '../validators/index.js';

const r = Router();
r.param('id', uuidParam);
r.use(requireAuth);
r.get('/', h(c.list));
r.post('/', validateBody(wishCreateSchema), h(c.create));
r.get('/:id', h(c.getById));
r.patch('/:id', validateBody(wishUpdateSchema, { partial: true }), h(c.update));
r.delete('/:id', h(c.remove));
r.post('/:id/purchase', validateBody(wishPurchaseSchema), h(c.purchase));
export default r;
