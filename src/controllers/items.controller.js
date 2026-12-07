import * as items from '../services/items.service.js';

export const list = async (req, res) => res.json(await items.list(req.user, req.query));
export const getById = async (req, res) => res.json({ data: await items.getById(req.user, req.params.id) });
export const create = async (req, res) => res.status(201).json({ data: await items.create(req.user, req.body) });
export const update = async (req, res) => res.json({ data: await items.update(req.user, req.params.id, req.body) });
export const remove = async (req, res) => res.json({ message: 'Вещь удалена', data: await items.remove(req.user, req.params.id) });
export const outfits = async (req, res) => res.json({ data: await items.outfitsOfItem(req.user, req.params.id) });
