import { useState, useEffect, useMemo } from 'react'

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const money = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(v)

const inputCls =
  'w-full rounded-xl border border-white/20 bg-black/25 px-4 py-3 text-white placeholder:text-white/40 outline-none transition focus:border-mint focus:shadow-[0_0_14px_rgba(200,242,228,0.45)]'

// Button with glow and click ripple
function GlowButton({ children, onClick, variant = 'mint', className = '', ...rest }) {
  const [ripples, setRipples] = useState([])

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const size = Math.max(rect.width, rect.height)
    const id = Date.now() + Math.random()
    setRipples((r) => [
      ...r,
      { id, size, x: e.clientX - rect.left - size / 2, y: e.clientY - rect.top - size / 2 },
    ])
    setTimeout(() => setRipples((r) => r.filter((x) => x.id !== id)), 650)
    if (onClick) onClick(e)
  }

  return (
    <button
      {...rest}
      onClick={handleClick}
      className={`glow-btn ${variant === 'red' ? 'glow-red' : 'glow-mint'} ${className}`}
    >
      {children}
      {ripples.map((r) => (
        <span key={r.id} className="ripple-span"
          style={{ width: r.size, height: r.size, left: r.x, top: r.y }} />
      ))}
    </button>
  )
}

// Welcome popup with confetti
function Welcome({ name, isNew, onClose }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2.5 + Math.random() * 2,
        color: ['#c8f2e4', '#7ee8c4', '#f21d24', '#ffffff', '#ffd166'][i % 5],
      })),
    []
  )

  useEffect(() => {
    const t = setTimeout(onClose, 4500)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      {isNew &&
        pieces.map((p) => (
          <span key={p.id} className="confetti"
            style={{
              left: `${p.left}%`,
              background: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
            }} />
        ))}
      <div className="glass pop-in max-w-sm rounded-3xl p-8 text-center">
        <div className="text-5xl">{isNew ? '🎉' : '👋'}</div>
        <h2 className="shine-text mt-3 text-3xl font-extrabold">
          {isNew ? `Welcome, ${name}!` : `Welcome back, ${name}!`}
        </h2>
        <p className="mt-3 text-white/70">
          {isNew
            ? 'Your account is ready. Create a group, add expenses and split them fairly with your friends. Less math, more memories! ✨'
            : 'Good to see you again. Your groups are waiting for you.'}
        </p>
        <GlowButton className="mt-6" onClick={onClose}>
          {isNew ? "Let's start" : 'Continue'}
        </GlowButton>
      </div>
    </div>
  )
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || '')
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'))
  const [mode, setMode] = useState('login')
  const [auth, setAuth] = useState({ name: '', email: '', password: '' })
  const [welcome, setWelcome] = useState(null)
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
    setSettle(null)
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
      const isNew = mode === 'register'
      const path = isNew ? '/auth/register' : '/auth/login'
      const body = isNew ? auth : { email: auth.email, password: auth.password }
      const data = await request(path, { method: 'POST', body: JSON.stringify(body) })
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))
      setToken(data.token)
      setUser(data.user)
      setWelcome({ name: data.user.name, isNew })
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  const createGroup = async () => {
    try {
      const members = groupMembers.split(',').map((m) => m.trim()).filter(Boolean)
      await request('/groups', { method: 'POST', body: JSON.stringify({ name: groupName, members }) })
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
      setSettle(null)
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
    <div className="bg-anim relative min-h-screen overflow-hidden">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />
      <div className="grid-lines" />

      {welcome && (
        <Welcome name={welcome.name} isNew={welcome.isNew} onClose={() => setWelcome(null)} />
      )}

      <div className="relative mx-auto max-w-xl p-4 pb-16">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between pt-2">
          <h1 className="text-3xl font-extrabold tracking-tight">
            Split<span className="shine-text">Easy</span>
          </h1>
          {token && (
            <div className="flex items-center gap-3 text-sm text-white/80">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint font-bold text-emerald-deep">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
              <GlowButton variant="red" className="!px-3 !py-1.5 text-xs" onClick={logout}>
                Logout
              </GlowButton>
            </div>
          )}
        </div>

        {error && (
          <p className="mb-4 rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-red-200">
            {error}
          </p>
        )}
        {loading && <p className="mb-4 animate-pulse text-white/70">Loading...</p>}

        {/* Login / Register */}
        {!token && (
          <div className="glass rounded-3xl p-6">
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.3em] text-mint">
              Split expenses. Keep it fair.
            </p>
            <h2 className="mb-4 text-2xl font-bold">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <div className="space-y-3">
              {mode === 'register' && (
                <input className={inputCls} placeholder="Your name" value={auth.name}
                  onChange={(e) => setAuth({ ...auth, name: e.target.value })} />
              )}
              <input className={inputCls} placeholder="Email" value={auth.email}
                onChange={(e) => setAuth({ ...auth, email: e.target.value })} />
              <input className={inputCls} type="password" placeholder="Password" value={auth.password}
                onChange={(e) => setAuth({ ...auth, password: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && submitAuth()} />
            </div>
            <GlowButton className="mt-5 w-full" onClick={submitAuth}>
              {mode === 'login' ? 'Login' : 'Sign up'}
            </GlowButton>
            <button className="mt-4 w-full text-sm text-mint underline"
              onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Login'}
            </button>
          </div>
        )}

        {/* Group list */}
        {token && !group && (
          <div className="space-y-5">
            <div className="glass rounded-3xl p-6">
              <h2 className="mb-4 text-xl font-bold">✦ Create a group</h2>
              <div className="space-y-3">
                <input className={inputCls} placeholder="Group name (e.g. Goa Trip)"
                  value={groupName} onChange={(e) => setGroupName(e.target.value)} />
                <input className={inputCls} placeholder="Members, comma separated (2 to 6)"
                  value={groupMembers} onChange={(e) => setGroupMembers(e.target.value)} />
              </div>
              <GlowButton className="mt-4 w-full" onClick={createGroup}>
                + Create group
              </GlowButton>
            </div>

            <div className="glass rounded-3xl p-6">
              <h2 className="mb-4 text-xl font-bold">Your groups</h2>
              {groups.length === 0 && !loading && (
                <p className="text-white/50">No groups yet. Create your first one above.</p>
              )}
              <div className="space-y-3">
                {groups.map((g) => (
                  <button key={g._id} onClick={() => openGroup(g)}
                    className="glass block w-full rounded-2xl p-4 text-left">
                    <b className="text-lg">{g.name}</b>
                    <div className="mt-1 text-sm text-white/60">{g.members.join(' · ')}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Group page */}
        {token && group && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <button className="text-mint underline" onClick={() => { setGroup(null); setSettle(null) }}>
                ← Back
              </button>
              <button className="text-sm text-red-300 underline" onClick={() => deleteGroup(group._id)}>
                Delete group
              </button>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold">{group.name}</h2>
              <p className="text-sm text-white/60">{group.members.join(' · ')}</p>
            </div>

            <div className="glass rounded-3xl p-6">
              <h3 className="mb-4 text-lg font-bold">▣ Add an expense</h3>
              <div className="space-y-3">
                <input className={inputCls} placeholder="Description (e.g. Dinner)" value={desc}
                  onChange={(e) => setDesc(e.target.value)} />
                <input className={inputCls} type="number" placeholder="Amount (₹)" value={amount}
                  onChange={(e) => setAmount(e.target.value)} />
                <select className={inputCls} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                  <option value="" className="bg-emerald-deep">Who paid?</option>
                  {group.members.map((m) => (
                    <option key={m} value={m} className="bg-emerald-deep">{m}</option>
                  ))}
                </select>
              </div>
              <GlowButton variant="red" className="mt-4 w-full" onClick={addExpense}>
                + Add expense
              </GlowButton>
            </div>

            <div className="glass rounded-3xl p-6">
              <h3 className="mb-4 text-lg font-bold">Expenses</h3>
              {expenses.length === 0 && <p className="text-white/50">No expenses yet.</p>}
              <div className="space-y-3">
                {expenses.map((ex) => (
                  <div key={ex._id}
                    className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{ex.description}</p>
                      <p className="text-sm text-white/50">Paid by {ex.paidBy}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-semibold text-mint">{money(ex.amount)}</span>
                      <button className="text-sm text-red-300 hover:text-red-200"
                        onClick={() => deleteExpense(ex._id)}>
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {settle && (
              <div className="glass rounded-3xl p-6">
                <h3 className="mb-1 text-lg font-bold">⚖ Settle Up</h3>
                <p className="mb-4 text-sm text-white/60">
                  Total {money(settle.total)} · Share per person {money(settle.share)}
                </p>
                <div className="space-y-2">
                  {settle.balances.map((b) => (
                    <div key={b.name} className="flex justify-between text-sm">
                      <span>{b.name} <span className="text-white/50">paid {money(b.paid)}</span></span>
                      <span className={b.balance >= 0 ? 'text-mint' : 'text-red-300'}>
                        {b.balance >= 0 ? `is owed ${money(b.balance)}` : `owes ${money(-b.balance)}`}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 space-y-3">
                  {settle.payments.length === 0 ? (
                    <p className="text-center text-lg font-bold text-mint">All settled ✓</p>
                  ) : (
                    settle.payments.map((p, i) => (
                      <div key={i}
                        className="rounded-2xl border border-mint/30 bg-mint/10 p-4 text-center font-semibold">
                        {p.from} <span className="text-mint">→</span> {p.to}
                        <div className="text-xl text-mint">{money(p.amount)}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}