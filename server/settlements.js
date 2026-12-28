const round2 = (n) => Math.round(n * 100) / 100

function calculateBalances(members, expenses) {
  const total = round2(expenses.reduce((sum, e) => sum + e.amount, 0))
  const share = members.length > 0 ? round2(total / members.length) : 0

  const balances = members.map((name) => {
    const paid = expenses
      .filter((e) => e.paidBy === name)
      .reduce((sum, e) => sum + e.amount, 0)
    return { name, paid: round2(paid), balance: round2(paid - share) }
  })
  return { total, share, balances }
}

function calculateSettlements(members, expenses) {
  const { balances } = calculateBalances(members, expenses)
  const people = balances.map((b) => ({ name: b.name, balance: b.balance }))
  const payments = []

  for (let i = 0; i < 100; i++) {
    // creditor = most positive balance, debtor = most negative balance
    const creditor = people.reduce((a, b) => (b.balance > a.balance ? b : a))
    const debtor = people.reduce((a, b) => (b.balance < a.balance ? b : a))

    if (creditor.balance < 0.01 || -debtor.balance < 0.01) break

    const amount = round2(Math.min(creditor.balance, -debtor.balance))
    payments.push({ from: debtor.name, to: creditor.name, amount })

    creditor.balance = round2(creditor.balance - amount)
    debtor.balance = round2(debtor.balance + amount)
  }
  return payments
}

module.exports = { calculateBalances, calculateSettlements }