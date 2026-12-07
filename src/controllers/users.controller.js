import * as users from '../services/users.service.js';
import { pageParams } from '../services/ownership.js';

export const updateMe = async (req, res) => res.json({ data: await users.updateMe(req.user.id, req.body) });
export const resetData = async (req, res) => res.json({ message: 'Данные удалены', data: await users.resetData(req.user.id) });

export const importData = async (req, res) => res.status(201).json({ message: 'Данные импортированы', data: await users.importData(req.user.id, req.body) });

export async function adminList(req, res) {
  const p = pageParams(req.query);
  const { total, data } = await users.listUsers(p);
  res.json({ data, meta: { total, page: p.page, limit: p.limit } });
}
export const adminGet = async (req, res) => res.json({ data: await users.getUser(Number(req.params.id)) });
export const adminSetRole = async (req, res) =>
  res.json({ data: await users.setRole(req.user, Number(req.params.id), req.body.role) });
export const adminRemove = async (req, res) =>
  res.json({ message: 'Пользователь удалён', data: await users.removeUser(req.user, Number(req.params.id)) });
