import assert from 'node:assert/strict'
import { test } from 'node:test'
import Order from '../lib/models/Order'
import {
  getTableSessionDecision,
  isTableSessionEnabled,
  TABLE_SESSION_DURATION_MS,
} from '../lib/table-session-constants'

test('table sessions remain valid until the server-side expiry boundary', () => {
  const createdAt = 1_000_000
  const expiresAt = createdAt + TABLE_SESSION_DURATION_MS

  assert.equal(getTableSessionDecision(expiresAt, expiresAt - 1), 'reuse')
  assert.equal(getTableSessionDecision(expiresAt, expiresAt), 'expired')
  assert.equal(getTableSessionDecision(expiresAt, expiresAt + 1), 'expired')
})

test('refresh reuses the existing expiry while explicit reopen creates a new session', () => {
  const expiresAt = 500_000

  assert.equal(getTableSessionDecision(expiresAt, 100_000), 'reuse')
  assert.equal(getTableSessionDecision(expiresAt, 499_999), 'reuse')
  assert.equal(getTableSessionDecision(expiresAt, 500_000), 'expired')
  assert.equal(getTableSessionDecision(expiresAt, 500_000, true), 'reopen')
  assert.equal(getTableSessionDecision(null, 500_000, true), 'reopen')
})

test('10-minute table sessions stay enabled by default and can be disabled explicitly', () => {
  assert.equal(isTableSessionEnabled(undefined), true)
  assert.equal(isTableSessionEnabled(true), true)
  assert.equal(isTableSessionEnabled(false), false)
})

test('order submission keys have a unique index without changing legacy orders', () => {
  const index = Order.schema.indexes().find(
    ([fields]) => fields.restaurant === 1 && fields.submissionKey === 1
  )

  assert.ok(index)
  assert.equal(index[1].unique, true)
  assert.deepEqual(index[1].partialFilterExpression, {
    submissionKey: { $type: 'string' },
  })
})
