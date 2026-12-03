import React, { useState } from 'react'

function App() {
  const [people, setPeople] = useState([])
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [expenses, setExpenses] = useState([])

  const addPerson = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    if (people.length >= 6) return
    if (people.includes(trimmed)) return
    setPeople([...people, trimmed])
    setName('')
  }

  const addExpense = () => {
    if (!description.trim()) return
    if (Number(amount) <= 0) return
    if (!paidBy) return

    const newExpense = {
      id: Date.now(),
      description: description.trim(),
      amount: Number(amount),
      paidBy: paidBy,
    }

    setExpenses([...expenses, newExpense])
    setDescription('')
    setAmount('')
    setPaidBy('')
  }

  const total = expenses.reduce((sum, ex) => sum + ex.amount, 0)
  const share = people.length > 0 ? total / people.length : 0

  const delateExpense = (id) => {
    setExpenses(expenses.filter((ex) => ex.id !== id))
  }

  return (
    <div>
      <h1>SplitEasy</h1>

      <h2>Add your friends</h2>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Enter a name"
      />
      <button onClick={addPerson}>Add</button>

      <ul>
        {people.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>

      <h2>Add an expense</h2>
      <input
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description"
      />
      <input
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        placeholder="Amount"
      />
      <select value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
        <option value="">Who paid?</option>
        {people.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      <button onClick={addExpense}>Add expense</button>

      <ul>
        {expenses.map((ex) => (
          <li key={ex.id}>
            {ex.description} - {ex.amount} - {ex.paidBy}
            <button onClick={() => delateExpense(ex.id)}> Delete</button>
          </li>
        ))}
      </ul>

      <h2>Balance</h2>
      <ul>
        {people.map((p) => {
          const paid = expenses
            .filter((ex) => ex.paidBy === p)
            .reduce((sum, ex) => sum + ex.amount, 0)
          const balance = paid - share

          return (
            <li key={p}>
              {p}: paid {paid},{' '}
              {balance >= 0
                ? `is owed ${balance.toFixed(2)}`
                : `owes ${Math.abs(balance).toFixed(2)}`}
            </li>
          )
        })}
      </ul>

      <p>Total spent: {total}</p>
      <p>Share per person:{share.toFixed(2)}</p>
    </div>
  )
}

export default App