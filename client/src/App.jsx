import React, { useState } from 'react'
import bgImage from './assets/bg.jpeg'
function App() {
  const [people, setPeople] = useState([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [expenses, setExpenses] = useState([])

  const addPerson = () => {
    const trimmed = name.trim()
    if (!trimmed || people.length >= 6) return
    if (people.includes(trimmed)) return
    setPeople([...people, trimmed])
    setName('')
  }

  const removePerson = (person) => {
    setPeople(people.filter((p) => p !== person))
    setExpenses(expenses.filter((ex) => ex.paidBy !== person))
  }

  const addExpense = () => {
    if (!description.trim()) return
    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) return
    if (!paidBy) return

    const newExpense = {
      id: Date.now(),
      description: description.trim(),
      amount: Number(amount),
      paidBy,
    }

    setExpenses([...expenses, newExpense])
    setDescription('')
    setAmount('')
    setPaidBy('')
  }

  const deleteExpense = (id) => {
    setExpenses(expenses.filter((ex) => ex.id !== id))
  }

  const total = expenses.reduce((sum, ex) => sum + ex.amount, 0)
  const share = people.length > 0 ? total / people.length : 0

  const formatMoney = (value) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(value)

  const balances = people.map((person) => {
    const paid = expenses
      .filter((ex) => ex.paidBy === person)
      .reduce((sum, ex) => sum + ex.amount, 0)
    return { name: person, paid, balance: paid - share }
  })

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#003B2F] text-white">

      {/* Background image with dark overlay */}
      <div className="pointer-events-none fixed inset-0">
        <img
          src={bgImage}
          alt=""
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-b from-[#003B2F]/60 via-[#003B2F]/75 to-[#001D17]/95" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 py-6 sm:px-8 lg:px-10">
        {/* Navbar */}
        <nav className="flex items-center justify-between border-b border-white/10 pb-6">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Split<span className="text-[#C8F2E4]">Easy</span>
          </h1>
          <div className="hidden items-center gap-8 text-sm text-white/70 sm:flex">
            <a href="#home" className="text-[#C8F2E4]">Home</a>
            <a href="#expenses" className="hover:text-[#C8F2E4]">Expenses</a>
            <a href="#balance" className="hover:text-[#C8F2E4]">Balance</a>
          </div>
          <div className="rounded-full border border-white/20 px-4 py-2 text-sm">
            ✦ Your Group
          </div>
        </nav>

        {/* Hero */}
        <section id="home" className="py-12 lg:py-20">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.35em] text-[#C8F2E4]">
            Split expenses · Keep it fair
          </p>
          <h2 className="font-serif text-6xl leading-[1.05] sm:text-7xl lg:text-8xl">
            Split<span className="italic text-[#C8F2E4]">Easy</span>
          </h2>
          <p className="mt-6 max-w-md text-lg leading-8 text-white/70">
            Add your friends and manage expenses together. Less money confusion,
            more memories.
          </p>
          <a
            href="#friends"
            className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#C8F2E4] px-8 py-4 font-semibold text-[#003B2F] transition hover:bg-white hover:shadow-xl"
          >
            Get Started <span>→</span>
          </a>

          <div className="mt-12 flex gap-8">
            <div>
              <p className="text-3xl font-semibold">{people.length}</p>
              <p className="mt-1 text-sm text-white/50">Friends</p>
            </div>
            <div>
              <p className="text-3xl font-semibold">{expenses.length}</p>
              <p className="mt-1 text-sm text-white/50">Expenses</p>
            </div>
            <div>
              <p className="text-3xl font-semibold text-[#C8F2E4]">{formatMoney(total)}</p>
              <p className="mt-1 text-sm text-white/50">Total spent</p>
            </div>
          </div>
        </section>

        {/* Dashboard */}
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {/* Left column */}
          <div className="space-y-6">
            {/* Friends card */}
            <section
              id="friends"
              className="rounded-3xl border border-emerald-200/20 bg-black/30 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className="font-serif text-2xl">♧ Add your friends</h3>
                <span className="text-sm text-[#C8F2E4]">{people.length}/6</span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addPerson()}
                  placeholder="Enter friend name..."
                  maxLength={30}
                  className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/30 px-5 py-4 text-white outline-none placeholder:text-white/35 focus:border-[#C8F2E4]"
                />
                <button
                  onClick={addPerson}
                  disabled={!name.trim() || people.length >= 6}
                  className="rounded-xl bg-[#C8F2E4] px-8 py-4 font-semibold text-[#003B2F] transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + Add
                </button>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                {people.map((person) => (
                  <div
                    key={person}
                    className="flex items-center gap-3 rounded-full border border-emerald-200/20 bg-emerald-300/10 py-2 pl-3 pr-4"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C8F2E4] font-bold text-[#003B2F]">
                      {person.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-sm">{person}</span>
                    <button
                      onClick={() => removePerson(person)}
                      className="text-white/50 hover:text-red-400"
                      aria-label={`Remove ${person}`}
                    >
                      ×
                    </button>
                  </div>
                ))}
                {people.length === 0 && (
                  <p className="text-sm text-white/40">Your friends will appear here...</p>
                )}
              </div>
            </section>

            {/* Add expense card */}
            <section
              id="expenses"
              className="rounded-3xl border border-emerald-200/20 bg-black/30 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
            >
              <h3 className="mb-6 font-serif text-2xl">▣ Add an expense</h3>

              <div className="space-y-4">
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Expense description (e.g. Dinner)"
                  className="w-full rounded-xl border border-white/20 bg-black/30 px-5 py-4 outline-none placeholder:text-white/35 focus:border-[#C8F2E4]"
                />
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="Enter amount (₹)"
                  className="w-full rounded-xl border border-white/20 bg-black/30 px-5 py-4 outline-none placeholder:text-white/35 focus:border-[#C8F2E4]"
                />
                <select
                  value={paidBy}
                  onChange={(e) => setPaidBy(e.target.value)}
                  className="w-full rounded-xl border border-white/20 bg-[#004638] px-5 py-4 text-white outline-none focus:border-[#C8F2E4]"
                >
                  <option value="">Who paid?</option>
                  {people.map((person) => (
                    <option key={person} value={person}>
                      {person}
                    </option>
                  ))}
                </select>
                <button
                  onClick={addExpense}
                  disabled={!people.length || !description.trim() || Number(amount) <= 0 || !paidBy}
                  className="w-full rounded-xl bg-linear-to-r from-[#C8F2E4] to-[#F21D24] py-4 font-bold text-[#003B2F] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + Add Expense
                </button>
              </div>
            </section>

            {/* Recent expenses */}
            <section className="rounded-3xl border border-emerald-200/20 bg-black/30 p-6 shadow-xl backdrop-blur-xl sm:p-8">
              <h3 className="mb-6 font-serif text-2xl">Recent Expenses</h3>
              <div className="space-y-4">
                {expenses.length === 0 && (
                  <p className="text-sm text-white/40">No expenses added yet.</p>
                )}
                {expenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between gap-3 border-b border-white/10 pb-4"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{expense.description}</p>
                      <p className="mt-1 text-sm text-white/50">Paid by {expense.paidBy}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-semibold text-[#C8F2E4]">
                        {formatMoney(expense.amount)}
                      </span>
                      <button
                        onClick={() => deleteExpense(expense.id)}
                        className="text-sm text-red-400 hover:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right column */}
          <div className="space-y-6">
            {/* Balance card */}
            <section
              id="balance"
              className="rounded-3xl border border-emerald-200/20 bg-black/30 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
            >
              <div className="mb-8">
                <p className="text-sm uppercase tracking-[0.2em] text-[#C8F2E4]">Your Group</p>
                <h3 className="mt-2 font-serif text-3xl">Balance Summary</h3>
                <p className="mt-2 text-sm text-white/50">See who owes whom</p>
              </div>

              <div className="space-y-4">
                {balances.map((person) => (
                  <div
                    key={person.name}
                    className="flex flex-col justify-between gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C8F2E4] text-lg font-bold text-[#003B2F]">
                        {person.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold">{person.name}</p>
                        <p className="mt-1 text-xs text-white/50">
                          Paid: {formatMoney(person.paid)}
                        </p>
                      </div>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-sm font-semibold text-[#C8F2E4]">
                        {person.balance >= 0
                          ? `Owed ${formatMoney(person.balance)}`
                          : `Owes ${formatMoney(Math.abs(person.balance))}`}
                      </p>
                      <span
                        className={`mt-1 inline-block text-xs ${Math.abs(person.balance) < 0.01
                          ? 'text-emerald-300'
                          : person.balance > 0
                            ? 'text-[#C8F2E4]'
                            : 'text-red-400'
                          }`}
                      >
                        {Math.abs(person.balance) < 0.01
                          ? 'Settled up'
                          : person.balance > 0
                            ? 'Should receive'
                            : 'Needs to pay'}
                      </span>
                    </div>
                  </div>
                ))}

                {people.length === 0 && (
                  <p className="py-8 text-center text-sm text-white/40">
                    Add friends to see their balances.
                  </p>
                )}
              </div>

              {/* Totals */}
              <div className="mt-8 grid grid-cols-2 gap-4 rounded-2xl border border-emerald-200/20 bg-[#004638]/70 p-5">
                <div>
                  <p className="text-sm text-white/50">Total Spent</p>
                  <p className="mt-2 text-xl font-bold text-[#C8F2E4]">{formatMoney(total)}</p>
                </div>
                <div className="border-l border-white/20 pl-4">
                  <p className="text-sm text-white/50">Share per Person</p>
                  <p className="mt-2 text-xl font-bold text-[#C8F2E4]">{formatMoney(share)}</p>
                </div>
              </div>
            </section>

            {/* Bottom banner */}
            <section className="relative overflow-hidden rounded-3xl border border-emerald-200/20 bg-linear-to-br from-[#004638]/80 to-[#001D17]/90 p-8 backdrop-blur-xl">
              <p className="font-serif text-3xl">
                Split. Share. <span className="italic text-[#C8F2E4]">Enjoy.</span>
              </p>
              <p className="mt-3 max-w-xs text-sm leading-6 text-white/55">
                Because good friends should never let money ruin the fun!
              </p>
            </section>
          </div>
        </div>

        <footer className="mt-16 border-t border-white/10 py-8 text-center text-sm text-white/40">
          © 2026 SplitEasy. Made for friends, made for sharing.
        </footer>
      </div>
    </div>
  )
}

export default App