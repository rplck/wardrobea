import { getStats } from '../services/stats.service.js';

export const get = async (req, res) => res.json({ data: await getStats(req.user) });
