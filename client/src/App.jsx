import { useState, useEffect } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const money = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v)

const box = 'rounded-xl bg-white p-4 shadow mb-4'
const input = 'w-full rounded-lg border border-gray-300 px-3 py-2 mb-2'
const btn = 'rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white'

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'))
  const [mode, setMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '' })
  const [groups, setGroups] = useState([])
  const [group, setGroup] = useState(null)
  const [expenses, setExpenses] = useState([])
  const [settle, setSettle] = useState(null)
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState('')
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken('')
    setUser(null)
    setGroup(null)
    setGroups([])
  }

  const request = async (path, options = {}) => {
    const res = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })
    const data = await res.json().catch(() => ({}))
    if (res.status === 401 && token) logout()
    if (!res.ok) throw new Error(data.message || 'Something went wrong')
    return data
  }

  const loadGroups = async () => {
    try {
      setLoading(true)
      setGroups(await request('/groups'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (token) loadGroups()
  }, [token])

  const refreshGroup = async (id) => {
    const [e, s] = await Promise.all([
      request(`/groups/${id}/expenses`),
      request(`/groups/${id}/settlements`),
    ])
    setExpenses(e)
    setSettle(s)
  }

  const openGroup = async (g) => {
    try {
      setGroup(g)
      setLoading(true)
      await refreshGroup(g._id)
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const submitAuth = async () => {
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register'
      const body =
        mode === 'login' ? { email: auth.email, password: auth.password } : auth
      const data = await request(path, { method: 'POST', body: JSON.stringify(body) })
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setToken(data.token)
      setUser(data.user)
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const createGroup = async () => {
    try {
      const members = groupMembers.split(',').map((m) => m.trim()).filter(Boolean)
      await request('/groups', {
        method: 'POST',
        body: JSON.stringify({ name: groupName, members }),
      })
      setGroupName('')
      setGroupMembers('')
      setError('')
      loadGroups()
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteGroup = async (id) => {
    try {
      await request(`/groups/${id}`, { method: 'DELETE' })
      setGroup(null)
      loadGroups()
    } catch (err) {
      setError(err.message)
    }
  }

  const addExpense = async () => {
    try {
      await request(`/groups/${group._id}/expenses`, {
        method: 'POST',
        body: JSON.stringify({ description: desc, amount: Number(amount), paidBy }),
      })
      setDesc('')
      setAmount('')
      setPaidBy('')
      setError('')
      await refreshGroup(group._id)
    } catch (err) {
      setError(err.message)
    }
  }

  const deleteExpense = async (id) => {
    try {
      await request(`/groups/${group._id}/expenses/${id}`, { method: 'DELETE' })
      await refreshGroup(group._id)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="mx-auto max-w-xl p-4">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-emerald-800">SplitEasy</h1>
          {token && (
            <div className="text-sm">
              Hi, {user?.name}{' '}
              <button className="ml-2 underline" onClick={logout}>Logout</button>
            </div>
          )}
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">{error}</p>
        )}
        {loading && <p className="mb-4 text-gray-600">Loading...</p>}

        {/* LOGIN / REGISTER */}
        {!token && (
          <div className={box}>
            <h2 className="mb-3 text-lg font-semibold">
              {mode === 'login' ? 'Login' : 'Create account'}
            </h2>
            {mode === 'register' && (
              <input className={input} placeholder="Name" value={auth.name}
                onChange={(e) => setAuth({ ...auth, name: e.target.value })} />
            )}
            <input className={input} placeholder="Email" value={auth.email}
              onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
            <input className={input} type="password" placeholder="Password" value={auth.password}
              onChange={(e) => setAuth({ ...auth, password: e.target.value })} />
            <button className={btn} onClick={submitAuth}>
              {mode === 'login' ? 'Login' : 'Sign up'}
            </button>
            <button className="ml-3 underline"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'New here? Sign up' : 'Have an account? Login'}
            </button>
          </div>
        )}

        {/* GROUP LIST */}
        {token && !group && (
          <>
            <div className={box}>
              <h2 className="mb-3 text-lg font-semibold">Create a group</h2>
              <input className={input} placeholder="Group name (e.g. Goa Trip)"
                value={groupName} onChange={(e) => setGroupName(e.target.value)} />
              <input className={input} placeholder="Members, comma separated (2 to 6)"
                value={groupMembers} onChange={(e) => setGroupMembers(e.target.value)} />
              <button className={btn} onClick={createGroup}>Create group</button>
            </div>
            <div className={box}>
              <h2 className="mb-3 text-lg font-semibold">Your groups</h2>
              {groups.length === 0 && !loading && (
                <p className="text-gray-500">No groups yet.</p>
              )}
              {groups.map((g) => (
                <button key={g._id}
                  className="mb-2 block w-full rounded-lg border p-3 text-left hover:bg-gray-50"
                  onClick={() => openGroup(g)}>
                  <b>{g.name}</b>
                  <div className="text-sm text-gray-600">{g.members.join(', ')}</div>
                </button>
              ))}
            </div>
          </>
        )}

        {/* GROUP PAGE */}
        {token && group && (
          <>
            <div className="mb-3 flex items-center justify-between">
              <button className="underline" onClick={() => { setGroup(null); setSettle(null) }}>
                ← Back
              </button>
              <button className="text-red-600 underline" onClick={() => deleteGroup(group._id)}>
                Delete group
              </button>
            </div>
            <h2 className="mb-1 text-xl font-bold">{group.name}</h2>
            <p className="mb-4 text-sm text-gray-600">{group.members.join(', ')}</p>

            <div className={box}>
              <h3 className="mb-3 font-semibold">Add an expense</h3>
              <input className={input} placeholder="Description" value={desc}
                onChange={(e) => setDesc(e.target.value)} />
              <input className={input} type="number" placeholder="Amount" value={amount}
                onChange={(e) => setAmount(e.target.value)} />
              <select className={input} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                <option value="">Who paid?</option>
                {group.members.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <button className={btn} onClick={addExpense}>Add expense</button>
            </div>

            <div className={box}>
              <h3 className="mb-3 font-semibold">Expenses</h3>
              {expenses.length === 0 && <p className="text-gray-500">No expenses yet.</p>}
              {expenses.map((ex) => (
                <div key={ex._id} className="mb-2 flex items-center justify-between border-b pb-2">
                  <span>{ex.description} - {money(ex.amount)} (paid by {ex.paidBy})</span>
                  <button className="text-red-600" onClick={() => deleteExpense(ex._id)}>
                    Delete
                  </button>
                </div>
              ))}
            </div>

            {settle && (
              <div className={box}>
                <h3 className="mb-2 font-semibold">Settle Up</h3>
                <p className="mb-2 text-sm text-gray-600">
                  Total {money(settle.total)} | Share per person {money(settle.share)}
                </p>
                {settle.balances.map((b) => (
                  <p key={b.name} className="text-sm">
                    {b.name}: paid {money(b.paid)},{' '}
                    {b.balance >= 0 ? `is owed ${money(b.balance)}` : `owes ${money(-b.balance)}`}
                  </p>
                ))}
                <div className="mt-3">
                  {settle.payments.length === 0 ? (
                    <p className="font-semibold text-emerald-700">All settled</p>
                  ) : (
                    settle.payments.map((p, i) => (
                      <p key={i} className="font-semibold">
                        {p.from} pays {p.to} {money(p.amount)}
                      </p>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}