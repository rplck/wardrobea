import { validate } from '../utils/validate.js';
import { CATEGORIES, SEASONS, COLORS, THEMES, ROLES } from '../config/constants.js';

const str = (max, extra = {}) => ({ type: 'string', max, ...extra });

export const registerSchema = {
  name: { type: 'string', required: true, min: 1, max: 60, label: 'Имя' },
  email: { type: 'string', required: true, email: true, lower: true, max: 120, label: 'Email' },
  password: { type: 'password', required: true, label: 'Пароль' },
  // role намеренно отсутствует: публичная регистрация всегда создаёт роль user
};

export const loginSchema = {
  email: { type: 'string', required: true, email: true, lower: true, max: 120, label: 'Email' },
  password: { type: 'string', required: true, min: 1, max: 72, label: 'Пароль' },
};

export const settingsRule = {
  type: 'custom',
  fn(v, label) {
    if (typeof v !== 'object' || Array.isArray(v)) return { error: `${label}: должен быть объектом` };
    const out = {};
    if (v.theme !== undefined) {
      if (!THEMES.includes(v.theme)) return { error: `${label}.theme: допустимо ${THEMES.join(', ')}` };
      out.theme = v.theme;
    }
    if (v.city !== undefined) {
      if (!(v.city === 'auto' || (Number.isInteger(v.city) && v.city >= 0 && v.city < 50))) {
        return { error: `${label}.city: 'auto' или индекс города` };
      }
      out.city = v.city;
    }
    if (v.params !== undefined) {
      if (typeof v.params !== 'object' || v.params === null || Array.isArray(v.params)) {
        return { error: `${label}.params: должен быть объектом` };
      }
      const p = {};
      for (const k of ['h', 'w', 'f']) {
        const x = v.params[k];
        if (x === undefined || x === null) continue;
        if (!['string', 'number'].includes(typeof x) || String(x).length > 10 || !/^[\d.,]*$/.test(String(x))) {
          return { error: `${label}.params.${k}: некорректное число` };
        }
        p[k] = String(x);
      }
      out.params = p;
    }
    return { value: out };
  },
};

export const updateMeSchema = {
  name: { type: 'string', min: 1, max: 60, label: 'Имя' },
  settings: { ...settingsRule, label: 'settings' },
};

const itemFields = {
  name: { type: 'string', required: true, min: 1, max: 120, label: 'Название' },
  category: { type: 'string', required: true, enum: CATEGORIES, label: 'Категория' },
  color: { type: 'string', enum: COLORS, label: 'Цвет' },
  season: { type: 'string', enum: SEASONS, label: 'Сезон' },
  brand: str(80, { label: 'Бренд' }),
  price: { type: 'number', min: 0, max: 1e9, nullable: true, label: 'Цена' },
  tags: { type: 'array', of: str(30), max: 20, label: 'Теги' },
  notes: str(1000, { label: 'Заметки' }),
  fav: { type: 'boolean', label: 'Избранное' },
  laundry: { type: 'boolean', label: 'В стирке' },
  photo: str(1_500_000, { photo: true, label: 'Фото' }),
  url: str(500, { urlOrEmpty: true, label: 'Ссылка' }),
};
// wears — только на сервере (меняется через /api/wear-logs), клиент задать не может
export const itemCreateSchema = { id: { type: 'uuid', label: 'id' }, ...itemFields };
export const itemUpdateSchema = itemFields;

export const outfitCreateSchema = {
  id: { type: 'uuid', label: 'id' },
  name: { type: 'string', min: 1, max: 120, label: 'Название' },
  fav: { type: 'boolean', label: 'Избранное' },
  itemIds: { type: 'array', of: { type: 'uuid' }, required: true, min: 1, max: 12, unique: true, label: 'itemIds' },
};
export const outfitUpdateSchema = outfitCreateSchema;

export const wearLogCreateSchema = {
  id: { type: 'uuid', label: 'id' },
  date: { type: 'date', label: 'Дата' },
  outfitId: { type: 'uuid', label: 'outfitId' },
  itemIds: { type: 'array', of: { type: 'uuid' }, min: 1, max: 12, unique: true, label: 'itemIds' },
};

const wishFields = {
  name: { type: 'string', required: true, min: 1, max: 120, label: 'Название' },
  brand: str(80, { label: 'Бренд' }),
  size: str(20, { label: 'Размер' }),
  price: { type: 'number', min: 0, max: 1e9, nullable: true, label: 'Цена' },
  currency: { type: 'string', enum: ['₸', '$'], label: 'Валюта' },
  url: str(500, { urlOrEmpty: true, label: 'Ссылка' }),
  img: str(1_500_000, { photo: true, label: 'Фото' }),
  note: str(1000, { label: 'Заметки' }),
};
export const wishCreateSchema = { id: { type: 'uuid', label: 'id' }, ...wishFields };
export const wishUpdateSchema = wishFields;
export const wishPurchaseSchema = {
  category: { type: 'string', enum: CATEGORIES, label: 'Категория' },
  color: { type: 'string', enum: COLORS, label: 'Цвет' },
};

export const roleSchema = {
  role: { type: 'string', required: true, enum: ROLES, label: 'Роль' },
};

// ---- Импорт резервной копии (перенос данных, в т.ч. из старой версии на Firebase) ----
const listOf = (schema, max, label) => ({
  type: 'array', max, label,
  of: {
    type: 'custom',
    fn(v, lbl) {
      try {
        return { value: validate(schema, v) };
      } catch (e) {
        return { error: `${lbl}: ${e.details?.[0]?.message || e.message}` };
      }
    },
  },
});

const importItem = { ...itemCreateSchema, id: { type: 'uuid', required: true, label: 'id' }, wears: { type: 'number', int: true, min: 0, max: 100000, label: 'wears' } };
const importOutfit = { ...outfitCreateSchema, id: { type: 'uuid', required: true, label: 'id' }, itemIds: { type: 'array', of: { type: 'uuid' }, max: 12, unique: true, label: 'itemIds' } };
const importLog = {
  id: { type: 'uuid', required: true, label: 'id' },
  date: { type: 'date', required: true, label: 'Дата' },
  itemIds: { type: 'array', of: { type: 'uuid' }, required: true, min: 1, max: 12, unique: true, label: 'itemIds' },
};
const importWish = { ...wishCreateSchema, id: { type: 'uuid', required: true, label: 'id' } };

export const importSchema = {
  items: listOf(importItem, 1000, 'items'),
  outfits: listOf(importOutfit, 500, 'outfits'),
  wearLogs: listOf(importLog, 2000, 'wearLogs'),
  wishlist: listOf(importWish, 500, 'wishlist'),
  settings: { ...settingsRule, label: 'settings' },
};
