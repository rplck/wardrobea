import { HttpError } from './HttpError.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const URL_RE = /^https?:\/\/\S+$/i;
const PHOTO_RE = /^(data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+|https?:\/\/\S+)$/i;

export const isUuid = (v) => typeof v === 'string' && UUID_RE.test(v);

export function isRealDate(v) {
  if (typeof v !== 'string' || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

// Проверка одного значения по правилу. Возвращает { value } или { error }
function check(rule, v, label) {
  const bad = (msg) => ({ error: `${label}: ${msg}` });
  switch (rule.type) {
    case 'string': {
      if (typeof v !== 'string') return bad('должно быть строкой');
      const s = v.trim();
      if (rule.min !== undefined && s.length < rule.min) return bad(`минимум ${rule.min} симв.`);
      if (rule.max !== undefined && s.length > rule.max) return bad(`максимум ${rule.max} симв.`);
      if (rule.enum && !rule.enum.includes(s)) return bad(`допустимо: ${rule.enum.join(', ')}`);
      if (rule.email && !EMAIL_RE.test(s)) return bad('некорректный email');
      if (rule.urlOrEmpty && s !== '' && !URL_RE.test(s)) return bad('должна быть ссылка http(s)://');
      if (rule.photo && s !== '' && !PHOTO_RE.test(s)) return bad('допустимы data:image или http(s)-ссылка');
      return { value: rule.lower ? s.toLowerCase() : s };
    }
    case 'password': {
      if (typeof v !== 'string') return bad('должен быть строкой');
      if (v.length < 8 || v.length > 72) return bad('длина от 8 до 72 символов');
      if (!/[A-Za-zА-Яа-я]/.test(v) || !/\d/.test(v)) return bad('нужны буквы и цифры');
      return { value: v };
    }
    case 'number': {
      if (typeof v !== 'number' || !Number.isFinite(v)) return bad('должно быть числом');
      if (rule.int && !Number.isInteger(v)) return bad('должно быть целым');
      if (rule.min !== undefined && v < rule.min) return bad(`не меньше ${rule.min}`);
      if (rule.max !== undefined && v > rule.max) return bad(`не больше ${rule.max}`);
      return { value: v };
    }
    case 'boolean':
      return typeof v === 'boolean' ? { value: v } : bad('должно быть true/false');
    case 'uuid':
      return isUuid(v) ? { value: v.toLowerCase() } : bad('должен быть UUID');
    case 'date':
      return isRealDate(v) ? { value: v } : bad('формат YYYY-MM-DD');
    case 'array': {
      if (!Array.isArray(v)) return bad('должно быть массивом');
      if (rule.max !== undefined && v.length > rule.max) return bad(`максимум ${rule.max} элементов`);
      if (rule.min !== undefined && v.length < rule.min) return bad(`минимум ${rule.min} элементов`);
      const out = [];
      for (const el of v) {
        const r = check(rule.of, el, label);
        if (r.error) return r;
        out.push(r.value);
      }
      return { value: rule.unique ? [...new Set(out)] : out };
    }
    case 'custom':
      return rule.fn(v, label);
    default:
      throw new Error(`Неизвестный тип правила: ${rule.type}`);
  }
}

/**
 * Валидирует data по схеме. Лишние поля отбрасываются (защита от mass assignment:
 * клиент не может передать role, userId, wears и т.п.).
 */
export function validate(schema, data, { partial = false } = {}) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new HttpError(400, 'Тело запроса должно быть JSON-объектом');
  }
  const out = {};
  const details = [];
  for (const [key, rule] of Object.entries(schema)) {
    const label = rule.label || key;
    const v = data[key];
    if (v === undefined) {
      if (rule.required && !partial) details.push({ field: key, message: `${label}: обязательное поле` });
      continue;
    }
    if (v === null) {
      if (rule.nullable) out[key] = null;
      else details.push({ field: key, message: `${label}: не может быть null` });
      continue;
    }
    const r = check(rule, v, label);
    if (r.error) details.push({ field: key, message: r.error });
    else out[key] = r.value;
  }
  if (details.length) throw new HttpError(400, 'Ошибка валидации', details);
  if (partial && Object.keys(out).length === 0) {
    throw new HttpError(400, 'Нет полей для обновления');
  }
  return out;
}
