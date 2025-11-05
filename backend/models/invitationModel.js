const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
  },
  token: {
    type: String,
    required: true,
    unique: true,
  },
  expires: {
    type: Date,
    required: true,
  },
  role: {
    type: String,
    required: true,
    enum: ['teacher', 'admin'],
    default: 'teacher'
  }
}, { timestamps: true });

module.exports = mongoose.model('Invitation', invitationSchema);