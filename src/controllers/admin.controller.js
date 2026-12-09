import * as admin from '../services/admin.service.js';
import { pageParams } from '../services/ownership.js';
import { isUuid } from '../utils/validate.js';
import { toCsv } from '../utils/csv.js';
import { HttpError } from '../utils/HttpError.js';

const stamp = () => new Date().toISOString().slice(0, 10);

function sendFile(res, type, name, body) {
  res.setHeader('Content-Type', `${type}; charset=utf-8`);
  res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(body);
}

export const overview = async (_req, res) => res.json({ data: await admin.overview() });
export const tables = async (_req, res) => res.json({ data: await admin.tables() });

export async function rows(req, res) {
  const p = pageParams(req.query);
  const q = String(req.query.q ?? '').trim().slice(0, 100);
  let userId;
  if (req.query.userId !== undefined) {
    if (!/^\d{1,9}$/.test(String(req.query.userId))) throw new HttpError(400, 'userId должен быть целым числом');
    userId = Number(req.query.userId);
  }
  const { total, columns, data } = await admin.rows(req.params.table, { ...p, q, userId });
  res.json({ data, meta: { total, page: p.page, limit: p.limit, columns } });
}

export async function row(req, res) {
  const { table, rowId } = req.params;
  if (table === 'users') {
    if (!/^\d{1,9}$/.test(rowId)) throw new HttpError(400, 'Некорректный id: ожидается целое число');
  } else if (!isUuid(rowId)) {
    throw new HttpError(400, 'Некорректный id: ожидается UUID');
  }
  res.json({ data: await admin.row(table, table === 'users' ? Number(rowId) : rowId) });
}

export async function exportJson(req, res) {
  const dump = await admin.dump({ photos: req.query.photos !== 'false', by: req.user.email });
  sendFile(res, 'application/json', `wardrobe-os-${stamp()}.json`, JSON.stringify(dump, null, 2));
}

export async function exportCsv(req, res) {
  const { columns, rows: list } = await admin.dumpTable(req.params.table, { photos: req.query.photos === 'true' });
  sendFile(res, 'text/csv', `wardrobe-os-${req.params.table}-${stamp()}.csv`, toCsv(columns, list));
}
