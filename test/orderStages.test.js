import { test } from 'node:test';
import assert from 'node:assert';
import { compareStages } from '../client/src/orderStages.js';

// Follows one order through these statuses and returns the ones the client is told about.
function announced(...statuses) {
  let known = {};
  return statuses.filter((status) => {
    const { changed, next } = compareStages([{ id: 1, status }], known);
    known = next;
    return changed.length > 0;
  });
}

test('clients are told once when an order is ready and once when it is completed', () => {
  assert.deepStrictEqual(announced('new', 'preparing', 'ready', 'ready', 'completed', 'completed'), ['ready', 'completed']);
  assert.deepStrictEqual(announced('new', 'completed'), ['completed']);
  assert.deepStrictEqual(announced('new', 'cancelled'), []);
});

test('undoing a status', () => {
  // Marked ready by mistake: told again when it really is.
  assert.deepStrictEqual(announced('ready', 'preparing', 'ready'), ['ready', 'ready']);
  // Reopened after completion: no repeat.
  assert.deepStrictEqual(announced('ready', 'completed', 'ready', 'completed'), ['ready', 'completed']);
});
