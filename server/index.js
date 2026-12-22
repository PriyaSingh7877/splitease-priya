const dns = require('node:dns')
dns.setServers(['8.8.8.8', '8.8.4.4'])

require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('./models/User')
const Expense = require('./models/Expense')
const Person = require('./models/Person')
const Group = require ('./models/Group') 


const app = express()
app.use(cors())
app.use(express.json())


// ---------- AUTH MIDDLEWARE ----------
const auth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || ''
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorised' })
    }
    const token = header.split(' ')[1]
    const decoded = jwt.verify(token, process.env.JWT_SECRET)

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
    const user = await User.create({ name, email, password: hashed })

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.status(201).json({
      token,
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

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })
    res.json({
      token,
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

// ---------- PEOPLE (will be removed later) ----------
app.get('/api/people', async (req, res) => {
  try {
    const people = await Person.find().sort({ name: 1 })
    res.json(people)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/people', async (req, res) => {
  try {
    const name = (req.body.name || '').trim()
    if (!name) {
      return res.status(400).json({ message: 'Name is required' })
    }
    const existing = await Person.findOne({ name })
    if (existing) {
      return res.status(400).json({ message: 'Person already exists' })
    }
    const person = await Person.create({ name })
    res.status(201).json(person)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

app.get('/api/groups', auth, async (req, res) =>{
  try{
    const groups = (await Group.find({ owner: req.user._id })).sort({ _id: -1})
    res.json(groups)
  }catch (err) {
    res.status(500).json({ message: 'Server error'})
  }
})

app.delete('/api/people/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid person id' })
    }
    const person = await Person.findByIdAndDelete(req.params.id)
    if (!person) {
      return res.status(404).json({ message: 'Person not found' })
    }
    await Expense.deleteMany({ paidBy: person.name })
    res.json({ message: 'Person and their expenses deleted' })
  } catch (err) {
    console.log(err.message)
    res.status(500).json({ message: 'Server error' })
  }
})

// ---------- EXPENSES (will move under groups later) ----------
app.get('/api/expenses', async (req, res) => {
  try {
    const expenses = await Expense.find().sort({ date: -1 })
    res.json(expenses)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

app.post('/api/expenses', async (req, res) => {
  try {
    const { description, amount, paidBy } = req.body

    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' })
    }
    if (!(Number(amount) > 0)) {
      return res.status(400).json({ message: 'Amount must be greater than 0' })
    }
    if (!paidBy || !paidBy.trim()) {
      return res.status(400).json({ message: 'Paid by is required' })
    }
    const person = await Person.findOne({ name: paidBy.trim() })
    if (!person) {
      return res.status(400).json({ message: 'Unknown person' })
    }

    const expense = await Expense.create({
      description,
      amount: Number(amount),
      paidBy: person.name,
    })
    res.status(201).json(expense)
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
})

app.put('/api/expenses/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid expense id' })
    }

    const { description, amount, paidBy } = req.body

    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' })
    }
    if (!(Number(amount) > 0)) {
      return res.status(400).json({ message: 'Amount must be greater than 0' })
    }
    if (!paidBy || !paidBy.trim()) {
      return res.status(400).json({ message: 'Paid by is required' })
    }
    const person = await Person.findOne({ name: paidBy.trim() })
    if (!person) {
      return res.status(400).json({ message: 'Unknown person' })
    }

    const expense = await Expense.findByIdAndUpdate(
      req.params.id,
      { description, amount: Number(amount), paidBy: person.name },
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

app.delete('/api/expenses/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid expense id' })
    }
    const expense = await Expense.findByIdAndDelete(req.params.id)
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' })
    }
    res.json({ message: 'Expense deleted' })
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