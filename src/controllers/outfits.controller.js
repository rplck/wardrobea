import * as outfits from '../services/outfits.service.js';

export const list = async (req, res) => res.json({ data: await outfits.list(req.user, req.query) });
export const getById = async (req, res) => res.json({ data: await outfits.getById(req.user, req.params.id) });
export const create = async (req, res) => res.status(201).json({ data: await outfits.create(req.user, req.body) });
export const update = async (req, res) => res.json({ data: await outfits.update(req.user, req.params.id, req.body) });
export const remove = async (req, res) => res.json({ message: 'Образ удалён', data: await outfits.remove(req.user, req.params.id) });
