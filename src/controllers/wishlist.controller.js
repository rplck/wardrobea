import * as wish from '../services/wishlist.service.js';

export const list = async (req, res) => res.json({ data: await wish.list(req.user, req.query) });
export const getById = async (req, res) => res.json({ data: await wish.getById(req.user, req.params.id) });
export const create = async (req, res) => res.status(201).json({ data: await wish.create(req.user, req.body) });
export const update = async (req, res) => res.json({ data: await wish.update(req.user, req.params.id, req.body) });
export const remove = async (req, res) => res.json({ message: 'Удалено из вишлиста', data: await wish.remove(req.user, req.params.id) });
export const purchase = async (req, res) => res.status(201).json({ data: await wish.purchase(req.user, req.params.id, req.body) });
