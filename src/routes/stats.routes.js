import { Router } from 'express';
import * as c from '../controllers/stats.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { requireAuth } from '../middleware/requireAuth.js';

const r = Router();
r.get('/', requireAuth, h(c.get));
export default r;
