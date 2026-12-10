const dns = require('node:dns')
dns.setServers(['8.8.8.8', '8.8.4.4'])

const Expense = require('./models/Expense')


require('dotenv').config()
const express = require('express')
const mongoose = require('mongoose')
const cors = require('cors')

const app = express()
app.use(cors())
app.use(express.json())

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
    if (!paidBy) {
      return res.status(400).json({ message: 'Paid by is required' })
    }

    const expense = await Expense.create({
      description,
      amount: Number(amount),
      paidBy,
    })
    res.status(201).json(expense)
  } catch (err) {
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