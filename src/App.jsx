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
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App