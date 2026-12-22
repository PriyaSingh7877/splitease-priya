
const mongoose = require('mongoose')

const groupSchema = new mongoose.Schema({
name: { type: String, required: true, trim: true},
owner: { type: mongoose.Schema.Types,ObjectID, ref: '', required: true},
members: { type: [String], required: true},
})

module.exports = mongoose.model('Group', groupSchema)