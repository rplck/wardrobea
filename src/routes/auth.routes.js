import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import * as c from '../controllers/auth.controller.js';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { registerSchema, loginSchema } from '../validators/index.js';

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 50, standardHeaders: true, legacyHeaders: false,
  message: { error: { status: 429, message: 'Слишком много попыток. Попробуйте позже' } },
});

const r = Router();
r.post('/register', limiter, validateBody(registerSchema), h(c.register));
r.post('/login', limiter, validateBody(loginSchema), h(c.login));
r.get('/me', requireAuth, h(c.me));
export default r;
