import * as logs from '../services/wearLogs.service.js';

export const list = async (req, res) => res.json({ data: await logs.list(req.user, req.query) });
export const create = async (req, res) => res.status(201).json({ data: await logs.create(req.user, req.body) });
export const remove = async (req, res) => res.json({ message: 'Запись отменена', data: await logs.remove(req.user, req.params.id) });
