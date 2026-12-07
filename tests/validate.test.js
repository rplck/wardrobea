import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, isUuid, isRealDate } from '../src/utils/validate.js';
import { registerSchema, itemCreateSchema, itemUpdateSchema } from '../src/validators/index.js';

const expect400 = (fn) => assert.throws(fn, (e) => e.status === 400);

test('регистрация: роль из тела игнорируется', () => {
  const out = validate(registerSchema, { name: 'Аня', email: 'A@B.kz', password: 'abcd1234', role: 'admin' });
  assert.equal(out.role, undefined);
  assert.equal(out.email, 'a@b.kz');
});

test('регистрация: слабый пароль и плохой email -> 400', () => {
  expect400(() => validate(registerSchema, { name: 'A', email: 'a@b.kz', password: 'short1' }));
  expect400(() => validate(registerSchema, { name: 'A', email: 'a@b.kz', password: 'onlyletters' }));
  expect400(() => validate(registerSchema, { name: 'A', email: 'not-email', password: 'abcd1234' }));
});

test('вещь: wears и userId отбрасываются (mass assignment)', () => {
  const out = validate(itemCreateSchema, { name: 'Куртка', category: 'Обувь', wears: 99, userId: 5 });
  assert.equal(out.wears, undefined);
  assert.equal(out.userId, undefined);
});

test('вещь: неверная категория, тип цены, пустой PATCH -> 400', () => {
  expect400(() => validate(itemCreateSchema, { name: 'X', category: 'Шляпы' }));
  expect400(() => validate(itemCreateSchema, { name: 'X', category: 'Обувь', price: '100' }));
  expect400(() => validate(itemUpdateSchema, {}, { partial: true }));
  expect400(() => validate(itemCreateSchema, [], {}));
});

test('PATCH: частичное обновление допускается', () => {
  assert.deepEqual(validate(itemUpdateSchema, { fav: true }, { partial: true }), { fav: true });
});

test('uuid и даты', () => {
  assert.ok(isUuid('3f2b8c1e-5a7d-4c1b-9e3f-0a1b2c3d4e5f'));
  assert.ok(!isUuid('123'));
  assert.ok(isRealDate('2026-02-28'));
  assert.ok(!isRealDate('2026-02-30'));
});
