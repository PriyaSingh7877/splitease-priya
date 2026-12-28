const dns = require('node:dns')
dns.setServers(['8.8.8.8', '8.8.4.4'])

require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('./models/User')
const Group = require('./models/Group')
const Expense = require('./models/Expense')
const { calculateBalances, calculateSettlements } = require('./settlements')

const app = express()
app.use(cors())
app.use(express.json())

// ---------- HEALTH ----------
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

// ---------- AUTH MIDDLEWARE ----------
const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || ''
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorised' })
    }
    const decoded = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select('-password')
    if (!user) {
      return res.status(401).json({ message: 'Not authorised' })
    }
    req.user = user
    next()
  } catch (err) {
    res.status(401).json({ message: 'Not authorised' })
  }
}

const makeToken = (user) =>
  jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })

// Finds a group only if it belongs to the logged-in user.
// Returns the group, or sends 400/404 and returns null.
const getOwnedGroup = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid group id' })
    return null
  }
  const group = await Group.findOne({ _id: req.params.id, owner: req.user._id })
  if (!group) {
    res.status(404).json({ message: 'Group not found' })
    return null
  }
  return group
}

// ---------- AUTH ROUTES ----------
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body
    if (!name || !name.trim() || !email || !email.trim() || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' })
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' })
    }
    const existing = await User.findOne({ email: email.trim().toLowerCase() })
    if (existing) {
      return res.status(400).json({ message: 'Email already registered' })
    }
    const hashed = await bcrypt.hash(password, 10)
    const user = await User.create({ name: name.trim(), email, password: hashed })
    res.status(201).json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body
    if (!email || !email.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required' })
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() })
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    const match = await bcrypt.compare(password, user.password)
    if (!match) {
      return res.status(401).json({ message: 'Invalid email or password' })
    }
    res.json({
      token: makeToken(user),
      user: { id: user._id, name: user.name, email: user.email },
    })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.get('/api/auth/me', auth, (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email })
})

// ---------- GROUPS ----------
app.get('/api/groups', auth, async (req, res) => {
  try {
    const groups = await Group.find({ owner: req.user._id }).sort({ _id: -1 })
    res.json(groups)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/groups', auth, async (req, res) => {
  try {
    const name = (req.body.name || '').trim()
    const members = (req.body.members || []).map((m) => String(m).trim()).filter(Boolean)

    if (!name) {
      return res.status(400).json({ message: 'Group name is required' })
    }
    if (members.length < 2 || members.length > 6) {
      return res.status(400).json({ message: 'A group needs 2 to 6 members' })
    }
    if (new Set(members).size !== members.length) {
      return res.status(400).json({ message: 'Member names must be unique' })
    }

    const group = await Group.create({ name, owner: req.user._id, members })
    res.status(201).json(group)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.delete('/api/groups/:id', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    await Expense.deleteMany({ group: group._id })
    await group.deleteOne()
    res.json({ message: 'Group and its expenses deleted' })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// ---------- EXPENSES (inside a group) ----------
const validateExpense = (body, group) => {
  const description = (body.description || '').trim()
  const amount = Number(body.amount)
  const paidBy = (body.paidBy || '').trim()

  if (!description) return { error: 'Description is required' }
  if (!(amount > 0)) return { error: 'Amount must be greater than 0' }
  if (!paidBy) return { error: 'Paid by is required' }
  if (!group.members.includes(paidBy)) return { error: 'Paid by must be a member of the group' }
  return { data: { description, amount, paidBy } }
}

app.get('/api/groups/:id/expenses', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    const expenses = await Expense.find({ group: group._id }).sort({ date: -1 })
    res.json(expenses)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/groups/:id/expenses', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    const { error, data } = validateExpense(req.body, group)
    if (error) {
      return res.status(400).json({ message: error })
    }
    const expense = await Expense.create({ ...data, group: group._id })
    res.status(201).json(expense)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.put('/api/groups/:id/expenses/:expenseId', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    if (!mongoose.isValidObjectId(req.params.expenseId)) {
      return res.status(400).json({ message: 'Invalid expense id' })
    }
    const { error, data } = validateExpense(req.body, group)
    if (error) {
      return res.status(400).json({ message: error })
    }
    const expense = await Expense.findOneAndUpdate(
      { _id: req.params.expenseId, group: group._id },
      data,
      { new: true }
    )
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' })
    }
    res.json(expense)
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.delete('/api/groups/:id/expenses/:expenseId', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    if (!mongoose.isValidObjectId(req.params.expenseId)) {
      return res.status(400).json({ message: 'Invalid expense id' })
    }
    const expense = await Expense.findOneAndDelete({
      _id: req.params.expenseId,
      group: group._id,
    })
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' })
    }
    res.json({ message: 'Expense deleted' })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

app.get('/api/groups/:id/settlements', auth, async (req, res) => {
  try {
    const group = await getOwnedGroup(req, res)
    if (!group) return
    const expenses = await Expense.find({ group: group._id })
    const { total, share, balances } = calculateBalances(group.members, expenses)
    const payments = calculateSettlements(group.members, expenses)
    res.json({ total, share, balances, payments })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected')
    app.listen(process.env.PORT, () => console.log('Server running'))
  })
  .catch((err) => console.log('MongoDB error:', err.message))