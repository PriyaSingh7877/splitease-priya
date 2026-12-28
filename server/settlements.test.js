const test = require('node:test')
const assert = require('node:assert')
const { calculateSettlements } = require('./settlements')

const applyPayments = (members, expenses, payments) => {
  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const share = total / members.length
  const bal = {}
  members.forEach((m) => {
    const paid = expenses.filter((e) => e.paidBy === m).reduce((s, e) => s + e.amount, 0)
    bal[m] = paid - share
  })
  payments.forEach((p) => {
    bal[p.from] += p.amount
    bal[p.to] -= p.amount
  })
  return bal
}

test('case 1: three people', () => {
  const members = ['Aman', 'Riya', 'Karan']
  const expenses = [
    { paidBy: 'Aman', amount: 900 },
    { paidBy: 'Riya', amount: 300 },
  ]
  const payments = calculateSettlements(members, expenses)
  assert.deepStrictEqual(payments, [
    { from: 'Karan', to: 'Aman', amount: 400 },
    { from: 'Riya', to: 'Aman', amount: 100 },
  ])
})

test('case 2: four people, everyone ends at zero', () => {
  const members = ['A', 'B', 'C', 'D']
  const expenses = [
    { paidBy: 'A', amount: 1000 },
    { paidBy: 'B', amount: 600 },
  ]
  const payments = calculateSettlements(members, expenses)
  assert.strictEqual(payments.length, 3)
  const bal = applyPayments(members, expenses, payments)
  Object.values(bal).forEach((v) => assert.ok(Math.abs(v) < 0.01))
})

test('case 3: already even gives no payments', () => {
  const members = ['A', 'B', 'C']
  const expenses = [
    { paidBy: 'A', amount: 300 },
    { paidBy: 'B', amount: 300 },
    { paidBy: 'C', amount: 300 },
  ]
  assert.deepStrictEqual(calculateSettlements(members, expenses), [])
})

test('case 4: no expenses gives no payments and does not crash', () => {
  assert.deepStrictEqual(calculateSettlements(['A', 'B'], []), [])
  assert.deepStrictEqual(calculateSettlements([], []), [])
})