import assert from 'node:assert/strict';
import test from 'node:test';

import { checkboxStateReducer } from '../checkbox-state.reducer.ts';

const UNCHECKED = { kind: 'unchecked', checked: false } as const;
const CHECKED = { kind: 'checked', checked: true } as const;

test('управляемый checked имеет приоритет над предыдущим состоянием', () => {
  assert.deepEqual(checkboxStateReducer(UNCHECKED, { type: 'resolve', checked: true, indeterminate: false }), CHECKED);
  assert.deepEqual(checkboxStateReducer(CHECKED, { type: 'resolve', checked: false, indeterminate: false }), UNCHECKED);
});

test('переход unchecked → mixed → checked завершает частичный выбор', () => {
  const mixed = checkboxStateReducer(UNCHECKED, { type: 'resolve', checked: false, indeterminate: true });

  assert.deepEqual(mixed, { kind: 'mixed', checked: false });
  assert.deepEqual(checkboxStateReducer(mixed, { type: 'resolve', checked: true, indeterminate: false }), CHECKED);
});

test('mixed сохраняет underlying checked при обоих допустимых значениях', () => {
  for (const checked of [false, true]) {
    const mixed = checkboxStateReducer(UNCHECKED, { type: 'resolve', checked, indeterminate: true });
    const resolved = checkboxStateReducer(mixed, { type: 'resolve', checked: undefined, indeterminate: false });

    assert.deepEqual(mixed, { kind: 'mixed', checked });
    assert.deepEqual(resolved, checked ? CHECKED : UNCHECKED);
  }
});

test('native change завершает mixed и использует фактический checked события', () => {
  const mixed = checkboxStateReducer(CHECKED, { type: 'resolve', checked: undefined, indeterminate: true });

  assert.deepEqual(checkboxStateReducer(mixed, { type: 'change', checked: false }), UNCHECKED);
  assert.deepEqual(checkboxStateReducer(mixed, { type: 'change', checked: true }), CHECKED);
});

test('без controlled checked сохраняется нативное состояние', () => {
  assert.equal(checkboxStateReducer(CHECKED, { type: 'resolve', checked: undefined, indeterminate: false }), CHECKED);
  assert.equal(
    checkboxStateReducer(UNCHECKED, { type: 'resolve', checked: undefined, indeterminate: false }),
    UNCHECKED,
  );
});

test('повторное событие сохраняет identity состояния и не мутирует его', () => {
  const frozen = Object.freeze({ kind: 'mixed', checked: true } as const);

  assert.equal(checkboxStateReducer(frozen, { type: 'resolve', checked: true, indeterminate: true }), frozen);
  assert.equal(checkboxStateReducer(CHECKED, { type: 'change', checked: true }), CHECKED);
  assert.deepEqual(frozen, { kind: 'mixed', checked: true });
});
