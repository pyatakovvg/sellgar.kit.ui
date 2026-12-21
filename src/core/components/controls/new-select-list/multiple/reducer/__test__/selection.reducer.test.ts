import assert from 'node:assert/strict';
import test from 'node:test';

import { selectionReducer } from '../selection.reducer.ts';

test('выбор способов по одному и снятие отдельного способа', () => {
  const first = selectionReducer<string>([], { type: 'toggle', key: 'pickup' });
  const all = selectionReducer(first, { type: 'toggle', key: 'courier' });

  assert.deepEqual(first, ['pickup']);
  assert.deepEqual(all, ['pickup', 'courier']);
  assert.deepEqual(selectionReducer(all, { type: 'toggle', key: 'pickup' }), ['courier']);
});

test('выбрать все: пусто → все → пусто', () => {
  const keys = ['pickup', 'courier'];
  const all = selectionReducer<string>([], { type: 'toggle-all', keys });

  assert.deepEqual(all, keys);
  assert.deepEqual(selectionReducer(all, { type: 'toggle-all', keys }), []);
});

test('выбрать все при частичном выборе дополняет список без потери посторонних значений', () => {
  assert.deepEqual(selectionReducer(['outside', 'pickup'], { type: 'toggle-all', keys: ['pickup', 'courier'] }), [
    'outside',
    'pickup',
    'courier',
  ]);
});

test('снятие всех сохраняет отключённые выбранные опции и значения за пределами options', () => {
  assert.deepEqual(
    selectionReducer(['outside', 'disabled', 'pickup', 'courier'], {
      type: 'toggle-all',
      keys: ['pickup', 'courier'],
    }),
    ['outside', 'disabled'],
  );
});

test('повторный native set идемпотентен и различает числовые и строковые ключи', () => {
  const all = selectionReducer<string | number>([1], { type: 'set', keys: ['1', 2], checked: true });

  assert.deepEqual(all, [1, '1', 2]);
  assert.deepEqual(selectionReducer(all, { type: 'set', keys: ['1', 2], checked: true }), all);
  assert.deepEqual(selectionReducer(all, { type: 'set', keys: ['1'], checked: false }), [1, 2]);
});

test('пустой доступный набор ничего не удаляет', () => {
  assert.deepEqual(selectionReducer(['outside'], { type: 'toggle-all', keys: [] }), ['outside']);
});

test('reducer не мутирует readonly value и доступные ключи', () => {
  const value = Object.freeze(['pickup']);
  const keys = Object.freeze(['pickup', 'courier']);

  assert.deepEqual(selectionReducer(value, { type: 'toggle-all', keys }), ['pickup', 'courier']);
  assert.deepEqual(value, ['pickup']);
  assert.deepEqual(keys, ['pickup', 'courier']);
});

test('после сброса формы действие использует новый value', () => {
  const keys = ['pickup', 'courier'];

  assert.deepEqual(selectionReducer(keys, { type: 'toggle-all', keys }), []);
  assert.deepEqual(selectionReducer<string>([], { type: 'toggle-all', keys }), keys);
});
